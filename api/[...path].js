// Catch-all so /api/auth/*, /api/messages/*, /api/friends/*, /api/pusher/*
// all reach the shared Express serverless handler.
module.exports = require('./index');



