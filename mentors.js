const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const mentorController = require('../controllers/mentorController');

// GET /api/v1/mentors
router.get('/', auth, mentorController.getAllMentors);

// GET /api/v1/mentors/:mentorId
router.get('/:mentorId', auth, mentorController.getMentor);

module.exports = router;
