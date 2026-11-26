import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-showcase">
        <div className="login-brand">
          <span className="brand-mark brand-mark-light" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="26" height="26" fill="none">
              <path d="M16 4c-5 0-8 3.5-8 8 0 3.2-1.5 4.4-2.5 5.5-.5.6-.8 1.2-.8 2 0 1.5 1.2 2.5 2.8 2.5h2.2c0 3 2.6 5 6.3 5s6.3-2 6.3-5h2.2c1.6 0 2.8-1 2.8-2.5 0-.8-.3-1.4-.8-2-.9-1.1-2.5-2.3-2.5-5.5 0-4.5-3-8-8-8z" fill="currentColor" />
              <circle cx="13" cy="16" r="1.5" fill="#0b1220" />
              <circle cx="19" cy="16" r="1.5" fill="#0b1220" />
            </svg>
          </span>
          <span>GhostCloud</span>
        </div>
        <div className="showcase-copy">
          <span className="eyebrow">The workspace that keeps boundaries clear</span>
          <h2>Everything your organization needs, in one secure place.</h2>
          <p>Documents, invoices, people and assurance reporting — organized around your workspace and ready when your team is.</p>
        </div>
        <div className="showcase-mock" aria-hidden="true">
          <div className="mock-bar"><span /><span /><span /></div>
          <div className="mock-grid">
            <div className="mock-card"><small>Documents</small><strong>128</strong><span className="mock-line" /></div>
            <div className="mock-card"><small>Invoices</small><strong>42</strong><span className="mock-line" /></div>
            <div className="mock-card wide"><small>Recent activity</small><span className="mock-line" /><span className="mock-line short" /><span className="mock-line" /></div>
          </div>
        </div>
        <div className="showcase-foot">Trusted by teams across 40 countries · SOC 2 Type II · ISO 27001</div>
      </section>

      <section className="login-form-side">
        <div className="login-form-wrap">
          <span className="login-icon"><Icon name="key" size={22} /></span>
          <h1>Welcome back</h1>
          <p>Sign in to continue to your GhostCloud workspace.</p>

          <form onSubmit={submit} className="login-form">
            <label htmlFor="email">Work email</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {error && <div className="form-error">{error}</div>}
            <button className="primary-button full" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
              <Icon name="chevron" size={16} />
            </button>
          </form>

          <div className="login-help">
            <span>Need access? Contact your workspace administrator.</span>
            <span className="login-secure"><Icon name="shield" size={14} /> Secured with enterprise single sign-on</span>
          </div>
        </div>
        <footer className="login-footer">© 2026 GhostCloud, Inc. · Privacy · Terms · Security</footer>
      </section>
    </div>
  );
}
