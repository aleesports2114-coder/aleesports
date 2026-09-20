import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Navbar({ onMobileToggle, onCollapseToggle, isCollapsed }) {
  const [theme, setTheme] = useState(localStorage.getItem('taskpilot-theme') || 'dark');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Apply theme class to <html>
  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    localStorage.setItem('taskpilot-theme', theme);
  }, [theme]);

  // Initialize dark mode on first mount
  useEffect(() => {
    const saved = localStorage.getItem('taskpilot-theme') || 'dark';
    if (saved === 'dark') document.documentElement.classList.add('dark');
  }, []);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  // Close dropdown on outside click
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
      {/* Left: toggle buttons */}
      <div className="navbar-left">
        {/* Desktop Toggle */}
        <button className="icon-btn desktop-toggle" onClick={onCollapseToggle} aria-label="Toggle sidebar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
            {/* Arrow indicating toggle */}
            <polyline points={isCollapsed ? "15 8 19 12 15 16" : "9 8 5 12 9 16"}></polyline>
          </svg>
        </button>

        {/* Mobile Toggle */}
        <button className="icon-btn mobile-toggle" onClick={onMobileToggle} aria-label="Open menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="3" y1="6"  x2="21" y2="6"/>
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
      </div>

      {/* Right: theme toggle + profile */}
      <div className="navbar-right">
        {/* Sun / Moon theme toggle */}
        <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? (
            /* Sun – shown when in dark mode */
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="5"/>
              <line x1="12" y1="1"  x2="12" y2="3"/>
              <line x1="12" y1="21" x2="12" y2="23"/>
              <line x1="4.22" y1="4.22"   x2="5.64"  y2="5.64"/>
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
              <line x1="1"  y1="12" x2="3"  y2="12"/>
              <line x1="21" y1="12" x2="23" y2="12"/>
              <line x1="4.22"  y1="19.78" x2="5.64"  y2="18.36"/>
              <line x1="18.36" y1="5.64"  x2="19.78" y2="4.22"/>
            </svg>
          ) : (
            /* Moon – shown when in light mode */
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
        </button>

        {/* Profile Avatar + Dropdown */}
        <div className="profile-dropdown-wrap" ref={dropdownRef}>
          <button
            className="avatar-btn"
            onClick={() => setDropdownOpen(prev => !prev)}
            aria-label="Profile menu"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, position: 'relative', display: 'flex' }}
          >
            {/* Gradient avatar circle with initials */}
            <div style={{
              width: '38px', height: '38px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #3b82f6 0%, #7c3aed 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 700, fontSize: '15px',
              boxShadow: '0 0 0 2px rgba(99,102,241,0.35)',
              userSelect: 'none',
            }}>
              A
            </div>
            {/* Online dot */}
            <span style={{
              position: 'absolute', bottom: '0px', right: '0px',
              width: '10px', height: '10px', borderRadius: '50%',
              background: '#10b981',
              border: '2px solid var(--color-navbar, #0f172a)',
            }} />
          </button>

          {dropdownOpen && (
            <div className="profile-dropdown">
              {/* User info header */}
              <div style={{
                padding: '14px 16px 10px',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex', alignItems: 'center', gap: '10px',
              }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '50%', flexShrink: 0,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #7c3aed 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 700, fontSize: '14px',
                }}>A</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--color-text-primary)' }}>Admin</div>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>admin@taskpilot.com</div>
                </div>
              </div>

              <Link
                to="/profile"
                className="dropdown-item"
                onClick={() => setDropdownOpen(false)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                Profile
              </Link>

              <button className="dropdown-item danger" onClick={handleLogout}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
