const Session = require('../models/Session');
const User = require('../models/User');


 //POST /sessions - create session request
exports.createSession = async (req, res) => {
  try {
    const { mentorId, questions } = req.body;
    if (!mentorId || !questions) return res.status(400).json({ status: 400, error: 'mentorId and questions required' });

    const mentor = await User.findById(mentorId);
    if (!mentor || mentor.role !== 'mentor') return res.status(404).json({ status: 404, error: 'Mentor not found' });

    const mentee = req.user;

    const session = new Session({
      mentorId: mentor._id,
      menteeId: mentee._id,
      menteeEmail: mentee.email,
      questions,
      status: 'pending'
    });

    await session.save();

    return res.status(201).json({
      status: 201,
      data: {
        sessionId: session._id,
        mentorId: session.mentorId,
        menteeId: session.menteeId,
        questions: session.questions,
        menteeEmail: session.menteeEmail,
        status: session.status
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};

 //PATCH /sessions/:sessionId/accept - mentor accepts a session
 
exports.acceptSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ status: 404, error: 'Session not found' });

    if (session.mentorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ status: 403, error: 'Only the mentor can accept this session' });
    }

    session.status = 'accepted';
    await session.save();

    return res.status(200).json({ status: 200, data: session });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};


 //PATCH /sessions/:sessionId/reject - mentor rejects a session

exports.rejectSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ status: 404, error: 'Session not found' });

    if (session.mentorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ status: 403, error: 'Only the mentor can reject this session' });
    }

    session.status = 'rejected';
    await session.save();

    return res.status(200).json({ status: 200, data: session });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};

/*
 GET /sessions - list sessions for current user:
 - if user.role === 'mentor' => sessions where mentorId == user._id
 - else => sessions where menteeId == user._id
 */
exports.getSessionsForUser = async (req, res) => {
  try {
    const user = req.user;
    let sessions;
    if (user.role === 'mentor') {
      sessions = await Session.find({ mentorId: user._id }).populate('mentorId menteeId', '-password');
    } else {
      sessions = await Session.find({ menteeId: user._id }).populate('mentorId menteeId', '-password');
    }
    return res.status(200).json({ status: 200, data: sessions });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};

/**
 * POST /sessions/:sessionId/review - add review (mentee)
 */
exports.addReview = async (req, res) => {
  try {
    const { score, remark } = req.body;
    if (!score || score < 1 || score > 5) return res.status(400).json({ status: 400, error: 'Score 1-5 required' });

    const session = await Session.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ status: 404, error: 'Session not found' });

    if (session.menteeId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ status: 403, error: 'Only the mentee can review this session' });
    }

    session.review = {
      score,
      remark,
      menteeFullName: `${req.user.firstName} ${req.user.lastName}`
    };

    await session.save();

    return res.status(201).json({ status: 201, data: session });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};

/**
 * DELETE /sessions/:sessionId/review - admin deletes a review
 */
exports.deleteReview = async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ status: 403, error: 'Admin required' });

    const session = await Session.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ status: 404, error: 'Session not found' });

    session.review = undefined;
    await session.save();

    return res.status(200).json({ status: 200, data: { message: 'Review successfully deleted' }});
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};
