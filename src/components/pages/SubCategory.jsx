import { useState, useEffect, useRef } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../../services/api';
import Modal from '../common/Modal';
import ConfirmDelete from '../common/ConfirmDelete';

const SUB_API = '/api/subcategories';
const CAT_API = '/api/categories';
const EMPTY_FORM = { selectedCategories: [], name: '', imageUrl: '', description: '', status: true };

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

/* ─── Multi-Select Dropdown Component ──────────────────────────────────────── */
function MultiSelectDropdown({ options, selected, onChange, placeholder = 'Select categories' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggle = (value) => {
    onChange(
      selected.includes(value)
        ? selected.filter(v => v !== value)
        : [...selected, value]
    );
  };

  const removeTag = (value, e) => {
    e.stopPropagation();
    onChange(selected.filter(v => v !== value));
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {/* Trigger box */}
      <div
        className="input"
        onClick={() => setOpen(o => !o)}
        style={{
          cursor: 'pointer',
          minHeight: '42px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          alignItems: 'center',
          paddingTop: selected.length ? '6px' : undefined,
          paddingBottom: selected.length ? '6px' : undefined,
          userSelect: 'none',
        }}
      >
        {selected.length === 0 ? (
          <span style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>{placeholder}</span>
        ) : (
          selected.map(val => (
            <span
              key={val}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '4px',
                background: 'var(--color-primary)', color: '#fff',
                borderRadius: '20px', padding: '2px 10px 2px 10px',
                fontSize: '12px', fontWeight: 600,
              }}
            >
              {val}
              <span
                onClick={(e) => removeTag(val, e)}
                style={{ cursor: 'pointer', marginLeft: '2px', lineHeight: 1, fontSize: '14px', opacity: 0.85 }}
              >×</span>
            </span>
          ))
        )}
        {/* Chevron */}
        <svg
          style={{ marginLeft: 'auto', flexShrink: 0, transition: 'transform .2s', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>

      {/* Dropdown panel */}
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 999,
          background: 'var(--color-surface, #1e293b)', border: '1px solid var(--color-border)',
          borderRadius: '10px', boxShadow: '0 8px 32px rgba(0,0,0,.5)',
          maxHeight: '220px', overflowY: 'auto',
        }}>
          {options.length === 0 ? (
            <div style={{ padding: '12px 16px', color: 'var(--color-text-muted)', fontSize: '13px' }}>
              No categories found. Create one first.
            </div>
          ) : (
            options.map(opt => {
              const checked = selected.includes(opt.name);
              return (
                <div
                  key={opt.id}
                  onClick={() => toggle(opt.name)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px',
                    padding: '10px 16px', cursor: 'pointer',
                    background: checked ? 'rgba(var(--color-primary-rgb, 99,102,241),.1)' : 'transparent',
                    transition: 'background .15s',
                  }}
                  onMouseEnter={e => { if (!checked) e.currentTarget.style.background = 'var(--color-bg)'; }}
                  onMouseLeave={e => { if (!checked) e.currentTarget.style.background = 'transparent'; }}
                >
                  {/* Custom checkbox */}
                  <div style={{
                    width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                    border: checked ? 'none' : '2px solid var(--color-border)',
                    background: checked ? 'var(--color-primary)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all .15s',
                  }}>
                    {checked && (
                      <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
                        <polyline points="2 6 5 9 10 3" />
                      </svg>
                    )}
                  </div>
                  {/* Avatar + Name */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                    {opt.imageUrl ? (
                      <img src={opt.imageUrl} alt={opt.name} style={{ width: 24, height: 24, borderRadius: 6, objectFit: 'cover' }} />
                    ) : (
                      <div style={{
                        width: 24, height: 24, borderRadius: 6,
                        background: 'var(--color-primary)', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 700,
                      }}>
                        {opt.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span style={{ fontSize: '14px', fontWeight: checked ? 600 : 400 }}>{opt.name}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────────── */
export default function SubCategory() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editItem, setEditItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);   // from MongoDB categories collection
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');

  // ─── Fetch Categories (for dropdown) ────────────────────────────────────────
  const fetchCategories = async () => {
    try {
      const res = await apiGet(CAT_API);
      setCategories(res.data || []);
    } catch (err) {
      console.error('Categories fetch error:', err);
    }
  };

  // ─── Fetch Sub-Categories ────────────────────────────────────────────────────
  const fetchSubCategories = async () => {
    setLoading(true);
    try {
      const res = await apiGet(SUB_API);
      setItems(res.data || []);
    } catch (err) {
      console.error('SubCategory fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchSubCategories();
  }, []);

  // ─── Form Validation ────────────────────────────────────────────────────────
  const validateForm = () => {
    const nextErrors = {};
    if (form.selectedCategories.length === 0) {
      nextErrors.categories = 'At least one category is required.';
    }
    if (!form.name.trim()) {
      nextErrors.name = 'Sub-category name is required.';
    }
    const trimmedUrl = form.imageUrl.trim();
    if (!trimmedUrl) {
      nextErrors.imageUrl = 'Image URL is required. Please add an image URL first.';
    } else {
      try {
        const parsed = new URL(trimmedUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          nextErrors.imageUrl = 'Image URL must start with http:// or https://.';
        }
      } catch {
        nextErrors.imageUrl = 'Please enter a valid Image URL (e.g. https://example.com/image.png).';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // ─── Create ──────────────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validateForm()) return;
    setSaving(true);
    try {
      await apiPost(SUB_API, {
        name: form.name.trim(),
        imageUrl: form.imageUrl.trim(),
        description: form.description.trim() || '—',
        categories: form.selectedCategories,   // array of category names
        status: form.status ? 'Active' : 'Inactive',
      });
      setForm(EMPTY_FORM);
      setErrors({});
      setCreateOpen(false);
      await fetchSubCategories();
    } catch (err) {
      console.error('Create error:', err);
      setSubmitError(err.message || 'Failed to create sub-category.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Open Edit ───────────────────────────────────────────────────────────────
  const openEdit = (item) => {
    setForm({
      selectedCategories: Array.isArray(item.categories) ? item.categories : [item.categories].filter(Boolean),
      name: item.name,
      imageUrl: item.imageUrl || '',
      description: item.description === '—' ? '' : item.description,
      status: item.status === 'Active',
    });
    setErrors({});
    setSubmitError('');
    setEditItem(item);
    setEditOpen(true);
  };

  // ─── Save Edit ───────────────────────────────────────────────────────────────
  const handleEdit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!editItem || !validateForm()) return;
    setSaving(true);
    try {
      await apiPut(`${SUB_API}?id=${encodeURIComponent(editItem.id)}`, {
        name: form.name.trim(),
        imageUrl: form.imageUrl.trim(),
        description: form.description.trim() || '—',
        categories: form.selectedCategories,
        status: form.status ? 'Active' : 'Inactive',
      });
      setForm(EMPTY_FORM);
      setErrors({});
      setEditOpen(false);
      await fetchSubCategories();
    } catch (err) {
      console.error('Edit error:', err);
      setSubmitError(err.message || 'Failed to update sub-category.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await apiDelete(`${SUB_API}?id=${encodeURIComponent(deleteItem.id)}`);
      setDeleteOpen(false);
      setDeleteItem(null);
      await fetchSubCategories();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // ─── Filtered list ───────────────────────────────────────────────────────────
  const filtered = items.filter(it => {
    const matchSearch = it.name.toLowerCase().includes(search.toLowerCase()) ||
      it.description.toLowerCase().includes(search.toLowerCase());
    const matchCat = !filterCat ||
      (Array.isArray(it.categories) ? it.categories.includes(filterCat) : it.categories === filterCat);
    return matchSearch && matchCat;
  });

  const fmtDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // ─── Inline form JSX (NOT a sub-component — avoids focus-lost bug) ───────────
  const renderFormFields = () => (
    <>
      {submitError && (
        <div style={{
          background: 'rgba(239,68,68,0.12)',
          border: '1px solid rgba(239,68,68,0.35)',
          borderRadius: '10px',
          padding: '10px 14px',
          marginBottom: '16px',
          color: '#f87171',
          fontSize: '13px',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>{submitError}</span>
        </div>
      )}

      {/* Multi-select categories */}
      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Categories
        </label>
        <MultiSelectDropdown
          options={categories}
          selected={form.selectedCategories}
          onChange={(val) => {
            setForm(p => ({ ...p, selectedCategories: val }));
            if (val.length > 0 && errors.categories) {
              setErrors(p => ({ ...p, categories: '' }));
            }
          }}
          placeholder="Select one or more categories"
        />
        {errors.categories ? (
          <div style={{
            marginTop: '8px',
            padding: '8px 12px',
            borderRadius: '8px',
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.35)',
            color: '#f87171',
            fontSize: '12.5px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{errors.categories}</span>
          </div>
        ) : form.selectedCategories.length === 0 && (
          <small style={{ color: 'var(--color-text-muted)', fontSize: '12px', marginTop: 4, display: 'block' }}>
            At least one category is required.
          </small>
        )}
      </div>

      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Name
        </label>
        <input
          className="input"
          type="text"
          placeholder="Enter sub category name"
          value={form.name}
          onChange={e => {
            const val = e.target.value;
            setForm(p => ({ ...p, name: val }));
            if (val.trim() && errors.name) setErrors(p => ({ ...p, name: '' }));
          }}
          style={errors.name ? { borderColor: '#ef4444', boxShadow: '0 0 0 3px rgba(239,68,68,0.15)' } : undefined}
        />
        {errors.name && (
          <div style={{
            marginTop: '8px',
            padding: '8px 12px',
            borderRadius: '8px',
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.35)',
            color: '#f87171',
            fontSize: '12.5px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{errors.name}</span>
          </div>
        )}
      </div>

      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Image URL
        </label>
        <input
          className="input"
          type="url"
          placeholder="https://example.com/sub-category-image.png"
          value={form.imageUrl}
          onChange={e => {
            const val = e.target.value;
            setForm(p => ({ ...p, imageUrl: val }));
            if (val.trim() && errors.imageUrl) setErrors(p => ({ ...p, imageUrl: '' }));
          }}
          style={errors.imageUrl ? { borderColor: '#ef4444', boxShadow: '0 0 0 3px rgba(239,68,68,0.15)' } : undefined}
        />
        {errors.imageUrl && (
          <div role="alert" style={{
            marginTop: '8px',
            padding: '9px 12px',
            borderRadius: '8px',
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.35)',
            color: '#f87171',
            fontSize: '12.5px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{errors.imageUrl}</span>
          </div>
        )}
      </div>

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

      <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <label className="form-label" style={{ margin: 0 }}>Active Status</label>
        <Toggle value={form.status} onChange={v => setForm(p => ({ ...p, status: v }))} />
      </div>
    </>
  );

  return (
    <div className="page-wrapper animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Sub Categories</h1>
          <p>Manage sub-categories linked to one or more categories.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setForm(EMPTY_FORM); setErrors({}); setSubmitError(''); setCreateOpen(true); }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Sub Category
        </button>
      </div>

      {/* Filter bar */}
      <div className="filter-bar">
        <div className="input-with-icon" style={{ flex: 1, minWidth: 220 }}>
          <svg className="input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="input"
            placeholder="Search sub categories…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Category filter dropdown */}
        <select
          className="input"
          style={{ width: 190 }}
          value={filterCat}
          onChange={e => setFilterCat(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>

        {(search || filterCat) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterCat(''); }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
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
              <p style={{ marginTop: 10, fontSize: 13 }}>Loading sub-categories…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 0', color: 'var(--color-text-muted)' }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(99,102,241,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M4 6h16" /><path d="M8 12h12" /><path d="M12 18h8" /><path d="M4 6v12" /><path d="M8 12v6" />
                </svg>
              </div>
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 4 }}>{search || filterCat ? 'No results found' : 'No sub-categories yet'}</p>
              <p style={{ fontSize: 13 }}>{search || filterCat ? 'No sub-categories match your filter.' : 'Click "New Sub Category" to create your first one.'}</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ width: 44 }}>#</th>
                  <th>Name</th>
                  <th>Categories</th>
                  <th>Description</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>{idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} onError={e => { e.target.style.display = 'none'; }} />
                        ) : (
                          <div style={{ width: 34, height: 34, borderRadius: 8, flexShrink: 0, background: 'linear-gradient(135deg, rgba(124,58,237,0.25) 0%, rgba(139,92,246,0.2) 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#A78BFA', fontWeight: 700, fontSize: 13, border: '1px solid rgba(124,58,237,0.2)' }}>
                            {item.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span style={{ fontWeight: 600, fontSize: 13.5 }}>{item.name}</span>
                      </div>
                    </td>

                    {/* Category tags */}
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {(Array.isArray(item.categories) ? item.categories : [item.categories])
                          .filter(Boolean)
                          .map(cat => (
                            <span key={cat} className="badge badge-primary" style={{ fontSize: 10.5 }}>{cat}</span>
                          ))}
                      </div>
                    </td>

                    <td style={{ color: 'var(--color-text-muted)', maxWidth: 200, fontSize: 13 }}>{item.description}</td>
                    <td style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap', fontSize: 13 }}>{fmtDate(item.createdAt)}</td>
                    <td>
                      <span className={`badge ${item.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>{item.status}</span>
                    </td>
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
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={createOpen} onClose={() => { setCreateOpen(false); setErrors({}); setSubmitError(''); }} title="Create Sub Category">
        <form onSubmit={handleCreate} noValidate>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => { setCreateOpen(false); setErrors({}); setSubmitError(''); }}>Cancel</button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editOpen} onClose={() => { setEditOpen(false); setErrors({}); setSubmitError(''); }} title="Edit Sub Category">
        <form onSubmit={handleEdit} noValidate>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => { setEditOpen(false); setErrors({}); setSubmitError(''); }}>Cancel</button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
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

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
