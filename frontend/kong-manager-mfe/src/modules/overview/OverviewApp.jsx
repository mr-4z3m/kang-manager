import { useEffect, useState } from "react";
import client from "../../api/client";
import { useConnector } from "../../context/ConnectorContext";

const OverviewApp = () => {
  const { activeConnector } = useConnector();
  const [nodeInfo, setNodeInfo] = useState(null);
  const [resources, setResources] = useState({
    services: 0,
    routes: 0,
    consumers: 0,
    plugins: 0,
    upstreams: 0,
    certificates: 0,
  });
  const [activePlugins, setActivePlugins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [nodeRes, servicesRes, routesRes, consumersRes, pluginsRes, upstreamsRes, certsRes] = await Promise.all([
        client.get("/kong/node"),
        client.get("/kong/services"),
        client.get("/kong/routes"),
        client.get("/kong/consumers"),
        client.get("/kong/plugins"),
        client.get("/kong/upstreams"),
        client.get("/kong/certificates"),
      ]);

      setNodeInfo(nodeRes.data.data || nodeRes.data); // Handle potential wrapper

      // Helper to extract list from Kong response
      // Kong response: { data: [...], next: ... }
      // Adapter response: { success: true, data: { data: [...], next: ... } }
      const getList = res => res.data?.data?.data || [];

      // Count resources
      setResources({
        services: getList(servicesRes).length,
        routes: getList(routesRes).length,
        consumers: getList(consumersRes).length,
        plugins: getList(pluginsRes).length,
        upstreams: getList(upstreamsRes).length,
        certificates: getList(certsRes).length,
      });

      // Extract active plugins
      const plugins = getList(pluginsRes);
      const uniquePlugins = [...new Set(plugins.map(p => p.name))];
      setActivePlugins(uniquePlugins);
    } catch (err) {
      console.error("Failed to fetch overview data", err);
      setError("Failed to load dashboard data. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <div className="text-red-500 mb-2">⚠️ {error}</div>
        <button onClick={fetchData} className="text-blue-600 hover:underline">
          Retry
        </button>
      </div>
    );
  }

  const config = nodeInfo?.configuration || {};

  // Helper to extract port from listen string (e.g., "0.0.0.0:8000 reuseport backlog=16384")
  const getPort = listenStr => {
    if (!listenStr) return "N/A";
    const match = listenStr.match(/:(\d+)/);
    return match ? match[1] : "N/A";
  };

  const gatewayInfo = {
    edition: nodeInfo?.edition ? nodeInfo.edition.charAt(0).toUpperCase() + nodeInfo.edition.slice(1) : "Community",
    version: nodeInfo?.version || "N/A",
  };

  const nodeDetails = {
    address: config.admin_listen?.[0]?.split(" ")[0] || "N/A",
    hostname: nodeInfo?.hostname || "N/A",
  };

  const portDetails = {
    manager: 8002, // Default, as it might not be in config if using free mode or defaults
    managerSsl: 8445,
    proxy: getPort(config.proxy_listen?.[0]),
    proxySsl: getPort(config.proxy_listen?.[1]), // Assuming second entry is SSL or parsing logic needed
  };

  // Better port extraction logic if possible, but for now simple regex
  // proxy_listen is usually ["0.0.0.0:8000 reuseport backlog=16384", "0.0.0.0:8443 http2 ssl reuseport backlog=16384"]

  const datastoreInfo = {
    type: config.database || "Unknown",
    user: config.pg_user || "kong",
    host: config.pg_host || "127.0.0.1",
    port: config.pg_port || 5432,
    ssl: config.pg_ssl ? "true" : "false",
  };

  return (
    <div className="p-8 space-y-8">
      {/* Top Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Gateway */}
        <InfoCard title="Gateway">
          <InfoRow label="Edition">
            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
              {gatewayInfo.edition}
            </span>
          </InfoRow>
          <InfoRow label="Version">
            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
              {gatewayInfo.version}
            </span>
          </InfoRow>
          <InfoRow label="Proxy URL">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">
              {activeConnector?.proxy_url || "N/A"}
            </span>
          </InfoRow>
        </InfoCard>

        {/* Node Details */}
        <InfoCard title="Node Details">
          <InfoRow label="Node ID">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">
              {nodeInfo?.node_id || nodeInfo?.id || "N/A"}
            </span>
          </InfoRow>
          <InfoRow label="Address">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">{nodeDetails.address}</span>
          </InfoRow>
          <InfoRow label="Host Name">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">{nodeDetails.hostname}</span>
          </InfoRow>
        </InfoCard>

        {/* Port Details */}
        <InfoCard title="Port Details">
          <InfoRow label="Kong Manager Port">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">{portDetails.manager}</span>
          </InfoRow>
          <InfoRow label="Kong Manager SSL port">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">
              {portDetails.managerSsl}
            </span>
          </InfoRow>
          <InfoRow label="Proxy Port">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">{portDetails.proxy}</span>
          </InfoRow>
          <InfoRow label="Proxy SSL Port">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">
              {portDetails.proxySsl || "8443"}
            </span>
          </InfoRow>
        </InfoCard>

        {/* Datastore */}
        <InfoCard title="Datastore">
          <InfoRow label="Type">
            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded capitalize">
              {datastoreInfo.type}
            </span>
          </InfoRow>
          <InfoRow label="User">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">{datastoreInfo.user}</span>
          </InfoRow>
          <InfoRow label="Host">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">{datastoreInfo.host}</span>
          </InfoRow>
          <InfoRow label="Port">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">{datastoreInfo.port}</span>
          </InfoRow>
          <InfoRow label="SSL">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-mono">{datastoreInfo.ssl}</span>
          </InfoRow>
        </InfoCard>
      </div>

      {/* Resource Summary */}
      <div>
        <h3 className="text-lg font-bold text-gray-900 mb-4">Resources Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <ResourceCard title="Services" count={resources.services} color="blue" />
          <ResourceCard title="Routes" count={resources.routes} color="green" />
          <ResourceCard title="Consumers" count={resources.consumers} color="purple" />
          <ResourceCard title="Plugins" count={resources.plugins} color="yellow" />
          <ResourceCard title="Upstreams" count={resources.upstreams} color="red" />
          <ResourceCard title="Certificates" count={resources.certificates} color="indigo" />
        </div>
      </div>
    </div>
  );
};

const InfoCard = ({ title, children }) => (
  <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
    <h3 className="text-lg font-bold text-gray-900 mb-6">{title}</h3>
    <div className="space-y-4">{children}</div>
  </div>
);

const InfoRow = ({ label, children }) => (
  <div className="flex justify-between items-center border-b border-gray-100 pb-2 last:border-0 last:pb-0">
    <span className="text-sm font-semibold text-gray-600">{label}</span>
    {children}
  </div>
);

const ResourceCard = ({ title, count, color }) => {
  const colorClasses = {
    blue: "text-blue-600 bg-blue-50",
    green: "text-green-600 bg-green-50",
    purple: "text-purple-600 bg-purple-50",
    yellow: "text-yellow-600 bg-yellow-50",
    red: "text-red-600 bg-red-50",
    indigo: "text-indigo-600 bg-indigo-50",
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center justify-center hover:shadow-md transition-shadow">
      <h4 className="text-gray-500 text-xs font-medium uppercase tracking-wider mb-1">{title}</h4>
      <span className={`text-xl font-bold ${colorClasses[color].split(" ")[0]}`}>{count}</span>
    </div>
  );
};

export default OverviewApp;
