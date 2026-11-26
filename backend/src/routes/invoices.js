const express = require('express');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { fail, money } = require('../lib/http');
const { isUuid } = require('../lib/validate');
const { logActivity } = require('../lib/activity');

const router = express.Router();
router.use(authenticate);

function shape(row) {
  return {
    id: row.id,
    number: row.number,
    counterparty: row.counterparty,
    status: row.status,
    issuedAt: row.issued_at,
    dueAt: row.due_at,
    amount: money(row.amount_cents, row.currency),
    document: row.document_id
      ? { id: row.document_id, title: row.document_title }
      : null
  };
}

router.get('/', async (req, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const result = await query(
      `SELECT i.*, d.title AS document_title
         FROM invoices i LEFT JOIN documents d ON d.id = i.document_id
        WHERE i.tenant_id = $1 AND ($2 = '' OR i.status = $2)
        ORDER BY i.issued_at DESC`,
      [req.user.tenantId, status]
    );
    return res.json({ data: result.rows.map(shape) });
  } catch (error) {
    console.error('invoices list error:', error.message);
    return fail(res, 500, 'internal_error', 'Invoices could not be loaded.');
  }
});

router.get('/:id', async (req, res) => {
  if (!isUuid(req.params.id)) return fail(res, 404, 'not_found', 'Invoice not found.');
  try {
    const result = await query(
      `SELECT i.*, d.title AS document_title
         FROM invoices i LEFT JOIN documents d ON d.id = i.document_id
        WHERE i.id = $1 AND i.tenant_id = $2`,
      [req.params.id, req.user.tenantId]
    );
    if (result.rowCount === 0) return fail(res, 404, 'not_found', 'Invoice not found.');
    await logActivity(req, 'invoice.viewed', 200, { number: result.rows[0].number });
    return res.json({ data: shape(result.rows[0]) });
  } catch (error) {
    console.error('invoice detail error:', error.message);
    return fail(res, 500, 'internal_error', 'Invoice could not be loaded.');
  }
});

module.exports = router;
