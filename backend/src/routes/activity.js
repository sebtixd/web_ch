const express = require('express');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { fail } = require('../lib/http');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, action, method, endpoint, status_code, details, created_at
         FROM activity_log WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [req.user.tenantId]
    );
    return res.json({
      data: result.rows.map((row) => ({
        id: row.id,
        action: row.action,
        method: row.method,
        endpoint: row.endpoint,
        statusCode: row.status_code,
        details: row.details,
        createdAt: row.created_at
      }))
    });
  } catch (error) {
    console.error('activity error:', error.message);
    return fail(res, 500, 'internal_error', 'Activity could not be loaded.');
  }
});

module.exports = router;
