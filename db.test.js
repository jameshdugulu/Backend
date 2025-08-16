const mongoose = require('mongoose');
require('dotenv').config();
const connectDB = require('../config/db'); 

jest.mock('mongoose');

// database test

describe('connectDB', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should connect to MongoDB and log success', async () => {
    mongoose.connect.mockResolvedValue();

    console.log = jest.fn();

    await connectDB('mongodb://fakeuri');

    expect(mongoose.connect).toHaveBeenCalledWith('mongodb://fakeuri', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    expect(console.log).toHaveBeenCalledWith('MongoDB connected');
  });

  test('should log error and exit process if connection fails', async () => {
    const error = new Error('Failed to connect');
    mongoose.connect.mockRejectedValue(error);

    console.error = jest.fn();

    // mock process.exit so it doesn’t actually stop the test runner
    const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {});

    await connectDB('mongodb://fakeuri');

    expect(console.error).toHaveBeenCalledWith('MongoDB connection failed:', error.message);
    expect(mockExit).toHaveBeenCalledWith(1);

    mockExit.mockRestore();
  });
});
