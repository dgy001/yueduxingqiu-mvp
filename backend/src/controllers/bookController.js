const db = require('../utils/db');
const { fetchBookInfoByIsbn } = require('../services/isbnService');

// Step 1: Lookup ISBN (modified to not auto-store unless explicitly told by another function)
exports.lookupByIsbn = async (req, res) => {
    const { isbn } = req.params;
    
    if (!isbn) return res.status(400).json({ message: "ISBN参数是必需的" });
    
    try {
        // First check if book exists in local DB
        const localBook = await new Promise((resolve, reject) => {
            db.get("SELECT * FROM books WHERE isbn = ?", [isbn], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
        
        if (localBook) {
            return res.json(localBook);
        }
        
        // If not in local DB, fetch from API
        const apiBookData = await fetchBookInfoByIsbn(isbn);
        if (!apiBookData) {
            return res.status(404).json({ message: `未找到ISBN ${isbn} 对应的书籍信息` });
        }
        
        // Return API data without storing (user can choose to add to shelf later)
        res.json({
            isbn: isbn,
            title: apiBookData.bookName,
            author: apiBookData.author,
            publisher: apiBookData.press,
            publication_date: apiBookData.pressDate,
            cover_image_url: (apiBookData.pictures && Array.isArray(JSON.parse(apiBookData.pictures)) && JSON.parse(apiBookData.pictures).length > 0)
                            ? JSON.parse(apiBookData.pictures)[0] : null,
            description: apiBookData.description,
            price: apiBookData.price,
            total_pages: apiBookData.totalPages,
            source: 'api'
        });
        
    } catch (error) {
        console.error("Error in lookupByIsbn:", error.message, error.stack);
        res.status(500).json({ message: "ISBN查找过程中服务器出错", error: error.message });
    }
};

// getAllBooks - this now lists books from our local DB with reading stats
exports.getAllBooks = (req, res) => {
    const sql = `
        SELECT 
            b.*,
            COUNT(DISTINCT ubs.user_id) as reading_count,
            GROUP_CONCAT(DISTINCT u.username) as readers
        FROM books b
        LEFT JOIN user_book_status ubs ON b.id = ubs.book_id 
        LEFT JOIN users u ON ubs.user_id = u.id
        GROUP BY b.id
        ORDER BY b.title
    `;
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error("DB Error getAllBooks:", err.message);
            return res.status(500).json({ message: '从本地数据库获取书籍时出错', error: err.message });
        }
        
        // 处理结果，将读者字符串转换为数组
        const processedRows = rows.map(row => ({
            ...row,
            reading_count: row.reading_count || 0,
            readers: row.readers ? row.readers.split(',') : []
        }));
        
        res.json(processedRows);
    });
};

// getBookById - for local DB book ID
exports.getBookById = (req, res) => {
    const { id } = req.params;
    const sql = "SELECT * FROM books WHERE id = ?";
    db.get(sql, [id], (err, row) => {
        if (err) {
            console.error("DB Error getBookById:", err.message);
            return res.status(500).json({ message: '获取书籍详情时出错' });
        }
        if (!row) return res.status(404).json({ message: '在本地数据库中未找到该书籍' });
        res.json(row);
    });
}; 