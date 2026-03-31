const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────

// Parse JSON request bodies
app.use(express.json());

// Parse URL-encoded form bodies
app.use(express.urlencoded({ extended: true }));

// Serve static files from /public (CSS, uploaded images)
app.use(express.static(path.join(__dirname, 'public')));

// ─── Template Engine (EJS) ────────────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ─── API Routes ───────────────────────────────────────────────────────────────

// Auth routes: /api/auth/register and /api/auth/login
const authRouter = require('./routes/auth');
app.use('/api/auth', authRouter);

// Posts routes: full CRUD with JWT protection
const postsRouter = require('./routes/posts');
app.use('/api/posts', postsRouter);

// ─── View Routes (EJS pages) ──────────────────────────────────────────────────

/**
 * GET /
 * Home page – render all posts with pagination
 */
app.get('/', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 6;

  // Reuse the in-memory posts array from the router
  const getPosts = require('./routes/posts').getPosts;
  const allPosts = getPosts();

  const startIndex = (page - 1) * limit;
  const paginatedPosts = allPosts.slice(startIndex, startIndex + limit);
  const totalPages = Math.ceil(allPosts.length / limit);

  res.render('index', {
    posts: paginatedPosts,
    pagination: {
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    }
  });
});

/**
 * GET /posts/:id
 * Single post detail view
 */
app.get('/posts/:id', (req, res) => {
  const getPosts = require('./routes/posts').getPosts;
  const post = getPosts().find(p => p.id === req.params.id);

  if (!post) {
    return res.status(404).send('<h2>Post not found. <a href="/">Go back</a></h2>');
  }

  res.render('post', { post });
});

/**
 * GET /login
 * Login & Register page
 */
app.get('/login', (req, res) => {
  res.render('login');
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(500).json({ message: err.message || 'Internal server error.' });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 SocialApp server is running!`);
  console.log(`   Local:   http://localhost:${PORT}`);
  console.log(`   API:     http://localhost:${PORT}/api/posts`);
  console.log(`   Auth:    http://localhost:${PORT}/api/auth/register\n`);
});

module.exports = app;
