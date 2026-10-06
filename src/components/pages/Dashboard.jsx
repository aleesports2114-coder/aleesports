import { useState, useEffect } from 'react';
import { collection, getCountFromServer } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { db } from '../../firebase';

// ── Skeleton ─────────────────────────────────────────────────────────────────
const StatSkeleton = () => (
  <div style={{
    background: 'var(--color-surface)', border: '1px solid var(--color-border)',
    borderRadius: 16, padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="skeleton" style={{ width: 80, height: 10 }} />
      <div className="skeleton" style={{ width: 52, height: 34 }} />
      <div className="skeleton" style={{ width: 110, height: 9 }} />
    </div>
    <div className="skeleton" style={{ width: 52, height: 52, borderRadius: 14 }} />
  </div>
);

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, count, sub, icon, gradient, glowColor, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className="stat-card"
      style={{ cursor: onClick ? 'pointer' : 'default',
        transform: hovered ? 'translateY(-3px)' : 'translateY(0)',
        borderColor: hovered ? `${glowColor}35` : 'var(--color-border)',
        boxShadow: hovered ? `0 12px 32px rgba(0,0,0,0.4), 0 0 0 1px ${glowColor}20` : 'var(--shadow-sm)',
        transition: 'all 0.2s ease',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
    >
      <div className="stat-info">
        <div className="stat-label">{label}</div>
        <div className="stat-value" style={{
          background: gradient,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          marginTop: 4,
        }}>
          {count}
        </div>
        <div className="stat-sub" style={{ marginTop: 4 }}>{sub}</div>
      </div>
      <div className="stat-icon-wrap" style={{
        background: `${glowColor}15`,
        border: `1px solid ${glowColor}28`,
        boxShadow: `0 0 18px ${glowColor}18`,
      }}>
        {icon}
      </div>
    </div>
  );
}

// ── Quick Action Card ─────────────────────────────────────────────────────────
function QuickAction({ label, desc, icon, gradient, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        padding: '16px 18px',
        background: hovered ? 'rgba(255,255,255,0.04)' : 'var(--color-surface)',
        border: `1px solid ${hovered ? 'rgba(99,102,241,0.3)' : 'var(--color-border)'}`,
        borderRadius: 12,
        cursor: 'pointer',
        transition: 'all 0.18s ease',
        transform: hovered ? 'translateY(-2px)' : 'none',
        textAlign: 'left', width: '100%',
        boxShadow: hovered ? '0 8px 20px rgba(0,0,0,0.3)' : 'none',
      }}
    >
      <div style={{
        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
        background: gradient,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: hovered ? `0 4px 12px rgba(99,102,241,0.3)` : 'none',
        transition: 'box-shadow 0.18s',
      }}>
        {icon}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{desc}</div>
      </div>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" style={{ marginLeft: 'auto', flexShrink: 0, opacity: hovered ? 1 : 0.4, transition: 'opacity 0.18s' }}>
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </button>
  );
}

// ── Overview Row ──────────────────────────────────────────────────────────────
function OverviewRow({ label, count, max, color, icon }) {
  const pct = max > 0 ? Math.round((count / max) * 100) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--color-border-light)' }}>
      <div style={{
        width: 36, height: 36, borderRadius: 9, flexShrink: 0,
        background: `${color}18`, border: `1px solid ${color}28`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)' }}>{label}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color }}>
            {count} <span style={{ fontWeight: 400, color: 'var(--color-text-muted)', fontSize: 11 }}>items</span>
          </span>
        </div>
        <div style={{ height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.8s ease', minWidth: count > 0 ? 12 : 0 }} />
        </div>
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [counts, setCounts] = useState({ categories: 0, subCategories: 0, videos: 0 });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchCounts() {
      try {
        const [catSnap, subSnap, vidSnap] = await Promise.all([
          getCountFromServer(collection(db, 'categories')),
          getCountFromServer(collection(db, 'subCategories')),
          getCountFromServer(collection(db, 'videos')),
        ]);
        setCounts({
          categories:    catSnap.data().count,
          subCategories: subSnap.data().count,
          videos:        vidSnap.data().count,
        });
      } catch (err) {
        console.error('Count error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchCounts();
  }, []);

  const totalItems = counts.categories + counts.subCategories + counts.videos;

  const statCards = [
    {
      label: 'CATEGORIES',
      count: counts.categories,
      sub: 'Total categories',
      gradient: 'linear-gradient(135deg, #6366F1, #818CF8)',
      glowColor: '#6366F1',
      onClick: () => navigate('/category'),
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>,
    },
    {
      label: 'SUB CATEGORIES',
      count: counts.subCategories,
      sub: 'Total sub categories',
      gradient: 'linear-gradient(135deg, #7C3AED, #A78BFA)',
      glowColor: '#7C3AED',
      onClick: () => navigate('/sub-category'),
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16" /><path d="M8 12h12" /><path d="M12 18h8" /><path d="M4 6v12" /><path d="M8 12v6" /></svg>,
    },
    {
      label: 'VIDEOS',
      count: counts.videos,
      sub: 'Total videos',
      gradient: 'linear-gradient(135deg, #22C55E, #4ADE80)',
      glowColor: '#22C55E',
      onClick: () => navigate('/videos'),
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="14" height="16" rx="2" /><path d="M16 9l5.5-3.5v13L16 15" /></svg>,
    },
  ];

  const quickActions = [
    {
      label: 'Add Category',
      desc: 'Create a new content category',
      gradient: 'linear-gradient(135deg, #6366F1, #7C3AED)',
      onClick: () => navigate('/category'),
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    },
    {
      label: 'Add Sub Category',
      desc: 'Link a sub-category to an existing category',
      gradient: 'linear-gradient(135deg, #7C3AED, #8B5CF6)',
      onClick: () => navigate('/sub-category'),
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    },
    {
      label: 'Add Video',
      desc: 'Upload a new video to a sub-category',
      gradient: 'linear-gradient(135deg, #22C55E, #16A34A)',
      onClick: () => navigate('/videos'),
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><rect x="2" y="4" width="14" height="16" rx="2" /><path d="M16 9l5.5-3.5v13L16 15" /></svg>,
    },
    {
      label: 'Send Notification',
      desc: 'Push a notification to all users',
      gradient: 'linear-gradient(135deg, #F59E0B, #D97706)',
      onClick: () => navigate('/notifications'),
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
    },
    {
      label: 'Manage Alerts',
      desc: 'Control active system alerts',
      gradient: 'linear-gradient(135deg, #EF4444, #DC2626)',
      onClick: () => navigate('/alerts'),
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r="0.5" fill="currentColor"/></svg>,
    },
  ];

  return (
    <div className="page-wrapper animate-fade-in">
      {/* ── Header ── */}
      <div className="page-header">
        <div>
          <h1 style={{
            background: 'linear-gradient(135deg, #F8FAFC 30%, #94A3B8 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
          }}>
            Dashboard Overview
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13.5, marginTop: 3 }}>
            Manage your content and platform data from one powerful workspace.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '6px 12px', borderRadius: 99,
            background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)',
            fontSize: 12, fontWeight: 600, color: '#22C55E',
          }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22C55E', animation: 'pulse 2s infinite' }} />
            System Operational
          </span>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stat-cards" style={{ marginBottom: 28 }}>
        {loading ? (
          <><StatSkeleton /><StatSkeleton /><StatSkeleton /></>
        ) : (
          statCards.map(card => <StatCard key={card.label} {...card} />)
        )}
      </div>

      {/* ── Quick Actions + Overview row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, marginBottom: 0 }}>

        {/* Quick Actions */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px 14px', borderBottom: '1px solid var(--color-border)' }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              Quick Actions
            </h2>
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>Jump directly to common tasks</p>
          </div>
          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {quickActions.map(a => <QuickAction key={a.label} {...a} />)}
          </div>
        </div>

        {/* Platform Overview */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px 14px', borderBottom: '1px solid var(--color-border)' }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
              Content Overview
            </h2>
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>
              {loading ? 'Loading…' : `${totalItems} total items`}
            </p>
          </div>
          <div style={{ padding: '4px 20px 16px' }}>
            {loading ? (
              <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[80, 60, 45].map(w => (
                  <div key={w} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
                    <div className="skeleton" style={{ width: 36, height: 36, borderRadius: 9, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div className="skeleton" style={{ width: `${w}%`, height: 10, marginBottom: 8 }} />
                      <div className="skeleton" style={{ width: '100%', height: 5, borderRadius: 99 }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <OverviewRow
                  label="Categories"
                  count={counts.categories}
                  max={Math.max(counts.categories, counts.subCategories, counts.videos, 1)}
                  color="#6366F1"
                  icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>}
                />
                <OverviewRow
                  label="Sub Categories"
                  count={counts.subCategories}
                  max={Math.max(counts.categories, counts.subCategories, counts.videos, 1)}
                  color="#8B5CF6"
                  icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16" /><path d="M8 12h12" /><path d="M4 6v12" /></svg>}
                />
                <OverviewRow
                  label="Videos"
                  count={counts.videos}
                  max={Math.max(counts.categories, counts.subCategories, counts.videos, 1)}
                  color="#22C55E"
                  icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round"><rect x="2" y="4" width="14" height="16" rx="2" /><path d="M16 9l5.5-3.5v13L16 15" /></svg>}
                />
                <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--color-border-light)' }}>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Platform Items</div>
                  <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-1px', color: 'var(--color-text-primary)' }}>{totalItems}</div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Responsive override for the grid */}
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        @media (max-width: 900px) {
          .dashboard-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
