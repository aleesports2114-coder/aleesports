import { useState, useEffect } from 'react';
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

const COLLECTION = 'categories';
const EMPTY_FORM  = { name: '', imageUrl: '', description: '' };

// ── Spinner ──────────────────────────────────────────────────────────────────
const Spinner = () => (
  <div style={{ textAlign: 'center', padding: '56px 0', color: 'var(--color-text-muted)' }}>
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      className="spin" style={{ margin: '0 auto', display: 'block' }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
    <p style={{ marginTop: 10, fontSize: 13 }}>Loading categories…</p>
  </div>
);

export default function Category() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [editItem,   setEditItem]   = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [items,      setItems]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [search,     setSearch]     = useState('');

  // ── Fetch from Firestore ──────────────────────────────────────────────────
  const fetchCategories = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCategories(); }, []);

  // ── Create ────────────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db, COLLECTION), {
        name:        form.name.trim(),
        imageUrl:    form.imageUrl.trim(),
        description: form.description.trim() || '—',
        status:      'Active',
        createdAt:   serverTimestamp(),
      });
      setForm(EMPTY_FORM);
      setCreateOpen(false);
      await fetchCategories();
    } catch (err) {
      console.error('Create error:', err);
    } finally {
      setSaving(false);
    }
  };

  // ── Open Edit ─────────────────────────────────────────────────────────────
  const openEdit = (item) => {
    setForm({
      name:        item.name,
      imageUrl:    item.imageUrl || '',
      description: item.description === '—' ? '' : item.description,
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
      await updateDoc(doc(db, COLLECTION, editItem.id), {
        name:        form.name.trim(),
        imageUrl:    form.imageUrl.trim(),
        description: form.description.trim() || '—',
      });
      setForm(EMPTY_FORM);
      setEditOpen(false);
      await fetchCategories();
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
      await deleteDoc(doc(db, COLLECTION, deleteItem.id));
      setDeleteOpen(false);
      setDeleteItem(null);
      await fetchCategories();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = items.filter(it =>
    it.name.toLowerCase().includes(search.toLowerCase()) ||
    it.description.toLowerCase().includes(search.toLowerCase())
  );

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

  return (
    <div className="page-wrapper animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Categories</h1>
          <p>Create and manage the top-level media categories.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true); }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Category
        </button>
      </div>

      {/* Filter bar */}
      <div className="filter-bar">
        <div className="input-with-icon" style={{ flex: 1, minWidth: 240 }}>
          <svg className="input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            className="input"
            placeholder="Search categories…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {search && (
          <button className="btn btn-ghost btn-sm" onClick={() => setSearch('')}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
            Clear
          </button>
        )}
        <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--color-text-muted)' }}>
          {!loading && <span>{filtered.length} {filtered.length === 1 ? 'category' : 'categories'}</span>}
        </div>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <Spinner />
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 0', color: 'var(--color-text-muted)' }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: 'rgba(99,102,241,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 14px',
              }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <p style={{ fontSize: 14, marginBottom: 6, color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                {search ? 'No results found' : 'No categories yet'}
              </p>
              <p style={{ fontSize: 13 }}>
                {search ? `No categories match "${search}".` : 'Click "New Category" to create your first one.'}
              </p>
            </div>
          ) : (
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
                {filtered.map((item, idx) => (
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
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => openEdit(item)}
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
                          onClick={() => { setDeleteItem(item); setDeleteOpen(true); }}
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
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Category">
        <form onSubmit={handleCreate}>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating…' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>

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
    </div>
  );
}
