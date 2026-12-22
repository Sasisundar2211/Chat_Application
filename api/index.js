// Vercel Serverless Function entry for the existing Express app.
// Routes arrive as /api/auth/*, /api/messages/*, /api/friends/*, /api/pusher/*
// and are forwarded to backend/app.js, which mounts /auth, /messages, etc.
const mongoose = require('mongoose');

let app;
let connectionPromise;

function missingEnv() {
  return ['DATABASE_URL', 'JWT_SECRET'].filter((name) => !process.env[name]);
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

async function connect() {
  if (mongoose.connection.readyState === 1) return;
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.DATABASE_URL, { serverSelectionTimeoutMS: 5000 })
      .catch((error) => {
        connectionPromise = null;
        throw error;
      });
  }
  await connectionPromise;
}

module.exports = async (req, res) => {
  const pathname = new URL(req.url, 'https://localhost').pathname;
  const missing = missingEnv();

  if (pathname === '/api' || pathname === '/api/' || pathname === '/api/health') {
    return sendJson(res, 200, {
      status: 'ok',
      service: 'chat-application-api',
      database: missing.includes('DATABASE_URL') ? 'not-configured' : 'configured',
      realtime: process.env.PUSHER_KEY ? 'pusher' : 'polling',
      missingEnv: missing,
    });
  }

  if (missing.length) {
    return sendJson(res, 503, {
      error: 'API not configured on this deployment',
      missingEnv: missing,
      hint: 'Add the missing variables in Vercel Project Settings > Environment Variables, then redeploy. Pusher variables are optional; without them the frontend polls.',
    });
  }

  try {
    await connect();
    if (!app) app = require('../backend/app');
    req.url = req.url.replace(/^\/api(?=\/|$|\?)/, '') || '/';
    return app(req, res);
  } catch (error) {
    console.error('API handler failed:', error);
    return sendJson(res, 503, { error: 'Database unavailable' });
  }
};
