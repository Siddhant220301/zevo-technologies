"use client";

import { useState, useTransition } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { clearAnalyticsAction } from "@/app/admin/actions";
import { formatDateTime } from "@/lib/formatDate";

export default function AnalyticsDashboardClient({ summary }) {
  const router = useRouter();
  const [data, setData] = useState(summary);
  const [toast, setToast] = useState(null);
  const [pending, startTransition] = useTransition();

  const maxPageViews = Math.max(1, ...(data.topPages || []).map((p) => p.views));
  const totalDev = Math.max(
    1,
    (data.deviceCounts?.desktop || 0) + (data.deviceCounts?.mobile || 0) + (data.deviceCounts?.tablet || 0)
  );

  const handleClear = () => {
    if (!window.confirm("Clear all recorded visitor analytics events?")) return;
    startTransition(async () => {
      const res = await clearAnalyticsAction();
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setData({
        ...data,
        totalPageViews: 0,
        viewsLast7d: 0,
        uniqueSessions: 0,
        sessionsLast7d: 0,
        conversionRate: 0,
        deviceCounts: { desktop: 0, mobile: 0, tablet: 0 },
        topPages: [],
        topSources: [],
        topCubeFaces: [],
        recentActivity: [],
      });
      setToast({ kind: "ok", text: "Analytics log cleared." });
    });
  };

  return (
    <div className="adm-stack">
      <div className="adm-header">
        <div>
          <h1 className="adm-title">Visitor Analytics</h1>
          <p className="adm-subtitle">
            Privacy-safe, cookie-free first-party traffic, cube interaction, and enquiry conversion metrics.
          </p>
        </div>
        <div className="adm-row">
          <button type="button" className="adm-btn" onClick={() => router.refresh()}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button type="button" className="adm-btn adm-btn-danger" disabled={pending} onClick={handleClear}>
            <Trash2 size={14} />
            <span>Clear Logs</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.kind === "error" ? "adm-toast--error" : "adm-toast--ok"}`}>
          {toast.text}
        </div>
      )}

      <div className="adm-grid-3" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        <div className="adm-card">
          <div className="adm-hint">Total Page Views</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{data.totalPageViews}</div>
          <div className="adm-hint" style={{ marginTop: 4 }}>{data.viewsLast7d} in last 7 days</div>
        </div>
        <div className="adm-card">
          <div className="adm-hint">Visitor Sessions</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{data.uniqueSessions}</div>
          <div className="adm-hint" style={{ marginTop: 4 }}>{data.sessionsLast7d} in last 7 days</div>
        </div>
        <div className="adm-card">
          <div className="adm-hint">Enquiries Captured</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4, color: "var(--adm-primary)" }}>
            {data.totalEnquiries}
          </div>
          <div className="adm-hint" style={{ marginTop: 4 }}>Saved in Inbox</div>
        </div>
        <div className="adm-card">
          <div className="adm-hint">Conversion Rate</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4, color: "var(--adm-success)" }}>
            {data.conversionRate}%
          </div>
          <div className="adm-hint" style={{ marginTop: 4 }}>Leads / Sessions</div>
        </div>
      </div>

      <div className="adm-grid-2" style={{ alignItems: "start" }}>
        <div className="adm-card adm-stack">
          <h2 className="adm-card-title">Top Viewed Pages</h2>
          {(data.topPages || []).length === 0 ? (
            <div className="adm-hint">Visit pages on the public site to see view counts here.</div>
          ) : (
            <div className="adm-stack" style={{ gap: 10 }}>
              {data.topPages.map((p) => (
                <div key={p.path} className="adm-stack" style={{ gap: 4 }}>
                  <div className="adm-row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                    <code>{p.path}</code>
                    <strong>{p.views}</strong>
                  </div>
                  <div style={{ height: 6, borderRadius: 99, background: "var(--adm-bg)", overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${Math.round((p.views / maxPageViews) * 100)}%`,
                        background: "var(--adm-primary)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="adm-stack">
          <div className="adm-card adm-stack">
            <h2 className="adm-card-title">Traffic Sources &amp; Devices</h2>
            {(data.topSources || []).length === 0 ? (
              <div className="adm-hint">No referrer data logged yet.</div>
            ) : (
              <div className="adm-stack" style={{ gap: 6 }}>
                {data.topSources.map((src) => (
                  <div key={src.source} className="adm-row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                    <span>{src.source}</span>
                    <span className="adm-pill adm-pill--neutral">{src.count}</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ borderTop: "1px solid var(--adm-border)", paddingTop: 10, marginTop: 4 }}>
              <div className="adm-label" style={{ marginBottom: 6 }}>Device Mix</div>
              <div className="adm-row" style={{ gap: 12, fontSize: 12.5 }}>
                <span>Desktop: <strong>{Math.round(((data.deviceCounts?.desktop || 0) / totalDev) * 100)}%</strong></span>
                <span>Mobile: <strong>{Math.round(((data.deviceCounts?.mobile || 0) / totalDev) * 100)}%</strong></span>
                <span>Tablet: <strong>{Math.round(((data.deviceCounts?.tablet || 0) / totalDev) * 100)}%</strong></span>
              </div>
            </div>
          </div>

          <div className="adm-card adm-stack">
            <h2 className="adm-card-title">3D Cube Face Engagement</h2>
            {(data.topCubeFaces || []).length === 0 ? (
              <div className="adm-hint">Tracks which service cube faces visitors roll to or click.</div>
            ) : (
              <div className="adm-stack" style={{ gap: 6 }}>
                {data.topCubeFaces.map((f) => (
                  <div key={f.label} className="adm-row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                    <span>{f.label}</span>
                    <span className="adm-pill adm-pill--published">
                      {f.clicks} {f.clicks === 1 ? "interaction" : "interactions"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {(data.recentActivity || []).length > 0 && (
        <div className="adm-card adm-stack">
          <h2 className="adm-card-title">Recent Visitor Activity</h2>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Page</th>
                  <th>Device</th>
                  <th>Details</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {data.recentActivity.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <span className="adm-pill adm-pill--neutral">{ev.event_type}</span>
                    </td>
                    <td><code>{ev.path}</code></td>
                    <td>{ev.device}</td>
                    <td className="adm-hint">
                      {ev.meta?.label || ev.meta?.source || ev.utm_source || ev.referrer || "—"}
                    </td>
                    <td className="adm-hint">{formatDateTime(ev.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
