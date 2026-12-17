const express = require('express');
const router = express.Router();
const petController = require('../controllers/petController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware); // All pet routes require login

router.get('/my', petController.getPet);
router.post('/initialize', petController.initializePet);

module.exports = router; 