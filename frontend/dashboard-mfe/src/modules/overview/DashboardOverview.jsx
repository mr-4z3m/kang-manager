import { useEffect, useState } from "react";
import client from "../../api/client";

const DashboardOverview = () => {
  const [stats, setStats] = useState(null);
  const [nodeInfo, setNodeInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [dashboardRes, nodeRes] = await Promise.all([client.get("/bff/dashboard"), client.get("/kong/node")]);
      setStats(dashboardRes.data.data);
      setNodeInfo(nodeRes.data.data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch dashboard data");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading dashboard...</div>;
  if (error) return <div style={{ color: "red" }}>{error}</div>;

  return (
    <div style={{ padding: "1rem" }}>
      <h2>Dashboard Overview</h2>

      {/* Node Info Card */}
      {nodeInfo && (
        <div
          style={{
            marginBottom: "2rem",
            padding: "1rem",
            border: "1px solid #ddd",
            borderRadius: "8px",
            background: "#f8fafc",
          }}
        >
          <h3>System Info</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
            <div>
              <strong>Hostname:</strong> {nodeInfo.hostname}
            </div>
            <div>
              <strong>Version:</strong> {nodeInfo.version}
            </div>
            <div>
              <strong>Tagline:</strong> {nodeInfo.tagline}
            </div>
            <div>
              <strong>Edition:</strong> {nodeInfo.edition || "Community"}
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      {stats && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "1rem",
            marginBottom: "2rem",
          }}
        >
          <div
            style={{
              padding: "1.5rem",
              background: "white",
              borderRadius: "8px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
          >
            <h4 style={{ margin: 0, color: "#64748b" }}>Total Services</h4>
            <p style={{ fontSize: "2rem", fontWeight: "bold", margin: "0.5rem 0" }}>{stats.services?.total || 0}</p>
          </div>
          {/* Add more widgets as needed */}
        </div>
      )}

      {/* Recent Activity */}
      {stats?.recent_logs && (
        <div>
          <h3>Recent Activity</h3>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
                <th style={{ padding: "0.5rem" }}>Action</th>
                <th style={{ padding: "0.5rem" }}>Resource</th>
                <th style={{ padding: "0.5rem" }}>Time</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_logs.map(log => (
                <tr key={log.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: "0.5rem" }}>{log.action}</td>
                  <td style={{ padding: "0.5rem" }}>{log.resource}</td>
                  <td style={{ padding: "0.5rem" }}>{new Date(log.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DashboardOverview;
