const crypto = require('crypto');
const { query } = require('../db');

async function logActivity(req, action, statusCode = 200, details = {}) {
  if (!req.user) return;
  try {
    await query(
      `INSERT INTO activity_log (id, tenant_id, user_id, action, method, endpoint, status_code, details)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [crypto.randomUUID(), req.user.tenantId, req.user.id, action,
       req.method, req.originalUrl, statusCode, JSON.stringify(details)]
    );
  } catch (error) {
    // Activity logging must never break a request.
    console.error('activity log failed:', error.message);
  }
}

module.exports = { logActivity };
