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

      {/* ── Content Overview — single card ── */}
      {loading ? (
        <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 18, padding: 24 }}>
          <div className="skeleton" style={{ width: 160, height: 12, marginBottom: 20 }} />
          {[80, 60, 45].map(w => (
            <div key={w} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
              <div className="skeleton" style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ width: `${w}%`, height: 10, marginBottom: 8 }} />
                <div className="skeleton" style={{ width: '100%', height: 5, borderRadius: 99 }} />
              </div>
              <div className="skeleton" style={{ width: 32, height: 14 }} />
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 18,
          overflow: 'hidden',
        }}>
          {/* Card header */}
          <div style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexWrap: 'wrap', gap: 8,
          }}>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>Content Overview</h2>
              <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginTop: 3 }}>
                {totalItems} total items across all content types
              </p>
            </div>
            {/* Big total badge */}
            <div style={{
              display: 'flex', alignItems: 'baseline', gap: 6,
              padding: '6px 18px', borderRadius: 99,
              background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
            }}>
              <span style={{ fontSize: 24, fontWeight: 800, color: '#A5B4FC', letterSpacing: '-1px' }}>{totalItems}</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>total</span>
            </div>
          </div>

          {/* Stacked multicolor bar */}
          <div style={{ padding: '16px 24px 4px' }}>
            <div style={{ height: 10, borderRadius: 99, overflow: 'hidden', display: 'flex', gap: 2 }}>
              {[
                { count: counts.categories,    color: '#6366F1' },
                { count: counts.subCategories, color: '#8B5CF6' },
                { count: counts.videos,        color: '#22C55E' },
              ].map((seg, i) => {
                const w = totalItems > 0 ? (seg.count / totalItems) * 100 : 0;
                return w > 0 ? (
                  <div key={i} style={{
                    height: '100%',
                    width: `${w}%`,
                    background: seg.color,
                    borderRadius: 99,
                    transition: 'width 1s ease',
                    boxShadow: `0 0 8px ${seg.color}60`,
                  }} />
                ) : null;
              })}
            </div>
          </div>

          {/* Rows */}
          <div style={{ padding: '4px 24px 20px' }}>
            {[
              { label: 'Categories',     count: counts.categories,    color: '#6366F1', path: '/category',
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg> },
              { label: 'Sub Categories', count: counts.subCategories, color: '#8B5CF6', path: '/sub-category',
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16" /><path d="M8 12h12" /><path d="M4 6v12" /></svg> },
              { label: 'Videos',         count: counts.videos,        color: '#22C55E', path: '/videos',
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round"><rect x="2" y="4" width="14" height="16" rx="2" /><path d="M16 9l5.5-3.5v13L16 15" /></svg> },
            ].map((row, idx, arr) => {
              const pct = totalItems > 0 ? Math.round((row.count / totalItems) * 100) : 0;
              return (
                <div
                  key={row.label}
                  onClick={() => navigate(row.path)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    padding: '14px 0',
                    borderBottom: idx < arr.length - 1 ? '1px solid var(--color-border-light)' : 'none',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{
                    width: 34, height: 34, borderRadius: 9, flexShrink: 0,
                    background: `${row.color}18`, border: `1px solid ${row.color}28`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>{row.icon}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)' }}>{row.label}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                        <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{pct}%</span>
                        <span style={{ fontSize: 14, fontWeight: 700, color: row.color }}>{row.count}</span>
                      </div>
                    </div>
                    <div style={{ height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: row.color, borderRadius: 99, transition: 'width 1s ease', minWidth: row.count > 0 ? 8 : 0 }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
      `}</style>
    </div>
  );
}
