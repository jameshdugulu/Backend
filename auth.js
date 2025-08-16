const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const authController = require('../controllers/authController');

// POST /api/v1/auth/signup
router.post('/signup', [
  body('firstName').isLength({ min: 1 }).withMessage('firstName required'),
  body('lastName').isLength({ min: 1 }).withMessage('lastName required'),
  body('email').isEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password min 6 chars')
], authController.signup);

// POST /api/v1/auth/signin
router.post('/signin', authController.signin);

module.exports = router;
