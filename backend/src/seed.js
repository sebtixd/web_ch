const bcrypt = require('bcryptjs');
const { query } = require('./db');

const PASSWORD = 'GhostCloud2026!';

const TENANTS = [
  { id: '1f0a6f1e-9c2b-4f3a-8d5e-6a7b8c9d0e11', slug: 'northstar', name: 'Northstar Technologies', plan: 'Business', domain: 'northstar.io' },
  { id: '2b1c7d2f-8a3c-4b5d-9e6f-7c8d9e0f1a22', slug: 'bluepeak', name: 'BluePeak Systems', plan: 'Enterprise', domain: 'bluepeak.io' },
  { id: '3c2d8e30-7b4d-4c6e-af70-8d9e0f1a2b33', slug: 'ghostcore', name: 'GhostCore Security', plan: 'Enterprise', domain: 'ghostcore.io' }
];

const USERS = [
  { id: 'a1000000-0000-4000-8000-000000000001', tenant: 0, email: 'm.chen@northstar.io', name: 'Maya Chen', title: 'Operations Manager', role: 'member' },
  { id: 'a1000000-0000-4000-8000-000000000002', tenant: 0, email: 's.okoro@northstar.io', name: 'Samuel Okoro', title: 'Workspace Administrator', role: 'admin' },
  { id: 'a1000000-0000-4000-8000-000000000003', tenant: 0, email: 'j.patel@northstar.io', name: 'Jaya Patel', title: 'Finance Analyst', role: 'member' },
  { id: 'a1000000-0000-4000-8000-000000000004', tenant: 1, email: 'l.nguyen@bluepeak.io', name: 'Linh Nguyen', title: 'Platform Administrator', role: 'admin' },
  { id: 'a1000000-0000-4000-8000-000000000005', tenant: 1, email: 'r.fischer@bluepeak.io', name: 'Ravi Fischer', title: 'Program Manager', role: 'member' },
  { id: 'a1000000-0000-4000-8000-000000000006', tenant: 2, email: 'e.voss@ghostcore.io', name: 'Elena Voss', title: 'Security Director', role: 'admin' },
  { id: 'a1000000-0000-4000-8000-000000000007', tenant: 2, email: 't.reed@ghostcore.io', name: 'Theo Reed', title: 'Security Analyst', role: 'member' }
];

const DOCUMENTS = [
  { id: 'd1000000-0000-4000-8000-000000000001', tenant: 0, title: 'Northstar FY27 Operating Plan', classification: 'internal', owner: 0, body: 'Revenue targets, hiring plan and the approved operating budget for FY27. Distributed to department heads only.' },
  { id: 'd1000000-0000-4000-8000-000000000002', tenant: 0, title: 'Vendor Risk Questionnaire — Meridian', classification: 'confidential', owner: 1, body: 'Completed security questionnaire for the Meridian data processing agreement, including subprocessors and retention terms.' },
  { id: 'd1000000-0000-4000-8000-000000000003', tenant: 0, title: 'Onboarding Handbook', classification: 'internal', owner: 2, body: 'Welcome to Northstar. This handbook covers equipment, access requests, and the first-week checklist for new team members.' },
  { id: 'd1000000-0000-4000-8000-000000000004', tenant: 0, title: 'Q3 Customer Renewal Notes', classification: 'internal', owner: 0, body: 'Renewal calendar and account notes for the third quarter. Includes escalation contacts and commercial context.' },
  { id: 'd1000000-0000-4000-8000-000000000005', tenant: 1, title: 'BluePeak Platform Architecture', classification: 'confidential', owner: 3, body: 'Service topology, data flow diagrams and the regional failover strategy for the BluePeak platform.' },
  { id: 'd1000000-0000-4000-8000-000000000006', tenant: 1, title: 'Incident Runbook 2026', classification: 'internal', owner: 4, body: 'Step-by-step response procedures for severity one incidents, including communication templates.' },
  { id: 'd1000000-0000-4000-8000-000000000007', tenant: 1, title: 'Procurement Policy', classification: 'internal', owner: 3, body: 'Approval thresholds and vendor due-diligence requirements for all purchase orders.' },
  { id: 'd1000000-0000-4000-8000-000000000008', tenant: 2, title: 'GhostCore Assessment Working Papers', classification: 'restricted', owner: 5, body: 'Working papers for the internal assessment programme. Access is limited to the security leadership group.' },
  { id: 'd1000000-0000-4000-8000-000000000009', tenant: 2, title: 'Threat Model — Tenant Boundary', classification: 'restricted', owner: 6, body: 'Threat model covering tenant isolation assumptions, shared services and background job boundaries.' }
];

const INVOICES = [
  { id: 'f1000000-0000-4000-8000-000000000001', tenant: 0, number: 'INV-2026-0142', counterparty: 'Meridian Cloud Services', cents: 1840000, status: 'paid', issued: '2026-07-04T10:00:00Z', due: '2026-07-18T10:00:00Z', doc: 1 },
  { id: 'f1000000-0000-4000-8000-000000000002', tenant: 0, number: 'INV-2026-0155', counterparty: 'Northwind Logistics', cents: 762500, status: 'open', issued: '2026-08-02T10:00:00Z', due: '2026-08-16T10:00:00Z', doc: 3 },
  { id: 'f1000000-0000-4000-8000-000000000003', tenant: 0, number: 'INV-2026-0171', counterparty: 'Aperture Analytics', cents: 429900, status: 'overdue', issued: '2026-08-21T10:00:00Z', due: '2026-09-04T10:00:00Z', doc: 3 },
  { id: 'f1000000-0000-4000-8000-000000000004', tenant: 1, number: 'INV-2026-0208', counterparty: 'Vertex Hardware', cents: 3150000, status: 'paid', issued: '2026-06-11T10:00:00Z', due: '2026-06-25T10:00:00Z', doc: 4 },
  { id: 'f1000000-0000-4000-8000-000000000005', tenant: 1, number: 'INV-2026-0233', counterparty: 'Helio Network Group', cents: 987500, status: 'open', issued: '2026-08-14T10:00:00Z', due: '2026-08-28T10:00:00Z', doc: 6 },
  { id: 'f1000000-0000-4000-8000-000000000006', tenant: 2, number: 'INV-2026-0301', counterparty: 'Castlepoint Advisors', cents: 2450000, status: 'paid', issued: '2026-05-02T10:00:00Z', due: '2026-05-16T10:00:00Z', doc: 7 }
];

const REPORTS = [
  {
    id: 'b1000000-0000-4000-8000-000000000001', tenant: 0,
    ref: 'a1d4e7f0-2c63-4b15-9a08-7e5c3b1d4f20',
    title: 'Q3 Security Posture Review', category: 'security-review', sensitivity: 'internal', status: 'published', owner: 1,
    summary: 'Quarterly review of access controls, endpoint coverage and awareness training.',
    body: 'All quarterly control reviews were completed. No critical findings remained open at the end of the period. Two low-severity observations were tracked to completion by the operations team.'
  },
  {
    id: 'b1000000-0000-4000-8000-000000000002', tenant: 0,
    ref: 'b2e5f801-3d74-4c26-8b19-8f6d4c2e5a31',
    title: 'SaaS Access Control Assessment', category: 'access-control', sensitivity: 'confidential', status: 'published', owner: 1,
    summary: 'Assessment of role assignments and workspace access for the Northstar tenant.',
    body: 'Role assignments were reviewed against the approved access matrix. Administrator privileges are limited to the workspace administration group. Shared links are limited to metadata for partner programmes.'
  },
  {
    id: 'b1000000-0000-4000-8000-000000000003', tenant: 1,
    ref: 'c3f60912-4e85-4d37-9c2a-907e5d3f6b42',
    title: 'Annual Compliance Summary', category: 'compliance', sensitivity: 'internal', status: 'published', owner: 3,
    summary: 'Annual summary of policy attestations and control evidence.',
    body: 'All required policy attestations were collected. Control evidence was archived in the compliance workspace and reviewed by the audit committee.'
  },
  {
    id: 'b1000000-0000-4000-8000-000000000004', tenant: 2,
    ref: 'd4071a23-5f96-4e48-8d3b-a18f6e407c53',
    title: 'Tenant Isolation Regression Report', category: 'internal-security', sensitivity: 'confidential', status: 'published', owner: 5,
    summary: 'Regression testing results for the tenant boundary controls.',
    body: 'Regression tests were executed against the document and invoice APIs. All resource lookups were scoped to the authenticated workspace. Additional coverage was recommended for asynchronous export workers.'
  },
  {
    id: 'b1000000-0000-4000-8000-000000000005', tenant: 2,
    ref: '9e7c4b21-5a6d-4f80-9c31-2b4d6e8f0a77',
    title: 'Q3 Internal Security Assessment', category: 'internal-security', sensitivity: 'restricted', status: 'archived', owner: 5,
    summary: 'Restricted findings from the Q3 2026 internal assessment of cross-tenant boundaries.',
    body: 'Distribution: security leadership only.\n\nThe assessment confirmed that the document and invoice services consistently scope lookups to the authenticated workspace. The asynchronous export worker, however, resolves its effective workspace from the audit context supplied with the job rather than from the signed user session. Partner contexts are scoped to metadata access by policy, but the export worker does not apply that scope when it loads the artifact body. This permits an authenticated user with a metadata-only partner grant to export a restricted artifact from the partner workspace.\n\nRemediation requires the export worker to validate both the grant scope and the artifact workspace against the signed session before returning content. Internal tracking reference: cybertrace{ghosts_live_between_tenants}'
  }
];

const CONTEXTS = [
  { id: 'c1000000-0000-4000-8000-000000000001', tenant: 0, owner: 1, label: 'Northstar Primary Workspace', kind: 'primary', visibility: 'private' },
  { id: 'c1000000-0000-4000-8000-000000000002', tenant: 1, owner: 3, label: 'BluePeak Primary Workspace', kind: 'primary', visibility: 'private' },
  { id: 'c1000000-0000-4000-8000-000000000003', tenant: 2, owner: 5, label: 'GhostCore Primary Workspace', kind: 'primary', visibility: 'private' },
  { id: 'c4000000-0000-4000-8000-000000000004', tenant: 2, owner: 5, label: 'Partner Audit Program', kind: 'partner', visibility: 'shared' },
  { id: 'c4000000-0000-4000-8000-000000000005', tenant: 0, owner: 1, label: 'Customer Audit Program', kind: 'partner', visibility: 'shared' }
];

const GRANTS = [
  { context: 0, tenant: 0, permission: 'export_artifacts' },
  { context: 1, tenant: 1, permission: 'export_artifacts' },
  { context: 2, tenant: 2, permission: 'export_artifacts' },
  { context: 3, tenant: 2, permission: 'export_artifacts' },
  { context: 3, tenant: 0, permission: 'read_metadata' },
  { context: 3, tenant: 1, permission: 'read_metadata' },
  { context: 4, tenant: 0, permission: 'export_artifacts' },
  { context: 4, tenant: 1, permission: 'read_metadata' }
];

const JOBS = [
  { id: 'f2000000-0000-4000-8000-000000000001', type: 'report_export', state: 'scheduled', ref: REPORTS[4].ref, title: REPORTS[4].title, tenant: 'GhostCore Security', label: 'Partner Audit Program', at: '2026-09-02T08:30:00Z' },
  { id: 'f2000000-0000-4000-8000-000000000002', type: 'report_export', state: 'completed', ref: REPORTS[0].ref, title: REPORTS[0].title, tenant: 'Northstar Technologies', label: 'Northstar Primary Workspace', at: '2026-08-29T14:15:00Z' },
  { id: 'f2000000-0000-4000-8000-000000000003', type: 'report_export', state: 'queued', ref: REPORTS[2].ref, title: REPORTS[2].title, tenant: 'BluePeak Systems', label: 'BluePeak Primary Workspace', at: '2026-08-30T11:05:00Z' },
  { id: 'f2000000-0000-4000-8000-000000000004', type: 'report_export', state: 'completed', ref: REPORTS[3].ref, title: REPORTS[3].title, tenant: 'GhostCore Security', label: 'GhostCore Primary Workspace', at: '2026-08-27T16:40:00Z' }
];

const ACTIVITY = [
  { tenant: 0, user: 0, action: 'document.viewed', method: 'GET', endpoint: '/api/documents/d1000000-0000-4000-8000-000000000001', status: 200, at: '2026-09-01T09:14:22Z', details: { title: 'Northstar FY27 Operating Plan' } },
  { tenant: 0, user: 1, action: 'report.exported', method: 'POST', endpoint: '/api/report-exports', status: 200, at: '2026-08-29T14:15:03Z', details: { format: 'pdf' } },
  { tenant: 0, user: 2, action: 'invoice.viewed', method: 'GET', endpoint: '/api/invoices/f1000000-0000-4000-8000-000000000003', status: 200, at: '2026-08-28T17:02:41Z', details: { number: 'INV-2026-0171' } },
  { tenant: 0, user: 0, action: 'session.created', method: 'POST', endpoint: '/api/auth/login', status: 200, at: '2026-09-01T08:59:10Z', details: { method: 'password' } }
];

async function insert(sql, params) {
  await query(sql, params);
}

async function seedDatabase() {
  const hash = await bcrypt.hash(PASSWORD, 10);

  for (const tenant of TENANTS) {
    await insert(
      `INSERT INTO tenants (id, slug, name, plan, domain)
       VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING`,
      [tenant.id, tenant.slug, tenant.name, tenant.plan, tenant.domain]
    );
  }

  for (const user of USERS) {
    await insert(
      `INSERT INTO users (id, tenant_id, email, password_hash, full_name, job_title, role)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
      [user.id, TENANTS[user.tenant].id, user.email, hash, user.name, user.title, user.role]
    );
  }

  for (const doc of DOCUMENTS) {
    await insert(
      `INSERT INTO documents (id, tenant_id, title, classification, body, owner_id, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
      [doc.id, TENANTS[doc.tenant].id, doc.title, doc.classification, doc.body,
       USERS[doc.owner].id, '2026-05-01T09:00:00Z', '2026-08-24T12:00:00Z']
    );
  }

  for (const invoice of INVOICES) {
    await insert(
      `INSERT INTO invoices (id, tenant_id, number, counterparty, amount_cents, status, issued_at, due_at, document_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
      [invoice.id, TENANTS[invoice.tenant].id, invoice.number, invoice.counterparty,
       invoice.cents, invoice.status, invoice.issued, invoice.due, DOCUMENTS[invoice.doc].id]
    );
  }

  for (const report of REPORTS) {
    await insert(
      `INSERT INTO reports (id, tenant_id, share_ref, title, category, sensitivity, status, summary, body, owner_id, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
      [report.id, TENANTS[report.tenant].id, report.ref, report.title, report.category,
       report.sensitivity, report.status, report.summary, report.body, USERS[report.owner].id,
       '2026-08-18T10:00:00Z']
    );
  }

  for (const context of CONTEXTS) {
    await insert(
      `INSERT INTO audit_contexts (id, tenant_id, owner_user_id, label, kind, visibility)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [context.id, TENANTS[context.tenant].id, USERS[context.owner].id,
       context.label, context.kind, context.visibility]
    );
  }

  for (const grant of GRANTS) {
    await insert(
      `INSERT INTO context_grants (context_id, grantee_tenant_id, permission)
       VALUES ($1,$2,$3) ON CONFLICT (context_id, grantee_tenant_id) DO NOTHING`,
      [CONTEXTS[grant.context].id, TENANTS[grant.tenant].id, grant.permission]
    );
  }

  for (const job of JOBS) {
    await insert(
      `INSERT INTO background_jobs (id, type, state, report_ref, report_title, tenant_name, context_label, scheduled_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
      [job.id, job.type, job.state, job.ref, job.title, job.tenant, job.label, job.at]
    );
  }

  for (const [index, entry] of ACTIVITY.entries()) {
    await insert(
      `INSERT INTO activity_log (id, tenant_id, user_id, action, method, endpoint, status_code, details, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
      [`e1000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
       TENANTS[entry.tenant].id, USERS[entry.user].id, entry.action, entry.method,
       entry.endpoint, entry.status, JSON.stringify(entry.details), entry.at]
    );
  }
}

module.exports = { seedDatabase, PASSWORD, TENANTS, USERS, REPORTS, CONTEXTS };
