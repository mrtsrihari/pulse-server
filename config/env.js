require('dotenv').config();

const normalizeOrigin = (url) => url.trim().replace(/\/+$/, '');

const clientUrls = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || 'development';

const mongoUriFromEnv = process.env.MONGO_URI || process.env.MONGODB_URI;

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongoUri: mongoUriFromEnv || 'mongodb://127.0.0.1:27017/pulseworks',
  mongoDbName: process.env.MONGO_DB_NAME || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: clientUrls[0] || 'http://localhost:5173',
  clientUrls,
  cookieSameSite: process.env.COOKIE_SAME_SITE || (nodeEnv === 'production' ? 'none' : 'lax'),
  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
};

if (env.nodeEnv === 'production') {
  if (env.jwtSecret === 'dev-only-secret-change-me') {
    throw new Error('JWT_SECRET must be set in production');
  }
  if (!mongoUriFromEnv) {
    throw new Error('MONGO_URI must be set in production');
  }
}

module.exports = env;
