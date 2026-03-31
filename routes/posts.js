const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken } = require('../middleware/auth');

// ─── In-memory post store ───────────────────────────────────────────────────
let posts = [
  {
    id: uuidv4(),
    title: 'Welcome to SocialApp!',
    content: 'This is the first post on our platform. Enjoy connecting with others!',
    author: 'admin',
    authorId: 'system',
    imageUrl: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: uuidv4(),
    title: 'Express.js is awesome',
    content: 'Building REST APIs with Express is fast and fun. Give it a try!',
    author: 'admin',
    authorId: 'system',
    imageUrl: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// ─── Multer configuration for image uploads ──────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../public/uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const isValid = allowedTypes.test(path.extname(file.originalname).toLowerCase()) &&
                  allowedTypes.test(file.mimetype);
  if (isValid) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp).'));
  }
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } }); // 5 MB limit

// Helper to expose posts array to other modules (e.g., views)
const getPosts = () => posts;

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * GET /api/posts
 * Retrieve all posts with optional pagination
 * Query params: ?page=1&limit=5
 */
router.get('/', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;

  const paginatedPosts = posts.slice(startIndex, endIndex);
  const totalPages = Math.ceil(posts.length / limit);

  res.status(200).json({
    page,
    limit,
    totalPosts: posts.length,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
    posts: paginatedPosts
  });
});

/**
 * GET /api/posts/:id
 * Retrieve a single post by ID
 */
router.get('/:id', (req, res) => {
  const post = posts.find(p => p.id === req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Post not found.' });
  }
  res.status(200).json(post);
});

/**
 * POST /api/posts
 * Create a new post (requires authentication)
 * Body: { title, content }
 */
router.post('/', authenticateToken, (req, res) => {
  const { title, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required.' });
  }

  const newPost = {
    id: uuidv4(),
    title,
    content,
    author: req.user.username,
    authorId: req.user.id,
    imageUrl: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  posts.unshift(newPost); // Add to the front so newest shows first
  res.status(201).json({ message: 'Post created successfully.', post: newPost });
});

/**
 * PUT /api/posts/:id
 * Update a post (requires authentication, only post owner can update)
 * Body: { title?, content? }
 */
router.put('/:id', authenticateToken, (req, res) => {
  const postIndex = posts.findIndex(p => p.id === req.params.id);

  if (postIndex === -1) {
    return res.status(404).json({ message: 'Post not found.' });
  }

  const post = posts[postIndex];

  // Only the author can update their post
  if (post.authorId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden. You can only update your own posts.' });
  }

  const { title, content } = req.body;
  posts[postIndex] = {
    ...post,
    title: title || post.title,
    content: content || post.content,
    updatedAt: new Date().toISOString()
  };

  res.status(200).json({ message: 'Post updated successfully.', post: posts[postIndex] });
});

/**
 * DELETE /api/posts/:id
 * Delete a post (requires authentication, only post owner can delete)
 */
router.delete('/:id', authenticateToken, (req, res) => {
  const postIndex = posts.findIndex(p => p.id === req.params.id);

  if (postIndex === -1) {
    return res.status(404).json({ message: 'Post not found.' });
  }

  const post = posts[postIndex];

  // Only the author can delete their post
  if (post.authorId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden. You can only delete your own posts.' });
  }

  posts.splice(postIndex, 1);
  res.status(200).json({ message: 'Post deleted successfully.' });
});

/**
 * POST /api/posts/:id/image
 * Upload an image to a post (requires authentication, only post owner)
 * Form-data: image (file)
 */
router.post('/:id/image', authenticateToken, upload.single('image'), (req, res) => {
  const postIndex = posts.findIndex(p => p.id === req.params.id);

  if (postIndex === -1) {
    return res.status(404).json({ message: 'Post not found.' });
  }

  const post = posts[postIndex];

  if (post.authorId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden. You can only add images to your own posts.' });
  }

  if (!req.file) {
    return res.status(400).json({ message: 'No image file provided.' });
  }

  posts[postIndex] = {
    ...post,
    imageUrl: `/uploads/${req.file.filename}`,
    updatedAt: new Date().toISOString()
  };

  res.status(200).json({ message: 'Image uploaded successfully.', post: posts[postIndex] });
});

module.exports = router;
module.exports.getPosts = getPosts;
