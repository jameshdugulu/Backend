const User = require('../models/User');
require('dotenv').config();


//PATCH /users/:userId => change a user to mentor (admin only)
 
exports.changeToMentor = async (req, res) => {
  try {
    const userId = req.params.userId;
    const requester = req.user;

    if (requester.role !== 'admin') {
      return res.status(403).json({ status: 403, error: 'Admin role required' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ status: 404, error: 'User not found' });

    user.role = 'mentor';
    await user.save();

    return res.status(200).json({ status: 200, data: { message: 'User account changed to mentor', user: user.toJSON() } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};

