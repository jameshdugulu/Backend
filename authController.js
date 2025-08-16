const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');


 //Sign up: create user, hash password, return token containing user data
 
exports.signup = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ status: 400, error: errors.array() });

    const { firstName, lastName, email, password, address, bio, occupation, expertise } = req.body;

    let existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ status: 409, error: 'Email already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const user = new User({
      firstName, lastName, email, password: hashed, address, bio, occupation, expertise
    });
    await user.save();

    const payload = { id: user._id, email: user.email, role: user.role, firstName: user.firstName, lastName: user.lastName };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

    return res.status(201).json({
      status: 201,
      message: 'User created successfully',
      data: { token, message: 'User created successfully', user: user.toJSON() }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, error: 'Server error' });
  }
};

//Sign in: check credentials, return token with user data

exports.signin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ status: 400, error: 'Email and password required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ status: 401, error: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ status: 401, error: 'Invalid credentials' });

    const payload = { id: user._id, email: user.email, role: user.role, firstName: user.firstName, lastName: user.lastName };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

    return res.status(200).json({
      status: 200,
      message: 'User is successfully logged in',
      data: { token, user: user.toJSON() }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 500, error: 'Server error' });
  }
};
