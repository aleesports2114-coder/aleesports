import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';

const pageTitles = {
  '/':              { title: 'Dashboard', sub: 'Overview & platform insights' },
  '/category':      { title: 'Categories', sub: 'Manage your content categories' },
  '/sub-category':  { title: 'Sub Categories', sub: 'Manage sub-categories' },
  '/videos':        { title: 'Videos', sub: 'Manage uploaded videos' },
  '/notifications': { title: 'Notifications', sub: 'Push notification center' },
  '/alerts':        { title: 'Alerts', sub: 'System alert management' },
  '/profile':       { title: 'Profile', sub: 'Account settings' },
};

export default function Navbar({ onMenuToggle, isCollapsed }) {
  const [theme, setTheme] = useState(localStorage.getItem('taskpilot-theme') || 'dark');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const pageInfo = pageTitles[location.pathname] || { title: 'Alee Sport', sub: '' };

  useEffect(() => {
    const html = document.documentElement;
    theme === 'dark' ? html.classList.add('dark') : html.classList.remove('dark');
    localStorage.setItem('taskpilot-theme', theme);
  }, [theme]);

  useEffect(() => {
    const saved = localStorage.getItem('taskpilot-theme') || 'dark';
    if (saved === 'dark') document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    localStorage.removeItem('taskpilot-auth');
    navigate('/login');
  };

  return (
    <header className="navbar">
      {/* Left — ONE hamburger + breadcrumb */}
      <div className="navbar-left">
        {/* SINGLE hamburger/menu button for ALL screen sizes */}
        <button
          className="icon-btn"
          onClick={onMenuToggle}
          aria-label="Toggle menu"
          title="Toggle sidebar"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6"  x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Page breadcrumb */}
        <div style={{ marginLeft: 4 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1.2 }}>
            {pageInfo.title}
          </div>
          {pageInfo.sub && (
            <div style={{ fontSize: 11, color: 'var(--color-text-muted)', lineHeight: 1, marginTop: 1 }}>
              {pageInfo.sub}
            </div>
          )}
        </div>
      </div>

      {/* Right — theme + profile */}
      <div className="navbar-right">
        {/* Theme toggle */}
        <button
          className="icon-btn"
          onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
        >
          {theme === 'dark' ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="5"/>
              <line x1="12" y1="1"  x2="12" y2="3"/>  <line x1="12" y1="21" x2="12" y2="23"/>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
              <line x1="1" y1="12" x2="3" y2="12"/>  <line x1="21" y1="12" x2="23" y2="12"/>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
        </button>

        {/* Divider */}
        <div style={{ width: 1, height: 22, background: 'var(--color-border)', margin: '0 2px' }} />

        {/* Profile dropdown */}
        <div className="profile-dropdown-wrap" ref={dropdownRef}>
          <button
            className="avatar-btn"
            onClick={() => setDropdownOpen(p => !p)}
            aria-label="Profile menu"
          >
            <div
              className="avatar-ring"
              style={{
                width: 34, height: 34, borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366F1 0%, #7C3AED 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontWeight: 700, fontSize: 13,
                boxShadow: '0 0 0 2px rgba(99,102,241,0.3)',
                userSelect: 'none', transition: 'box-shadow 0.2s',
              }}
            >
              A
            </div>
            {/* Online dot */}
            <span style={{
              position: 'absolute', bottom: 0, right: 0,
              width: 8, height: 8, borderRadius: '50%',
              background: '#22C55E',
              border: '2px solid var(--color-navbar, #0B0D1A)',
            }} />
          </button>

          {dropdownOpen && (
            <div className="profile-dropdown">
              {/* User header */}
              <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid var(--color-border)', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                    background: 'linear-gradient(135deg, #6366F1 0%, #7C3AED 100%)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontWeight: 700, fontSize: 12,
                  }}>A</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--color-text-primary)' }}>Admin</div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>admin@taskpilot.com</div>
                  </div>
                </div>
              </div>

              <Link to="/profile" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                Profile
              </Link>

              <button className="dropdown-item danger" onClick={handleLogout}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
