const express = require('express');
const router = express.Router();
const classController = require('../controllers/classController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware); // All class routes require login

// Teacher routes
router.post('/', classController.createClass); // Create a new class
router.get('/managed', classController.getMyManagedClasses); // Get classes managed by teacher
router.get('/:classId/students', classController.getStudentsInClass); // Get students in a specific class managed by teacher

// Student routes
router.post('/join', classController.joinClass); // Join a class with invite code
router.get('/my', classController.getMyClassDetails); // Get student's current class details
router.post('/leave', classController.leaveClass); // Student leaves their current class


module.exports = router; 