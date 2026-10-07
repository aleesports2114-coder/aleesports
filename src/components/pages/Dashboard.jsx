import { useState, useEffect } from 'react';
import { collection, getCountFromServer, query, orderBy, limit, getDocs, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { db } from '../../firebase';
import Modal from '../common/Modal';
import ConfirmDelete from '../common/ConfirmDelete';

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
  const [latestCategories, setLatestCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // CRUD State for Categories
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [form, setForm] = useState({ name: '', imageUrl: '', description: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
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

      const q = query(collection(db, 'categories'), orderBy('createdAt', 'desc'), limit(5));
      const latestSnap = await getDocs(q);
      const cats = latestSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setLatestCategories(cats);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Open Edit ─────────────────────────────────────────────────────────────
  const openEdit = (item, e) => {
    e.stopPropagation();
    setForm({
      name:        item.name,
      imageUrl:    item.imageUrl || '',
      description: item.description === '—' ? '' : (item.description || ''),
    });
    setEditItem(item);
    setEditOpen(true);
  };

  // ── Save Edit ─────────────────────────────────────────────────────────────
  const handleEdit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !editItem) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'categories', editItem.id), {
        name:        form.name.trim(),
        imageUrl:    form.imageUrl.trim(),
        description: form.description.trim() || '—',
      });
      setForm({ name: '', imageUrl: '', description: '' });
      setEditOpen(false);
      await fetchData();
    } catch (err) {
      console.error('Edit error:', err);
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteDoc(doc(db, 'categories', deleteItem.id));
      setDeleteOpen(false);
      setDeleteItem(null);
      await fetchData();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // ── Format timestamp ──────────────────────────────────────────────────────
  const fmtDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // ── Form Fields ───────────────────────────────────────────────────────────
  const renderFormFields = () => (
    <>
      <div className="form-group">
        <label className="form-label"><span style={{ color: 'var(--color-danger)' }}>*</span> Name</label>
        <input
          className="input"
          type="text"
          placeholder="Enter category name"
          value={form.name}
          onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
          required
        />
      </div>
      <div className="form-group">
        <label className="form-label">Image URL</label>
        <input
          className="input"
          type="url"
          placeholder="https://example.com/image.png"
          value={form.imageUrl}
          onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
        />
      </div>
      <div className="form-group">
        <label className="form-label">Description</label>
        <textarea
          className="input"
          rows="4"
          placeholder="Short description"
          value={form.description}
          onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
          style={{ resize: 'vertical' }}
        />
      </div>
    </>
  );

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

      {/* ── Recent Categories ── */}
      <div className="card" style={{ padding: '20px', background: 'var(--color-surface)', borderRadius: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            Recent Categories
          </h2>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  background: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  padding: '8px 12px 8px 32px',
                  borderRadius: 8,
                  fontSize: 13,
                  color: 'var(--color-text-primary)',
                  outline: 'none',
                  width: '100%',
                  maxWidth: '200px'
                }}
              />
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}>
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
            <button 
              onClick={() => navigate('/category')}
              className="btn" 
              style={{ background: 'rgba(99,102,241,0.1)', color: '#818CF8', border: '1px solid rgba(99,102,241,0.2)' }}
            >
              See All
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="skeleton" style={{ width: '100%', height: 48, borderRadius: 8 }} />
            <div className="skeleton" style={{ width: '100%', height: 48, borderRadius: 8 }} />
            <div className="skeleton" style={{ width: '100%', height: 48, borderRadius: 8 }} />
          </div>
        ) : latestCategories.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--color-text-muted)', fontSize: 13 }}>
            No categories found.
          </div>
        ) : (
          <div className="table-wrap">
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 44 }}>#</th>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Created</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {latestCategories
                    .filter(cat => (cat.name || '').toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((item, idx) => (
                      <tr key={item.id}>
                        <td style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>{idx + 1}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                                onError={e => { e.target.style.display = 'none'; }}
                              />
                            ) : (
                              <div style={{
                                width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                                background: 'linear-gradient(135deg, rgba(99,102,241,0.25) 0%, rgba(124,58,237,0.2) 100%)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: '#A5B4FC', fontWeight: 700, fontSize: 13,
                                border: '1px solid rgba(99,102,241,0.2)',
                              }}>
                                {item.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span style={{ fontWeight: 600, fontSize: 13.5 }}>{item.name}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--color-text-muted)', maxWidth: 260, fontSize: 13 }}>
                          <span style={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {item.description}
                          </span>
                        </td>
                        <td style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap', fontSize: 13 }}>
                          {fmtDate(item.createdAt)}
                        </td>
                        <td>
                          <span className={`badge ${item.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                            {item.status || 'Active'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={(e) => openEdit(item, e)}
                              title="Edit"
                              style={{ padding: '5px 10px' }}
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                              </svg>
                            </button>
                            <button
                              className="btn btn-sm"
                              style={{ padding: '5px 10px', background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}
                              onClick={(e) => { e.stopPropagation(); setDeleteItem(item); setDeleteOpen(true); }}
                              title="Delete"
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                                <path d="M10 11v6M14 11v6"/>
                                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {latestCategories.filter(cat => (cat.name || '').toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--color-text-muted)', fontSize: 13 }}>
                  No categories match your search.
                </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Category">
        <form onSubmit={handleEdit}>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setEditOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDelete
        isOpen={deleteOpen}
        onClose={() => { setDeleteOpen(false); setDeleteItem(null); }}
        onConfirm={handleDelete}
        itemName={deleteItem?.name ?? ''}
      />

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
      `}</style>
    </div>
  );
}

