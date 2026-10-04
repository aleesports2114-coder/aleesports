import { useState, useEffect, useCallback } from 'react';
import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '../../firebase';

const API_URL = 'https://dev-zone-streaming-panel.vercel.app/nested-content';

// ── Icons ──────────────────────────────────────────────────────────────────────
const ChevronIcon = ({ open }) => (
  <svg
    width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    style={{ transition: 'transform 0.25s', transform: open ? 'rotate(90deg)' : 'rotate(0deg)', flexShrink: 0 }}
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const VideoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

const FolderIcon = ({ color = 'var(--color-primary)' }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

const Badge = ({ count, color = 'var(--color-primary)', bg = 'var(--color-primary-glow)' }) => (
  <span style={{
    fontSize: '11px', fontWeight: 700, padding: '2px 8px',
    borderRadius: 'var(--radius-full)', background: bg, color,
    marginLeft: 8, flexShrink: 0
  }}>
    {count}
  </span>
);


// ── Video Row ──────────────────────────────────────────────────────────────────
function VideoRow({ video }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '10px 14px', borderRadius: 'var(--radius-md)',
      background: 'var(--color-surface-2)',
      border: '1px solid var(--color-border-light)',
      marginBottom: 6, transition: 'background var(--transition)',
    }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--color-surface-3)'}
      onMouseLeave={e => e.currentTarget.style.background = 'var(--color-surface-2)'}
    >
      {/* Thumbnail */}
      {video.thumbnail ? (
        <img src={video.thumbnail} alt="" style={{
          width: 48, height: 32, objectFit: 'cover',
          borderRadius: 'var(--radius-sm)', flexShrink: 0, background: '#000'
        }} onError={e => { e.target.style.display = 'none'; }} />
      ) : (
        <div style={{
          width: 48, height: 32, borderRadius: 'var(--radius-sm)',
          background: 'rgba(59,130,246,0.1)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          color: 'var(--color-primary)'
        }}>
          <VideoIcon />
        </div>
      )}

      {/* Label */}
      <span style={{
        fontSize: '13px', color: 'var(--color-text-primary)',
        fontWeight: 500, flex: 1, minWidth: 0,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
      }}>
        {video.label || video.id}
      </span>

      {/* URL badge */}
      {video.url ? (
        <span style={{
          fontSize: '11px', padding: '2px 8px', borderRadius: 'var(--radius-full)',
          background: 'var(--color-success-bg)', color: 'var(--color-success)',
          fontWeight: 600, flexShrink: 0
        }}>● LIVE</span>
      ) : (
        <span style={{
          fontSize: '11px', padding: '2px 8px', borderRadius: 'var(--radius-full)',
          background: 'var(--color-danger-bg)', color: 'var(--color-danger)',
          fontWeight: 600, flexShrink: 0
        }}>No URL</span>
      )}

      {/* Highlights */}
      {video.highlights && (
        <span style={{
          fontSize: '11px', padding: '2px 8px', borderRadius: 'var(--radius-full)',
          background: 'var(--color-warning-bg)', color: 'var(--color-warning)',
          fontWeight: 600, flexShrink: 0
        }}>★ HL</span>
      )}
    </div>
  );
}

// ── SubCategory Block ──────────────────────────────────────────────────────────
function SubCategoryBlock({ sub }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ marginBottom: 6 }}>
      {/* SubCat Header */}
      <div
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
          borderRadius: 'var(--radius-md)', cursor: 'pointer',
          background: open ? 'rgba(124,58,237,0.07)' : 'transparent',
          border: '1px solid ' + (open ? 'rgba(124,58,237,0.2)' : 'transparent'),
          transition: 'all var(--transition)',
          userSelect: 'none',
        }}
        onMouseEnter={e => { if (!open) e.currentTarget.style.background = 'var(--color-surface-2)'; }}
        onMouseLeave={e => { if (!open) e.currentTarget.style.background = 'transparent'; }}
      >
        <ChevronIcon open={open} />
        {sub.subcategory_thumbnail ? (
          <img src={sub.subcategory_thumbnail} alt="" style={{
            width: 28, height: 28, objectFit: 'cover',
            borderRadius: 'var(--radius-sm)', flexShrink: 0
          }} onError={e => { e.target.style.display = 'none'; }} />
        ) : (
          <FolderIcon color="var(--color-purple)" />
        )}
        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)', flex: 1 }}>
          {sub.subcategory_name}
        </span>
        <Badge
          count={`${sub.videos?.length ?? 0} videos`}
          color="var(--color-purple)"
          bg="rgba(124,58,237,0.1)"
        />
      </div>

      {/* Videos */}
      {open && (
        <div style={{ paddingLeft: 32, paddingTop: 6 }}>
          {sub.videos?.length > 0 ? (
            sub.videos.map(v => <VideoRow key={v.video_id || v.id} video={v} />)
          ) : (
            <div style={{ padding: '12px 14px', color: 'var(--color-text-muted)', fontSize: '13px' }}>
              No videos
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Category Block ─────────────────────────────────────────────────────────────
function CategoryBlock({ cat }) {
  const [open, setOpen] = useState(false);
  const totalVideos = cat.subcategories?.reduce((acc, s) => acc + (s.videos?.length ?? 0), 0) ?? 0;

  return (
    <div style={{
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-lg)', marginBottom: 12,
      background: 'var(--color-surface)', overflow: 'hidden',
      boxShadow: 'var(--shadow-sm)',
    }}>
      {/* Cat Header */}
      <div
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px',
          cursor: 'pointer', background: open
            ? 'linear-gradient(135deg, rgba(59,130,246,0.06) 0%, rgba(124,58,237,0.04) 100%)'
            : 'var(--color-surface)',
          transition: 'background var(--transition)', userSelect: 'none',
          borderBottom: open ? '1px solid var(--color-border)' : 'none',
        }}
        onMouseEnter={e => { if (!open) e.currentTarget.style.background = 'var(--color-surface-2)'; }}
        onMouseLeave={e => { if (!open) e.currentTarget.style.background = 'var(--color-surface)'; }}
      >
        <ChevronIcon open={open} />
        {cat.category_thumbnail ? (
          <img src={cat.category_thumbnail} alt="" style={{
            width: 36, height: 36, objectFit: 'cover',
            borderRadius: 'var(--radius-md)', flexShrink: 0
          }} onError={e => { e.target.style.display = 'none'; }} />
        ) : (
          <div style={{
            width: 36, height: 36, borderRadius: 'var(--radius-md)',
            background: 'var(--color-primary-glow)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <FolderIcon />
          </div>
        )}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--color-text-primary)' }}>
            {cat.category_name}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: 2 }}>
            ID: {cat.category_id}
          </div>
        </div>
        <Badge count={`${cat.subcategories?.length ?? 0} subs`} />
        <Badge count={`${totalVideos} videos`} color="var(--color-success)" bg="var(--color-success-bg)" />
      </div>

      {/* SubCategories */}
      {open && (
        <div style={{ padding: '12px 16px' }}>
          {cat.subcategories?.length > 0 ? (
            cat.subcategories.map(sub => (
              <SubCategoryBlock key={sub.subcategory_id} sub={sub} />
            ))
          ) : (
            <div style={{ padding: 16, color: 'var(--color-text-muted)', fontSize: '13px' }}>
              No sub-categories
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Dashboard ──────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [counts, setCounts]       = useState({ categories: 0, subCategories: 0, videos: 0 });
  const [nestedData, setNested]   = useState([]);
  const [loadingCounts, setLC]    = useState(true);
  const [loadingNested, setLN]    = useState(true);
  const [nestedError, setNE]      = useState(null);
  const [search, setSearch]       = useState('');

  // Firestore counts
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
        setLC(false);
      }
    }
    fetchCounts();
  }, []);

  // Fetch nested data from /nested-content — already in Category→SubCategory→Videos format
  const fetchNested = useCallback(async () => {
    setLN(true); setNE(null);
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`API responded with status ${res.status}`);
      const data = await res.json();
      // API returns { app_name, videos: [...nested...] } — use directly
      setNested(Array.isArray(data.videos) ? data.videos : []);
    } catch (err) {
      setNE('Failed to load data from API. Check your connection.');
      console.error('fetchNested error:', err);
    } finally {
      setLN(false);
    }
  }, []);

  useEffect(() => { fetchNested(); }, [fetchNested]);

  // Search filter
  const filtered = nestedData.filter(cat =>
    cat.category_name?.toLowerCase().includes(search.toLowerCase())
  );

  const Spinner = () => (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        style={{ animation: 'spin 1s linear infinite' }}>
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
      <p style={{ marginTop: 12, fontSize: '14px' }}>Loading…</p>
    </div>
  );

  return (
    <div className="page-wrapper">
      {/* ── Header ── */}
      <div className="page-header" style={{ marginBottom: 32 }}>
        <div>
          <h1>Dashboard Overview</h1>
          <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)' }}>
            Welcome back to your control center.
          </p>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      {loadingCounts ? <Spinner /> : (
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 'var(--space-lg)', marginBottom: 'var(--space-xl)'
        }}>
          {[
            { label: 'Categories',     count: counts.categories,    color: 'var(--color-primary)', bg: 'rgba(59,130,246,0.12)' },
            { label: 'Sub Categories', count: counts.subCategories, color: 'var(--color-purple)',  bg: 'rgba(124,58,237,0.12)' },
            { label: 'Videos',         count: counts.videos,        color: 'var(--color-success)', bg: 'rgba(16,185,129,0.12)'  },
          ].map(({ label, count, color, bg }) => (
            <div key={label} className="card" style={{
              padding: '24px', display: 'flex', flexDirection: 'column',
              gap: 12, position: 'relative', overflow: 'hidden'
            }}>
              <div style={{ fontSize: '13px', fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.5px', color: 'var(--color-text-secondary)' }}>
                {label}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)',
                  background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FolderIcon color={color} />
                </div>
                <span style={{ fontSize: '40px', fontWeight: 800, color: 'var(--color-text-primary)', lineHeight: 1 }}>
                  {count}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Nested Content Section ── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {/* Section Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 12,
          background: 'linear-gradient(135deg, rgba(59,130,246,0.04) 0%, rgba(124,58,237,0.04) 100%)'
        }}>
          <div>
            <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
              📂 Nested Content Tree
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: 4 }}>
              Category → Sub-Category → Videos
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Search */}
            <div style={{ position: 'relative' }}>
              <svg style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
                color: 'var(--color-text-muted)' }} width="14" height="14" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text" placeholder="Search category…" value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  paddingLeft: 32, paddingRight: 12, paddingTop: 8, paddingBottom: 8,
                  fontSize: '13px', borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface)', color: 'var(--color-text-primary)',
                  outline: 'none', width: 200,
                }}
              />
            </div>
            {/* Refresh */}
            <button onClick={fetchNested} style={{
              padding: '8px 16px', borderRadius: 'var(--radius-md)',
              background: 'var(--color-primary)', color: '#fff',
              border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600,
              display: 'flex', alignItems: 'center', gap: 6,
              transition: 'opacity var(--transition)',
            }} onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
               onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '20px 24px' }}>
          {loadingNested ? <Spinner /> : nestedError ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-danger)' }}>
              <p style={{ fontSize: '14px' }}>⚠️ {nestedError}</p>
              <button onClick={fetchNested} style={{
                marginTop: 12, padding: '8px 20px', borderRadius: 'var(--radius-md)',
                background: 'var(--color-danger)', color: '#fff', border: 'none',
                cursor: 'pointer', fontWeight: 600
              }}>Retry</button>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-text-muted)', fontSize: '14px' }}>
              {search ? `"${search}" ke liye koi category nahi mili.` : 'No data available.'}
            </div>
          ) : (
            filtered.map(cat => <CategoryBlock key={cat.category_id} cat={cat} />)
          )}
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
