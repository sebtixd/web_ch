const express = require('express');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { fail } = require('../lib/http');
const { isUuid } = require('../lib/validate');
const { logActivity } = require('../lib/activity');

const router = express.Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const search = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);

    const result = await query(
      `SELECT d.id, d.title, d.classification, d.created_at, d.updated_at,
              u.full_name AS owner_name, u.email AS owner_email
         FROM documents d JOIN users u ON u.id = d.owner_id
        WHERE d.tenant_id = $1
          AND ($2 = '' OR d.title ILIKE '%' || $2 || '%')
        ORDER BY d.updated_at DESC
        LIMIT $3 OFFSET $4`,
      [req.user.tenantId, search, limit, offset]
    );
    const count = await query(
      `SELECT count(*)::int AS total FROM documents
        WHERE tenant_id = $1 AND ($2 = '' OR title ILIKE '%' || $2 || '%')`,
      [req.user.tenantId, search]
    );
    return res.json({ data: result.rows, pagination: { limit, offset, total: count.rows[0].total } });
  } catch (error) {
    console.error('documents list error:', error.message);
    return fail(res, 500, 'internal_error', 'Documents could not be loaded.');
  }
});

router.get('/:id', async (req, res) => {
  if (!isUuid(req.params.id)) return fail(res, 404, 'not_found', 'Document not found.');
  try {
    const result = await query(
      `SELECT d.id, d.title, d.classification, d.body, d.created_at, d.updated_at,
              u.full_name AS owner_name, u.email AS owner_email
         FROM documents d JOIN users u ON u.id = d.owner_id
        WHERE d.id = $1 AND d.tenant_id = $2`,
      [req.params.id, req.user.tenantId]
    );
    if (result.rowCount === 0) return fail(res, 404, 'not_found', 'Document not found.');
    await logActivity(req, 'document.viewed', 200, { title: result.rows[0].title });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    console.error('document detail error:', error.message);
    return fail(res, 500, 'internal_error', 'Document could not be loaded.');
  }
});

module.exports = router;
