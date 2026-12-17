const db = require('../utils/db');
const { addExperienceToPet, XP_PER_RECORD } = require('./petController'); // Import XP gain logic

exports.createRecord = async (req, res) => {
    const { book_id, pages_read } = req.body;
    const userId = req.user.userId;
    
    if (!book_id) {
        return res.status(400).json({ message: '书籍ID是必需的' });
    }
    
    try {
        // Check if book exists
        const bookExists = await new Promise((resolve, reject) => {
            db.get("SELECT id, title FROM books WHERE id = ?", [book_id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
        
        if (!bookExists) {
            return res.status(404).json({ message: `未找到ID为 ${book_id} 的书籍` });
        }
        
        const sql = "INSERT INTO reading_records (user_id, book_id, pages_read) VALUES (?, ?, ?)";
        const recordId = await new Promise((resolve, reject) => {
            db.run(sql, [userId, book_id, pages_read || 1], function(err) {
                if (err) {
                    console.error("DB Error creating record:", err.message);
                    return res.status(500).json({ message: '创建阅读记录时出错', error: err.message });
                }
                resolve(this.lastID);
            });
        });
        
        // Add Pet XP
        let petUpdateMessage = '';
        try {
            const petResult = await addExperienceToPet(userId, XP_PER_RECORD); 
            petUpdateMessage = petResult.message;
        } catch (petError) {
            console.error("Error adding XP to pet:", petError.message);
            petUpdateMessage = "无法更新宠物经验值";
        }
        
        res.status(201).json({
            message: `成功为书籍《${bookExists.title}》创建阅读记录！${petUpdateMessage}`,
            recordId,
            book_id,
            pages_read: pages_read || 1
        });
        
    } catch (error) {
        console.error("Error in createRecord:", error.message, error.stack);
        return res.status(500).json({ message: '创建记录时服务器出错', error: error.message });
    }
};

exports.getRecords = (req, res) => {
    const userId = req.user.userId;
    
    const sql = `
        SELECT 
            rr.id, 
            rr.pages_read, 
            rr.date_recorded,
            b.title as book_title,
            b.author,
            b.cover_image_url
        FROM reading_records rr
        JOIN books b ON rr.book_id = b.id
        WHERE rr.user_id = ?
        ORDER BY rr.date_recorded DESC, rr.id DESC
    `;
    
    db.all(sql, [userId], (err, rows) => {
        if (err) {
            console.error("DB Error getRecords:", err.message);
            return res.status(500).json({ message: '获取阅读记录时出错', error: err.message });
        }
        res.json(rows);
    });
}; 