import { useState, useEffect, useRef } from 'react';
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../../firebase';
import Modal from '../common/Modal';
import ConfirmDelete from '../common/ConfirmDelete';


const VIDEO_COLLECTION = 'videos';
const SUB_CAT_COLLECTION = 'subCategories';
const EMPTY_FORM = { label: '', subCategoryId: '', imageUrl: '', videoUrls: '', clearKey1: '', clearKey2: '', description: '', highlights: false, status: true };

/* ─── Toggle Switch ─────────────────────────────────────────────────────────── */
const Toggle = ({ value, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!value)}
    style={{
      width: '44px', height: '24px', borderRadius: '9999px', padding: '2px',
      background: value ? '#6366F1' : 'rgba(255,255,255,0.08)',
      transition: 'background 0.2s', display: 'flex', alignItems: 'center',
      border: `1px solid ${value ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.1)'}`,
      cursor: 'pointer', flexShrink: 0,
    }}
  >
    <span style={{
      width: '18px', height: '18px', borderRadius: '50%', background: '#fff',
      transform: value ? 'translateX(20px)' : 'translateX(0)',
      transition: 'transform 0.2s', display: 'block',
      boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
    }} />
  </button>
);

/* ─── Sub-Category Searchable Dropdown ─────────────────────────────────────── */
function SubCatDropdown({ options, value, onChange, placeholder = 'Select a sub category' }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selected = options.find(o => o.id === value);
  const filtered = options.filter(o =>
    o.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (opt) => {
    onChange(opt.id);
    setSearch('');
    setOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange('');
    setSearch('');
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {/* Trigger */}
      <div
        className="input"
        onClick={() => setOpen(o => !o)}
        style={{
          cursor: 'pointer', display: 'flex', alignItems: 'center',
          gap: '8px', minHeight: '42px', userSelect: 'none',
        }}
      >
        {selected ? (
          <>
            {/* Avatar */}
            {selected.imageUrl ? (
              <img src={selected.imageUrl} alt={selected.name}
                style={{ width: 26, height: 26, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }} />
            ) : (
              <div style={{
                width: 26, height: 26, borderRadius: 6, flexShrink: 0,
                background: 'var(--color-primary)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700,
              }}>
                {selected.name.charAt(0).toUpperCase()}
              </div>
            )}
            <span style={{ flex: 1, fontWeight: 600, fontSize: '14px' }}>{selected.name}</span>
            {/* Category pills under the name */}
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', flex: 2 }}>
              {(Array.isArray(selected.categories) ? selected.categories : [selected.categories])
                .filter(Boolean).map(cat => (
                  <span key={cat} style={{
                    background: 'rgba(99,102,241,.18)', color: 'var(--color-primary)',
                    borderRadius: 20, padding: '1px 8px', fontSize: 10, fontWeight: 600,
                  }}>{cat}</span>
                ))}
            </div>
            {/* Clear button */}
            <span onClick={handleClear}
              style={{ color: 'var(--color-text-muted)', fontSize: 18, lineHeight: 1, cursor: 'pointer', flexShrink: 0 }}>
              ×
            </span>
          </>
        ) : (
          <span style={{ color: 'var(--color-text-muted)', fontSize: '14px', flex: 1 }}>{placeholder}</span>
        )}
        <svg style={{ flexShrink: 0, transition: 'transform .2s', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>

      {/* Dropdown panel */}
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 999,
          background: 'var(--color-surface, #1e293b)', border: '1px solid var(--color-border)',
          borderRadius: '10px', boxShadow: '0 8px 32px rgba(0,0,0,.5)',
        }}>
          {/* Search inside dropdown */}
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--color-border)' }}>
            <input
              autoFocus
              className="input"
              style={{ padding: '7px 12px', fontSize: '13px' }}
              placeholder="Search sub categories…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onClick={e => e.stopPropagation()}
            />
          </div>

          <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '14px 16px', color: 'var(--color-text-muted)', fontSize: '13px' }}>
                {options.length === 0
                  ? 'No sub-categories found. Create one first.'
                  : 'No match found.'}
              </div>
            ) : (
              filtered.map(opt => {
                const isSelected = opt.id === value;
                return (
                  <div
                    key={opt.id}
                    onClick={() => handleSelect(opt)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '10px',
                      padding: '10px 14px', cursor: 'pointer',
                      background: isSelected ? 'rgba(99,102,241,.12)' : 'transparent',
                      transition: 'background .15s',
                    }}
                    onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--color-bg)'; }}
                    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                  >
                    {/* Avatar */}
                    {opt.imageUrl ? (
                      <img src={opt.imageUrl} alt={opt.name}
                        style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                    ) : (
                      <div style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        background: 'var(--color-primary)', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 13, fontWeight: 700,
                      }}>
                        {opt.name.charAt(0).toUpperCase()}
                      </div>
                    )}

                    {/* Name + category pills */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: isSelected ? 700 : 500, fontSize: '14px', marginBottom: 2 }}>{opt.name}</div>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {(Array.isArray(opt.categories) ? opt.categories : [opt.categories])
                          .filter(Boolean).map(cat => (
                            <span key={cat} style={{
                              background: 'rgba(99,102,241,.15)', color: 'var(--color-primary)',
                              borderRadius: 20, padding: '1px 8px', fontSize: 10, fontWeight: 600,
                            }}>{cat}</span>
                          ))}
                      </div>
                    </div>

                    {/* Checkmark */}
                    {isSelected && (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────────── */
export default function Videos() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editItem, setEditItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  const [items, setItems] = useState([]);
  const [subCats, setSubCats] = useState([]);   // from Firestore subCategories
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterSubCat, setFilterSubCat] = useState('');

  // ─── Fetch Sub-Categories (for dropdown) ─────────────────────────────────────
  const fetchSubCats = async () => {
    try {
      const snap = await getDocs(query(collection(db, SUB_CAT_COLLECTION), orderBy('createdAt', 'desc')));
      setSubCats(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('SubCat fetch error:', err);
    }
  };

  // ─── Fetch Videos ────────────────────────────────────────────────────────────
  const fetchVideos = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, VIDEO_COLLECTION), orderBy('createdAt', 'desc')));
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Video fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubCats();
    fetchVideos();
  }, []);

  // ─── Create ──────────────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.label.trim()) return;
    // Validate ClearKeys only when Active Status is FALSE
    if (!form.status && (!form.clearKey1?.trim() || !form.clearKey2?.trim())) {
      return;
    }
    setSaving(true);
    const linkedSubCat = subCats.find(s => s.id === form.subCategoryId);
    try {
      await addDoc(collection(db, VIDEO_COLLECTION), {
        label: form.label.trim(),
        subCategoryId: form.subCategoryId || null,
        subCategoryName: linkedSubCat?.name || null,
        imageUrl:        form.imageUrl.trim(),
        videoUrls:       form.videoUrls.trim()
                           ? form.videoUrls.split(/[\n,]+/).map(u => u.trim()).filter(Boolean)
                           : [],
        clearKey1:       form.clearKey1?.trim() || '',
        clearKey2:       form.clearKey2?.trim() || '',
        description:     form.description.trim() || '—',
        highlights:      form.highlights,
        status:          form.status ? 'Active' : 'Inactive',
        createdAt:       serverTimestamp(),
      });
      setForm(EMPTY_FORM);
      setCreateOpen(false);
      await fetchVideos();
    } catch (err) {
      console.error('Create error:', err);
    } finally {
      setSaving(false);
    }
  };

  // ─── Open Edit ───────────────────────────────────────────────────────────────
  const openEdit = (item) => {
    const isActive = item.status === 'Active' || item.status === true || (item.status === undefined && item.active !== false);
    setForm({
      label:          item.label,
      subCategoryId:  item.subCategoryId || '',
      imageUrl:       item.imageUrl || '',
      videoUrls:      Array.isArray(item.videoUrls) ? item.videoUrls.join('\n') : item.videoUrls || '',
      clearKey1:      item.clearKey1 || '',
      clearKey2:      item.clearKey2 || '',
      description:    item.description === '—' ? '' : item.description,
      highlights:     item.highlights || false,
      status:         isActive,
    });
    setEditItem(item);
    setEditOpen(true);
  };

  // ─── Save Edit ───────────────────────────────────────────────────────────────
  const handleEdit = async (e) => {
    e.preventDefault();
    if (!form.label.trim() || !editItem) return;
    // Validate ClearKeys only when Active Status is FALSE
    if (!form.status && (!form.clearKey1?.trim() || !form.clearKey2?.trim())) {
      return;
    }
    setSaving(true);
    const linkedSubCat = subCats.find(s => s.id === form.subCategoryId);
    try {
      await updateDoc(doc(db, VIDEO_COLLECTION, editItem.id), {
        label: form.label.trim(),
        subCategoryId: form.subCategoryId || null,
        subCategoryName: linkedSubCat?.name || null,
        imageUrl:        form.imageUrl.trim(),
        videoUrls:       form.videoUrls.trim()
                           ? form.videoUrls.split(/[\n,]+/).map(u => u.trim()).filter(Boolean)
                           : [],
        clearKey1:       form.clearKey1?.trim() || '',
        clearKey2:       form.clearKey2?.trim() || '',
        description:     form.description.trim() || '—',
        highlights:      form.highlights,
        status:          form.status ? 'Active' : 'Inactive',
      });
      setForm(EMPTY_FORM);
      setEditOpen(false);
      await fetchVideos();
    } catch (err) {
      console.error('Edit error:', err);
    } finally {
      setSaving(false);
    }
  };

  // ─── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteDoc(doc(db, VIDEO_COLLECTION, deleteItem.id));
      setDeleteOpen(false);
      setDeleteItem(null);
      await fetchVideos();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // ─── Filtered list ───────────────────────────────────────────────────────────
  const filtered = items.filter(it => {
    const matchSearch = it.label?.toLowerCase().includes(search.toLowerCase());
    const matchSub = !filterSubCat || it.subCategoryId === filterSubCat;
    return matchSearch && matchSub;
  });

  const fmtDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // ─── Shared Form Fields (inline JSX to avoid focus-loss) ─────────────────────
  const renderFormFields = () => (
    <>
      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Label
        </label>
        <input
          className="input"
          type="text"
          placeholder="Enter video label"
          value={form.label}
          onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
          required
        />
      </div>

      {/* Sub Category Dropdown — real data from Firestore */}
      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Sub Category
        </label>
        <SubCatDropdown
          options={subCats}
          value={form.subCategoryId}
          onChange={(id) => setForm(p => ({ ...p, subCategoryId: id }))}
          placeholder="Select a sub category"
        />
        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
          Sub-categories are loaded from your saved data.
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Image URL
        </label>
        <input
          className="input"
          type="url"
          placeholder="https://example.com/video-thumbnail.png"
          value={form.imageUrl}
          onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Video URLs</label>
        <textarea
          className="input"
          rows="3"
          placeholder={"https://example.com/video-1\nhttps://example.com/video-2"}
          value={form.videoUrls}
          onChange={e => setForm(p => ({ ...p, videoUrls: e.target.value }))}
          style={{ resize: 'vertical' }}
        />
        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
          Optional. Add one URL per line or separate multiple URLs with commas.
        </div>
      </div>

      {/* ClearKey DRM inputs — only visible and required when Active Status is FALSE */}
      {!form.status && (
        <>
          <div className="form-group animate-fade-in">
            <label className="form-label">
              <span style={{ color: 'var(--color-danger)' }}>*</span> clearKey1
            </label>
            <input
              className="input"
              type="text"
              placeholder="Enter clearKey1"
              value={form.clearKey1}
              onChange={e => setForm(p => ({ ...p, clearKey1: e.target.value }))}
              required
            />
          </div>

          <div className="form-group animate-fade-in">
            <label className="form-label">
              <span style={{ color: 'var(--color-danger)' }}>*</span> clearkey2
            </label>
            <input
              className="input"
              type="text"
              placeholder="Enter clearkey2"
              value={form.clearKey2}
              onChange={e => setForm(p => ({ ...p, clearKey2: e.target.value }))}
              required
            />
          </div>
        </>
      )}

      <div className="form-group">
        <label className="form-label">Description</label>
        <textarea
          className="input"
          rows="3"
          placeholder="Short description"
          value={form.description}
          onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
          style={{ resize: 'vertical' }}
        />
      </div>

      <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <label className="form-label" style={{ margin: 0 }}>Highlights</label>
        <Toggle value={form.highlights} onChange={v => setForm(p => ({ ...p, highlights: v }))} />
      </div>

      <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <label className="form-label" style={{ margin: 0 }}>Player Status</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className={`badge ${form.status ? 'badge-success' : 'badge-warning'}`}>
            {form.status ? 'M3U8' : 'MPD'}
          </span>
          <Toggle value={form.status} onChange={v => setForm(p => ({ ...p, status: v }))} />
        </div>
      </div>
    </>
  );

  return (
    <div className="page-wrapper animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Videos</h1>
          <p>Manage video records and sub-category links.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true); }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Video
        </button>
      </div>

      {/* Filter bar */}
      <div className="filter-bar">
        <div className="input-with-icon" style={{ flex: 1, minWidth: 200 }}>
          <svg className="input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="input"
            placeholder="Search videos…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Sub-category filter from real data */}
        <select
          className="input"
          style={{ width: 210 }}
          value={filterSubCat}
          onChange={e => setFilterSubCat(e.target.value)}
        >
          <option value="">All Sub Categories</option>
          {subCats.map(sc => (
            <option key={sc.id} value={sc.id}>{sc.name}</option>
          ))}
        </select>

        {(search || filterSubCat) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterSubCat(''); }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            Clear
          </button>
        )}
        <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--color-text-muted)' }}>
          {!loading && <span>{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>}
        </div>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '56px 0', color: 'var(--color-text-muted)' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                className="spin" style={{ margin: '0 auto', display: 'block' }}>
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <p style={{ marginTop: 10, fontSize: 13 }}>Loading videos…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 0', color: 'var(--color-text-muted)' }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(34,197,94,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round">
                  <rect x="2" y="4" width="14" height="16" rx="2" /><path d="M16 9l5.5-3.5v13L16 15" />
                </svg>
              </div>
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                {search || filterSubCat ? 'No results found' : 'No videos yet'}
              </p>
              <p style={{ fontSize: 13 }}>
                {search || filterSubCat ? 'No videos match your filter.' : 'Click "New Video" to add your first video.'}
              </p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ width: 44 }}>#</th>
                  <th>Label</th>
                  <th>Sub Category</th>
                  <th>Highlights</th>
                  <th>Player Status</th>
                  <th>Created</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => {
                  const linkedSub = subCats.find(s => s.id === item.subCategoryId);
                  return (
                    <tr key={item.id}>
                      <td style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>{idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.label} style={{ width: 46, height: 32, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }} onError={e => { e.target.style.display = 'none'; }} />
                          ) : (
                            <div style={{ width: 46, height: 32, borderRadius: 6, flexShrink: 0, background: 'linear-gradient(135deg, rgba(34,197,94,0.2) 0%, rgba(22,163,74,0.15) 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(34,197,94,0.2)' }}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ADE80" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--color-text-primary)' }}>{item.label}</div>
                            {item.videoUrls?.length > 0 && (
                              <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{item.videoUrls.length} URL{item.videoUrls.length > 1 ? 's' : ''}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        {linkedSub ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {linkedSub.imageUrl ? (
                              <img src={linkedSub.imageUrl} alt={linkedSub.name} style={{ width: 24, height: 24, borderRadius: 6, objectFit: 'cover' }} />
                            ) : (
                              <div style={{ width: 24, height: 24, borderRadius: 6, background: 'var(--color-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>{linkedSub.name.charAt(0).toUpperCase()}</div>
                            )}
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--color-text-primary)' }}>{linkedSub.name}</div>
                              <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginTop: 1 }}>
                                {(Array.isArray(linkedSub.categories) ? linkedSub.categories : [linkedSub.categories]).filter(Boolean).map(cat => (
                                  <span key={cat} className="badge badge-primary" style={{ fontSize: 9, padding: '1px 6px' }}>{cat}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>—</span>
                        )}
                      </td>

                      <td>
                        <span className={`badge ${item.highlights ? 'badge-success' : 'badge-warning'}`}>{item.highlights ? 'Yes' : 'No'}</span>
                      </td>
                      <td>
                        {(() => {
                          const isM3U8 = item.status === 'Active' || item.status === true || (item.status === undefined && item.active !== false);
                          return (
                            <span className={`badge ${isM3U8 ? 'badge-success' : 'badge-warning'}`}>
                              {isM3U8 ? 'M3U8' : 'MPD'}
                            </span>
                          );
                        })()}
                      </td>
                      <td style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap', fontSize: 13 }}>{fmtDate(item.createdAt)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button className="btn btn-outline btn-sm" style={{ padding: '5px 10px' }} onClick={() => openEdit(item)} title="Edit">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                          </button>
                          <button className="btn btn-sm" style={{ padding: '5px 10px', background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }} onClick={() => { setDeleteItem(item); setDeleteOpen(true); }} title="Delete">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Video">
        <form onSubmit={handleCreate}>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving || !form.label.trim()}>
              {saving ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Video">
        <form onSubmit={handleEdit}>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setEditOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving || !form.label.trim()}>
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
        itemName={deleteItem?.label ?? ''}
      />

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
