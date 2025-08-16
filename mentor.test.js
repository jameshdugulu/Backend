const request = require('supertest');
const mongoose = require('mongoose');

// Mock the auth middleware before requiring the app
jest.mock('../middleware/auth', () => (req, res, next) => {
  req.user = { id: 'fakeid', role: 'admin' };
  next();
});

const app = require('../server'); 
const User = require('../models/User'); 

describe('Mentor /api/v1/mentors', () => {
  let token;
  let mentorId;

  beforeAll(async () => {
    // Connect to test DB
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1/mentors_test';
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });

    // Create a mentor and a normal user
    const mentor = await User.create({
      firstName: 'John',
      lastName: 'Doe',
      email: 'mentor@example.com',
      password: 'hashedpassword',
      role: 'mentor',
    });
    mentorId = mentor._id;

    await User.create({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'user@example.com',
      password: 'hashedpassword',
      role: 'user',
    });

    // Create a token (any string will work now since auth is mocked)
    const jwt = require('jsonwebtoken');
    token = jwt.sign({ id: 'fakeid', role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1d' });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterAll(async () => {
    console.error.mockRestore();
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  // getAllMentors tests 
  it('should return all mentors with status 200', async () => {
    const res = await request(app)
      .get('/api/v1/mentors')
      .set('Authorization', `Bearer ${token}`)
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0]).toHaveProperty('firstName', 'John');
    expect(res.body.data[0]).not.toHaveProperty('password');
  });

    //getall user error 

  it('should handle server errors in getAllMentors gracefully', async () => {
    jest.spyOn(User, 'find').mockImplementationOnce(() => {
      throw new Error('Database error');
    });

    const res = await request(app)
      .get('/api/v1/mentors')
      .set('Authorization', `Bearer ${token}`)
      .expect(500);

    expect(res.body).toHaveProperty('status', 500);
    expect(res.body).toHaveProperty('error', 'Server error');
  });

  //getMentor tests 
  it('should return a single mentor with status 200', async () => {
    const res = await request(app)
      .get(`/api/v1/mentors/${mentorId}`) 
      .set('Authorization', `Bearer ${token}`)
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.status).toBe(200);
    expect(res.body.data).toHaveProperty('_id', mentorId.toString());
    expect(res.body.data).toHaveProperty('firstName', 'John');
    expect(res.body.data).not.toHaveProperty('password');
  });

  it('should return 404 if mentor not found', async () => {
    const nonExistentId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .get(`/api/v1/mentors/${nonExistentId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);

    expect(res.body).toHaveProperty('status', 404);
    expect(res.body).toHaveProperty('error', 'Mentor not found');
  });

  it('should handle server errors in getMentor gracefully', async () => {
    jest.spyOn(User, 'findById').mockImplementationOnce(() => {
      throw new Error('Database error');
    });

    const res = await request(app)
      .get(`/api/v1/mentors/${mentorId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(500);

    expect(res.body).toHaveProperty('status', 500);
    expect(res.body).toHaveProperty('error', 'Server error');
  });
});
