const db = require('../utils/db');

// Get Reading Stars (by total pages read)
exports.getReadingStarsByPages = (req, res) => {
    // TODO: Add class_id filter later based on req.user.class_id or query param
    const limit = parseInt(req.query.limit) || 10; // Default to top 10

    const sql = `
        SELECT 
            u.id,
            u.username,
            u.avatar_url,
            COALESCE(SUM(rr.pages_read), 0) as total_pages_read
        FROM users u
        LEFT JOIN reading_records rr ON u.id = rr.user_id
        WHERE u.role = 'student'
        GROUP BY u.id, u.username, u.avatar_url
        HAVING total_pages_read > 0
        ORDER BY total_pages_read DESC
        LIMIT ?
    `;

    console.log('Executing getReadingStarsByPages query with limit:', limit);
    db.all(sql, [limit], (err, rows) => {
        if (err) {
            console.error("DB Error getReadingStarsByPages:", err.message);
            return res.status(500).json({ message: '获取阅读页数排行榜时出错', error: err.message });
        }
        console.log('getReadingStarsByPages result:', rows);
        res.json(rows);
    });
};

// Get Most Voracious Readers (by unique books read)
exports.getVoraciousReadersByBooks = (req, res) => {
    // TODO: Add class_id filter later
    const limit = parseInt(req.query.limit) || 10;

    const sql = `
        SELECT 
            u.id,
            u.username,
            u.avatar_url,
            COUNT(DISTINCT rr.book_id) as total_unique_books_read
        FROM users u
        LEFT JOIN reading_records rr ON u.id = rr.user_id
        WHERE u.role = 'student'
        GROUP BY u.id, u.username, u.avatar_url
        HAVING total_unique_books_read > 0
        ORDER BY total_unique_books_read DESC
        LIMIT ?
    `;

    console.log('Executing getVoraciousReadersByBooks query with limit:', limit);
    db.all(sql, [limit], (err, rows) => {
        if (err) {
            console.error("DB Error getVoraciousReadersByBooks:", err.message);
            return res.status(500).json({ message: '获取博览群书排行榜时出错', error: err.message });
        }
        console.log('getVoraciousReadersByBooks result:', rows);
        res.json(rows);
    });
};

// Get Hot Books (by number of times read) - from previous books controller, can be moved/reused here
exports.getHotBooks = (req, res) => {
    // TODO: Add class_id filter later
    const limit = parseInt(req.query.limit) || 10;

    const sql = `
        SELECT 
            b.id,
            b.title,
            b.author,
            b.cover_image_url,
            COUNT(rr.id) as times_read
        FROM books b
        LEFT JOIN reading_records rr ON b.id = rr.book_id
        GROUP BY b.id, b.title, b.author, b.cover_image_url
        HAVING times_read > 0
        ORDER BY times_read DESC
        LIMIT ?
    `;
    
    console.log('Executing getHotBooks query with limit:', limit);
    db.all(sql, [limit], (err, rows) => {
        if (err) {
            console.error("DB Error getHotBooks:", err.message);
            return res.status(500).json({ message: '获取热门书籍排行榜时出错', error: err.message });
        }
        console.log('getHotBooks result:', rows);
        res.json(rows);
    });
};

// Get user's overall statistics and rankings
exports.getMyOverallStatsAndRanks = async (req, res) => {
    const userId = req.user.userId;
    const responseData = {
        total_pages_read_overall: 0,
        rank_pages: null, // null if not ranked or 0 if no data
        total_unique_books_read_overall: 0,
        rank_books: null,
        total_reading_days_overall: 0,
        rank_days: null
    };

    try {
        // 1. Get total pages read by this user AND their rank
        const pagesQuery = `
            WITH UserPageRanks AS (
                SELECT 
                    user_id, 
                    SUM(pages_read) as total_pages,
                    RANK() OVER (ORDER BY SUM(pages_read) DESC) as actual_rank
                FROM reading_records
                WHERE pages_read IS NOT NULL AND pages_read > 0 
                GROUP BY user_id
            )
            SELECT total_pages, actual_rank FROM UserPageRanks WHERE user_id = ?;
        `;
        
        const userPages = await new Promise((resolve, reject) => {
            db.get(pagesQuery, [userId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
        
        if (userPages) {
            responseData.total_pages_read_overall = userPages.total_pages;
            responseData.rank_pages = userPages.actual_rank;
        }

        // 2. Get total unique books read by this user AND their rank
        const booksQuery = `
            WITH UserBookRanks AS (
                SELECT 
                    user_id, 
                    COUNT(DISTINCT book_id) as total_books,
                    RANK() OVER (ORDER BY COUNT(DISTINCT book_id) DESC) as actual_rank
                FROM reading_records 
                GROUP BY user_id
            )
            SELECT total_books, actual_rank FROM UserBookRanks WHERE user_id = ?;
        `;
        
        const userBooks = await new Promise((resolve, reject) => {
            db.get(booksQuery, [userId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
        
        if (userBooks) {
            responseData.total_unique_books_read_overall = userBooks.total_books;
            responseData.rank_books = userBooks.actual_rank;
        }

        // 3. Get total reading days by this user AND their rank
        const daysQuery = `
            WITH UserDayRanks AS (
                SELECT 
                    user_id, 
                    COUNT(DISTINCT DATE(check_in_date)) as total_days,
                    RANK() OVER (ORDER BY COUNT(DISTINCT DATE(check_in_date)) DESC) as actual_rank
                FROM reading_records 
                WHERE check_in_date IS NOT NULL
                GROUP BY user_id
            )
            SELECT total_days, actual_rank FROM UserDayRanks WHERE user_id = ?;
        `;
        
        const userDays = await new Promise((resolve, reject) => {
            db.get(daysQuery, [userId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
        
        if (userDays) {
            responseData.total_reading_days_overall = userDays.total_days;
            responseData.rank_days = userDays.actual_rank;
        }
        
        console.log('getMyOverallStatsAndRanks result for user', userId, ':', responseData);
        res.json(responseData);

    } catch (error) {
        console.error("Error in getMyOverallStatsAndRanks:", error.message, error.stack);
        res.status(500).json({ message: "获取用户统计和排名失败", error: error.message });
    }
}; 