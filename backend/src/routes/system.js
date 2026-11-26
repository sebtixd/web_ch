const express = require('express');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { fail } = require('../lib/http');

const router = express.Router();
router.use(authenticate);

router.get('/status', async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, type, state, report_ref, report_title, tenant_name, context_label, scheduled_at
         FROM background_jobs ORDER BY scheduled_at DESC LIMIT 20`
    );
    return res.json({
      status: 'operational',
      updatedAt: new Date().toISOString(),
      services: [
        { name: 'API gateway', state: 'operational', latencyMs: 42 },
        { name: 'Document store', state: 'operational', latencyMs: 18 },
        { name: 'Export workers', state: 'operational', latencyMs: 76 },
        { name: 'Audit pipeline', state: 'operational', latencyMs: 31 }
      ],
      jobs: result.rows.map((row) => ({
        id: row.id,
        type: row.type,
        state: row.state,
        scheduledAt: row.scheduled_at,
        reportRef: row.report_ref,
        reportTitle: row.report_title,
        tenantName: row.tenant_name,
        contextLabel: row.context_label
      }))
    });
  } catch (error) {
    console.error('system status error:', error.message);
    return fail(res, 500, 'internal_error', 'Status could not be loaded.');
  }
});

module.exports = router;
