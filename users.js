const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const userController = require('../controllers/userController');

// PATCH /api/v1/users/:userId => change user to mentor (admin only)
router.patch('/:userId', auth, userController.changeToMentor);

module.exports = router;
