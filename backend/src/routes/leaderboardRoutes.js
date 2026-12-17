const express = require('express');
const router = express.Router();
const leaderboardController = require('../controllers/leaderboardController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware); // All leaderboard routes require login

router.get('/stars/pages', leaderboardController.getReadingStarsByPages);
router.get('/readers/books', leaderboardController.getVoraciousReadersByBooks);
router.get('/books/hot', leaderboardController.getHotBooks);

// New route for user's own stats and rankings
router.get('/my-stats-and-ranks', leaderboardController.getMyOverallStatsAndRanks);

module.exports = router; 