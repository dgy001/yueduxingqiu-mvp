const express = require('express');
const router = express.Router();
const userBookController = require('../controllers/userBookController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require authentication
router.use(authMiddleware);

// POST /api/user-books/add-from-isbn - Add a book to user's shelf by ISBN
router.post('/add-from-isbn', userBookController.addBookToShelfFromIsbn);

// GET /api/user-books/reading - Get user's currently reading books
router.get('/reading', userBookController.getReadingBooks);

// Get user's hot/recently read books from their reading shelf
router.get('/reading/hot', userBookController.getHotReadingBooks);

// POST /api/user-books/:book_id/check-in - Check in reading progress for a book
router.post('/:book_id/check-in', userBookController.checkInBook);

// Mark a book as finished by the user
router.post('/book/:book_id/finish', userBookController.finishBook);

// Get all books marked as 'finished' by the user
router.get('/finished', userBookController.getFinishedBooks);

module.exports = router; 