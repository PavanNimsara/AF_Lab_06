const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { JWT_SECRET } = require('../middleware/auth');

// In-memory user store
const users = [];

/**
 * POST /api/auth/register
 * Register a new user
 * Body: { username, password }
 */
router.post('/register', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }

  // Check if username already exists
  if (users.find(u => u.username === username)) {
    return res.status(409).json({ message: 'Username already taken.' });
  }

  const newUser = {
    id: uuidv4(),
    username,
    password, // Note: In production, always hash passwords (e.g. bcrypt)
    createdAt: new Date().toISOString()
  };

  users.push(newUser);

  // Don't return password in response
  const { password: _, ...userWithoutPassword } = newUser;
  res.status(201).json({ message: 'User registered successfully.', user: userWithoutPassword });
});

/**
 * POST /api/auth/login
 * Login and receive a JWT token
 * Body: { username, password }
 */
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }

  const user = users.find(u => u.username === username && u.password === password);

  if (!user) {
    return res.status(401).json({ message: 'Invalid username or password.' });
  }

  // Generate JWT token (expires in 1 hour)
  const token = jwt.sign(
    { id: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  res.status(200).json({
    message: 'Login successful.',
    token,
    user: { id: user.id, username: user.username }
  });
});

/**
 * GET /api/auth/users  (dev helper – list all users without passwords)
 */
router.get('/users', (req, res) => {
  const safeUsers = users.map(({ password, ...rest }) => rest);
  res.json(safeUsers);
});

module.exports = router;
