import { useState, useEffect, useCallback } from "react";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../../firebase";
import ConfirmDelete from "../common/ConfirmDelete";

// ── API Base ────────────────────────────────────────────────────────────────
const API_BASE = "";

// ── API & Firebase helpers ─────────────────────────────────────────────────

function toISO(val) {
  if (!val) return null;
  if (typeof val?.toDate === "function") return val.toDate().toISOString();
  if (typeof val?.seconds === "number") return new Date(val.seconds * 1000).toISOString();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function fetchDevices({ page = 1, limit: limitCount = 6 } = {}) {
  const q = query(
    collection(db, "deviceTokens"),
    orderBy("updatedAt", "desc")
  );

  const querySnapshot = await getDocs(q);

  const androidDevices = querySnapshot.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        ...d,
        lastSeen: toISO(d.lastSeen),
        updatedAt: toISO(d.updatedAt),
        createdAt: toISO(d.createdAt),
      };
    })
    .filter((d) => String(d.platform || "").trim().toLowerCase() === "android");

  const start = (page - 1) * limitCount;
  const paged = androidDevices.slice(start, start + limitCount);

  return {
    data: paged,
    all: androidDevices,
    total: androidDevices.length,
  };
}

async function fetchNotificationHistory({ page = 1, limit: limitCount = 10 } = {}) {
  const q = query(
    collection(db, "notifications"),
    orderBy("createdAt", "desc")
  );

  const snap = await getDocs(q);
  const all = snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      ...d,
      createdAt: toISO(d.createdAt),
    };
  });

  const start = (page - 1) * limitCount;
  const paged = all.slice(start, start + limitCount);

  return {
    data: paged,
    total: all.length,
  };
}

// ── Send Notification ──────────────────────────────────────────────────────

async function sendNotification(payload) {
  const res = await fetch(
    `${API_BASE}/push-notifications/send`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    let errMsg = `Error ${res.status}`;

    try {
      const data = await res.json();
      errMsg = data.error || errMsg;
    } catch {
      const text = await res.text();
      errMsg = text || errMsg;
    }

    throw new Error(errMsg);
  }

  return res.json();
}

// ── Icons ───────────────────────────────────────────────────────────────────

const BellIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const SendIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

const DeviceIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
    <line x1="12" y1="18" x2="12.01" y2="18" />
  </svg>
);

const RefreshIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="23 4 23 10 17 10" />
    <polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

const CheckIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

// ── Component ──────────────────────────────────────────────────────────────

export default function Notifications() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sendTo, setSendTo] = useState("all");
  const [topic, setTopic] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [openScreen, setOpenScreen] = useState("");
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState(null);

  const [devices, setDevices] = useState([]);
  const [allDevices, setAllDevices] = useState([]);
  const [devicesTotal, setDevicesTotal] = useState(0);
  const [devicesPage, setDevicesPage] = useState(1);
  const [devicesLimit, setDevicesLimit] = useState(6);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [devicesError, setDevicesError] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLimit, setHistoryLimit] = useState(10);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // ── Load Devices ─────────────────────────────────────────────────────────

  const loadDevices = useCallback(async () => {
    setDevicesLoading(true);
    setDevicesError(null);

    try {
      const result = await fetchDevices({
        page: devicesPage,
        limit: devicesLimit,
      });

      if (Array.isArray(result)) {
        setDevices(result);
        setAllDevices(result);
        setDevicesTotal(result.length);
      } else {
        setDevices(result.data ?? result.devices ?? []);
        setAllDevices(result.all ?? result.data ?? []);
        setDevicesTotal(
          result.total ?? result.count ?? 0
        );
      }
    } catch (e) {
      setDevicesError(e.message);
    } finally {
      setDevicesLoading(false);
    }
  }, [devicesPage, devicesLimit]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);

    try {
      const result = await fetchNotificationHistory({
        page: historyPage,
        limit: historyLimit,
      });
      setHistory(result.data ?? []);
      setHistoryTotal(result.total ?? 0);
    } catch (e) {
      setHistoryError(e.message);
    } finally {
      setHistoryLoading(false);
    }
  }, [historyPage, historyLimit]);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // ── Delete Notification History Item ─────────────────────────────────────

  const handleDeleteHistory = async () => {
    if (!deleteTarget?.id) return;
    try {
      await deleteDoc(doc(db, "notifications", deleteTarget.id));
      setDeleteOpen(false);
      setDeleteTarget(null);
      if (history.length === 1 && historyPage > 1) {
        setHistoryPage((p) => Math.max(1, p - 1));
      } else {
        await loadHistory();
      }
    } catch (err) {
      console.error("Delete notification error:", err);
      setHistoryError(err.message || "Failed to delete notification record.");
    }
  };

  // ── Send Notification ────────────────────────────────────────────────────

  const handleSend = async (e) => {
    e.preventDefault();

    if (!title.trim() || !body.trim()) return;

    setSending(true);
    setSendStatus(null);

    try {
      const payload = {
        title: title.trim(),
        body: body.trim(),
        ...(imageUrl.trim() && {
          imageUrl: imageUrl.trim(),
        }),
        ...(openScreen.trim() && {
          screen: openScreen.trim(),
        }),
      };

      if (sendTo === "all") {
        payload.sendToAll = true;
      }

      if (sendTo === "topic") {
        if (!topic.trim()) {
          setSendStatus({ type: "error", msg: "Please enter a topic name." });
          setSending(false);
          return;
        }
        payload.topic = topic.trim();
      }

      if (sendTo === "specific") {
        if (selectedDevices.length === 0) {
          setSendStatus({ type: "error", msg: "Please select at least one device." });
          setSending(false);
          return;
        }
        payload.deviceIds = selectedDevices;
      }

      const result = await sendNotification(payload);

      const sentCount = result.sent ?? 0;
      const failedCount = result.failed ?? 0;
      const totalCount = result.total ?? sentCount;
      const errDetail = result.errorMessage || result.results?.find((r) => r.ok === false)?.error || "";

      let msg = sentCount > 0
        ? `Notification sent! ✅ ${sentCount} delivered`
        : `Failed to send (${failedCount} failed)`;
      if (totalCount > 0 && sentCount > 0) msg += ` / ${totalCount} total`;
      if (failedCount > 0 && sentCount > 0) msg += ` (${failedCount} failed)`;
      if (errDetail) msg += ` — ${errDetail}`;
      if (result.message) msg = result.message; // e.g. "No valid Android FCM tokens found"

      setSendStatus({
        type: sentCount > 0 ? "success" : "error",
        msg,
      });

      setTitle("");
      setBody("");
      setImageUrl("");
      setOpenScreen("");
      setTopic("");
      setSelectedDevices([]);
      setHistoryPage(1);
      await loadHistory();
    } catch (err) {
      setSendStatus({
        type: "error",
        msg: err.message || "Failed to send notification.",
      });
    } finally {
      setSending(false);
    }
  };

  // ── Pagination Helper ────────────────────────────────────────────────────

  function getPageButtons(currentPage, totalPages) {
    const pages = [];
    const range = 2;

    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - range && i <= currentPage + range)
      ) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== "...") {
        pages.push("...");
      }
    }

    return pages;
  }

  function renderPaginationBar({ page, total, limit: pageLimit, onPageChange, onLimitChange, options = [6, 10, 20, 50, 100] }) {
    const totalPages = Math.max(1, Math.ceil(total / pageLimit));
    return (
      <div style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", borderTop: "1px solid var(--color-border)", background: "var(--color-surface)", marginTop: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button onClick={() => onPageChange(Math.max(1, page - 1))} disabled={page === 1} className="btn btn-outline btn-sm" style={{ padding: "4px 8px" }}>&lt;</button>
          {getPageButtons(page, totalPages).map((p, i) =>
            p === "..." ? (
              <span key={`e${i}`} style={{ padding: "4px", color: "var(--color-text-muted)" }}>…</span>
            ) : (
              <button key={p} onClick={() => onPageChange(p)} className={page === p ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm"} style={{ padding: "4px 10px", minWidth: "30px" }}>
                {p}
              </button>
            )
          )}
          <button onClick={() => onPageChange(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="btn btn-outline btn-sm" style={{ padding: "4px 8px" }}>&gt;</button>
        </div>
        <select value={pageLimit} onChange={(e) => onLimitChange(Number(e.target.value))} className="input" style={{ width: "auto", padding: "6px 10px", minHeight: "32px", fontSize: "13px" }}>
          {options.map((n) => <option key={n} value={n}>{n} / page</option>)}
        </select>
      </div>
    );
  }

  function formatCreatedDate(dateVal) {
    const iso = toISO(dateVal);
    if (!iso) return "—";
    const d = new Date(iso);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const day = String(d.getDate()).padStart(2, "0");
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    let hours = d.getHours();
    const mins = String(d.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "pm" : "am";
    hours = hours % 12 || 12;
    return `${day}-${month}-${year}, ${hours}:${mins} ${ampm}`;
  }

  // ── Platform Badge ───────────────────────────────────────────────────────

  function PlatformBadge({ platform }) {
    const p = (platform || "web").toLowerCase();

    const colors = {
      android: {
        bg: "#1a3a2a",
        color: "#4ade80",
        border: "#166534",
      },
      ios: {
        bg: "#1a2a3a",
        color: "#60a5fa",
        border: "#1d4ed8",
      },
      web: {
        bg: "#2a1a3a",
        color: "#c084fc",
        border: "#7e22ce",
      },
    };

    const style = colors[p] || colors.web;

    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "4px",
          padding: "2px 8px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: 600,
          background: style.bg,
          color: style.color,
          border: `1px solid ${style.border}`,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {p === "android"
          ? "🤖"
          : p === "ios"
            ? ""
            : "🌐"}{" "}
        {p}
      </span>
    );
  }

  function StatusDot({ active }) {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
        }}
      >
        <span
          style={{
            width: "7px",
            height: "7px",
            borderRadius: "50%",
            background: active
              ? "#4ade80"
              : "#6b7280",
            boxShadow: active
              ? "0 0 6px #4ade80"
              : "none",
          }}
        />

        <span
          style={{
            fontSize: "12px",
            color: active
              ? "#4ade80"
              : "var(--color-text-muted)",
          }}
        >
          {active ? "Active" : "Inactive"}
        </span>
      </span>
    );
  }

  function timeAgo(dateVal) {
    const iso = toISO(dateVal);
    if (!iso) return "—";

    const diff = Date.now() - new Date(iso).getTime();
    if (Number.isNaN(diff) || diff < 0) return "Just now";

    const mins = Math.floor(diff / 60000);

    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;

    const hrs = Math.floor(mins / 60);

    if (hrs < 24) return `${hrs}h ago`;

    return `${Math.floor(hrs / 24)}d ago`;
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="page-wrapper animate-fade-in">
      <div className="page-header" style={{ marginBottom: "32px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background:
                "linear-gradient(135deg, var(--color-primary), #7c3aed)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
            }}
          >
            <BellIcon />
          </div>

          <div>
            <h1 style={{ fontSize: "22px", fontWeight: 700, color: "var(--color-text-primary)" }}>
              Push Notifications
            </h1>
            <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
              Send notifications to registered Android devices via FCM
            </p>
          </div>
        </div>
      </div>

      <div className="notif-grid" style={{ display: "grid", gridTemplateColumns: "minmax(380px, 480px) 1fr", gap: "24px", alignItems: "start" }}>
        {/* ── Create Notification ─────────────────────────────────────── */}
        <div className="card" style={{ padding: "24px", background: "var(--color-surface)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "24px", paddingBottom: "16px", borderBottom: "1px solid var(--color-border)" }}>
            <BellIcon />

            <h3 style={{ fontSize: "15px", fontWeight: 600, color: "var(--color-text-primary)" }}>
              Create Notification
            </h3>
          </div>

          {sendStatus && (
            <div style={{
              marginBottom: "16px", padding: "10px 14px", borderRadius: "var(--radius-sm)",
              background: sendStatus.type === "success" ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
              border: `1px solid ${sendStatus.type === "success" ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)"}`,
              color: sendStatus.type === "success" ? "#4ade80" : "#f87171",
              fontSize: "13px", display: "flex", alignItems: "center", gap: "8px",
            }}>
              {sendStatus.type === "success" ? <CheckIcon /> : "⚠️"}
              {sendStatus.msg}
            </div>
          )}

          <form onSubmit={handleSend} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {/* Title */}
            <div>
              <label className="form-label" style={{ marginBottom: "6px" }}>
                <span style={{ color: "var(--color-danger)" }}>*</span> Title
              </label>
              <input id="notif-title" type="text" className="input" placeholder="e.g. New Live Stream" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            {/* Message */}
            <div>
              <label className="form-label" style={{ marginBottom: "6px" }}>
                <span style={{ color: "var(--color-danger)" }}>*</span> Message
              </label>
              <textarea id="notif-body" className="input" rows="3" placeholder="A new cricket stream is now available." value={body} onChange={(e) => setBody(e.target.value)} required style={{ resize: "vertical" }} />
            </div>

            {/* Send To */}
            <div>
              <label className="form-label" style={{ marginBottom: "8px" }}>Send to</label>
              <div style={{ display: "inline-flex", background: "var(--color-bg)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                {[
                  { key: "all", label: "All devices" },
                  { key: "topic", label: "Topic" },
                  { key: "specific", label: "Specific" },
                ].map(({ key, label }, idx, arr) => (
                  <button key={key} type="button" onClick={() => setSendTo(key)}
                    style={{
                      padding: "8px 14px", fontSize: "13px", cursor: "pointer",
                      background: sendTo === key ? "var(--color-primary)" : "transparent",
                      color: sendTo === key ? "#fff" : "var(--color-text-secondary)",
                      borderRight: idx < arr.length - 1 ? "1px solid var(--color-border)" : "none",
                    }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic */}
            {sendTo === "topic" && (
              <div className="animate-fade-in">
                <label className="form-label" style={{ marginBottom: "6px" }}>
                  <span style={{ color: "var(--color-danger)" }}>*</span> FCM Topic
                </label>
                <input id="notif-topic" type="text" className="input" placeholder="e.g. cricket, live_streams" value={topic} onChange={(e) => setTopic(e.target.value)} style={{ marginBottom: "4px" }} />
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                  Devices subscribed to this topic will receive the notification.
                </div>
              </div>
            )}

            {/* Specific Devices */}
            {sendTo === "specific" && (
              <div className="animate-fade-in">
                <label className="form-label" style={{ marginBottom: "6px" }}>
                  <span style={{ color: "var(--color-danger)" }}>*</span> Select Devices
                </label>
                {devicesLoading ? (
                  <div style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>Loading devices…</div>
                ) : allDevices.length === 0 ? (
                  <div style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>No registered Android devices found.</div>
                ) : (
                  <div style={{ maxHeight: "160px", overflowY: "auto", border: "1px solid var(--color-border)", borderRadius: "var(--radius-sm)", background: "var(--color-bg)" }}>
                    {allDevices.map((dev) => (
                      <label key={dev.id ?? dev.deviceId}
                        style={{
                          display: "flex", alignItems: "center", gap: "10px", padding: "8px 12px", cursor: "pointer",
                          borderBottom: "1px solid var(--color-border)", fontSize: "13px", color: "var(--color-text-primary)",
                        }}>
                        <input type="checkbox" checked={selectedDevices.includes(dev.id ?? dev.deviceId)}
                          onChange={(e) => {
                            const id = dev.id ?? dev.deviceId;
                            setSelectedDevices((prev) => e.target.checked ? [...prev, id] : prev.filter((d) => d !== id));
                          }} />
                        <DeviceIcon />

                        <span>
                          {dev.deviceId ??
                            dev.id}
                        </span>

                        <PlatformBadge
                          platform={
                            dev.platform
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Image URL */}

            <div>
              <label
                className="form-label"
                style={{
                  marginBottom: "6px",
                  fontSize: "13px",
                }}
              >
                Image URL
              </label>

              <input
                id="notif-image"
                type="url"
                className="input"
                placeholder="https://example.com/image.jpg (optional)"
                value={imageUrl}
                onChange={(e) =>
                  setImageUrl(e.target.value)
                }
                style={{
                  background:
                    "var(--color-bg)",
                }}
              />

              {/* Live Image Preview — no size restrictions */}
              {imageUrl.trim() && (
                <div style={{ marginTop: "10px" }}>
                  <img
                    src={imageUrl.trim()}
                    alt="Notification image preview"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    onLoad={(e)  => { e.currentTarget.style.display = "block"; }}
                    style={{
                      display: "block",
                      maxWidth: "100%",
                      borderRadius: "8px",
                      border: "1px solid var(--color-border)",
                    }}
                  />
                </div>
              )}
            </div>

            {/* Open Screen */}
            <div>
              <label className="form-label" style={{ marginBottom: "6px" }}>Open Screen</label>
              <input id="notif-screen" type="text" className="input" placeholder="e.g. home, videos, category (optional)" value={openScreen} onChange={(e) => setOpenScreen(e.target.value)} />
            </div>

            {/* Submit */}
            <div style={{ marginTop: "12px", paddingTop: "20px", borderTop: "1px solid var(--color-border)", display: "flex", justifyContent: "flex-end" }}>
              <button
                id="send-notification-btn"
                type="submit"
                className="btn btn-primary"
                disabled={sending || !title.trim() || !body.trim() || (sendTo === "topic" && !topic.trim()) || (sendTo === "specific" && selectedDevices.length === 0)}
                style={{ width: "100%", justifyContent: "center", padding: "10px" }}
              >
                {sending ? (
                  <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin">
                      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                    </svg>
                    Sending…
                  </span>
                ) : (
                  <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><SendIcon /> Send Notification</span>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* ── Registered Devices ───────────────────────────────────────── */}
        <div className="card" style={{ padding: 0, overflow: "hidden", background: "var(--color-surface)", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--color-border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <h3 style={{ fontSize: "15px", fontWeight: 600, color: "var(--color-text-primary)" }}>Registered Devices</h3>
              {devicesTotal > 0 && <p style={{ fontSize: "12px", color: "var(--color-text-muted)", marginTop: "2px" }}>{devicesTotal.toLocaleString()} total</p>}
            </div>
            <button onClick={loadDevices} disabled={devicesLoading} title="Refresh" className="btn btn-outline btn-sm">
              <RefreshIcon /> Refresh
            </button>
          </div>

          <div className="table-wrap" style={{ margin: "0", border: "none", borderRadius: 0, boxShadow: "none" }}>
            <div className="table-scroll">
              <table style={{ minWidth: "500px" }}>
                <thead>
                  <tr>
                    {["DEVICE ID", "PLATFORM", "STATUS", "LAST SEEN"].map((h) => (
                      <th key={h} style={{ textAlign: "left" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {devicesLoading ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "48px 16px" }}>
                        <span style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>Loading devices…</span>
                      </td>
                    </tr>
                  ) : devicesError ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "40px 16px" }}>
                        <div style={{ color: "#f87171", fontSize: "13px" }}>⚠️ {devicesError}</div>
                        <button onClick={loadDevices} style={{ marginTop: "8px", fontSize: "12px", color: "var(--color-primary)", background: "none", border: "none", cursor: "pointer" }}>Retry</button>
                      </td>
                    </tr>
                  ) : devices.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "48px 16px", color: "var(--color-text-muted)", fontSize: "13px" }}>
                        No registered devices yet.
                      </td>
                    </tr>
                  ) : (
                    devices.map((dev, idx) => (
                      <tr key={dev.id ?? dev.deviceId ?? idx}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "monospace", fontSize: "13px", color: "var(--color-text-primary)" }}>
                            <DeviceIcon />
                            <span style={{ maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {dev.deviceId ?? dev.id ?? "—"}
                            </span>
                          </div>
                        </td>
                        <td>
                          <PlatformBadge platform={dev.platform} />
                        </td>
                        <td>
                          <StatusDot active={dev.active ?? dev.isActive ?? true} />
                        </td>
                        <td style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>
                          {timeAgo(dev.updatedAt ?? dev.lastSeen ?? dev.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {renderPaginationBar({
            page: devicesPage,
            total: devicesTotal,
            limit: devicesLimit,
            onPageChange: setDevicesPage,
            onLimitChange: (n) => { setDevicesLimit(n); setDevicesPage(1); },
          })}
        </div>
      </div>

      {/* ── Sent Notifications History ────────────────────────────────── */}
      <div className="card" style={{ padding: 0, overflow: "hidden", background: "var(--color-surface)", marginTop: "24px", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--color-border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: 600, color: "var(--color-text-primary)" }}>Sent Notifications</h3>
            <p style={{ fontSize: "12px", color: "var(--color-text-muted)", marginTop: "2px" }}>
              {historyTotal > 0 ? `${historyTotal.toLocaleString()} total` : "History of notifications submitted to Firebase"}
            </p>
          </div>
          <button onClick={loadHistory} disabled={historyLoading} title="Refresh history" className="btn btn-outline btn-sm">
            <RefreshIcon /> Refresh
          </button>
        </div>

        <div className="table-wrap" style={{ margin: "0", border: "none", borderRadius: 0, boxShadow: "none" }}>
          <div className="table-scroll">
            <table style={{ minWidth: "680px" }}>
              <thead>
                <tr>
                  {["TITLE", "AUDIENCE", "SENT", "CREATED"].map((h) => (
                    <th key={h} style={{ textAlign: "left" }}>{h}</th>
                  ))}
                  <th style={{ textAlign: "right" }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {historyLoading ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: "48px 16px" }}>
                      <span style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>Loading notification history…</span>
                    </td>
                  </tr>
                ) : historyError ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: "40px 16px" }}>
                      <div style={{ color: "#f87171", fontSize: "13px" }}>⚠️ {historyError}</div>
                      <button onClick={loadHistory} style={{ marginTop: "8px", fontSize: "12px", color: "var(--color-primary)", background: "none", border: "none", cursor: "pointer" }}>Retry</button>
                    </td>
                  </tr>
                ) : history.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: "48px 16px", color: "var(--color-text-muted)", fontSize: "13px" }}>
                      No notifications sent yet.
                    </td>
                  </tr>
                ) : (
                  history.map((item) => (
                    <tr key={item.id}>
                      <td style={{ maxWidth: "340px" }}>
                        <div style={{ fontWeight: 600, fontSize: "13.5px", color: "var(--color-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={item.title}>
                          {item.title || "—"}
                        </div>
                        {item.body && (
                          <div style={{ fontSize: "12px", color: "var(--color-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: "2px" }} title={item.body}>
                            {item.body}
                          </div>
                        )}
                      </td>
                      <td>
                        <span style={{
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "3px 10px",
                          borderRadius: "999px",
                          fontSize: "11.5px",
                          fontWeight: 600,
                          background: "rgba(59, 130, 246, 0.12)",
                          color: "#60a5fa",
                          border: "1px solid rgba(59, 130, 246, 0.28)",
                          whiteSpace: "nowrap",
                        }}>
                          {item.audience || "All devices"}
                        </span>
                      </td>
                      <td style={{ fontSize: "13px", color: item.sent === 0 && item.failed > 0 ? "#f87171" : "var(--color-text-secondary)" }}>
                        <div style={{ whiteSpace: "nowrap" }}>{item.statusText || "Submitted to Firebase"}</div>
                        {item.errorMessage && (
                          <div style={{ fontSize: "11px", color: "#f87171", opacity: 0.85, marginTop: "2px", maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={item.errorMessage}>
                            {item.errorMessage}
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: "13px", color: "var(--color-text-muted)", whiteSpace: "nowrap" }}>
                        {formatCreatedDate(item.createdAt)}
                      </td>
                      <td>
                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{
                              padding: "6px 10px",
                              background: "rgba(239,68,68,0.1)",
                              color: "#f87171",
                              border: "1px solid rgba(239,68,68,0.22)",
                            }}
                            onClick={() => {
                              setDeleteTarget(item);
                              setDeleteOpen(true);
                            }}
                            title="Delete notification record"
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {renderPaginationBar({
          page: historyPage,
          total: historyTotal,
          limit: historyLimit,
          onPageChange: setHistoryPage,
          onLimitChange: (n) => { setHistoryLimit(n); setHistoryPage(1); },
          options: [6, 10, 20, 50, 100],
        })}
      </div>

      {/* Delete Confirmation Popup */}
      <ConfirmDelete
        isOpen={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteTarget(null);
        }}
        onConfirm={handleDeleteHistory}
        itemName={deleteTarget?.title ?? ""}
      />

      <style>{`
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}