const mongoose = require('mongoose');
const env = require('./env');

function resolveDbName(uri) {
  if (env.mongoDbName) return env.mongoDbName;
  if (!uri.startsWith('mongodb+srv://')) return undefined;
  try {
    const parsed = new URL(uri);
    const hasDbInPath = parsed.pathname && parsed.pathname !== '/';
    return hasDbInPath ? undefined : 'pulseworks';
  } catch {
    return undefined;
  }
}

async function connectDB(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);

  const options = {
    serverSelectionTimeoutMS: 10000,
  };
  const dbName = resolveDbName(uri);
  if (dbName) options.dbName = dbName;

  try {
    await mongoose.connect(uri, options);
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    if (uri.startsWith('mongodb+srv://')) {
      console.error(
        'MongoDB Atlas connection tip: verify your MONGO_URI username/password, cluster host, and Atlas Network Access IP allowlist.'
      );
    }
    throw err;
  }
}

module.exports = connectDB;
