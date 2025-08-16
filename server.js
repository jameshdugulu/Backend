require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const mentorRoutes = require('./routes/mentors');
const sessionRoutes = require('./routes/sessions');

const app = express();
const PORT = process.env.PORT;

connectDB(process.env.MONGO_URI || 'mongodb+srv://SoftVV:jameshdugulu3u@cluster0.n5gvkwa.mongodb.net/');


app.use(cors());
app.use(express.json());

// API versioning: /api/v1/...
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/mentors', mentorRoutes);
app.use('/api/v1/sessions', sessionRoutes);

// global error handler (basic)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    status: err.status || 500,
    error: err.message || 'Internal server error'
  });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on port http://localhost:${PORT}`));
}

module.exports = app; 
