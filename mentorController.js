const User = require('../models/User');


/**
 * GET /mentors => list all users with role mentor
 */
exports.getAllMentors = async (req, res) => {
  try {
    const mentors = await User.find({ role: 'mentor' }).select('-password');
    return res.status(200).json({ status: 200, data: mentors });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};

/**
 * GET /mentors/:mentorId => get a specific mentor
 */
exports.getMentor = async (req, res) => {
  try {
    const mentor = await User.findById(req.params.mentorId).select('-password');
    if (!mentor || mentor.role !== 'mentor') {
      return res.status(404).json({ status: 404, error: 'Mentor not found' });
    }
    return res.status(200).json({ status: 200, data: mentor });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};
