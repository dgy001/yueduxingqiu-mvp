require('dotenv').config();
// One per-process fallback shared by HTTP and Socket.IO. No shared demo secret.
if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');
}
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const db = require('./utils/db'); // Ensures DB is initialized on start

const authRoutes = require('./routes/authRoutes');
const recordRoutes = require('./routes/recordRoutes');
const bookRoutes = require('./routes/bookRoutes');
const statsRoutes = require('./routes/statsRoutes');
const petRoutes = require('./routes/petRoutes');
const classRoutes = require('./routes/classRoutes');
const leaderboardRoutes = require('./routes/leaderboardRoutes');
const userBookRoutes = require('./routes/userBookRoutes');
const battleRoutes = require('./routes/battleRoutes');

const initializeBattleSocket = require('./sockets/battleSocket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // 生产环境应该设置具体的前端URL
        methods: ["GET", "POST"]
    }
});

app.use(cors()); // Allow all origins for MVP
app.use(express.json()); // Middleware to parse JSON bodies

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/pets', petRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/leaderboards', leaderboardRoutes);
app.use('/api/user-books', userBookRoutes);
app.use('/api/battles', battleRoutes);

app.get('/', (req, res) => {
    res.send('Yue Du Xing Qiu MVP Backend is running!');
});

// 初始化Socket.IO
initializeBattleSocket(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, process.env.HOST || '127.0.0.1', () => {
    console.log(`Server running on port ${PORT}`);
});
