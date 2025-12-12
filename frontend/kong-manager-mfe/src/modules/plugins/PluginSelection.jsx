import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../../api/client";
import { useConnector } from "../../context/ConnectorContext";
import { pluginCategories } from "./pluginData";

// Import all plugin icons at build time for proper bundling in MFE context
const pluginIcons = import.meta.glob("../../assets/plugins/*.png", { eager: true, import: "default" });

const getPluginIcon = pluginName => {
  // Try with -icon suffix first (standard naming convention)
  const iconKey = `../../assets/plugins/${pluginName}-icon.png`;
  if (pluginIcons[iconKey]) {
    return new URL(pluginIcons[iconKey], import.meta.url).href;
  }
  // Fallback to null (will show SVG placeholder)
  return null;
};

const PluginCard = ({ plugin, onEnable, isEnterprise }) => {
  const iconSrc = getPluginIcon(plugin.icon);
  const isEnterprisePlugin = [
    "openid-connect",
    "header-cert-auth",
    "jwt-signer",
    "jwe-decrypt",
    "ldap-auth-advanced",
    "oauth2-introspection",
    "upstream-oauth",
    "injection-protection",
    "json-threat-protection",
    "opa",
    "saml",
    "canary",
    "forward-proxy",
    "graphql-proxy-cache-advanced",
    "kafka-consume",
    "mocking",
    "oas-validation",
    "proxy-cache-advanced",
    "rate-limiting-advanced",
    "request-validator",
    "route-by-header",
    "service-protection",
    "solace-consume",
    "upstream-timeout",
    "websocket-size-limit",
    "websocket-validator",
    "xml-threat-protection",
  ].includes(plugin.id);
  const isDisabled = isEnterprisePlugin && !isEnterprise;

  return (
    <div className="bg-white border border-gray-200 rounded-lg flex flex-col items-center text-center hover:shadow-md transition-shadow h-full overflow-hidden">
      <div className="p-6 flex flex-col items-center flex-grow w-full">
        <h3 className="font-bold text-[#000933] mb-6 text-base">{plugin.name}</h3>

        <div className="h-12 w-12 mb-6 flex items-center justify-center">
          {iconSrc ? (
            <img
              src={iconSrc}
              alt={plugin.name}
              className={`max-h-full max-w-full ${isDisabled ? "opacity-50" : ""}`}
            />
          ) : (
            <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"
              />
            </svg>
          )}
        </div>

        <p className="text-sm text-gray-600 mb-2 line-clamp-3">{plugin.description}</p>
      </div>

      <button
        onClick={() => !isDisabled && onEnable(plugin)}
        disabled={isDisabled}
        className={`w-full py-4 font-bold text-sm transition-colors mt-auto border-t border-transparent ${
          isDisabled ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-[#EEFAFF] text-[#0044F4] hover:bg-blue-50"
        }`}
      >
        {isDisabled ? "Enterprise Only" : "Enable"}
      </button>
    </div>
  );
};

const PluginCategory = ({ title, plugins, searchTerm, onEnable, isEnterprise }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  // Filter plugins based on search term
  const filteredPlugins = plugins.filter(
    p =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (filteredPlugins.length === 0) return null;

  return (
    <div className="mb-10">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-[#000933]">{title}</h2>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-blue-600 text-sm font-medium hover:text-blue-800 flex items-center gap-1"
        >
          {isExpanded ? (
            <>
              View less
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
              </svg>
            </>
          ) : (
            <>
              View more
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </>
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredPlugins.map(plugin => (
            <PluginCard key={plugin.id} plugin={plugin} onEnable={onEnable} isEnterprise={isEnterprise} />
          ))}
        </div>
      )}
    </div>
  );
};

const PluginSelection = () => {
  const navigate = useNavigate();
  const { activeConnector } = useConnector();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("kong"); // 'kong' or 'custom'
  const [isEnterprise, setIsEnterprise] = useState(false);
  const [kongVersion, setKongVersion] = useState(null);
  const [availablePlugins, setAvailablePlugins] = useState({});
  const [loading, setLoading] = useState(true);

  const isVersionGreaterOrEqual = (version, target) => {
    if (!version || typeof version !== "string") return false;
    const v1 = version.split("-")[0].split(".").map(Number);
    const v2 = target.split(".").map(Number);

    for (let i = 0; i < Math.max(v1.length, v2.length); i++) {
      const num1 = v1[i] || 0;
      const num2 = v2[i] || 0;
      if (num1 > num2) return true;
      if (num1 < num2) return false;
    }
    return true;
  };

  useEffect(() => {
    const fetchNodeInfo = async () => {
      try {
        setLoading(true);
        const response = await client.get("/kong/node");
        const data = response.data?.data || response.data;
        const version = data?.version;
        const edition = data?.edition; // "enterprise" or "community"
        const plugins = data?.plugins?.available_on_server || {};

        if (version) {
          setKongVersion(version);
        }
        // Check edition field for enterprise detection
        if (edition === "enterprise") {
          setIsEnterprise(true);
        }
        setAvailablePlugins(plugins);
      } catch (err) {
        console.error("Failed to fetch Kong node info", err);
      } finally {
        setLoading(false);
      }
    };
    fetchNodeInfo();
  }, []);

  // Filter plugins based on availability on Kong server and version requirements
  const getFilteredCategories = () => {
    const hasAvailablePlugins = Object.keys(availablePlugins).length > 0;

    return pluginCategories
      .map(category => ({
        ...category,
        plugins: category.plugins.filter(plugin => {
          // If we have available plugins data, check if plugin is available
          if (hasAvailablePlugins && !availablePlugins[plugin.id]) {
            return false;
          }

          // Version-specific checks
          if (plugin.id === "redirect") {
            return kongVersion && isVersionGreaterOrEqual(kongVersion, "3.10");
          }
          if (plugin.id === "standard-webhooks") {
            return kongVersion && isVersionGreaterOrEqual(kongVersion, "3.8");
          }
          return true;
        }),
      }))
      .filter(category => category.plugins.length > 0);
  };

  const visibleCategories = getFilteredCategories();

  return (
    <div className="w-full p-8 bg-white min-h-screen">
      {/* Breadcrumbs */}
      <div className="flex items-center text-sm text-gray-500 mb-4">
        <span className="flex items-center gap-2">
          <svg className="w-4 h-4 text-cyan-600" viewBox="0 0 24 24" fill="currentColor">
            <path d="M2 5a2 2 0 012-2h6a2 2 0 012 2v14a2 2 0 01-2 2H4a2 2 0 01-2-2V5z" />
            <path d="M14 5a2 2 0 012-2h6a2 2 0 012 2v14a2 2 0 01-2 2h-6a2 2 0 01-2-2V5z" fillOpacity="0.5" />
          </svg>
          Gateway Manager
        </span>
        <span className="mx-2">/</span>
        <span className="flex items-center gap-2">
          <svg className="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
          {activeConnector?.name || "default"}
        </span>
        <span className="mx-2">/</span>
        <span
          className="text-[#000933] hover:text-blue-600 font-bold cursor-pointer"
          onClick={() => navigate("/plugins")}
        >
          Plugins
        </span>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#000933] mb-2">Select a Plugin</h1>
        <p className="text-gray-600">
          Choose a plugin from our catalog to install for your organization.{" "}
          <a
            href="https://developer.konghq.com/gateway/entities/plugin"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            Learn more <span className="inline-block">↗</span>
          </a>
        </p>
      </div>

      {/* Search */}
      <div className="mb-8">
        <input
          type="text"
          placeholder="Filter plugins"
          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <div className="flex gap-8">
          <button
            className={`pb-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "kong"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
            onClick={() => setActiveTab("kong")}
          >
            Kong Plugins
          </button>
          <button
            className="pb-4 text-sm font-medium border-b-2 border-transparent text-gray-300 cursor-not-allowed"
            disabled
            title="Custom plugins are not available"
          >
            Custom Plugins
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "kong" ? (
        <div>
          <p className="text-gray-600 mb-8">
            Kong plugins are bundled by default with Kong Gateway and are available across all control planes.
          </p>

          {visibleCategories.map((category, index) => (
            <PluginCategory
              key={index}
              title={category.title}
              plugins={category.plugins}
              searchTerm={searchTerm}
              onEnable={p => navigate(`/plugins/${p.id}/new`)}
              isEnterprise={isEnterprise}
            />
          ))}

          {/* Empty state for search */}
          {searchTerm &&
            visibleCategories.every(
              cat =>
                cat.plugins.filter(
                  p =>
                    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    p.description.toLowerCase().includes(searchTerm.toLowerCase())
                ).length === 0
            ) && <div className="text-center py-12 text-gray-500">No plugins found matching "{searchTerm}"</div>}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="mb-4">
            <svg className="w-12 h-12 text-gray-300 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Custom Plugins</h3>
          <p className="text-gray-500">You haven't added any custom plugins yet.</p>
        </div>
      )}
    </div>
  );
};

export default PluginSelection;
