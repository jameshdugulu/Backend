const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const sessionController = require('../controllers/sessionController');

// POST /api/v1/sessions
router.post('/', auth, sessionController.createSession);

// PATCH /api/v1/sessions/:sessionId/accept
router.patch('/:sessionId/accept', auth, sessionController.acceptSession);

// PATCH /api/v1/sessions/:sessionId/reject
router.patch('/:sessionId/reject', auth, sessionController.rejectSession);

// OPTIONAL: GET /api/v1/sessions
router.get('/', auth, sessionController.getSessionsForUser);

// POST review
router.post('/:sessionId/review', auth, sessionController.addReview);

// DELETE review (admin)
router.delete('/:sessionId/review', auth, sessionController.deleteReview);

module.exports = router;
