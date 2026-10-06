export default function Profile() {
  return (
    <div className="page-wrapper animate-fade-in">
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p>Manage your account information.</p>
        </div>
      </div>

      <div className="profile-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 300px) 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* Left: Avatar card */}
        <div className="card" style={{ textAlign: 'center', padding: '40px 24px', background: 'var(--color-surface)' }}>
          <div style={{
            width: '96px', height: '96px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366F1 0%, #7C3AED 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 10px 25px -5px rgba(99,102,241,0.3)',
          }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-primary)' }}>Administrator</h3>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>admin@taskpilot.local</p>
        </div>

        {/* Right: Form */}
        <div className="card" style={{ background: 'var(--color-surface)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, paddingBottom: '16px', borderBottom: '1px solid var(--color-border)', marginBottom: '24px', color: 'var(--color-text-primary)' }}>
            Profile Information
          </h3>
          <form onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label className="form-label" style={{ marginBottom: '6px' }}>Full name</label>
              <input type="text" className="input" placeholder="Enter your full name" style={{ background: 'var(--color-bg)' }} />
            </div>
            <div>
              <label className="form-label" style={{ marginBottom: '6px' }}>Email</label>
              <input type="email" className="input" placeholder="Enter your email address" style={{ background: 'var(--color-bg)' }} />
            </div>
            <div>
              <label className="form-label" style={{ marginBottom: '6px' }}>New Password</label>
              <input type="password" className="input" placeholder="Leave blank to keep current password" style={{ background: 'var(--color-bg)' }} />
            </div>
            <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" style={{ padding: '10px 20px' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                  <polyline points="17 21 17 13 7 13 7 21"/>
                  <polyline points="7 3 7 8 15 8"/>
                </svg>
                Save changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
