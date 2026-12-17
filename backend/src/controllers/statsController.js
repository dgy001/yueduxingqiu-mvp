const db = require('../utils/db');

exports.getClassStats = (req, res) => {
    // For MVP, class stats are global stats. Later, this would be scoped by class_id.
    // Ensure only teachers can access this (via middleware later, or check in controller)
    if (req.user.role !== 'teacher') {
        return res.status(403).json({ message: '访问被拒绝。需要教师权限' });
    }

    const stats = {};
    let completedQueries = 0;
    const totalQueries = 3; // Number of stats queries

    const checkDone = () => {
        completedQueries++;
        if (completedQueries === totalQueries) {
            res.json(stats);
        }
    };

    // 1. Total unique books read
    db.get("SELECT COUNT(DISTINCT id) as totalUniqueBooks FROM books", (err, row) => {
        if (err) console.error("Error getting totalUniqueBooks:", err);
        stats.totalUniqueBooks = row ? row.totalUniqueBooks : 0;
        checkDone();
    });

    // 2. Total reading records (sum of all reading sessions)
    db.get("SELECT COUNT(id) as totalReadingSessions FROM reading_records", (err, row) => {
        if (err) console.error("Error getting totalReadingSessions:", err);
        stats.totalReadingSessions = row ? row.totalReadingSessions : 0;
        checkDone();
    });

    // 3. Total pages read (sum of all pages_read, ignoring NULLs)
    db.get("SELECT COALESCE(SUM(pages_read), 0) as totalPagesRead FROM reading_records WHERE pages_read IS NOT NULL", (err, row) => {
        if (err) console.error("Error getting totalPagesRead:", err);
        stats.totalPagesRead = row ? row.totalPagesRead : 0;
        checkDone();
    });
};

exports.getTodayStats = (req, res) => {
    const userId = req.user.userId;
    const today = new Date().toISOString().split('T')[0]; // Get today's date in YYYY-MM-DD format
    
    const stats = {};
    let completedQueries = 0;
    const totalQueries = 3; // Number of stats queries

    const checkDone = () => {
        completedQueries++;
        if (completedQueries === totalQueries) {
            res.json(stats);
        }
    };

    // 1. Today's check-in count for this user
    db.get("SELECT COUNT(*) as todayCheckins FROM reading_records WHERE user_id = ? AND check_in_date = ?", 
        [userId, today], (err, row) => {
        if (err) console.error("Error getting todayCheckins:", err);
        stats.todayCheckins = row ? row.todayCheckins : 0;
        checkDone();
    });

    // 2. Today's total pages read by this user
    db.get("SELECT COALESCE(SUM(pages_read), 0) as todayPagesRead FROM reading_records WHERE user_id = ? AND check_in_date = ? AND pages_read IS NOT NULL", 
        [userId, today], (err, row) => {
        if (err) console.error("Error getting todayPagesRead:", err);
        stats.todayPagesRead = row ? row.todayPagesRead : 0;
        checkDone();
    });

    // 3. Total check-ins for this user (all time)
    db.get("SELECT COUNT(*) as totalCheckins FROM reading_records WHERE user_id = ?", 
        [userId], (err, row) => {
        if (err) console.error("Error getting totalCheckins:", err);
        stats.totalCheckins = row ? row.totalCheckins : 0;
        checkDone();
    });
}; 