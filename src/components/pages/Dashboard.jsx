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

// ── Donut Ring Progress ────────────────────────────────────────────────────────
function DonutRing({ pct, color, size = 80 }) {
  const r = 30;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width={size} height={size} viewBox="0 0 70 70">
      <circle cx="35" cy="35" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" />
      <circle
        cx="35" cy="35" r={r} fill="none"
        stroke={color} strokeWidth="7"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 35 35)"
        style={{ transition: 'stroke-dasharray 1s ease' }}
      />
      <text x="35" y="40" textAnchor="middle" fontSize="13" fontWeight="700" fill={color}>{pct}%</text>
    </svg>
  );
}

// ── Content Distribution Card ──────────────────────────────────────────────────
function DistributionCard({ label, count, total, color, icon, onClick }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? `${color}0d` : 'var(--color-surface)',
        border: `1px solid ${hovered ? color + '40' : 'var(--color-border)'}`,
        borderRadius: 16,
        padding: '20px',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        transform: hovered ? 'translateY(-2px)' : 'none',
        boxShadow: hovered ? `0 8px 24px rgba(0,0,0,0.3)` : 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
      }}
    >
      <DonutRing pct={pct} color={color} size={72} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: `${color}18`, border: `1px solid ${color}28`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>{icon}</div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)' }}>{label}</span>
        </div>
        <div style={{ fontSize: 26, fontWeight: 800, color, letterSpacing: '-1px', lineHeight: 1 }}>{count}</div>
        <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)', marginTop: 4 }}>
          {pct}% of total content
        </div>
        {/* bar */}
        <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 99, marginTop: 10, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 1s ease', minWidth: count > 0 ? 8 : 0 }} />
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

  const distItems = [
    {
      label: 'Categories',
      count: counts.categories,
      color: '#6366F1',
      onClick: () => navigate('/category'),
      icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>,
    },
    {
      label: 'Sub Categories',
      count: counts.subCategories,
      color: '#8B5CF6',
      onClick: () => navigate('/sub-category'),
      icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16" /><path d="M8 12h12" /><path d="M4 6v12" /></svg>,
    },
    {
      label: 'Videos',
      count: counts.videos,
      color: '#22C55E',
      onClick: () => navigate('/videos'),
      icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round"><rect x="2" y="4" width="14" height="16" rx="2" /><path d="M16 9l5.5-3.5v13L16 15" /></svg>,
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

      {/* ── Content Distribution ── */}
      <div style={{ marginBottom: 20 }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 16, flexWrap: 'wrap', gap: 8,
        }}>
          <div>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
              Content Distribution
            </h2>
            <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginTop: 3 }}>
              {loading ? 'Loading…' : `${totalItems} total items across all content types`}
            </p>
          </div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '5px 12px', borderRadius: 99,
            background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
            fontSize: 12, fontWeight: 700, color: '#818CF8',
          }}>
            Total: {loading ? '—' : totalItems}
          </div>
        </div>

        {loading ? (
          <div className="dashboard-dist-grid">
            {[1,2,3].map(i => (
              <div key={i} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 16, padding: 20, display: 'flex', gap: 16, alignItems: 'center' }}>
                <div className="skeleton" style={{ width: 72, height: 72, borderRadius: '50%', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div className="skeleton" style={{ width: '60%', height: 10, marginBottom: 10 }} />
                  <div className="skeleton" style={{ width: '35%', height: 26, marginBottom: 8 }} />
                  <div className="skeleton" style={{ width: '100%', height: 4, borderRadius: 99 }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="dashboard-dist-grid">
            {distItems.map(item => (
              <DistributionCard key={item.label} {...item} total={totalItems} />
            ))}
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .dashboard-dist-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        @media (max-width: 900px) {
          .dashboard-dist-grid { grid-template-columns: 1fr 1fr !important; }
        }
        @media (max-width: 560px) {
          .dashboard-dist-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
