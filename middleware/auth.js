const jwt = require('jsonwebtoken');

const JWT_SECRET = 'social_media_secret_key_2024';

/**
 * Authentication middleware
 * Reads Authorization: Bearer <token> header, verifies JWT,
 * and attaches the decoded user payload to req.user
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

module.exports = { authenticateToken, JWT_SECRET };
