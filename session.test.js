require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../server');
const User = require('../models/User');
const Session = require('../models/Session');

// session test


describe('Sessions API', () => {
  let mentor, mentee, admin;
  let mentorToken, menteeToken, adminToken;
  let session;

  beforeAll(async () => {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/testdb';
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    await User.deleteMany({});
    await Session.deleteMany({});

    mentor = await User.create({
      firstName: 'Mentor',
      lastName: 'One',
      email: 'mentor1@example.com',
      password: 'hashedpass',
      role: 'mentor',
    });

    mentee = await User.create({
      firstName: 'Mentee',
      lastName: 'One',
      email: 'mentee1@example.com',
      password: 'hashedpass',
      role: 'user',
    });

    admin = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@example.com',
      password: 'hashedpass',
      role: 'admin',
    });

    mentorToken = jwt.sign(
      { id: mentor._id.toString(), role: mentor.role, email: mentor.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1d' }
    );

    menteeToken = jwt.sign(
      {
        id: mentee._id.toString(),
        role: mentee.role,
        email: mentee.email,
        firstName: mentee.firstName,
        lastName: mentee.lastName,
      },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1d' }
    );

    adminToken = jwt.sign(
      { id: admin._id.toString(), role: admin.role, email: admin.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1d' }
    );
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  describe('POST /api/v1/sessions - createSession', () => {
    it('should create a session successfully', async () => {
      const res = await request(app)
        .post('/api/v1/sessions')
        .set('Authorization', `Bearer ${menteeToken}`)
        .send({
          mentorId: mentor._id.toString(),
          questions: 'Please help with JavaScript',
        })
        .expect(201);

      expect(res.body.status).toBe(201);
      expect(res.body.data).toHaveProperty('sessionId');
      expect(res.body.data.mentorId).toBe(mentor._id.toString());
      expect(res.body.data.menteeId).toBe(mentee._id.toString());
      expect(res.body.data.questions).toBe('Please help with JavaScript');
      expect(res.body.data.status).toBe('pending');

      session = res.body.data;
    });

    it('should return 400 if mentorId or questions missing', async () => {
      const res = await request(app)
        .post('/api/v1/sessions')
        .set('Authorization', `Bearer ${menteeToken}`)
        .send({ questions: 'Missing mentorId' })
        .expect(400);

      expect(res.body.error).toBe('mentorId and questions required');
    });

    it('should return 404 if mentor not found or not a mentor', async () => {

      const fakeMentorId = new mongoose.Types.ObjectId();

      let res = await request(app)
        .post('/api/v1/sessions')
        .set('Authorization', `Bearer ${menteeToken}`)
        .send({ mentorId: fakeMentorId.toString(), questions: 'Some question' })
        .expect(404);

      expect(res.body.error).toBe('Mentor not found');

      const nonMentorUser = await User.create({
        firstName: 'Non',
        lastName: 'Mentor',
        email: 'nonmentor@example.com',
        password: 'hashedpass',
        role: 'user',
      });

      res = await request(app)
        .post('/api/v1/sessions')
        .set('Authorization', `Bearer ${menteeToken}`)
        .send({ mentorId: nonMentorUser._id.toString(), questions: 'Some question' })
        .expect(404);

      expect(res.body.error).toBe('Mentor not found');
    });
  });

  describe('PATCH /api/v1/sessions/:sessionId/accept - acceptSession', () => {
    it('should accept a session if mentor owns it', async () => {
      const res = await request(app)
        .patch(`/api/v1/sessions/${session.sessionId}/accept`)
        .set('Authorization', `Bearer ${mentorToken}`)
        .expect(200);

      expect(res.body.status).toBe(200);
      expect(res.body.data.status).toBe('accepted');
    });

    it('should return 403 if user is not the session mentor', async () => {
      const res = await request(app)
        .patch(`/api/v1/sessions/${session.sessionId}/accept`)
        .set('Authorization', `Bearer ${menteeToken}`)
        .expect(403);

      expect(res.body.error).toBe('Only the mentor can accept this session');
    });

    it('should return 404 if session not found', async () => {
      const fakeSessionId = new mongoose.Types.ObjectId();

      const res = await request(app)
        .patch(`/api/v1/sessions/${fakeSessionId}/accept`)
        .set('Authorization', `Bearer ${mentorToken}`)
        .expect(404);

      expect(res.body.error).toBe('Session not found');
    });
  });

  describe('PATCH /api/v1/sessions/:sessionId/reject - rejectSession', () => {
    it('should reject a session if mentor owns it', async () => {
      const newSessionRes = await request(app)
        .post('/api/v1/sessions')
        .set('Authorization', `Bearer ${menteeToken}`)
        .send({
          mentorId: mentor._id.toString(),
          questions: 'Need help with Node.js',
        })
        .expect(201);

      const newSessionId = newSessionRes.body.data.sessionId;

      const res = await request(app)
        .patch(`/api/v1/sessions/${newSessionId}/reject`)
        .set('Authorization', `Bearer ${mentorToken}`)
        .expect(200);

      expect(res.body.status).toBe(200);
      expect(res.body.data.status).toBe('rejected');
    });

    it('should return 403 if user is not the session mentor', async () => {
      const res = await request(app)
        .patch(`/api/v1/sessions/${session.sessionId}/reject`)
        .set('Authorization', `Bearer ${menteeToken}`)
        .expect(403);

      expect(res.body.error).toBe('Only the mentor can reject this session');
    });

    it('should return 404 if session not found', async () => {
      const fakeSessionId = new mongoose.Types.ObjectId();

      const res = await request(app)
        .patch(`/api/v1/sessions/${fakeSessionId}/reject`)
        .set('Authorization', `Bearer ${mentorToken}`)
        .expect(404);

      expect(res.body.error).toBe('Session not found');
    });
  });

  describe('GET /api/v1/sessions - getSessionsForUser', () => {
    it('should list sessions for mentor', async () => {
      const res = await request(app)
        .get('/api/v1/sessions')
        .set('Authorization', `Bearer ${mentorToken}`)
        .expect(200);

      expect(res.body.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      for (const s of res.body.data) {
        expect(s.mentorId._id.toString()).toBe(mentor._id.toString());
      }
    });

    it('should list sessions for mentee', async () => {
      const res = await request(app)
        .get('/api/v1/sessions')
        .set('Authorization', `Bearer ${menteeToken}`)
        .expect(200);

      expect(res.body.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      for (const s of res.body.data) {
        expect(s.menteeId._id.toString()).toBe(mentee._id.toString());
      }
    });
  });

  describe('POST /api/v1/sessions/:sessionId/review - addReview', () => {
    it('should add review if valid score and mentee owns session', async () => {
      const res = await request(app)
        .post(`/api/v1/sessions/${session.sessionId}/review`)
        .set('Authorization', `Bearer ${menteeToken}`)
        .send({ score: 5, remark: 'Great mentor!' })
        .expect(201);

      expect(res.body.status).toBe(201);

  
      expect(res.body.data.review).toMatchObject({
        score: 5,
        remark: 'Great mentor!',
      });
    });

    it('should return 400 for invalid score', async () => {
      const res = await request(app)
        .post(`/api/v1/sessions/${session.sessionId}/review`)
        .set('Authorization', `Bearer ${menteeToken}`)
        .send({ score: 6 }) // invalid score
        .expect(400);

      expect(res.body.error).toBe('Score 1-5 required');
    });

    it('should return 403 if not mentee', async () => {
      const res = await request(app)
        .post(`/api/v1/sessions/${session.sessionId}/review`)
        .set('Authorization', `Bearer ${mentorToken}`)
        .send({ score: 5 })
        .expect(403);

      expect(res.body.error).toBe('Only the mentee can review this session');
    });

    it('should return 404 if session not found', async () => {
      const fakeSessionId = new mongoose.Types.ObjectId();

      const res = await request(app)
        .post(`/api/v1/sessions/${fakeSessionId}/review`)
        .set('Authorization', `Bearer ${menteeToken}`)
        .send({ score: 5 })
        .expect(404);

      expect(res.body.error).toBe('Session not found');
    });
  });

  describe('DELETE /api/v1/sessions/:sessionId/review - deleteReview', () => {
    it('should allow admin to delete review', async () => {
      let sessionDoc = await Session.findById(session.sessionId);
      if (!sessionDoc.review) {
        sessionDoc.review = { score: 4, remark: 'Good' };
        await sessionDoc.save();
      }

      const res = await request(app)
        .delete(`/api/v1/sessions/${session.sessionId}/review`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.status).toBe(200);
      expect(res.body.data.message).toBe('Review successfully deleted');
    });

    it('should return 403 if not admin', async () => {
      const res = await request(app)
        .delete(`/api/v1/sessions/${session.sessionId}/review`)
        .set('Authorization', `Bearer ${menteeToken}`)
        .expect(403);

      expect(res.body.error).toBe('Admin required');
    });

    it('should return 404 if session not found', async () => {
      const fakeSessionId = new mongoose.Types.ObjectId();

      const res = await request(app)
        .delete(`/api/v1/sessions/${fakeSessionId}/review`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(res.body.error).toBe('Session not found');
    });
  });
});
