import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from '../config/config.js';
import guildRoutes from './routes/guilds.js';
import authRoutes from './routes/auth.js';
import moderationRoutes from './routes/moderation.js';
import announcementRoutes from './routes/announcements.js';
import roleRoutes from './routes/roles.js';
import maintenanceRoutes from './routes/maintenance.js';
import pollRoutes from './routes/polls.js';
import birthdayRoutes from './routes/birthdays.js';
import translationRoutes from './routes/translation.js';
import feedbackRoutes from './routes/feedback.js';
import adminRoutes from './routes/admin.js';
import webhookRoutes from './routes/webhooks.js';
import ticketRoutes from './routes/tickets.js';
import levelRoutes from './routes/levels.js';
import backupRoutes from './routes/backups.js';
import bridgeRoutes from './routes/bridge.js';
import cleanupRoutes from './routes/cleanup.js';
import entitlementRoutes from './routes/entitlements.js';
import paymentRoutes from './routes/payments.js';
import brandingRoutes from './routes/branding.js';
import aiCharacterRoutes from './routes/aiCharacter.js';
import votingRoutes from './routes/voting.js';
import businessRoutes from './routes/business.js';
import publicLinkRoutes from './routes/publicLinks.js';
import automationRoutes from './routes/automation.js';

const app = express();

// Middleware
app.use(helmet());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Parse FRONTEND_URL to support multiple origins (comma-separated)
const allowedOrigins = config.api.frontendUrl.split(',').map(url => url.trim());

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});

app.use('/api/', limiter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/guilds', guildRoutes);
app.use('/api/moderation', moderationRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/birthdays', birthdayRoutes);
app.use('/api/translation', translationRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/levels', levelRoutes);
app.use('/api/backups', backupRoutes);
app.use('/api/bridge', bridgeRoutes);
app.use('/api/cleanup', cleanupRoutes);
app.use('/api/entitlements', entitlementRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/branding', brandingRoutes);
app.use('/api/ai-character', aiCharacterRoutes);
app.use('/api/voting', votingRoutes);
app.use('/api/business', businessRoutes);
app.use('/go', publicLinkRoutes);
app.use('/api/automation', automationRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

export async function startAPI() {
  return new Promise((resolve) => {
    app.listen(config.api.port, () => {
      console.log(`🌐 API server listening on port ${config.api.port}`);
      resolve(app);
    });
  });
}

export { app };
