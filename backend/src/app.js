const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');

const { fail } = require('./lib/http');
const authRoutes = require('./routes/auth');
const overviewRoutes = require('./routes/overview');
const documentRoutes = require('./routes/documents');
const invoiceRoutes = require('./routes/invoices');
const userRoutes = require('./routes/users');
const reportRoutes = require('./routes/reports');
const exportRoutes = require('./routes/exports');
const systemRoutes = require('./routes/system');
const activityRoutes = require('./routes/activity');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ghostcloud-api', time: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/overview', overviewRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/invoices', invoiceRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/report-exports', exportRoutes);
  app.use('/api/system', systemRoutes);
  app.use('/api/activity', activityRoutes);

  app.use('/api', (_req, res) => fail(res, 404, 'not_found', 'Endpoint not found.'));

  const publicDir = path.join(__dirname, '..', 'public');
  const indexFile = path.join(publicDir, 'index.html');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { index: false }));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
      return fail(res, 404, 'not_found', 'Resource not found.');
    });
  }

  app.use((error, _req, res, _next) => {
    if (error?.type === 'entity.parse.failed') {
      return fail(res, 400, 'invalid_json', 'Request body is not valid JSON.');
    }
    console.error('unhandled error:', error);
    return fail(res, 500, 'internal_error', 'An unexpected error occurred.');
  });

  return app;
}

module.exports = { createApp };
