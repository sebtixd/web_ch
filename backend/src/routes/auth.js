const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { authenticate, signToken } = require('../middleware/auth');
const { fail, publicUser, publicTenant } = require('../lib/http');
const { logActivity } = require('../lib/activity');
const config = require('../config');

const router = express.Router();
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 20;

function throttled(key) {
  const now = Date.now();
  const record = attempts.get(key);
  if (!record || now - record.started > WINDOW_MS) {
    attempts.set(key, { started: now, count: 1 });
    return false;
  }
  record.count += 1;
  return record.count > MAX_ATTEMPTS;
}

router.post('/login', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return fail(res, 400, 'invalid_request', 'Email and password are required.');
  }
  if (throttled(`${email}:${req.ip}`)) {
    return fail(res, 429, 'too_many_attempts', 'Too many attempts. Please try again later.');
  }

  try {
    const result = await query(
      `SELECT u.*, t.id AS tenant_id, t.slug AS tenant_slug, t.name AS tenant_name,
              t.plan AS tenant_plan, t.domain AS tenant_domain
         FROM users u JOIN tenants t ON t.id = u.tenant_id
        WHERE lower(u.email) = $1`,
      [email]
    );
    if (result.rowCount === 0) {
      return fail(res, 401, 'invalid_credentials', 'Email or password is incorrect.');
    }
    const row = result.rows[0];
    if (row.status !== 'active' || !(await bcrypt.compare(password, row.password_hash))) {
      return fail(res, 401, 'invalid_credentials', 'Email or password is incorrect.');
    }

    const contextResult = await query(
      `SELECT id FROM audit_contexts
        WHERE tenant_id = $1 AND kind = 'primary' AND status = 'active'
        ORDER BY created_at ASC LIMIT 1`,
      [row.tenant_id]
    );
    if (contextResult.rowCount === 0) {
      return fail(res, 500, 'configuration_error', 'No primary audit context is configured.');
    }
    const contextId = contextResult.rows[0].id;

    const { token, jti } = signToken(row, { id: row.tenant_id, slug: row.tenant_slug }, contextId);

    req.user = {
      id: row.id,
      tenantId: row.tenant_id,
      fullName: row.full_name,
      email: row.email
    };
    await logActivity(req, 'session.created', 200, { method: 'password' });

    return res.json({
      token,
      tokenType: 'Bearer',
      expiresIn: config.jwtExpiresIn,
      user: publicUser(row),
      tenant: publicTenant({
        id: row.tenant_id,
        slug: row.tenant_slug,
        name: row.tenant_name,
        plan: row.tenant_plan,
        domain: row.tenant_domain
      }),
      defaultContextId: contextId
    });
  } catch (error) {
    console.error('login error:', error.message);
    return fail(res, 500, 'internal_error', 'Login could not be completed.');
  }
});

router.get('/session', authenticate, async (req, res) => {
  try {
    const contextsResult = await query(
      `SELECT ac.id, ac.label, ac.kind, ac.visibility, ac.status,
              t.id AS tenant_id, t.name AS tenant_name, t.slug AS tenant_slug,
              cg.permission
         FROM audit_contexts ac
         JOIN tenants t ON t.id = ac.tenant_id
         JOIN context_grants cg ON cg.context_id = ac.id
        WHERE cg.grantee_tenant_id = $1 AND ac.status = 'active'
        ORDER BY (ac.kind = 'primary') DESC, ac.label ASC`,
      [req.user.tenantId]
    );

    const contexts = contextsResult.rows.map((row) => ({
      id: row.id,
      ref: row.id,
      label: row.label,
      kind: row.kind,
      visibility: row.visibility,
      status: row.status,
      permission: row.permission,
      tenant: { id: row.tenant_id, name: row.tenant_name, slug: row.tenant_slug }
    }));

    return res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        fullName: req.user.fullName,
        jobTitle: req.user.jobTitle,
        role: req.user.role
      },
      tenant: {
        id: req.user.tenantId,
        slug: req.user.tenantSlug,
        name: req.user.tenantName,
        plan: req.user.tenantPlan
      },
      defaultContextId: req.primaryContextId,
      contexts,
      capabilities: [
        'documents.read',
        'invoices.read',
        'users.read',
        'reports.read',
        'exports.create'
      ]
    });
  } catch (error) {
    console.error('session error:', error.message);
    return fail(res, 500, 'internal_error', 'Session could not be loaded.');
  }
});

router.post('/logout', authenticate, async (req, res) => {
  try {
    const expiresAt = req.claims.exp
      ? new Date(req.claims.exp * 1000).toISOString()
      : new Date(Date.now() + 3600000).toISOString();
    await query(
      `INSERT INTO revoked_tokens (jti, expires_at) VALUES ($1,$2)
       ON CONFLICT (jti) DO NOTHING`,
      [req.claims.jti, expiresAt]
    );
    await logActivity(req, 'session.ended', 200, {});
    return res.json({ ok: true });
  } catch (error) {
    console.error('logout error:', error.message);
    return fail(res, 500, 'internal_error', 'Logout could not be completed.');
  }
});

module.exports = router;
