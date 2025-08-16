const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth'); 

jest.mock('jsonwebtoken');
jest.mock('../models/User');

// auth middleware test

describe('Auth middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  test('should return 401 if token is missing', async () => {
    req.headers = {};
    await authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: 401, error: 'Token missing' });
    expect(next).not.toHaveBeenCalled();
  });

  test('should return 401 if token is invalid', async () => {
    req.headers.authorization = 'Bearer invalidtoken';
    jwt.verify.mockImplementation(() => { throw new Error('Invalid token'); });

    await authMiddleware(req, res, next);
    expect(jwt.verify).toHaveBeenCalledWith('invalidtoken', process.env.JWT_SECRET);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: 401, error: 'Invalid token' });
    expect(next).not.toHaveBeenCalled();
  });

  test('should return 401 if user not found', async () => {
    req.headers.authorization = 'Bearer validtoken';
    jwt.verify.mockReturnValue({ id: 'userId123' });
    User.findById.mockResolvedValue(null);

    await authMiddleware(req, res, next);
    expect(User.findById).toHaveBeenCalledWith('userId123');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: 401, error: 'Invalid token' });
    expect(next).not.toHaveBeenCalled();
  });

 test('should call next() and attach user to req if token is valid and user found', async () => {
  req.headers.authorization = 'Bearer validtoken';
  const mockUser = { _id: 'userId123', name: 'Test User', password: 'hashedpass' };
  jwt.verify.mockReturnValue({ id: 'userId123' });

  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue(mockUser)
  });

  await authMiddleware(req, res, next);
  expect(req.user).toEqual(mockUser);
  expect(next).toHaveBeenCalled();
  expect(res.status).not.toHaveBeenCalled();
  expect(res.json).not.toHaveBeenCalled();
});

test('should accept raw token without Bearer prefix', async () => {
  req.headers.authorization = 'rawtokenvalue';
  const mockUser = { _id: 'userId123', name: 'Test User' };
  jwt.verify.mockReturnValue({ id: 'userId123' });

  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue(mockUser)
  });

  await authMiddleware(req, res, next);
  expect(jwt.verify).toHaveBeenCalledWith('rawtokenvalue', process.env.JWT_SECRET);
  expect(req.user).toEqual(mockUser);
  expect(next).toHaveBeenCalled();
});

});
