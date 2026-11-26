const express = require('express');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { fail } = require('../lib/http');
const { isUuid } = require('../lib/validate');

const router = express.Router();
router.use(authenticate);

function shape(row) {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    jobTitle: row.job_title,
    role: row.role,
    status: row.status,
    joinedAt: row.created_at
  };
}

router.get('/', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, email, full_name, job_title, role, status, created_at
         FROM users WHERE tenant_id = $1 ORDER BY full_name ASC`,
      [req.user.tenantId]
    );
    return res.json({ data: result.rows.map(shape) });
  } catch (error) {
    console.error('users list error:', error.message);
    return fail(res, 500, 'internal_error', 'Users could not be loaded.');
  }
});

router.get('/:id', async (req, res) => {
  if (!isUuid(req.params.id)) return fail(res, 404, 'not_found', 'User not found.');
  try {
    const result = await query(
      `SELECT id, email, full_name, job_title, role, status, created_at
         FROM users WHERE id = $1 AND tenant_id = $2`,
      [req.params.id, req.user.tenantId]
    );
    if (result.rowCount === 0) return fail(res, 404, 'not_found', 'User not found.');
    return res.json({ data: shape(result.rows[0]) });
  } catch (error) {
    console.error('user detail error:', error.message);
    return fail(res, 500, 'internal_error', 'User could not be loaded.');
  }
});

module.exports = router;
