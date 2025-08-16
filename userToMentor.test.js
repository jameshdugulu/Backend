require('dotenv').config();

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../server');
const User = require('../models/User');

describe('Users API - PATCH /api/v1/users/:userId - changeToMentor', () => {
  let admin, normalUser, targetUser;
  let adminToken, userToken;

  beforeAll(async () => {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/testdb';
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });

    await User.deleteMany({});

    admin = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@example.com',
      password: 'hashedpass',
      role: 'admin',
    });

    normalUser = await User.create({
      firstName: 'Normal',
      lastName: 'User',
      email: 'user@example.com',
      password: 'hashedpass',
      role: 'user',
    });

    targetUser = await User.create({
      firstName: 'Target',
      lastName: 'User',
      email: 'target@example.com',
      password: 'hashedpass',
      role: 'user',
    });

    adminToken = jwt.sign(
      { id: admin._id.toString(), role: admin.role, email: admin.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1d' }
    );

    userToken = jwt.sign(
      { id: normalUser._id.toString(), role: normalUser.role, email: normalUser.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1d' }
    );
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  it('should allow admin to change a user role to mentor', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${targetUser._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.status).toBe(200);
    expect(res.body.data.message).toBe('User account changed to mentor');
    expect(res.body.data.user.role).toBe('mentor');
  });

  it('should return 403 if requester is not admin', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${targetUser._id.toString()}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    expect(res.body.status).toBe(403);
    expect(res.body.error).toBe('Admin role required');
  });

  it('should return 404 if user to change is not found', async () => {
    const fakeUserId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .patch(`/api/v1/users/${fakeUserId.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    expect(res.body.status).toBe(404);
    expect(res.body.error).toBe('User not found');
  });


});
