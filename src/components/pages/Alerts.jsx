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

const COLLECTION  = 'alerts';
const EMPTY_FORM  = { label: '', url: '', thumbnailUrl: '', active: false };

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

/* ─── Thumbnail Cell — shows image or broken-link fallback ──────────────────── */
function ThumbnailCell({ src, alt }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <div style={{
        width: 52, height: 36, borderRadius: 8, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        background: 'var(--color-surface-3)', flexDirection: 'column', gap: 2,
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>
        </svg>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      style={{ width: 52, height: 36, borderRadius: 8, objectFit: 'cover', display: 'block' }}
      onError={() => setBroken(true)}
    />
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────────── */
export default function Alerts() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [editItem,   setEditItem]   = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  const [items,   setItems]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  // ─── Fetch from Firestore ─────────────────────────────────────────────────────
  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const q    = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAlerts(); }, []);

  // ─── Create ──────────────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.label.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db, COLLECTION), {
        label:        form.label.trim(),
        url:          form.url.trim(),
        thumbnailUrl: form.thumbnailUrl.trim(),
        active:       form.active,
        createdAt:    serverTimestamp(),
      });
      setForm(EMPTY_FORM);
      setCreateOpen(false);
      await fetchAlerts();
    } catch (err) {
      console.error('Create error:', err);
    } finally {
      setSaving(false);
    }
  };

  // ─── Open Edit ───────────────────────────────────────────────────────────────
  const openEdit = (item) => {
    setForm({ label: item.label, url: item.url, thumbnailUrl: item.thumbnailUrl, active: item.active });
    setEditItem(item);
    setEditOpen(true);
  };

  // ─── Save Edit ───────────────────────────────────────────────────────────────
  const handleEdit = async (e) => {
    e.preventDefault();
    if (!form.label.trim() || !editItem) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, COLLECTION, editItem.id), {
        label:        form.label.trim(),
        url:          form.url.trim(),
        thumbnailUrl: form.thumbnailUrl.trim(),
        active:       form.active,
      });
      setForm(EMPTY_FORM);
      setEditOpen(false);
      await fetchAlerts();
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
      await deleteDoc(doc(db, COLLECTION, deleteItem.id));
      setDeleteOpen(false);
      setDeleteItem(null);
      await fetchAlerts();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const fmtDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // ─── Inline form JSX (NOT a sub-component — avoids focus-lost bug) ───────────
  const renderFormFields = () => (
    <>
      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Label
        </label>
        <input
          className="input"
          type="text"
          placeholder="Enter alert label"
          value={form.label}
          onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
          required
        />
      </div>

      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> URL
        </label>
        <input
          className="input"
          type="url"
          placeholder="https://example.com/alert-link"
          value={form.url}
          onChange={e => setForm(p => ({ ...p, url: e.target.value }))}
        />
      </div>

      <div className="form-group">
        <label className="form-label">
          <span style={{ color: 'var(--color-danger)' }}>*</span> Thumbnail URL
        </label>
        <input
          className="input"
          type="url"
          placeholder="https://example.com/alert-thumbnail.png"
          value={form.thumbnailUrl}
          onChange={e => setForm(p => ({ ...p, thumbnailUrl: e.target.value }))}
        />
        {/* Live thumbnail preview */}
        {form.thumbnailUrl && (
          <div style={{ marginTop: 8 }}>
            <img
              src={form.thumbnailUrl}
              alt="preview"
              style={{ width: 80, height: 54, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--color-border)' }}
              onError={e => { e.target.src = ''; e.target.style.display = 'none'; }}
            />
          </div>
        )}
      </div>

      <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <label className="form-label" style={{ margin: 0 }}>Active Status</label>
        <Toggle value={form.active} onChange={v => setForm(p => ({ ...p, active: v }))} />
      </div>
    </>
  );

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Alerts</h1>
          <p>Manage alert links and control which single alert is active.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Create Alert
        </button>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-scroll">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                style={{ animation: 'spin 1s linear infinite' }}>
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
              <p style={{ marginTop: 12 }}>Loading alerts…</p>
            </div>
          ) : items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
              <p>No alerts yet. Click "Create Alert" to add one.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Label</th>
                  <th>URL</th>
                  <th>Thumbnail</th>
                  <th>Active</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>{idx + 1}</td>

                    {/* Label */}
                    <td style={{ fontWeight: 600 }}>{item.label}</td>

                    {/* URL */}
                    <td style={{ maxWidth: '200px' }}>
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            color: 'var(--color-primary)', fontSize: '13px',
                            textDecoration: 'none', display: 'block',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                          }}
                          title={item.url}
                        >
                          {item.url}
                        </a>
                      ) : (
                        <span style={{ color: 'var(--color-text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Thumbnail — with broken-image fallback */}
                    <td>
                      {item.thumbnailUrl ? (
                        <ThumbnailCell src={item.thumbnailUrl} alt={item.label} />
                      ) : (
                        <span style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>—</span>
                      )}
                    </td>

                    {/* Active badge */}
                    <td>
                      <span className={`badge ${item.active ? 'badge-success' : 'badge-warning'}`}>
                        {item.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Created date */}
                    <td style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap', fontSize: '13px' }}>
                      {fmtDate(item.createdAt)}
                    </td>

                    {/* Actions */}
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
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Alert">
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
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Alert">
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
        itemName={deleteItem?.label ?? ''}
      />

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
