import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { validateEnv } from './config/env.js';
import connectDB from './config/db.js';
import { createApp } from './app.js';


dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) });
let server = null;

const startServer = async () => {
  try {
    const env = validateEnv();
    await connectDB();

    const app = createApp();
    server = app.listen(env.port, () => {
      console.log(`Chembros Pharma API server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err?.message || 'Startup error');
    process.exitCode = 1;
  }
};

const shutdown = (signal) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(() => process.exit(0));
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (err) => {
  console.error('Unhandled promise rejection. Shutting down.');
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exitCode = 1;
  }
});

startServer();
