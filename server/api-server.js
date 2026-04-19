import express from 'express';
import pg from 'pg';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

dotenv.config({ path: '.env.local', override: true });
dotenv.config();

const { Pool } = pg;
const app = express();

// Database connection pool
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Test database connection on startup
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
    console.error('   Make sure DATABASE_URL is set in .env file');
  } else {
    console.log('✅ Database connected successfully');
    console.log('   Server time:', res.rows[0].now);
  }
});

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL
    : 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: result.rows[0].now
    });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(500).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: error.message
    });
  }
});

// Import routes
import constituenciesRoutes from './routes/constituencies.js';
import sentimentRoutes from './routes/sentiment.js';
import civicReportsRoutes from './routes/civic-reports.js';
import newsRoutes from './routes/news.js';
import youtubeRoutes from './routes/youtube.js';
import eventsRoutes from './routes/events.js';
import socialMediaRoutes from './routes/social-media.js';
import translateRoutes from './routes/translate.js';
import votingRoutes from './routes/voting.js';
import moderatorRoutes from './routes/moderator.js';
import adminRoutes from './routes/admin.js';

// Import monitoring services
import { startRSSMonitoring } from './services/rss-monitor.js';
import { startSentimentAggregation } from './services/sentiment-aggregator.js';
import { startYouTubeMonitoring } from './services/youtube-monitor.js';
import { startSocialMediaMonitoring } from './services/apify-scraper.js';
import { startVotingJobs } from './services/voting-jobs.js';

// Mount routes
app.use('/api/constituencies', constituenciesRoutes);
app.use('/api/sentiment', sentimentRoutes);
app.use('/api/civic-reports', civicReportsRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/youtube', youtubeRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/social-media', socialMediaRoutes);
app.use('/api/translate', translateRoutes);
app.use('/api/voting', votingRoutes);
app.use('/api/moderator', moderatorRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.path}`,
    availableRoutes: [
      'GET /health',
      'GET /api/constituencies',
      'GET /api/constituencies/:id',
      'GET /api/sentiment/constituency/:id',
      'GET /api/sentiment/booth/:constituencyId/:boothId',
      'POST /api/civic-reports',
      'GET /api/civic-reports',
      'GET /api/news',
      'GET /api/news/:id',
      'GET /api/news/search/query',
      'GET /api/news/sentiment-summary',
      'GET /api/news/feed-health',
      'GET /api/news/sources/stats',
      'GET /api/youtube/videos',
      'GET /api/youtube/videos/:videoId',
      'GET /api/youtube/comments',
      'GET /api/youtube/summary',
      'GET /api/youtube/query-health',
      'GET /api/youtube/quota',
      'GET /api/events',
      'POST /api/events',
      'GET /api/events/types',
      'GET /api/events/:id',
      'GET /api/events/:id/impact',
      'DELETE /api/events/:id',
      'POST /api/voting/auth/request-otp',
      'POST /api/voting/auth/verify-otp',
      'GET /api/voting/polls',
      'POST /api/moderator/apply',
      'POST /api/moderator/login',
      'POST /api/admin/login'
    ]
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred'
  });
});

// Start server
const PORT = process.env.API_PORT || 3002;
app.listen(PORT, () => {
  console.log('');
  console.log('🚀 Political Intelligence API Server');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`   Running on: http://localhost:${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');

  // Start monitoring services
  startRSSMonitoring();
  startSentimentAggregation();
  startYouTubeMonitoring();
  startSocialMediaMonitoring();
  startVotingJobs();
});

export { app };
