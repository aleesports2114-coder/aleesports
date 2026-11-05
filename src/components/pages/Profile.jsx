import { useState } from 'react';
import {
  updatePassword,
  updateEmail,
  updateProfile,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from 'firebase/auth';
import { auth } from '../../firebase';

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ msg, type }) {
  if (!msg) return null;
  const bg    = type === 'success' ? 'rgba(34,197,94,0.12)'  : 'rgba(239,68,68,0.12)';
  const border = type === 'success' ? 'rgba(34,197,94,0.3)'   : 'rgba(239,68,68,0.3)';
  const color  = type === 'success' ? '#4ADE80'               : '#F87171';
  return (
    <div style={{
      position: 'fixed', bottom: 28, right: 28, zIndex: 9999,
      background: bg, border: `1px solid ${border}`,
      color, borderRadius: 12, padding: '12px 20px',
      fontSize: 13.5, fontWeight: 600,
      display: 'flex', alignItems: 'center', gap: 10,
      backdropFilter: 'blur(12px)',
      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
      animation: 'slideUp 0.3s ease',
    }}>
      {type === 'success'
        ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
        : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><circle cx="12" cy="16" r="0.5" fill="currentColor"/></svg>
      }
      {msg}
    </div>
  );
}

// ── Section Card ──────────────────────────────────────────────────────────────
function SectionCard({ title, icon, children }) {
  return (
    <div className="card" style={{
      background: 'var(--color-surface)',
      borderRadius: 18,
      overflow: 'hidden',
      padding: 0,
    }}>
      <div style={{
        padding: '18px 24px 14px',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: 9,
          background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{icon}</div>
        <h3 style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>{title}</h3>
      </div>
      <div style={{ padding: '20px 24px' }}>{children}</div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Profile() {
  const user = auth?.currentUser ?? null;

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [email,       setEmail]       = useState(user?.email ?? '');

  // password change fields
  const [currentPw,  setCurrentPw]  = useState('');
  const [newPw,      setNewPw]      = useState('');
  const [confirmPw,  setConfirmPw]  = useState('');
  const [showPw,     setShowPw]     = useState(false);

  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPw,   setSavingPw]   = useState(false);
  const [toast,      setToast]      = useState({ msg: '', type: 'success' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 3500);
  };

  // ── Save profile info ──────────────────────────────────────────────────────
  const handleSaveInfo = async (e) => {
    e.preventDefault();
    if (!user) return showToast('Not logged in', 'error');
    setSavingInfo(true);
    try {
      if (displayName !== user.displayName) {
        await updateProfile(user, { displayName });
      }
      if (email !== user.email) {
        await updateEmail(user, email);
      }
      showToast('Profile updated successfully!');
    } catch (err) {
      showToast(err.message ?? 'Update failed', 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  // ── Change password ────────────────────────────────────────────────────────
  const handleChangePw = async (e) => {
    e.preventDefault();
    if (!newPw || newPw.length < 6)   return showToast('Password must be at least 6 characters', 'error');
    if (newPw !== confirmPw)           return showToast('Passwords do not match', 'error');
    if (!currentPw)                    return showToast('Enter your current password to confirm', 'error');
    if (!user)                         return showToast('Not logged in', 'error');

    setSavingPw(true);
    try {
      const cred = EmailAuthProvider.credential(user.email, currentPw);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPw);
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      showToast('Password changed successfully!');
    } catch (err) {
      const msg = err.code === 'auth/wrong-password'
        ? 'Current password is incorrect'
        : err.code === 'auth/too-many-requests'
        ? 'Too many attempts. Try again later.'
        : err.message ?? 'Password change failed';
      showToast(msg, 'error');
    } finally {
      setSavingPw(false);
    }
  };

  // ── Avatar initials ────────────────────────────────────────────────────────
  const initials = (displayName || user?.email || 'A')
    .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="page-wrapper animate-fade-in">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 28 }}>
        <div>
          <h1>My Profile</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13.5, marginTop: 3 }}>
            Manage your account information and security settings.
          </p>
        </div>
      </div>

      <div className="profile-layout">

        {/* ── Left: Avatar Card ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{
            textAlign: 'center', padding: '36px 24px',
            background: 'var(--color-surface)', borderRadius: 18,
          }}>
            {/* Avatar */}
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: 20 }}>
              <div style={{
                width: 100, height: 100, borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366F1 0%, #7C3AED 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto',
                boxShadow: '0 0 0 4px rgba(99,102,241,0.2), 0 12px 28px rgba(99,102,241,0.35)',
                fontSize: 28, fontWeight: 800, color: '#fff',
                letterSpacing: '-1px',
              }}>
                {initials}
              </div>
              <span style={{
                position: 'absolute', bottom: 4, right: 4,
                width: 16, height: 16, borderRadius: '50%',
                background: '#22C55E',
                border: '2px solid var(--color-surface)',
              }} />
            </div>

            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 5, color: 'var(--color-text-primary)' }}>
              {displayName || 'Administrator'}
            </h3>
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 20 }}>
              {user?.email || 'admin@taskpilot.local'}
            </p>

            {/* Role badge */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '5px 14px', borderRadius: 99,
              background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)',
              fontSize: 12, fontWeight: 600, color: '#A5B4FC',
            }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              Administrator
            </div>
          </div>

          {/* Info tiles */}
          <div className="card" style={{ background: 'var(--color-surface)', borderRadius: 18, padding: '16px 20px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--color-text-muted)', marginBottom: 14 }}>Account Info</div>
            {[
              { label: 'Status', value: 'Active', color: '#22C55E' },
              { label: 'Role', value: 'Admin' },
              { label: 'Auth', value: 'Email & Password' },
            ].map(item => (
              <div key={item.label} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 0', borderBottom: '1px solid var(--color-border-light)',
              }}>
                <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>{item.label}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: item.color ?? 'var(--color-text-primary)' }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right: Forms ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Profile Info */}
          <SectionCard
            title="Profile Information"
            icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}
          >
            <form onSubmit={handleSaveInfo} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label className="form-label" style={{ marginBottom: 7 }}>Full Name</label>
                <input
                  type="text" className="input"
                  placeholder="Enter your full name"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  style={{ background: 'var(--color-bg)' }}
                />
              </div>
              <div>
                <label className="form-label" style={{ marginBottom: 7 }}>Email Address</label>
                <input
                  type="email" className="input"
                  placeholder="Enter your email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{ background: 'var(--color-bg)' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={savingInfo} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 22px' }}>
                  {savingInfo ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                  )}
                  {savingInfo ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </SectionCard>

          {/* Change Password */}
          <SectionCard
            title="Change Password"
            icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}
          >
            <form onSubmit={handleChangePw} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label className="form-label" style={{ marginBottom: 7 }}>Current Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw ? 'text' : 'password'} className="input"
                    placeholder="Enter current password"
                    value={currentPw}
                    onChange={e => setCurrentPw(e.target.value)}
                    style={{ background: 'var(--color-bg)', paddingRight: 44 }}
                  />
                  <button type="button" onClick={() => setShowPw(p => !p)} style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--color-text-muted)',
                  }}>
                    {showPw
                      ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    }
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }} className="pw-grid">
                <div>
                  <label className="form-label" style={{ marginBottom: 7 }}>New Password</label>
                  <input
                    type={showPw ? 'text' : 'password'} className="input"
                    placeholder="Min 6 characters"
                    value={newPw}
                    onChange={e => setNewPw(e.target.value)}
                    style={{ background: 'var(--color-bg)' }}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 7 }}>Confirm Password</label>
                  <input
                    type={showPw ? 'text' : 'password'} className="input"
                    placeholder="Repeat new password"
                    value={confirmPw}
                    onChange={e => setConfirmPw(e.target.value)}
                    style={{ background: newPw && confirmPw && newPw !== confirmPw ? 'rgba(239,68,68,0.05)' : 'var(--color-bg)', borderColor: newPw && confirmPw && newPw !== confirmPw ? 'rgba(239,68,68,0.5)' : undefined }}
                  />
                  {newPw && confirmPw && newPw !== confirmPw && (
                    <p style={{ fontSize: 11.5, color: '#F87171', marginTop: 5 }}>Passwords don't match</p>
                  )}
                </div>
              </div>

              {/* Strength indicator */}
              {newPw && (
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)', marginBottom: 5 }}>
                    Password strength: <strong style={{ color:
                      newPw.length >= 12 ? '#22C55E' :
                      newPw.length >= 8  ? '#F59E0B' : '#EF4444'
                    }}>
                      {newPw.length >= 12 ? 'Strong' : newPw.length >= 8 ? 'Medium' : 'Weak'}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[1,2,3].map(lvl => (
                      <div key={lvl} style={{
                        flex: 1, height: 4, borderRadius: 99,
                        background: (
                          (lvl === 1 && newPw.length >= 6) ? (newPw.length >= 12 ? '#22C55E' : newPw.length >= 8 ? '#F59E0B' : '#EF4444') :
                          (lvl === 2 && newPw.length >= 8) ? (newPw.length >= 12 ? '#22C55E' : '#F59E0B') :
                          (lvl === 3 && newPw.length >= 12) ? '#22C55E' :
                          'rgba(255,255,255,0.08)'
                        ),
                        transition: 'background 0.3s ease',
                      }} />
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={savingPw} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 22px' }}>
                  {savingPw ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  )}
                  {savingPw ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          </SectionCard>
        </div>
      </div>

      <Toast msg={toast.msg} type={toast.type} />

      <style>{`
        @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .profile-layout {
          display: grid;
          grid-template-columns: 280px 1fr;
          gap: 24px;
          align-items: start;
        }
        @media (max-width: 900px) {
          .profile-layout { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 600px) {
          .pw-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
