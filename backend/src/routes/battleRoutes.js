const express = require('express');
const router = express.Router();
const battleController = require('../controllers/battleController');
const authMiddleware = require('../middleware/authMiddleware');

// 获取匹配状态（公开接口）
router.get('/matchmaking-status', battleController.getMatchmakingStatus);

// 需要登录的接口
router.use(authMiddleware);

// 获取战斗历史
router.get('/history', battleController.getBattleHistory);

module.exports = router;
