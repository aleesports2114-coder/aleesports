import { useState, useEffect } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../../services/api';
import Modal from '../common/Modal';
import ConfirmDelete from '../common/ConfirmDelete';

const API_PATH = '/api/ad-ids';
const CAT_API_PATH = '/api/categories';

const AD_FIELDS = [
  { key: 'appOpen', nestedKey: 'app_open', label: 'App Open Ad', placeholder: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx' },
  { key: 'interstitial', nestedKey: 'interstitial', label: 'Interstitial Ad', placeholder: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx' },
  { key: 'native', nestedKey: 'native', label: 'Native Ad', placeholder: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx' },
  { key: 'banner', nestedKey: 'banner', label: 'Banner Ad', placeholder: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx' },
];

const EMPTY_FORM = {
  categoryId: '',
  appOpen: '',
  interstitial: '',
  native: '',
  banner: '',
};

const Spinner = () => (
  <div style={{ textAlign: 'center', padding: '56px 0', color: 'var(--color-text-muted)' }}>
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      className="spin" style={{ margin: '0 auto', display: 'block' }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
    <p style={{ marginTop: 10, fontSize: 13 }}>Loading ad IDs…</p>
  </div>
);

export default function AdIds() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editItem, setEditItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [formError, setFormError] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [adRes, catRes] = await Promise.all([
        apiGet(API_PATH),
        apiGet(CAT_API_PATH),
      ]);
      setItems(adRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      console.error('Ad IDs fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const configuredCategoryIds = new Set(items.map((it) => it.category_id));
  const availableCategories = categories.filter((c) => !configuredCategoryIds.has(c.id));

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormError('');
    setCreateOpen(true);
  };

  const openEdit = (item) => {
    setForm({
      categoryId: item.category_id,
      appOpen: item.ads?.app_open?.ad_id ?? '',
      interstitial: item.ads?.interstitial?.ad_id ?? '',
      native: item.ads?.native?.ad_id ?? '',
      banner: item.ads?.banner?.ad_id ?? '',
    });
    setFormError('');
    setEditItem(item);
    setEditOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.categoryId) {
      setFormError('Please select a category first.');
      return;
    }

    if (configuredCategoryIds.has(form.categoryId)) {
      setFormError('Ad IDs already exist for this category. Please edit the existing entry instead.');
      return;
    }

    setSaving(true);
    try {
      await apiPost(API_PATH, {
        categoryId: form.categoryId,
        appOpen: form.appOpen.trim(),
        interstitial: form.interstitial.trim(),
        native: form.native.trim(),
        banner: form.banner.trim(),
      });
      setForm(EMPTY_FORM);
      setCreateOpen(false);
      await fetchAll();
    } catch (err) {
      setFormError(err.message || 'Failed to create Ad IDs.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editItem) return;
    setFormError('');
    setSaving(true);
    try {
      await apiPut(`${API_PATH}?id=${encodeURIComponent(editItem.id)}`, {
        appOpen: form.appOpen.trim(),
        interstitial: form.interstitial.trim(),
        native: form.native.trim(),
        banner: form.banner.trim(),
      });
      setForm(EMPTY_FORM);
      setEditItem(null);
      setEditOpen(false);
      await fetchAll();
    } catch (err) {
      setFormError(err.message || 'Failed to update Ad IDs.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await apiDelete(`${API_PATH}?id=${encodeURIComponent(deleteItem.id)}`);
      setDeleteOpen(false);
      setDeleteItem(null);
      await fetchAll();
    } catch (err) {
      console.error('Delete Ad IDs error:', err);
    }
  };

  const filtered = items.filter((it) => {
    const q = search.toLowerCase();
    return (
      (it.category_name || '').toLowerCase().includes(q) ||
      (it.ads?.app_open?.ad_id || '').toLowerCase().includes(q) ||
      (it.ads?.interstitial?.ad_id || '').toLowerCase().includes(q) ||
      (it.ads?.native?.ad_id || '').toLowerCase().includes(q) ||
      (it.ads?.banner?.ad_id || '').toLowerCase().includes(q)
    );
  });

  const fmtDate = (ts) => {
    if (!ts) return '—';
    const d = new Date(ts);
    return Number.isNaN(d.getTime())
      ? '—'
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const renderErrorBox = () =>
    formError ? (
      <div
        role="alert"
        style={{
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
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span>{formError}</span>
      </div>
    ) : null;

  const renderAdInputs = () =>
    AD_FIELDS.map((field) => (
      <div className="form-group" key={field.key}>
        <label className="form-label">{field.label}</label>
        <input
          className="input"
          type="text"
          placeholder={field.placeholder}
          value={form[field.key]}
          onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
          style={{ fontFamily: 'monospace', fontSize: 13 }}
        />
      </div>
    ));

  const renderAdCell = (adObj) => {
    const val = adObj?.ad_id || '';
    if (!val) {
      return <span style={{ color: 'var(--color-text-muted)', fontSize: 12.5 }}>—</span>;
    }
    return (
      <span
        title={val}
        style={{
          fontFamily: 'monospace',
          fontSize: 12,
          color: 'var(--color-text-secondary)',
          display: 'inline-block',
          maxWidth: 165,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          verticalAlign: 'middle',
        }}
      >
        {val}
      </span>
    );
  };

  return (
    <div className="page-wrapper animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Ad IDs</h1>
          <p>Manage fixed ad unit IDs for each category (one set per category).</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Create Ad IDs
        </button>
      </div>

      <div className="filter-bar">
        <div className="input-with-icon" style={{ flex: 1, minWidth: 240 }}>
          <svg className="input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="input"
            placeholder="Search by category or ad ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {search && (
          <button className="btn btn-ghost btn-sm" onClick={() => setSearch('')}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            Clear
          </button>
        )}
        <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--color-text-muted)' }}>
          {!loading && <span>{filtered.length} {filtered.length === 1 ? 'record' : 'records'}</span>}
        </div>
      </div>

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
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
              </div>
              <p style={{ fontSize: 14, marginBottom: 6, color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                {search ? 'No results found' : 'No Ad IDs configured yet'}
              </p>
              <p style={{ fontSize: 13 }}>
                {search ? `No Ad IDs match "${search}".` : 'Click "Create Ad IDs" to assign ad unit IDs to a category.'}
              </p>
            </div>
          ) : (
            <table style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th style={{ width: 44 }}>#</th>
                  <th>Category</th>
                  <th>App Open Ad</th>
                  <th>Interstitial Ad</th>
                  <th>Native Ad</th>
                  <th>Banner Ad</th>
                  <th>Created</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>{idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                          background: 'linear-gradient(135deg, rgba(99,102,241,0.25) 0%, rgba(124,58,237,0.2) 100%)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#A5B4FC', fontWeight: 700, fontSize: 13,
                          border: '1px solid rgba(99,102,241,0.2)',
                        }}>
                          {(item.category_name || 'C').charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap' }}>
                          {item.category_name}
                        </span>
                      </div>
                    </td>
                    <td>{renderAdCell(item.ads?.app_open)}</td>
                    <td>{renderAdCell(item.ads?.interstitial)}</td>
                    <td>{renderAdCell(item.ads?.native)}</td>
                    <td>{renderAdCell(item.ads?.banner)}</td>
                    <td style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap', fontSize: 13 }}>
                      {fmtDate(item.createdAt)}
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
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </button>
                        <button
                          className="btn btn-sm"
                          style={{ padding: '5px 10px', background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}
                          onClick={() => { setDeleteItem(item); setDeleteOpen(true); }}
                          title="Delete"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6M14 11v6" />
                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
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

      <Modal
        isOpen={createOpen}
        onClose={() => { setCreateOpen(false); setFormError(''); }}
        title="Create Ad IDs"
      >
        <form onSubmit={handleCreate} noValidate>
          {renderErrorBox()}

          <div className="form-group">
            <label className="form-label">
              <span style={{ color: 'var(--color-danger)' }}>*</span> Category
            </label>
            <select
              className="input"
              value={form.categoryId}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, categoryId: e.target.value }));
                setFormError('');
              }}
            >
              <option value="">Select a category</option>
              {categories.map((cat) => {
                const alreadyExists = configuredCategoryIds.has(cat.id);
                return (
                  <option key={cat.id} value={cat.id} disabled={alreadyExists}>
                    {cat.name}{alreadyExists ? ' (Already configured)' : ''}
                  </option>
                );
              })}
            </select>
            {categories.length === 0 ? (
              <small style={{ color: 'var(--color-text-muted)', fontSize: 12, marginTop: 6, display: 'block' }}>
                No categories found. Please create a category first.
              </small>
            ) : availableCategories.length === 0 ? (
              <small style={{ color: '#fbbf24', fontSize: 12, marginTop: 6, display: 'block' }}>
                All categories already have Ad IDs. Use Edit to update an existing entry.
              </small>
            ) : null}
          </div>

          {form.categoryId && (
            <div className="animate-fade-in">
              {renderAdInputs()}
              <small style={{ color: 'var(--color-text-muted)', fontSize: 12, display: 'block', marginTop: -4 }}>
                Optional fields left empty will still appear in the API response with an empty string.
              </small>
            </div>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => { setCreateOpen(false); setFormError(''); }}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || availableCategories.length === 0}
            >
              {saving ? 'Creating…' : 'Create Ad IDs'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={editOpen}
        onClose={() => { setEditOpen(false); setFormError(''); setEditItem(null); }}
        title="Edit Ad IDs"
      >
        <form onSubmit={handleEdit} noValidate>
          {renderErrorBox()}

          <div className="form-group">
            <label className="form-label">Category</label>
            <input
              className="input"
              type="text"
              value={editItem?.category_name || ''}
              disabled
              style={{ opacity: 0.75, cursor: 'not-allowed' }}
            />
          </div>

          {renderAdInputs()}

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => { setEditOpen(false); setFormError(''); setEditItem(null); }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        isOpen={deleteOpen}
        onClose={() => { setDeleteOpen(false); setDeleteItem(null); }}
        onConfirm={handleDelete}
        itemName={deleteItem ? `${deleteItem.category_name} Ad IDs` : ''}
      />
    </div>
  );
}
