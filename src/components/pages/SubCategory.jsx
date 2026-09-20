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

const SUB_COLLECTION = 'subCategories';
const CAT_COLLECTION = 'categories';
const EMPTY_FORM = { selectedCategories: [], name: '', imageUrl: '', description: '', status: true };

/* ─── Toggle Switch ─────────────────────────────────────────────────────────── */
const Toggle = ({ value, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!value)}
    style={{
      width: '44px', height: '24px', borderRadius: '9999px', padding: '2px',
      background: value ? 'var(--color-primary)' : 'var(--color-surface-3)',
      transition: 'background 0.2s', display: 'flex', alignItems: 'center',
      border: 'none', cursor: 'pointer',
    }}
  >
    <span style={{
      width: '20px', height: '20px', borderRadius: '50%', background: '#fff',
      transform: value ? 'translateX(20px)' : 'translateX(0)',
      transition: 'transform 0.2s', display: 'block',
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
          <polyline points="6 9 12 15 18 9"/>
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
                        <polyline points="2 6 5 9 10 3"/>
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
  const [editOpen,   setEditOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [editItem,   setEditItem]   = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  const [items,      setItems]      = useState([]);
  const [categories, setCategories] = useState([]);   // from Firestore categories collection
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [search,     setSearch]     = useState('');
  const [filterCat,  setFilterCat]  = useState('');

  // ─── Fetch Categories (for dropdown) ────────────────────────────────────────
  const fetchCategories = async () => {
    try {
      const snap = await getDocs(collection(db, CAT_COLLECTION));
      setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Categories fetch error:', err);
    }
  };

  // ─── Fetch Sub-Categories ────────────────────────────────────────────────────
  const fetchSubCategories = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, SUB_COLLECTION), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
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

  // ─── Create ──────────────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.selectedCategories.length === 0 || !form.imageUrl.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db, SUB_COLLECTION), {
        name:        form.name.trim(),
        imageUrl:    form.imageUrl.trim(),
        description: form.description.trim() || '—',
        categories:  form.selectedCategories,   // array of category names
        status:      form.status ? 'Active' : 'Inactive',
        createdAt:   serverTimestamp(),
      });
      setForm(EMPTY_FORM);
      setCreateOpen(false);
      await fetchSubCategories();
    } catch (err) {
      console.error('Create error:', err);
    } finally {
      setSaving(false);
    }
  };

  // ─── Open Edit ───────────────────────────────────────────────────────────────
  const openEdit = (item) => {
    setForm({
      selectedCategories: Array.isArray(item.categories) ? item.categories : [item.categories].filter(Boolean),
      name:               item.name,
      imageUrl:           item.imageUrl || '',
      description:        item.description === '—' ? '' : item.description,
      status:             item.status === 'Active',
    });
    setEditItem(item);
    setEditOpen(true);
  };

  // ─── Save Edit ───────────────────────────────────────────────────────────────
  const handleEdit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !editItem || !form.imageUrl.trim()) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, SUB_COLLECTION, editItem.id), {
        name:        form.name.trim(),
        imageUrl:    form.imageUrl.trim(),
        description: form.description.trim() || '—',
        categories:  form.selectedCategories,
        status:      form.status ? 'Active' : 'Inactive',
      });
      setForm(EMPTY_FORM);
      setEditOpen(false);
      await fetchSubCategories();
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
      await deleteDoc(doc(db, SUB_COLLECTION, deleteItem.id));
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
      {/* Multi-select categories */}
      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Categories
        </label>
        <MultiSelectDropdown
          options={categories}
          selected={form.selectedCategories}
          onChange={(val) => setForm(p => ({ ...p, selectedCategories: val }))}
          placeholder="Select one or more categories"
        />
        {form.selectedCategories.length === 0 && (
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
          onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
          required
        />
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
          onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
          required
        />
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
    <div className="page-wrapper">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Sub Categories</h1>
          <p>Manage sub-categories linked to one or more categories.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true); }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Create Sub Category
        </button>
      </div>

      {/* Filter bar */}
      <div className="card filter-bar" style={{ padding: '20px', marginBottom: 'var(--space-xl)', display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="input-with-icon" style={{ flex: 1, minWidth: '220px' }}>
          <svg className="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            className="input"
            placeholder="Search sub categories..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Category filter dropdown */}
        <select
          className="input"
          style={{ width: '200px' }}
          value={filterCat}
          onChange={e => setFilterCat(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>

        <button className="btn btn-outline" onClick={() => { setSearch(''); setFilterCat(''); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
          </svg>
          {search || filterCat ? 'Clear' : 'Filter'}
        </button>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
              <p style={{ marginTop: 12 }}>Loading sub-categories…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
              <p>{search || filterCat ? 'No sub-categories match your filter.' : 'No sub-categories yet. Click "Create Sub Category" to add one.'}</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Categories</th>
                  <th>Description</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>{idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                            background: 'var(--color-primary)', display: 'flex',
                            alignItems: 'center', justifyContent: 'center',
                            color: '#fff', fontWeight: 700, fontSize: 13,
                          }}>
                            {item.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span style={{ fontWeight: 600 }}>{item.name}</span>
                      </div>
                    </td>

                    {/* Category tags */}
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                        {(Array.isArray(item.categories) ? item.categories : [item.categories])
                          .filter(Boolean)
                          .map(cat => (
                            <span
                              key={cat}
                              style={{
                                background: 'rgba(99,102,241,.15)',
                                color: 'var(--color-primary)',
                                borderRadius: '20px',
                                padding: '2px 10px',
                                fontSize: '11px',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {cat}
                            </span>
                          ))}
                      </div>
                    </td>

                    <td style={{ color: 'var(--color-text-muted)', maxWidth: '220px' }}>{item.description}</td>
                    <td style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>{fmtDate(item.createdAt)}</td>
                    <td>
                      <span className={`badge ${item.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn btn-outline"
                          style={{ padding: '6px 10px' }}
                          onClick={() => openEdit(item)}
                          title="Edit"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                        <button
                          className="btn"
                          style={{ padding: '6px 10px', background: 'rgba(239,68,68,.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,.25)' }}
                          onClick={() => { setDeleteItem(item); setDeleteOpen(true); }}
                          title="Delete"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Sub Category">
        <form onSubmit={handleCreate}>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || form.selectedCategories.length === 0 || !form.name.trim() || !form.imageUrl.trim()}
            >
              {saving ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Sub Category">
        <form onSubmit={handleEdit}>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setEditOpen(false)}>Cancel</button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || form.selectedCategories.length === 0 || !form.name.trim() || !form.imageUrl.trim()}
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
