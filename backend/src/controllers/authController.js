const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../utils/db');
require('dotenv').config();

exports.register = (req, res) => {
    const { username, password, role = 'student' } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ message: '用户名和密码是必需的' });
    }
    
    const hashedPassword = bcrypt.hashSync(password, 10);
    
    const sql = "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)";
    db.run(sql, [username, hashedPassword, role], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed: users.username')) {
                return res.status(409).json({ message: '用户名已存在' });
            }
            console.error("Registration error:", err.message);
            return res.status(500).json({ message: '注册用户时出错', error: err.message });
        }
        res.status(201).json({ message: '用户注册成功', userId: this.lastID });
    });
};

exports.login = (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ message: '用户名和密码是必需的' });
    }
    
    const sql = "SELECT * FROM users WHERE username = ?";
    db.get(sql, [username], (err, user) => {
        if (err) {
            console.error("Login error:", err.message);
            return res.status(500).json({ message: '登录时出错', error: err.message });
        }
        
        if (!user) {
            return res.status(401).json({ message: '用户名或密码错误' });
        }
        
        const isPasswordValid = bcrypt.compareSync(password, user.password_hash);
        if (!isPasswordValid) {
            return res.status(401).json({ message: '用户名或密码错误' });
        }
        
        const token = jwt.sign(
            { userId: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );
        
        res.json({
            message: '登录成功',
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
    });
}; 