const express = require('express');
const router = express.Router();
const bookController = require('../controllers/bookController');
const authMiddleware = require('../middleware/authMiddleware');

// ISBN lookup (public route - no auth required)
router.get('/lookup/:isbn', bookController.lookupByIsbn);

// All other book routes require authentication
router.use(authMiddleware);

// Existing routes that now operate on the local DB
router.get('/', bookController.getAllBooks); // Lists books stored in our system
router.get('/id/:id', bookController.getBookById); // Gets by our internal DB ID

module.exports = router; 