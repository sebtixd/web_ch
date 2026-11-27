const fs = require('fs');
const path = require('path');

// Convenience for running the API directly from the repository during development.
// In Docker, all of these values are supplied by docker-compose.
function loadLocalEnv() {
  const candidates = [
    path.join(process.cwd(), '.env'),
    path.join(__dirname, '..', '..', '.env')
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const contents = fs.readFileSync(file, 'utf8');
    for (const line of contents.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const value = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
}
loadLocalEnv();

const databaseUrl =
  process.env.DATABASE_URL ||
  'postgres://ghostcloud:ghostcloud@localhost:5432/ghostcloud';

module.exports = {
  port: Number(process.env.PORT || 5727),
  databaseUrl,
  jwtSecret: process.env.JWT_SECRET || 'local-development-only-secret-change-me',
  jwtIssuer: 'ghostcloud-api',
  jwtAudience: 'ghostcloud-web',
  jwtExpiresIn: '8h',
  nodeEnv: process.env.NODE_ENV || 'development'
};
