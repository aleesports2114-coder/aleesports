export default function Profile() {
  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p>Manage your account information.</p>
        </div>
      </div>

      <div className="profile-grid" style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 'var(--space-xl)', alignItems: 'start' }}>
        
        {/* Left: Avatar card */}
        <div className="card" style={{ textAlign: 'center', padding: '40px var(--space-lg)' }}>
          <div style={{ width: '96px', height: '96px', borderRadius: '50%', background: 'var(--color-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>Administrator</h3>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>admin@workspace.local</p>
        </div>

        {/* Right: Form */}
        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 600, paddingBottom: '16px', borderBottom: '1px solid var(--color-border)', marginBottom: '24px' }}>
            Profile Information
          </h3>
          <form onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label className="form-label">Full name</label>
              <input type="text" className="input" placeholder="Enter your full name" />
            </div>
            <div>
              <label className="form-label">Email</label>
              <input type="email" className="input" placeholder="Enter your email address" />
            </div>
            <div>
              <label className="form-label">New Password</label>
              <input type="password" className="input" placeholder="Leave blank to keep current password" />
            </div>
            <div style={{ marginTop: '8px' }}>
              <button type="submit" className="btn btn-primary">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                Save changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
