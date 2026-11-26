import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

const NAV = [
  { to: '/', label: 'Overview', icon: 'grid', end: true },
  { to: '/documents', label: 'Documents', icon: 'file' },
  { to: '/invoices', label: 'Invoices', icon: 'receipt' },
  { to: '/users', label: 'People', icon: 'users' },
  { to: '/reports', label: 'Security reports', icon: 'shield' },
  { to: '/system', label: 'System status', icon: 'pulse' },
  { to: '/activity', label: 'API activity', icon: 'activity' }
];

function titleFor(pathname) {
  const found = NAV.find((item) => item.to === pathname);
  return found ? found.label : 'Overview';
}

export default function Layout() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');

  const user = session?.user;
  const tenant = session?.tenant;
  const initials = (user?.fullName || 'GC')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleSearch = (event) => {
    event.preventDefault();
    navigate(query.trim() ? `/documents?q=${encodeURIComponent(query.trim())}` : '/documents');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="24" height="24" fill="none">
              <path d="M16 4c-5 0-8 3.5-8 8 0 3.2-1.5 4.4-2.5 5.5-.5.6-.8 1.2-.8 2 0 1.5 1.2 2.5 2.8 2.5h2.2c0 3 2.6 5 6.3 5s6.3-2 6.3-5h2.2c1.6 0 2.8-1 2.8-2.5 0-.8-.3-1.4-.8-2-.9-1.1-2.5-2.3-2.5-5.5 0-4.5-3-8-8-8z" fill="currentColor" opacity="0.95" />
              <circle cx="13" cy="16" r="1.5" fill="#0b1220" />
              <circle cx="19" cy="16" r="1.5" fill="#0b1220" />
            </svg>
          </span>
          <span className="brand-name">GhostCloud</span>
          <button className="sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="workspace-switch">
          <span className="workspace-avatar"><Icon name="building" size={17} /></span>
          <span className="workspace-copy">
            <strong>{tenant?.name || 'Workspace'}</strong>
            <small>{tenant?.plan || 'Business'} plan</small>
          </span>
          <Icon name="chevron" size={14} className="rotate-90" />
        </div>

        <nav className="nav">
          <span className="nav-label">Workspace</span>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="plan-card">
            <span className="plan-title">Workspace health</span>
            <span className="plan-sub">All services operational</span>
            <div className="plan-meter"><span style={{ width: '72%' }} /></div>
            <span className="plan-sub">18.4 GB of 50 GB used</span>
          </div>
          <div className="sidebar-user">
            <span className="avatar">{initials}</span>
            <span className="sidebar-user-copy">
              <strong>{user?.fullName || 'Guest'}</strong>
              <small>{user?.jobTitle || 'Member'}</small>
            </span>
            <button className="icon-button" onClick={handleLogout} title="Sign out" aria-label="Sign out">
              <Icon name="logout" size={17} />
            </button>
          </div>
        </div>
      </aside>

      {menuOpen && <div className="sidebar-scrim" onClick={() => setMenuOpen(false)} />}

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
              <Icon name="menu" size={20} />
            </button>
            <div className="breadcrumb">
              <span>GhostCloud</span>
              <Icon name="chevron" size={13} />
              <strong>{titleFor(location.pathname)}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <form className="search-box" onSubmit={handleSearch}>
              <Icon name="search" size={16} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search documents"
                aria-label="Search documents"
              />
              <kbd>↵</kbd>
            </form>
            <button className="icon-button bell" aria-label="Notifications">
              <Icon name="bell" size={18} />
              <span className="bell-dot" />
            </button>
            <span className="avatar avatar-top">{initials}</span>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
