const express = require('express');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { fail } = require('../lib/http');
const { isUuid } = require('../lib/validate');
const { logActivity } = require('../lib/activity');

const router = express.Router();
router.use(authenticate);

function metadata(row) {
  return {
    id: row.id,
    reference: row.share_ref,
    title: row.title,
    category: row.category,
    sensitivity: row.sensitivity,
    status: row.status,
    summary: row.summary,
    createdAt: row.created_at
  };
}

router.get('/', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, share_ref, title, category, sensitivity, status, summary, created_at
         FROM reports WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [req.user.tenantId]
    );
    return res.json({ data: result.rows.map(metadata) });
  } catch (error) {
    console.error('reports list error:', error.message);
    return fail(res, 500, 'internal_error', 'Reports could not be loaded.');
  }
});

router.get('/:id', async (req, res) => {
  if (!isUuid(req.params.id)) return fail(res, 404, 'not_found', 'Report not found.');
  try {
    const result = await query(
      `SELECT id, share_ref, title, category, sensitivity, status, summary, body, created_at
         FROM reports WHERE id = $1 AND tenant_id = $2`,
      [req.params.id, req.user.tenantId]
    );
    if (result.rowCount === 0) return fail(res, 404, 'not_found', 'Report not found.');
    if (result.rows[0].sensitivity === 'restricted' && req.user.role !== 'admin') {
      return fail(res, 404, 'not_found', 'Report not found.');
    }
    await logActivity(req, 'report.viewed', 200, { title: result.rows[0].title });
    return res.json({ data: { ...metadata(result.rows[0]), body: result.rows[0].body } });
  } catch (error) {
    console.error('report detail error:', error.message);
    return fail(res, 500, 'internal_error', 'Report could not be loaded.');
  }
});

module.exports = router;
