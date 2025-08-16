const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');
const User = require('../models/User');

describe('Auth endpoints', () => {
  beforeAll(async () => {
    
    // connect test DB - you can use in-memory mongo or a test collection
    await mongoose.connect(process.env.MONGO_URI , {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  test('POST /api/v1/auth/signup - create user', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send({
      firstName: 'Test',
      lastName: 'User',
      email: 'test1@example.com',
      password: 'password123'
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.token).toBeDefined();
  });

  test('POST /api/v1/auth/signin - login', async () => {
    const res = await request(app).post('/api/v1/auth/signin').send({
      email: 'test1@example.com',
      password: 'password123'
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });
});
