const express = require('express');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { fail, money } = require('../lib/http');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const [counts, documents, activity, invoices] = await Promise.all([
      query(
        `SELECT
           (SELECT count(*)::int FROM documents WHERE tenant_id = $1) AS documents,
           (SELECT count(*)::int FROM invoices WHERE tenant_id = $1) AS invoices,
           (SELECT count(*)::int FROM invoices WHERE tenant_id = $1 AND status IN ('open','overdue')) AS open_invoices,
           (SELECT count(*)::int FROM users WHERE tenant_id = $1) AS members,
           (SELECT count(*)::int FROM reports WHERE tenant_id = $1) AS reports,
           (SELECT COALESCE(sum(amount_cents),0)::int FROM invoices WHERE tenant_id = $1 AND status IN ('open','overdue')) AS outstanding`,
        [req.user.tenantId]
      ),
      query(
        `SELECT id, title, classification, updated_at
           FROM documents WHERE tenant_id = $1 ORDER BY updated_at DESC LIMIT 5`,
        [req.user.tenantId]
      ),
      query(
        `SELECT id, action, endpoint, status_code, created_at
           FROM activity_log WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 6`,
        [req.user.tenantId]
      ),
      query(
        `SELECT number, counterparty, status, amount_cents, currency, due_at
           FROM invoices WHERE tenant_id = $1 ORDER BY due_at DESC LIMIT 4`,
        [req.user.tenantId]
      )
    ]);

    const stats = counts.rows[0];
    return res.json({
      organization: {
        name: req.user.tenantName,
        slug: req.user.tenantSlug,
        plan: req.user.tenantPlan
      },
      stats: {
        documents: stats.documents,
        invoices: stats.invoices,
        openInvoices: stats.open_invoices,
        members: stats.members,
        reports: stats.reports,
        outstanding: money(stats.outstanding)
      },
      recentDocuments: documents.rows.map((row) => ({
        id: row.id,
        title: row.title,
        classification: row.classification,
        updatedAt: row.updated_at
      })),
      recentInvoices: invoices.rows.map((row) => ({
        number: row.number,
        counterparty: row.counterparty,
        status: row.status,
        amount: money(row.amount_cents, row.currency),
        dueAt: row.due_at
      })),
      activity: activity.rows.map((row) => ({
        id: row.id,
        action: row.action,
        endpoint: row.endpoint,
        statusCode: row.status_code,
        createdAt: row.created_at
      })),
      usage: { storageGb: 18.4, quotaGb: 50, seatsUsed: stats.members, seatsTotal: 25 }
    });
  } catch (error) {
    console.error('overview error:', error.message);
    return fail(res, 500, 'internal_error', 'Overview could not be loaded.');
  }
});

module.exports = router;
