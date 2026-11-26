const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const config = require('../config');
const { query } = require('../db');
const { fail } = require('../lib/http');

function bearerToken(req) {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match ? match[1].trim() : null;
}

async function authenticate(req, res, next) {
  const token = bearerToken(req);
  if (!token) {
    return fail(res, 401, 'authentication_required', 'A bearer token is required.');
  }

  let claims;
  try {
    claims = jwt.verify(token, config.jwtSecret, {
      algorithms: ['HS256'],
      issuer: config.jwtIssuer,
      audience: config.jwtAudience
    });
  } catch (error) {
    return fail(res, 401, 'invalid_token', 'The supplied token is not valid.');
  }

  if (!claims.jti || !claims.sub || !claims.tenant_id || !claims.tenant_slug) {
    return fail(res, 401, 'invalid_token', 'The supplied token is missing required claims.');
  }

  try {
    const revoked = await query('SELECT 1 FROM revoked_tokens WHERE jti = $1', [claims.jti]);
    if (revoked.rowCount > 0) {
      return fail(res, 401, 'invalid_token', 'This session has ended.');
    }

    const result = await query(
      `SELECT u.id, u.tenant_id, u.email, u.full_name, u.job_title, u.role, u.status,
              t.slug AS tenant_slug, t.name AS tenant_name, t.plan AS tenant_plan
         FROM users u JOIN tenants t ON t.id = u.tenant_id
        WHERE u.id = $1`,
      [claims.sub]
    );
    if (result.rowCount === 0 || result.rows[0].status !== 'active') {
      return fail(res, 401, 'invalid_token', 'The account is not active.');
    }

    const user = result.rows[0];
    // The tenant is re-resolved from the database, then checked against the signature.
    if (user.tenant_id !== claims.tenant_id || user.tenant_slug !== claims.tenant_slug) {
      return fail(res, 401, 'invalid_token', 'Token tenant context does not match the account.');
    }

    req.user = {
      id: user.id,
      tenantId: user.tenant_id,
      tenantSlug: user.tenant_slug,
      tenantName: user.tenant_name,
      tenantPlan: user.tenant_plan,
      email: user.email,
      fullName: user.full_name,
      jobTitle: user.job_title,
      role: user.role
    };
    req.claims = claims;
    req.primaryContextId = claims.ctx;
    return next();
  } catch (error) {
    console.error('auth error:', error.message);
    return fail(res, 500, 'internal_error', 'Authentication could not be completed.');
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return fail(res, 403, 'forbidden', 'Your role does not permit this operation.');
    }
    return next();
  };
}

function signToken(user, tenant, contextId) {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    {
      sub: user.id,
      tenant_id: tenant.id,
      tenant_slug: tenant.slug,
      ctx: contextId,
      roles: [user.role],
      jti
    },
    config.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: config.jwtExpiresIn,
      issuer: config.jwtIssuer,
      audience: config.jwtAudience
    }
  );
  return { token, jti };
}

module.exports = { authenticate, requireRole, signToken, bearerToken };
