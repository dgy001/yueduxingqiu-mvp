const db = require('../utils/db');
const { fetchBookInfoByIsbn } = require('../services/isbnService'); // May need this if creating book on the fly
const { addExperienceToPet, XP_PER_RECORD } = require('./petController');


// Add a book (looked up by ISBN) to the user's reading shelf
exports.addBookToShelfFromIsbn = async (req, res) => {
    const { isbn, total_pages_override } = req.body; // total_pages_override if user provides it
    const userId = req.user.userId;

    if (!isbn) return res.status(400).json({ message: "ISBN码是必需的" });

    try {
        // 1. Find or Create the book in the main 'books' table
        let bookInDb = await new Promise((resolve, reject) => {
            db.get("SELECT id, total_pages FROM books WHERE isbn = ?", [isbn], (err, row) => err ? reject(err) : resolve(row));
        });

        let bookIdToUse;
        let finalTotalPages;

        if (!bookInDb) {
            const apiBookData = await fetchBookInfoByIsbn(isbn);
            if (!apiBookData) {
                return res.status(404).json({ message: `未找到ISBN ${isbn} 对应的书籍信息` });
            }

            const { bookName, author, press, pressDate, pictures, description, price, totalPages: apiTotalPages } = apiBookData;
            const coverImageUrl = (pictures && Array.isArray(JSON.parse(pictures)) && JSON.parse(pictures).length > 0)
                                ? JSON.parse(pictures)[0] : null;
            
            finalTotalPages = total_pages_override || apiTotalPages || null;
            if (finalTotalPages === null) { // total_pages is crucial
                return res.status(400).json({ message: "必须提供书籍的总页数信息"});
            }

            const insertBookSql = `
                INSERT INTO books (isbn, title, author, publisher, publication_date, cover_image_url, description, price, total_pages, last_fetched_from_api_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            `;
            const params = [isbn, bookName, author, press, pressDate, coverImageUrl, description, price, finalTotalPages];
            bookIdToUse = await new Promise((resolve, reject) => {
                db.run(insertBookSql, params, function(err) {
                    if (err) reject(err); else resolve(this.lastID);
                });
            });
        } else {
            bookIdToUse = bookInDb.id;
            finalTotalPages = total_pages_override || bookInDb.total_pages;
            // If total_pages_override is provided and book already exists, update it
            if (total_pages_override && bookInDb.total_pages !== total_pages_override) {
                await new Promise((resolve, reject) => {
                    db.run("UPDATE books SET total_pages = ? WHERE id = ?", [total_pages_override, bookIdToUse], function(err) {
                        if (err) reject(err); else resolve();
                    });
                });
            }
             if (finalTotalPages === null) { // Still possible if DB had null and no override
                return res.status(400).json({ message: `书籍 '${bookInDb.title || isbn}' 必须提供总页数信息`});
            }
        }

        // 2. Add to user_book_status
        const existingUserBook = await new Promise((resolve, reject) => {
            db.get("SELECT id, status FROM user_book_status WHERE user_id = ? AND book_id = ?", [userId, bookIdToUse], (err, row) => err ? reject(err) : resolve(row));
        });

        if (existingUserBook) {
            if (existingUserBook.status === 'reading') {
                return res.status(409).json({ message: "这本书已经在您的书架上了" });
            } else if (existingUserBook.status === 'finished') {
                // Option: Allow re-adding a finished book to reading? For MVP, let's say no or prompt.
                return res.status(409).json({ message: "您已经读完这本书了（重读功能待开发）" });
            }
        }
        
        const addUserBookSql = `
            INSERT INTO user_book_status (user_id, book_id, status, current_page, first_check_in_date, last_check_in_date) 
            VALUES (?, ?, 'reading', 0, NULL, NULL) 
        `; // Set first_check_in_date to NULL initially, update on first actual check-in
        
        const userBookStatusId = await new Promise((resolve, reject) => {
            db.run(addUserBookSql, [userId, bookIdToUse], function(err) {
                if (err) reject(err); else resolve(this.lastID);
            });
        });

        // Fetch the combined book and status info to return
        const finalBookInfoSql = `
            SELECT b.*, ubs.status as user_book_status, ubs.current_page
            FROM books b
            JOIN user_book_status ubs ON b.id = ubs.book_id
            WHERE ubs.user_id = ? AND ubs.book_id = ?
        `;
        const bookAddedToShelf = await new Promise((resolve, reject) => {
            db.get(finalBookInfoSql, [userId, bookIdToUse], (err, row) => err ? reject(err) : resolve(row));
        });


        res.status(201).json({ message: "书籍已成功添加到您的书架！", book: bookAddedToShelf });

    } catch (error) {
        console.error("Error in addBookToShelfFromIsbn:", error.message, error.stack);
        res.status(500).json({ message: "添加书籍到书架时服务器出错", error: error.message });
    }
};


// Get user's "reading" books
exports.getReadingBooks = (req, res) => {
    const userId = req.user.userId;
    const sql = `
        SELECT 
            b.id as book_id, b.title, b.author, b.cover_image_url, b.total_pages,
            ubs.id as user_book_status_id, ubs.current_page, ubs.last_check_in_date
        FROM user_book_status ubs
        JOIN books b ON ubs.book_id = b.id
        WHERE ubs.user_id = ? AND ubs.status = 'reading'
        ORDER BY ubs.last_check_in_date DESC, ubs.added_to_shelf_at DESC
    `;
    db.all(sql, [userId], (err, rows) => {
        if (err) {
            console.error("DB Error getReadingBooks:", err.message);
            return res.status(500).json({ message: '获取阅读书籍列表时出错', error: err.message });
        }
        res.json(rows);
    });
};

// Check-in (log reading) for a book on the shelf
exports.checkInBook = async (req, res) => {
    const { book_id } = req.params; // book_id from our local 'books' table
    const { current_page_read, pages_read_this_session } = req.body; // User provides current page they are on
    const userId = req.user.userId;
    const today = new Date().toISOString().split('T')[0];

    if (current_page_read === undefined || current_page_read === null || isNaN(parseInt(current_page_read))) {
        return res.status(400).json({ message: "当前阅读页数是必需的，且必须是数字" });
    }
    const newCurrentPage = parseInt(current_page_read);

    try {
        // 获取当前用户书籍状态和书籍总页数
        const statusSql = `
            SELECT ubs.id, ubs.current_page as old_current_page, ubs.first_check_in_date, b.total_pages, b.title as book_title
            FROM user_book_status ubs
            JOIN books b ON ubs.book_id = b.id
            WHERE ubs.user_id = ? AND ubs.book_id = ? AND ubs.status = 'reading'
        `;
        const bookStatus = await new Promise((resolve, reject) => {
            db.get(statusSql, [userId, book_id], (err, row) => err ? reject(err) : resolve(row));
        });

        if (!bookStatus) {
            return res.status(404).json({ message: "在您的书架上未找到此书，或您已读完此书" });
        }
        
        if (bookStatus.total_pages !== null && newCurrentPage > bookStatus.total_pages) {
            return res.status(400).json({ message: `当前页数 (${newCurrentPage}) 不能超过总页数 (${bookStatus.total_pages})。请标记为"已完成"？` });
        }
        if (newCurrentPage < bookStatus.old_current_page) {
            // Allow re-reading or correcting, but maybe flag it or ask for confirmation in a more advanced version
            console.warn(`User ${userId} reported current page ${newCurrentPage} for book ${book_id}, which is less than previous ${bookStatus.old_current_page}`);
        }

        // 更新用户书籍状态
        const updateStatusSql = `
            UPDATE user_book_status 
            SET current_page = ?, 
                last_check_in_date = ?,
                first_check_in_date = COALESCE(first_check_in_date, ?) 
            WHERE id = ? 
        `;
        // COALESCE will set first_check_in_date only if it's currently NULL
        await new Promise((resolve, reject) => {
            db.run(updateStatusSql, [newCurrentPage, today, today, bookStatus.id], function(err) {
                if (err) reject(err); else resolve();
            });
        });

        // 创建阅读记录条目（用于历史记录/详细日志）
        // For MVP, pages_read_this_session can be optional or calculated if start_page was stored
        const actualPagesReadThisSession = pages_read_this_session !== undefined ? parseInt(pages_read_this_session) : (newCurrentPage - bookStatus.old_current_page);

        const insertRecordSql = `
            INSERT INTO reading_records (user_id, book_id, pages_read, pages_read_in_session, check_in_date)
            VALUES (?, ?, ?, ?, ?)
        `;
        await new Promise((resolve, reject) => {
            db.run(insertRecordSql, [userId, book_id, actualPagesReadThisSession > 0 ? actualPagesReadThisSession : 0, actualPagesReadThisSession > 0 ? actualPagesReadThisSession : 0, today], function(err){
                if(err) reject(err); else resolve();
            });
        });

        // 添加宠物经验值
        let petUpdateMessage = '';
        try {
            // 根据实际阅读页数计算经验值
            // 基础经验值：每页1经验值，最少5经验值（鼓励打卡）
            const baseXpPerPage = 1;
            const minimumXp = 5;
            const calculatedXp = Math.max(actualPagesReadThisSession * baseXpPerPage, minimumXp);
            
            const petResult = await addExperienceToPet(userId, calculatedXp); 
            petUpdateMessage = petResult.message + ` (获得 ${calculatedXp} 经验值)`;
        } catch (petError) {
            console.error("Error adding XP to pet during check-in:", petError.message);
            petUpdateMessage = "无法更新宠物经验值";
        }
        
        res.json({ 
            message: `已为《${bookStatus.book_title}》打卡成功。进度已更新。${petUpdateMessage}`,
            updated_current_page: newCurrentPage,
            book_id
        });

    } catch (error) {
        console.error("Error in checkInBook:", error.message, error.stack);
        res.status(500).json({ message: "打卡过程中服务器出错", error: error.message });
    }
};

// Mark a book as finished
exports.finishBook = async (req, res) => {
    // We can use either user_book_status_id or book_id + user_id to identify the entry.
    // Using book_id is perhaps more intuitive from frontend if it doesn't store user_book_status_id directly.
    const { book_id } = req.params; // Assuming book_id from the main 'books' table
    const userId = req.user.userId;
    const finishedDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    // Optional: Frontend could send final_page_read if user wants to confirm/override
    // const { final_page_read } = req.body; 

    try {
        // 1. Find the user_book_status entry for the 'reading' book
        const findUserBookSql = `
            SELECT ubs.id as user_book_status_id, 
                   ubs.current_page, 
                   ubs.first_check_in_date,
                   COUNT(DISTINCT rr.check_in_date) as total_actual_reading_days, -- Count distinct check-in dates
                   b.title as book_title,
                   b.cover_image_url,
                   b.total_pages
            FROM user_book_status ubs
            JOIN books b ON ubs.book_id = b.id
            LEFT JOIN reading_records rr ON ubs.user_id = rr.user_id AND ubs.book_id = rr.book_id 
            WHERE ubs.user_id = ? AND ubs.book_id = ? AND ubs.status = 'reading'
            GROUP BY ubs.id, ubs.current_page, ubs.first_check_in_date, b.title, b.cover_image_url, b.total_pages
        `; // Added GROUP BY for the aggregate function
        const userBook = await new Promise((resolve, reject) => {
            db.get(findUserBookSql, [userId, book_id], (err, row) => err ? reject(err) : resolve(row));
        });

        if (!userBook) {
            return res.status(404).json({ message: "在您的书架上未找到此书，或您已读完此书" });
        }

        const finalCurrentPage = userBook.current_page; // Use the last recorded current page
        // If final_page_read was sent from frontend, you could validate and use it here.
        // For MVP, we assume current_page in user_book_status is accurate enough for "finished" state.
        // If total_pages exists and current_page isn't close, maybe warn? For MVP, proceed.

        // 2. Update user_book_status to 'finished'
        const updateUserBookSql = `
            UPDATE user_book_status 
            SET status = 'finished', 
                finished_at = ?,
                current_page = ? -- Ensure current_page reflects final page read
            WHERE id = ?
        `;
        await new Promise((resolve, reject) => {
            db.run(updateUserBookSql, [finishedDate, finalCurrentPage, userBook.user_book_status_id], function(err) {
                if (err) reject(err); else resolve();
            });
        });

        // 3. Increment user's finished_books_count
        const updateUserCountSql = "UPDATE users SET finished_books_count = finished_books_count + 1 WHERE id = ?";
        await new Promise((resolve, reject) => {
            db.run(updateUserCountSql, [userId], function(err) { if (err) reject(err); else resolve(); });
        });
        const updatedUser = await new Promise((resolve, reject) => { // Get new count
             db.get("SELECT finished_books_count FROM users WHERE id = ?", [userId], (err, row) => err ? reject(err) : resolve(row));
        });
        const finishedBooksCount = updatedUser ? updatedUser.finished_books_count : 0;


        // 4. Calculate reading summary data
        // For "total_reading_days", for MVP, let's use the distinct check-in days calculated in the initial query.
        // A more complex calculation could be date diff between first_check_in_date and finished_at,
        // but distinct check-in days is more accurate for "actual days spent reading".
        const summary = {
            book_title: userBook.book_title,
            cover_image_url: userBook.cover_image_url,
            total_pages: userBook.total_pages,
            final_page_read: finalCurrentPage,
            total_actual_reading_days: userBook.total_actual_reading_days || 1, // Default to 1 if no records found but finishing
            finished_date: finishedDate,
            user_total_finished_books: finishedBooksCount
        };

        // 5. (Optional MVP) Award Pet XP for finishing a book
        let petUpdateMessage = '';
        try {
            // 根据书籍总页数计算完读奖励经验值
            // 基础奖励：50经验值 + 每页0.5经验值
            const baseFinishBonus = 50;
            const xpPerPageBonus = 0.5;
            const totalPages = userBook.total_pages || 0;
            const calculatedXp = Math.floor(baseFinishBonus + (totalPages * xpPerPageBonus));
            
            const petResult = await addExperienceToPet(userId, calculatedXp); 
            petUpdateMessage = petResult.message + ` (完读奖励 ${calculatedXp} 经验值)`;
        } catch (petError) {
            console.error("Error adding XP to pet for finishing book:", petError.message);
            petUpdateMessage = "无法更新宠物经验值";
        }

        res.json({ 
            message: `恭喜您读完《${userBook.book_title}》！ ${petUpdateMessage}`,
            summary: summary 
        });

    } catch (error) {
        console.error("Error in finishBook:", error.message, error.stack);
        res.status(500).json({ message: "Server error while marking book as finished.", error: error.message });
    }
};


// Get user's "finished" books
exports.getFinishedBooks = (req, res) => {
    const userId = req.user.userId;
    const sql = `
        SELECT 
            b.id as book_id, b.title, b.author, b.cover_image_url, b.total_pages,
            ubs.id as user_book_status_id, ubs.current_page as final_page_read, 
            ubs.finished_at,
            -- Calculate actual reading days for finished books
            (SELECT COUNT(DISTINCT rr.check_in_date) 
             FROM reading_records rr 
             WHERE rr.user_id = ubs.user_id AND rr.book_id = ubs.book_id) as total_actual_reading_days
        FROM user_book_status ubs
        JOIN books b ON ubs.book_id = b.id
        WHERE ubs.user_id = ? AND ubs.status = 'finished'
        ORDER BY ubs.finished_at DESC
    `;
    db.all(sql, [userId], (err, rows) => {
        if (err) {
            console.error("DB Error getFinishedBooks:", err.message);
            return res.status(500).json({ message: '获取已完读书籍时出错', error: err.message });
        }
        res.json(rows.map(row => ({...row, total_actual_reading_days: row.total_actual_reading_days || 1 })));
    });
};

// Get user's "hot reading" books (simplified: recently checked-in reading books)
exports.getHotReadingBooks = (req, res) => {
    const userId = req.user.userId;
    const limit = parseInt(req.query.limit) || 3; // Default to top 3-5 hot books

    const sql = `
        SELECT 
            b.id as book_id, b.title, b.author, b.cover_image_url, b.total_pages,
            ubs.id as user_book_status_id, ubs.current_page, ubs.last_check_in_date
        FROM user_book_status ubs
        JOIN books b ON ubs.book_id = b.id
        WHERE ubs.user_id = ? AND ubs.status = 'reading' AND ubs.last_check_in_date IS NOT NULL
        ORDER BY ubs.last_check_in_date DESC 
        LIMIT ? 
    `;
    // Fetches 'reading' books, ordered by the most recent check-in date
    db.all(sql, [userId, limit], (err, rows) => {
        if (err) {
            console.error("DB Error getHotReadingBooks:", err.message);
            return res.status(500).json({ message: 'Error fetching hot reading books', error: err.message });
        }
        res.json(rows);
    });
}; 