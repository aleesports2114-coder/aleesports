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

export default function Category() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [editItem,   setEditItem]   = useState(null);   // full Firestore doc { id, ...data }
  const [deleteItem, setDeleteItem] = useState(null);   // full Firestore doc
  const [items,      setItems]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [search,     setSearch]     = useState('');

  // ─── Fetch from Firestore ──────────────────────────────────────────────────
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

  // ─── Create ────────────────────────────────────────────────────────────────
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

  // ─── Open Edit ─────────────────────────────────────────────────────────────
  const openEdit = (item) => {
    setForm({
      name:        item.name,
      imageUrl:    item.imageUrl || '',
      description: item.description === '—' ? '' : item.description,
    });
    setEditItem(item);
    setEditOpen(true);
  };

  // ─── Save Edit ─────────────────────────────────────────────────────────────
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

  // ─── Delete ────────────────────────────────────────────────────────────────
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

  // ─── Filtered list ─────────────────────────────────────────────────────────
  const filtered = items.filter(it =>
    it.name.toLowerCase().includes(search.toLowerCase()) ||
    it.description.toLowerCase().includes(search.toLowerCase())
  );

  // ─── Format timestamp ──────────────────────────────────────────────────────
  const fmtDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // ─── Form Fields (inline JSX to avoid focus-loss bug) ────────────────────────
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
          placeholder="https://example.com/category-image.png"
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
    <div className="page-wrapper">
      <div className="page-header">
        <div>
          <h1>Categories</h1>
          <p>Create and review the top-level media categories.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true); }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Create Category
        </button>
      </div>

      {/* Filter bar */}
      <div className="card filter-bar" style={{ padding: '20px', marginBottom: 'var(--space-xl)', display: 'flex', gap: '16px', alignItems: 'center' }}>
        <div className="input-with-icon" style={{ flex: 1, minWidth: '250px' }}>
          <svg className="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            className="input"
            placeholder="Search categories..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="btn btn-outline" onClick={() => setSearch('')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
          </svg>
          {search ? 'Clear' : 'Filter'}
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
              <p style={{ marginTop: 12 }}>Loading categories…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
              <p>{search ? 'No categories match your search.' : 'No categories yet. Click "Create Category" to add one.'}</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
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
                            style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                            onError={e => { e.target.style.display = 'none'; }}
                          />
                        ) : (
                          <div style={{
                            width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                            background: 'var(--color-primary)', display: 'flex',
                            alignItems: 'center', justifyContent: 'center',
                            color: '#fff', fontWeight: 700, fontSize: 14
                          }}>
                            {item.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span style={{ fontWeight: 600 }}>{item.name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--color-text-muted)', maxWidth: '260px' }}>{item.description}</td>
                    <td style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>{fmtDate(item.createdAt)}</td>
                    <td>
                      <span className={`badge ${item.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {/* Edit */}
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
                        {/* Delete */}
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
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Category">
        <form onSubmit={handleCreate}>
          {renderFormFields()}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating…' : 'Create'}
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

      {/* Spinner keyframe */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
