import { useState } from 'react';

export default function Notifications() {
  const [sendTo, setSendTo] = useState('All devices');

  return (
    <div className="page-wrapper">
      <div className="page-header" style={{ marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Push Notifications</h1>
          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Send a notification to registered devices.</p>
        </div>
      </div>

      <div className="notif-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(400px, 1fr) 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* Create Form */}
        <div className="card" style={{ padding: '24px', background: 'var(--color-surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--color-border)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Create notification</h3>
          </div>

          <form onSubmit={e => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label className="form-label" style={{ marginBottom: '8px', fontSize: '13px' }}><span style={{ color: 'var(--color-danger)' }}>*</span> Title</label>
              <input type="text" className="input" placeholder="New live stream" style={{ background: 'var(--color-bg)' }} />
            </div>
            
            <div>
              <label className="form-label" style={{ marginBottom: '8px', fontSize: '13px' }}><span style={{ color: 'var(--color-danger)' }}>*</span> Message</label>
              <textarea className="input" rows="3" placeholder="A new cricket stream is now available." style={{ resize: 'vertical', background: 'var(--color-bg)' }}></textarea>
            </div>
            
            <div>
              <label className="form-label" style={{ marginBottom: '8px', fontSize: '13px' }}>Send to</label>
              <div style={{ display: 'inline-flex', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <button 
                  type="button" 
                  onClick={() => setSendTo('All devices')}
                  style={{ padding: '8px 16px', fontSize: '13px', background: sendTo === 'All devices' ? 'var(--color-primary)' : 'transparent', color: sendTo === 'All devices' ? '#fff' : 'var(--color-text-secondary)', borderRight: '1px solid var(--color-border)' }}
                >
                  All devices
                </button>
                <button 
                  type="button" 
                  onClick={() => setSendTo('Topic')}
                  style={{ padding: '8px 16px', fontSize: '13px', background: sendTo === 'Topic' ? 'var(--color-primary)' : 'transparent', color: sendTo === 'Topic' ? '#fff' : 'var(--color-text-secondary)', borderRight: '1px solid var(--color-border)' }}
                >
                  Topic
                </button>
                <button 
                  type="button" 
                  onClick={() => setSendTo('Specific devices')}
                  style={{ padding: '8px 16px', fontSize: '13px', background: sendTo === 'Specific devices' ? 'var(--color-primary)' : 'transparent', color: sendTo === 'Specific devices' ? '#fff' : 'var(--color-text-secondary)' }}
                >
                  Specific devices
                </button>
              </div>
            </div>

            {sendTo === 'Topic' && (
              <div>
                <label className="form-label" style={{ marginBottom: '8px', fontSize: '13px' }}><span style={{ color: 'var(--color-danger)' }}>*</span> FCM topic</label>
                <input type="text" className="input" placeholder="cricket" style={{ background: 'var(--color-bg)', marginBottom: '4px' }} />
                <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Example: cricket, live_streams, or category_abc123</div>
              </div>
            )}

            {sendTo === 'Specific devices' && (
              <div>
                <label className="form-label" style={{ marginBottom: '8px', fontSize: '13px' }}><span style={{ color: 'var(--color-danger)' }}>*</span> Devices</label>
                <select className="input" style={{ background: 'var(--color-bg)', color: 'var(--color-text-muted)' }}>
                  <option value="" disabled selected>Select registered phones</option>
                  <option value="1">Device 1</option>
                  <option value="2">Device 2</option>
                </select>
              </div>
            )}
            
            <div>
              <label className="form-label" style={{ marginBottom: '8px', fontSize: '13px' }}>Image URL</label>
              <input type="url" className="input" placeholder="Optional notification image" style={{ background: 'var(--color-bg)' }} />
            </div>
            
            <div>
              <label className="form-label" style={{ marginBottom: '8px', fontSize: '13px' }}>Open screen</label>
              <input type="text" className="input" placeholder="Optional: home, videos, category" style={{ background: 'var(--color-bg)' }} />
            </div>
            
            <div style={{ marginTop: '8px' }}>
              <button type="submit" className="btn btn-primary" style={{ padding: '10px 20px', borderRadius: 'var(--radius-sm)' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                Send notification
              </button>
            </div>
          </form>
        </div>

        {/* Registered Devices */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', background: 'var(--color-surface)' }}>
          <div style={{ padding: '24px 24px 16px', borderBottom: '1px solid var(--color-border)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Registered devices</h3>
          </div>
          <div className="table-wrap" style={{ margin: '16px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: 'var(--color-surface)', boxShadow: 'none' }}>
            <div className="table-scroll">
              <table style={{ minWidth: '500px' }}>
                <thead style={{ background: 'var(--color-surface-2)' }}>
                  <tr>
                    <th style={{ padding: '12px 16px', color: 'var(--color-text-primary)', fontWeight: 600, borderBottom: '1px solid var(--color-border)', fontSize: '12px' }}>DEVICE</th>
                    <th style={{ padding: '12px 16px', color: 'var(--color-text-primary)', fontWeight: 600, borderBottom: '1px solid var(--color-border)', fontSize: '12px' }}>PLATFORM</th>
                    <th style={{ padding: '12px 16px', color: 'var(--color-text-primary)', fontWeight: 600, borderBottom: '1px solid var(--color-border)', fontSize: '12px' }}>STATUS</th>
                    <th style={{ padding: '12px 16px', color: 'var(--color-text-primary)', fontWeight: 600, borderBottom: '1px solid var(--color-border)', fontSize: '12px' }}>LAST SEEN</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Empty state as requested */}
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--color-text-muted)' }}>
                      No devices registered yet.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            
            <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', borderTop: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
               <button style={{ color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'not-allowed' }}>&lt;</button>
               <button style={{ width: '28px', height: '28px', borderRadius: '4px', background: 'var(--color-primary)', color: '#fff', fontSize: '13px', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none' }}>1</button>
               <button style={{ width: '28px', height: '28px', borderRadius: '4px', background: 'transparent', color: 'var(--color-text-secondary)', fontSize: '13px', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none' }}>2</button>
               <button style={{ width: '28px', height: '28px', borderRadius: '4px', background: 'transparent', color: 'var(--color-text-secondary)', fontSize: '13px', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none' }}>3</button>
               <button style={{ width: '28px', height: '28px', borderRadius: '4px', background: 'transparent', color: 'var(--color-text-secondary)', fontSize: '13px', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none' }}>4</button>
               <button style={{ width: '28px', height: '28px', borderRadius: '4px', background: 'transparent', color: 'var(--color-text-secondary)', fontSize: '13px', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none' }}>5</button>
               <span style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>...</span>
               <span style={{ color: 'var(--color-text-secondary)', fontSize: '13px' }}>5281</span>
               <button style={{ color: 'var(--color-text-secondary)', background: 'none', border: 'none' }}>&gt;</button>
               <select style={{ marginLeft: '12px', padding: '4px 8px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '4px', color: 'var(--color-text-primary)', fontSize: '13px' }}>
                 <option>6 / page</option>
                 <option>10 / page</option>
                 <option>20 / page</option>
                 <option>50 / page</option>
                 <option>100 / page</option>
               </select>
            </div>
          </div>
        </div>
      </div>
      
      {/* Notification history placeholder */}
      <div style={{ marginTop: '40px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Notification history</h3>
      </div>
    </div>
  );
}
