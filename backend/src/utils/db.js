const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') }); // Adjust path for .env

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/reading_app.db');
const dbDir = path.dirname(dbPath);

// Ensure data directory exists
const fs = require('fs');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Error opening database " + err.message);
    } else {
        console.log("Connected to SQLite database.");
        db.serialize(() => {
            // USERS Table (add finished_books_count)
            db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT DEFAULT 'student', 
                class_id INTEGER,
                finished_books_count INTEGER DEFAULT 0, -- NEW
                avatar_url TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (class_id) REFERENCES classes (id) ON DELETE SET NULL 
            )`);

            // BOOKS Table (add total_pages, ensure other fields from ISBN are present)
            db.run(`CREATE TABLE IF NOT EXISTS books (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                isbn TEXT UNIQUE NOT NULL,
                title TEXT NOT NULL,
                author TEXT,
                publisher TEXT,
                publication_date TEXT,
                cover_image_url TEXT,
                description TEXT,
                price INTEGER, 
                total_pages INTEGER,          -- NEW ( crucial for progress )
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_fetched_from_api_at DATETIME
            )`);
            
            // USER_BOOK_STATUS Table (NEW - Core of this MVP)
            db.run(`CREATE TABLE IF NOT EXISTS user_book_status (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                book_id INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'reading', -- 'reading', 'finished'
                current_page INTEGER DEFAULT 0,
                last_check_in_date DATE,          -- Date of the last check-in
                first_check_in_date DATE,         -- Date of the first check-in for this book by user
                added_to_shelf_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                finished_at DATETIME,
                -- For future V1.1 features, not strictly MVP but good to have schema ready:
                -- consecutive_check_in_days INTEGER DEFAULT 0, 
                -- total_check_in_days INTEGER DEFAULT 0,
                UNIQUE (user_id, book_id),
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
                FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE
            )`);

            // READING_RECORDS Table (can remain simple for now, or add start/end pages later)
            // For this MVP, we update current_page in user_book_status,
            // but reading_records still log each "session".
            db.run(`CREATE TABLE IF NOT EXISTS reading_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                book_id INTEGER NOT NULL, 
                pages_read INTEGER,                   -- 兼容旧代码中的 pages_read 字段
                pages_read_in_session INTEGER,       -- Pages read in this specific session/check-in
                date_recorded DATE DEFAULT (date('now')), -- 兼容旧代码中的 date_recorded 字段
                check_in_date DATE DEFAULT (date('now')), -- Renamed from date_recorded for clarity
                                                          -- and consistency with user_book_status
                notes TEXT,                       -- Optional notes for the session
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
                FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE 
            )`);

            // 添加缺失的字段（如果表已存在但缺少字段）
            db.run(`ALTER TABLE reading_records ADD COLUMN pages_read INTEGER`, (err) => {
                if (err && !err.message.includes('duplicate column name')) {
                    console.log('pages_read column already exists or other error:', err.message);
                }
            });

            db.run(`ALTER TABLE reading_records ADD COLUMN date_recorded DATE DEFAULT (date('now'))`, (err) => {
                if (err && !err.message.includes('duplicate column name')) {
                    console.log('date_recorded column already exists or other error:', err.message);
                }
            });

            db.run(`ALTER TABLE users ADD COLUMN avatar_url TEXT`, (err) => {
                if (err && !err.message.includes('duplicate column name')) {
                    console.log('avatar_url column already exists or other error:', err.message);
                }
            });

            // PETS Table
            db.run(`CREATE TABLE IF NOT EXISTS pets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER UNIQUE NOT NULL, -- Each user has one pet
                name TEXT NOT NULL,
                type TEXT NOT NULL, -- e.g., "Dragon", "SpiritFox", "BookwormBuddy"
                level INTEGER DEFAULT 1,
                experience_points INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- We'll update this on XP gain
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )`);

            // CLASSES Table
            db.run(`CREATE TABLE IF NOT EXISTS classes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                teacher_id INTEGER NOT NULL, -- The user_id of the teacher who owns this class
                invite_code TEXT UNIQUE NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (teacher_id) REFERENCES users (id) ON DELETE CASCADE
            )`);

            console.log("All tables checked/created with V1.1 MVP schema.");
        });
    }
});

// Function to explicitly initialize DB (e.g., via npm script)
const initDb = () => {
    // The connection itself already creates tables if not exist
    console.log("Database initialization logic ran (tables created on connect if not exist).");
    db.close();
};

if (process.argv[2] === 'init') {
    initDb();
}

module.exports = db; 