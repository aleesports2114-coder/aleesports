import { useState, useEffect, useCallback } from "react";
import {
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  startAfter,
} from "firebase/firestore";
import { db } from "../../firebase";

// ── API Base ────────────────────────────────────────────────────────────────
const API_BASE = "https://dev-zone-streaming-panel.vercel.app";

// ── API & Firebase helpers ─────────────────────────────────────────────────

let lastVisibleDoc = null;

async function fetchDevices({ page = 1, limit: limitCount = 6 } = {}) {
  if (page === 1) lastVisibleDoc = null;

  let q = query(
    collection(db, "devices"),
    orderBy("lastSeen", "desc"),
    limit(limitCount)
  );

  if (page > 1 && lastVisibleDoc) {
    q = query(
      collection(db, "devices"),
      orderBy("lastSeen", "desc"),
      startAfter(lastVisibleDoc),
      limit(limitCount)
    );
  }

  const querySnapshot = await getDocs(q);

  if (!querySnapshot.empty) {
    lastVisibleDoc = querySnapshot.docs[querySnapshot.docs.length - 1];
  }

  const data = querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    lastSeen:
      doc.data().lastSeen?.toDate?.()?.toISOString() || null,
  }));

  return {
    data,
    total:
      page * limitCount +
      (data.length === limitCount ? 1 : 0),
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
  const [devicesTotal, setDevicesTotal] = useState(0);
  const [devicesPage, setDevicesPage] = useState(1);
  const [devicesLimit, setDevicesLimit] = useState(6);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [devicesError, setDevicesError] = useState(null);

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
        setDevicesTotal(result.length);
      } else {
        setDevices(result.data ?? result.devices ?? []);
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

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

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

      let msg = `Notification sent! ✅ ${sentCount} delivered`;
      if (totalCount > 0) msg += ` / ${totalCount} total`;
      if (failedCount > 0) msg += ` (${failedCount} failed)`;
      if (result.message) msg = result.message; // e.g. "No valid FCM tokens found"

      setSendStatus({
        type: sentCount > 0 || result.success ? "success" : "error",
        msg,
      });

      setTitle("");
      setBody("");
      setImageUrl("");
      setOpenScreen("");
      setTopic("");
      setSelectedDevices([]);
    } catch (err) {
      setSendStatus({
        type: "error",
        msg: err.message || "Failed to send notification.",
      });
    } finally {
      setSending(false);
    }
  };

  // ── Pagination ───────────────────────────────────────────────────────────

  const totalPages = Math.max(
    1,
    Math.ceil(devicesTotal / devicesLimit)
  );

  function renderPageButtons() {
    const pages = [];
    const range = 2;

    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= devicesPage - range &&
          i <= devicesPage + range)
      ) {
        pages.push(i);
      } else if (
        pages[pages.length - 1] !== "..."
      ) {
        pages.push("...");
      }
    }

    return pages;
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

  function timeAgo(dateStr) {
    if (!dateStr) return "—";

    const diff =
      Date.now() -
      new Date(dateStr).getTime();

    const mins = Math.floor(
      diff / 60000
    );

    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;

    const hrs = Math.floor(mins / 60);

    if (hrs < 24) return `${hrs}h ago`;

    return `${Math.floor(hrs / 24)}d ago`;
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="page-wrapper">

      <div
        className="page-header"
        style={{ marginBottom: "32px" }}
      >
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
            <h1
              style={{
                fontSize: "22px",
                fontWeight: 700,
                color:
                  "var(--color-text-primary)",
              }}
            >
              Push Notifications
            </h1>

            <p
              style={{
                fontSize: "13px",
                color:
                  "var(--color-text-secondary)",
                marginTop: "2px",
              }}
            >
              Send notifications to registered
              devices via FCM
            </p>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "minmax(380px, 480px) 1fr",
          gap: "24px",
          alignItems: "start",
        }}
      >

        {/* ── Create Notification ─────────────────────────────────────── */}

        <div
          className="card"
          style={{
            padding: "24px",
            background:
              "var(--color-surface)",
          }}
        >

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "24px",
              paddingBottom: "16px",
              borderBottom:
                "1px solid var(--color-border)",
            }}
          >
            <BellIcon />

            <h3
              style={{
                fontSize: "15px",
                fontWeight: 600,
                color:
                  "var(--color-text-primary)",
              }}
            >
              Create Notification
            </h3>
          </div>

          {sendStatus && (
            <div
              style={{
                marginBottom: "16px",
                padding: "10px 14px",
                borderRadius:
                  "var(--radius-sm)",
                background:
                  sendStatus.type ===
                  "success"
                    ? "#14532d22"
                    : "#450a0a22",
                border: `1px solid ${
                  sendStatus.type ===
                  "success"
                    ? "#166534"
                    : "#991b1b"
                }`,
                color:
                  sendStatus.type ===
                  "success"
                    ? "#4ade80"
                    : "#f87171",
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              {sendStatus.type ===
              "success" ? (
                <CheckIcon />
              ) : (
                "⚠️"
              )}

              {sendStatus.msg}
            </div>
          )}

          <form
            onSubmit={handleSend}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >

            {/* Title */}

            <div>
              <label
                className="form-label"
                style={{
                  marginBottom: "6px",
                  fontSize: "13px",
                }}
              >
                <span
                  style={{
                    color:
                      "var(--color-danger)",
                  }}
                >
                  *
                </span>{" "}
                Title
              </label>

              <input
                id="notif-title"
                type="text"
                className="input"
                placeholder="e.g. New Live Stream"
                value={title}
                onChange={(e) =>
                  setTitle(e.target.value)
                }
                required
                style={{
                  background:
                    "var(--color-bg)",
                }}
              />
            </div>

            {/* Message */}

            <div>
              <label
                className="form-label"
                style={{
                  marginBottom: "6px",
                  fontSize: "13px",
                }}
              >
                <span
                  style={{
                    color:
                      "var(--color-danger)",
                  }}
                >
                  *
                </span>{" "}
                Message
              </label>

              <textarea
                id="notif-body"
                className="input"
                rows="3"
                placeholder="A new cricket stream is now available."
                value={body}
                onChange={(e) =>
                  setBody(e.target.value)
                }
                required
                style={{
                  resize: "vertical",
                  background:
                    "var(--color-bg)",
                }}
              />
            </div>

            {/* Send To */}

            <div>
              <label
                className="form-label"
                style={{
                  marginBottom: "8px",
                  fontSize: "13px",
                }}
              >
                Send to
              </label>

              <div
                style={{
                  display: "inline-flex",
                  background:
                    "var(--color-bg)",
                  border:
                    "1px solid var(--color-border)",
                  borderRadius:
                    "var(--radius-sm)",
                  overflow: "hidden",
                }}
              >
                {[
                  {
                    key: "all",
                    label: "All devices",
                  },
                  {
                    key: "topic",
                    label: "Topic",
                  },
                  {
                    key: "specific",
                    label: "Specific",
                  },
                ].map(
                  ({ key, label }, idx, arr) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setSendTo(key)
                      }
                      style={{
                        padding:
                          "8px 14px",
                        fontSize: "13px",
                        cursor: "pointer",
                        background:
                          sendTo === key
                            ? "var(--color-primary)"
                            : "transparent",
                        color:
                          sendTo === key
                            ? "#fff"
                            : "var(--color-text-secondary)",
                        borderRight:
                          idx <
                          arr.length - 1
                            ? "1px solid var(--color-border)"
                            : "none",
                      }}
                    >
                      {label}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Topic */}

            {sendTo === "topic" && (
              <div>
                <label
                  className="form-label"
                  style={{
                    marginBottom: "6px",
                    fontSize: "13px",
                  }}
                >
                  <span
                    style={{
                      color:
                        "var(--color-danger)",
                    }}
                  >
                    *
                  </span>{" "}
                  FCM Topic
                </label>

                <input
                  id="notif-topic"
                  type="text"
                  className="input"
                  placeholder="e.g. cricket, live_streams"
                  value={topic}
                  onChange={(e) =>
                    setTopic(e.target.value)
                  }
                  style={{
                    background:
                      "var(--color-bg)",
                    marginBottom: "4px",
                  }}
                />

                <div
                  style={{
                    fontSize: "12px",
                    color:
                      "var(--color-text-secondary)",
                  }}
                >
                  Devices subscribed to this
                  topic will receive the
                  notification.
                </div>
              </div>
            )}

            {/* Specific Devices */}

            {sendTo === "specific" && (
              <div>
                <label
                  className="form-label"
                  style={{
                    marginBottom: "6px",
                    fontSize: "13px",
                  }}
                >
                  <span
                    style={{
                      color:
                        "var(--color-danger)",
                    }}
                  >
                    *
                  </span>{" "}
                  Select Devices
                </label>

                {devicesLoading ? (
                  <div
                    style={{
                      fontSize: "13px",
                      color:
                        "var(--color-text-muted)",
                    }}
                  >
                    Loading devices…
                  </div>
                ) : devices.length ===
                  0 ? (
                  <div
                    style={{
                      fontSize: "13px",
                      color:
                        "var(--color-text-muted)",
                    }}
                  >
                    No registered devices
                    found.
                  </div>
                ) : (
                  <div
                    style={{
                      maxHeight: "160px",
                      overflowY: "auto",
                      border:
                        "1px solid var(--color-border)",
                      borderRadius:
                        "var(--radius-sm)",
                      background:
                        "var(--color-bg)",
                    }}
                  >
                    {devices.map((dev) => (
                      <label
                        key={
                          dev.id ??
                          dev.deviceId
                        }
                        style={{
                          display: "flex",
                          alignItems:
                            "center",
                          gap: "10px",
                          padding:
                            "8px 12px",
                          cursor: "pointer",
                          borderBottom:
                            "1px solid var(--color-border)",
                          fontSize: "13px",
                          color:
                            "var(--color-text-primary)",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedDevices.includes(
                            dev.id ??
                              dev.deviceId
                          )}
                          onChange={(e) => {
                            const id =
                              dev.id ??
                              dev.deviceId;

                            setSelectedDevices(
                              (prev) =>
                                e.target.checked
                                  ? [
                                      ...prev,
                                      id,
                                    ]
                                  : prev.filter(
                                      (d) =>
                                        d !==
                                        id
                                    )
                            );
                          }}
                        />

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
            </div>

            {/* Open Screen */}

            <div>
              <label
                className="form-label"
                style={{
                  marginBottom: "6px",
                  fontSize: "13px",
                }}
              >
                Open Screen
              </label>

              <input
                id="notif-screen"
                type="text"
                className="input"
                placeholder="e.g. home, videos, category (optional)"
                value={openScreen}
                onChange={(e) =>
                  setOpenScreen(e.target.value)
                }
                style={{
                  background:
                    "var(--color-bg)",
                }}
              />
            </div>

            {/* Submit */}

            <div style={{ marginTop: "4px" }}>
              <button
                id="send-notification-btn"
                type="submit"
                className="btn btn-primary"
                disabled={
                  sending ||
                  !title.trim() ||
                  !body.trim() ||
                  (sendTo === "topic" &&
                    !topic.trim()) ||
                  (sendTo === "specific" &&
                    selectedDevices.length ===
                      0)
                }
                style={{
                  padding: "10px 20px",
                  borderRadius:
                    "var(--radius-sm)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  opacity: sending
                    ? 0.7
                    : 1,
                  cursor: sending
                    ? "wait"
                    : "pointer",
                }}
              >
                <SendIcon />

                {sending
                  ? "Sending…"
                  : "Send Notification"}
              </button>
            </div>
          </form>
        </div>

        {/* ── Registered Devices ───────────────────────────────────────── */}

        <div
          className="card"
          style={{
            padding: 0,
            overflow: "hidden",
            background:
              "var(--color-surface)",
          }}
        >
          <div
            style={{
              padding: "20px 24px 16px",
              borderBottom:
                "1px solid var(--color-border)",
              display: "flex",
              alignItems: "center",
              justifyContent:
                "space-between",
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: "15px",
                  fontWeight: 600,
                  color:
                    "var(--color-text-primary)",
                }}
              >
                Registered Devices
              </h3>

              {devicesTotal > 0 && (
                <p
                  style={{
                    fontSize: "12px",
                    color:
                      "var(--color-text-muted)",
                    marginTop: "2px",
                  }}
                >
                  {devicesTotal.toLocaleString()}{" "}
                  total
                </p>
              )}
            </div>

            <button
              onClick={loadDevices}
              disabled={devicesLoading}
              title="Refresh"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius:
                  "var(--radius-sm)",
                background:
                  "var(--color-bg)",
                border:
                  "1px solid var(--color-border)",
                color:
                  "var(--color-text-secondary)",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              <RefreshIcon />
              Refresh
            </button>
          </div>

          <div
            className="table-wrap"
            style={{
              margin: "16px",
              border:
                "1px solid var(--color-border)",
              borderRadius:
                "var(--radius-sm)",
              background:
                "var(--color-surface)",
              boxShadow: "none",
            }}
          >
            <div className="table-scroll">
              <table
                style={{
                  minWidth: "500px",
                }}
              >
                <thead
                  style={{
                    background:
                      "var(--color-surface-2)",
                  }}
                >
                  <tr>
                    {[
                      "DEVICE ID",
                      "PLATFORM",
                      "STATUS",
                      "LAST SEEN",
                    ].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding:
                            "11px 16px",
                          color:
                            "var(--color-text-secondary)",
                          fontWeight: 600,
                          borderBottom:
                            "1px solid var(--color-border)",
                          fontSize: "11px",
                          letterSpacing:
                            "0.05em",
                          textAlign: "left",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {devicesLoading ? (
                    <tr>
                      <td
                        colSpan="4"
                        style={{
                          textAlign:
                            "center",
                          padding:
                            "48px 16px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "13px",
                            color:
                              "var(--color-text-muted)",
                          }}
                        >
                          Loading devices…
                        </span>
                      </td>
                    </tr>
                  ) : devicesError ? (
                    <tr>
                      <td
                        colSpan="4"
                        style={{
                          textAlign:
                            "center",
                          padding:
                            "40px 16px",
                        }}
                      >
                        <div
                          style={{
                            color:
                              "#f87171",
                            fontSize:
                              "13px",
                          }}
                        >
                          ⚠️ {devicesError}
                        </div>

                        <button
                          onClick={
                            loadDevices
                          }
                          style={{
                            marginTop:
                              "8px",
                            fontSize:
                              "12px",
                            color:
                              "var(--color-primary)",
                            background:
                              "none",
                            border: "none",
                            cursor:
                              "pointer",
                          }}
                        >
                          Retry
                        </button>
                      </td>
                    </tr>
                  ) : devices.length ===
                    0 ? (
                    <tr>
                      <td
                        colSpan="4"
                        style={{
                          textAlign:
                            "center",
                          padding:
                            "48px 16px",
                          color:
                            "var(--color-text-muted)",
                          fontSize:
                            "13px",
                        }}
                      >
                        No registered devices
                        yet.
                      </td>
                    </tr>
                  ) : (
                    devices.map(
                      (dev, idx) => (
                        <tr
                          key={
                            dev.id ??
                            dev.deviceId ??
                            idx
                          }
                          style={{
                            borderBottom:
                              "1px solid var(--color-border)",
                          }}
                        >
                          <td
                            style={{
                              padding:
                                "12px 16px",
                              fontSize:
                                "13px",
                              color:
                                "var(--color-text-primary)",
                              fontFamily:
                                "monospace",
                            }}
                          >
                            <div
                              style={{
                                display:
                                  "flex",
                                alignItems:
                                  "center",
                                gap: "6px",
                              }}
                            >
                              <DeviceIcon />

                              <span
                                style={{
                                  maxWidth:
                                    "180px",
                                  overflow:
                                    "hidden",
                                  textOverflow:
                                    "ellipsis",
                                  whiteSpace:
                                    "nowrap",
                                  display:
                                    "block",
                                }}
                              >
                                {dev.deviceId ??
                                  dev.id ??
                                  "—"}
                              </span>
                            </div>
                          </td>

                          <td
                            style={{
                              padding:
                                "12px 16px",
                            }}
                          >
                            <PlatformBadge
                              platform={
                                dev.platform
                              }
                            />
                          </td>

                          <td
                            style={{
                              padding:
                                "12px 16px",
                            }}
                          >
                            <StatusDot
                              active={
                                dev.active ??
                                dev.isActive ??
                                true
                              }
                            />
                          </td>

                          <td
                            style={{
                              padding:
                                "12px 16px",
                              fontSize:
                                "12px",
                              color:
                                "var(--color-text-muted)",
                            }}
                          >
                            {timeAgo(
                              dev.updatedAt ??
                                dev.lastSeen ??
                                dev.createdAt
                            )}
                          </td>
                        </tr>
                      )
                    )
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}

            <div
              style={{
                padding: "12px 16px",
                display: "flex",
                alignItems:
                  "center",
                justifyContent:
                  "space-between",
                flexWrap: "wrap",
                gap: "8px",
                borderTop:
                  "1px solid var(--color-border)",
                background:
                  "var(--color-surface)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems:
                    "center",
                  gap: "4px",
                }}
              >
                <button
                  onClick={() =>
                    setDevicesPage(
                      (p) =>
                        Math.max(1, p - 1)
                    )
                  }
                  disabled={
                    devicesPage === 1
                  }
                  style={{
                    padding:
                      "4px 8px",
                    background: "none",
                    border: "none",
                    cursor:
                      devicesPage === 1
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  &lt;
                </button>

                {renderPageButtons().map(
                  (p, i) =>
                    p === "..." ? (
                      <span
                        key={`e${i}`}
                        style={{
                          padding:
                            "4px",
                          color:
                            "var(--color-text-muted)",
                        }}
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() =>
                          setDevicesPage(p)
                        }
                        style={{
                          width: "28px",
                          height: "28px",
                          borderRadius:
                            "4px",
                          background:
                            devicesPage ===
                            p
                              ? "var(--color-primary)"
                              : "transparent",
                          color:
                            devicesPage ===
                            p
                              ? "#fff"
                              : "var(--color-text-secondary)",
                          border: "none",
                          cursor:
                            "pointer",
                        }}
                      >
                        {p}
                      </button>
                    )
                )}

                <button
                  onClick={() =>
                    setDevicesPage(
                      (p) =>
                        Math.min(
                          totalPages,
                          p + 1
                        )
                    )
                  }
                  disabled={
                    devicesPage ===
                    totalPages
                  }
                  style={{
                    padding:
                      "4px 8px",
                    background: "none",
                    border: "none",
                    cursor:
                      devicesPage ===
                      totalPages
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  &gt;
                </button>
              </div>

              <select
                value={devicesLimit}
                onChange={(e) => {
                  setDevicesLimit(
                    Number(e.target.value)
                  );
                  setDevicesPage(1);
                }}
                style={{
                  padding: "4px 8px",
                  background:
                    "var(--color-bg)",
                  border:
                    "1px solid var(--color-border)",
                  borderRadius: "4px",
                  color:
                    "var(--color-text-primary)",
                  fontSize: "13px",
                }}
              >
                {[6, 10, 20, 50, 100].map(
                  (n) => (
                    <option
                      key={n}
                      value={n}
                    >
                      {n} / page
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
        </div>
      </div>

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