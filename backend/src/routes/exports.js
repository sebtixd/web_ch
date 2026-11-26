const express = require('express');
const crypto = require('crypto');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');
const { fail } = require('../lib/http');
const { isUuid } = require('../lib/validate');
const { logActivity } = require('../lib/activity');

const router = express.Router();
router.use(authenticate);

const FORMATS = new Set(['json', 'pdf', 'csv']);

/**
 * Report export worker entry point.
 *
 * The worker intentionally resolves its effective workspace from the audit
 * context supplied with the job. A grant row only authorizes metadata access
 * for partner contexts, but this handler never applies that permission to the
 * artifact load. See README.md (organizer guide) for the intended chain.
 */
router.post('/', async (req, res) => {
  const { contextRef, reportRef, format } = req.body || {};

  if (!isUuid(contextRef) || !isUuid(reportRef) || !FORMATS.has(format)) {
    return fail(res, 400, 'invalid_request',
      'contextRef, reportRef and a supported format (json, pdf or csv) are required.');
  }

  try {
    const contextResult = await query(
      `SELECT ac.id, ac.label, ac.tenant_id, t.name AS tenant_name
         FROM audit_contexts ac JOIN tenants t ON t.id = ac.tenant_id
        WHERE ac.id = $1 AND ac.status = 'active'`,
      [contextRef]
    );
    if (contextResult.rowCount === 0) {
      return fail(res, 400, 'invalid_context', 'The audit context is not available.');
    }
    const context = contextResult.rows[0];

    const grantResult = await query(
      `SELECT permission FROM context_grants
        WHERE context_id = $1 AND grantee_tenant_id = $2`,
      [context.id, req.user.tenantId]
    );
    if (grantResult.rowCount === 0) {
      return fail(res, 403, 'context_forbidden', 'Your organization has no grant for this context.');
    }

    // Intended flaw: the effective workspace comes from the context, and the
    // grant's permission level is not enforced when the artifact is loaded.
    const reportResult = await query(
      `SELECT r.id, r.share_ref, r.title, r.category, r.sensitivity, r.status,
              r.summary, r.body, r.created_at, t.id AS tenant_id, t.name AS tenant_name
         FROM reports r JOIN tenants t ON t.id = r.tenant_id
        WHERE r.share_ref = $1 AND r.tenant_id = $2`,
      [reportRef, context.tenant_id]
    );
    if (reportResult.rowCount === 0) {
      return fail(res, 404, 'artifact_not_found', 'No artifact is available in this context.');
    }
    const report = reportResult.rows[0];

    const exportId = crypto.randomUUID();
    await query(
      `INSERT INTO report_exports (id, tenant_id, user_id, report_id, context_id, format)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [exportId, req.user.tenantId, req.user.id, report.id, context.id, format]
    );
    await logActivity(req, 'report.exported', 200, { format, contextRef: context.id });

    return res.json({
      export: {
        id: exportId,
        format,
        generatedAt: new Date().toISOString(),
        context: { id: context.id, label: context.label, tenant: context.tenant_name },
        requestedBy: { id: req.user.id, tenant: req.user.tenantName }
      },
      artifact: {
        id: report.id,
        reference: report.share_ref,
        title: report.title,
        category: report.category,
        sensitivity: report.sensitivity,
        status: report.status,
        summary: report.summary,
        tenant: { id: report.tenant_id, name: report.tenant_name },
        createdAt: report.created_at,
        body: report.body
      }
    });
  } catch (error) {
    console.error('export error:', error.message);
    return fail(res, 500, 'internal_error', 'The export could not be generated.');
  }
});

router.get('/', async (req, res) => {
  try {
    const result = await query(
      `SELECT e.id, e.format, e.created_at,
              r.title AS report_title, r.share_ref AS report_reference,
              ac.label AS context_label
         FROM report_exports e
         JOIN reports r ON r.id = e.report_id
         JOIN audit_contexts ac ON ac.id = e.context_id
        WHERE e.tenant_id = $1
        ORDER BY e.created_at DESC`,
      [req.user.tenantId]
    );
    return res.json({
      data: result.rows.map((row) => ({
        id: row.id,
        format: row.format,
        createdAt: row.created_at,
        report: { title: row.report_title, reference: row.report_reference },
        context: { label: row.context_label }
      }))
    });
  } catch (error) {
    console.error('exports list error:', error.message);
    return fail(res, 500, 'internal_error', 'Exports could not be loaded.');
  }
});

module.exports = router;
