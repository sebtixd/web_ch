function fail(res, status, code, message, extra = {}) {
  return res.status(status).json({ error: code, message, ...extra });
}

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    jobTitle: row.job_title,
    role: row.role,
    status: row.status,
    tenantId: row.tenant_id
  };
}

function publicTenant(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    plan: row.plan,
    domain: row.domain
  };
}

function money(cents, currency = 'USD') {
  return {
    cents,
    currency,
    formatted: new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2
    }).format(cents / 100)
  };
}

module.exports = { fail, publicUser, publicTenant, money };
