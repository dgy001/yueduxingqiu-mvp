const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const authMiddleware = require('../middleware/authMiddleware');

// All stats routes require authentication
router.use(authMiddleware);

// GET /api/stats/today - Get today's statistics for current user
router.get('/today', statsController.getTodayStats);

// GET /api/stats/class - Get class-wide statistics (teacher only)
router.get('/class', statsController.getClassStats);

module.exports = router; 