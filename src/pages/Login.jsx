import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';

// ── Login Loading Overlay ─────────────────────────────────────────────────────
function LoginLoading() {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'var(--color-bg, #0B0F1A)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 28,
      animation: 'loginFadeIn 0.3s ease',
    }}>
      {/* Logo */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 14,
        animation: 'loginFadeUp 0.5s ease',
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: 16,
          background: 'linear-gradient(135deg, #6366F1 0%, #7C3AED 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, fontWeight: 900, color: '#fff',
          letterSpacing: '-1px',
          boxShadow: '0 0 32px rgba(99,102,241,0.5)',
        }}>
          TP
        </div>
        <span style={{
          fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px',
          background: 'linear-gradient(135deg, #F8FAFC 30%, #94A3B8 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}>
          Task Pilot
        </span>
      </div>

      {/* Progress bar */}
      <div style={{
        width: 180,
        animation: 'loginFadeUp 0.5s ease 0.1s both',
      }}>
        <div style={{
          height: 3, background: 'rgba(255,255,255,0.06)',
          borderRadius: 99, overflow: 'hidden',
        }}>
          <div style={{
            height: '100%', borderRadius: 99,
            background: 'linear-gradient(90deg, #6366F1, #7C3AED)',
            animation: 'loginBar 1.2s ease-in-out infinite',
          }} />
        </div>
        <p style={{
          marginTop: 14, fontSize: 13, color: 'var(--color-text-muted, #64748B)',
          textAlign: 'center', fontWeight: 500,
        }}>
          Signing you in…
        </p>
      </div>

      <style>{`
        @keyframes loginFadeIn  { from { opacity:0 } to { opacity:1 } }
        @keyframes loginFadeUp  { from { opacity:0; transform:translateY(14px) } to { opacity:1; transform:translateY(0) } }
        @keyframes loginBar     {
          0%   { width: 0%;   margin-left: 0; }
          50%  { width: 70%;  margin-left: 0; }
          100% { width: 0%;   margin-left: 100%; }
        }
      `}</style>
    </div>
  );
}

// ── Login Page ────────────────────────────────────────────────────────────────
export default function Login({ setUser }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoggingIn(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      if (setUser) setUser(cred.user);
      // Small delay so user sees the loading screen
      setTimeout(() => navigate('/'), 600);
    } catch (err) {
      setLoggingIn(false);
      setError('Invalid email or password. Please try again.');
    }
  };

  if (loggingIn) return <LoginLoading />;

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '40px' }}>
            <div className="sidebar-logo-icon">TP</div>
            <span className="sidebar-logo-text" style={{ fontSize: '20px' }}>Task Pilot</span>
          </div>

          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '12px' }}>Welcome Back</div>
          <h2 style={{ fontSize: '36px', fontWeight: 800, marginBottom: '12px', letterSpacing: '-0.5px', lineHeight: 1.2 }}>
            Back to your <span style={{ color: 'var(--color-primary)' }}>best work.</span>
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: '40px', fontSize: '16px', lineHeight: 1.6 }}>
            Sign in to keep your tasks, updates, and priorities moving.
          </p>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: 10, padding: '12px 16px', marginBottom: 24,
              color: '#f87171', fontSize: 13, fontWeight: 500,
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group" style={{ marginBottom: '24px' }}>
              <label className="form-label" style={{ fontSize: '14px', marginBottom: '10px' }}>Email address</label>
              <div className="input-with-icon">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                <input
                  type="email"
                  className="input"
                  style={{ padding: '14px 16px 14px 48px', fontSize: '15px' }}
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <label className="form-label" style={{ marginBottom: 0, fontSize: '14px' }}>Password</label>
                <span style={{ fontSize: '14px', color: 'var(--color-primary)', cursor: 'pointer', fontWeight: 600 }}>Forgot password?</span>
              </div>
              <div className="input-with-icon">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <input
                  type="password"
                  className="input"
                  style={{ padding: '14px 16px 14px 48px', fontSize: '15px' }}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-gradient" style={{ padding: '16px', fontSize: '16px', letterSpacing: '0.5px' }}>
              Sign in to Task Pilot
            </button>

            <div style={{ textAlign: 'center', marginTop: '32px', fontSize: '15px', color: 'var(--color-text-secondary)' }}>
              New to Task Pilot? <Link to="/register" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Create an account</Link>
            </div>
          </form>
        </div>
      </div>

      <div className="auth-right">
        <div style={{ position: 'absolute', top: '-15%', right: '-15%', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(124,58,237,0.4) 0%, rgba(0,0,0,0) 70%)', filter: 'blur(60px)', borderRadius: '50%' }}></div>
        <div style={{ position: 'absolute', bottom: '-10%', left: '-10%', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(59,130,246,0.3) 0%, rgba(0,0,0,0) 70%)', filter: 'blur(60px)', borderRadius: '50%' }}></div>

        <div style={{ position: 'relative', zIndex: 10, maxWidth: '480px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '48px', fontWeight: 800, lineHeight: 1.1, marginBottom: '48px', textShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
            Your focus,<br />beautifully <span style={{ color: '#93c5fd' }}>organized.</span>
          </h1>

          <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(20px)', borderRadius: '24px', padding: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }}></div>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }}></div>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }}></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ height: '60px', background: 'rgba(255,255,255,0.08)', borderRadius: '12px', display: 'flex', alignItems: 'center', padding: '0 20px', gap: '16px' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ height: '8px', width: '60%', background: 'rgba(255,255,255,0.8)', borderRadius: '4px', marginBottom: '6px' }}></div>
                  <div style={{ height: '6px', width: '40%', background: 'rgba(255,255,255,0.4)', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div style={{ height: '60px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', display: 'flex', alignItems: 'center', padding: '0 20px', gap: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', border: '2px solid rgba(255,255,255,0.3)' }}></div>
                <div style={{ flex: 1 }}>
                  <div style={{ height: '8px', width: '70%', background: 'rgba(255,255,255,0.6)', borderRadius: '4px', marginBottom: '6px' }}></div>
                  <div style={{ height: '6px', width: '30%', background: 'rgba(255,255,255,0.3)', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div style={{ height: '60px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', display: 'flex', alignItems: 'center', padding: '0 20px', gap: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', border: '2px solid rgba(255,255,255,0.3)' }}></div>
                <div style={{ flex: 1 }}>
                  <div style={{ height: '8px', width: '50%', background: 'rgba(255,255,255,0.6)', borderRadius: '4px', marginBottom: '6px' }}></div>
                  <div style={{ height: '6px', width: '25%', background: 'rgba(255,255,255,0.3)', borderRadius: '4px' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
