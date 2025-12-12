import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
import Button from "../../components/Button";
import DeleteConfirmationModal from "../../components/DeleteConfirmationModal";
import Toast from "../../components/Toast";
import Tooltip from "../../components/Tooltip";
import { useConnector } from "../../context/ConnectorContext";
import ProxyCachingDetails from "./configs/details/ProxyCachingDetails";
import RequestTransformerDetails from "./configs/details/RequestTransformerDetails";
import ResponseRateLimitingDetails from "./configs/details/ResponseRateLimitingDetails";
import { getPluginDisplayName } from "./pluginData";

// Import all plugin icons at build time for proper bundling in MFE context
const pluginIcons = import.meta.glob("../../assets/plugins/*.png", { eager: true, import: "default" });

const getPluginIcon = pluginName => {
  // Use -icon suffix (standard naming convention)
  const iconKey = `../../assets/plugins/${pluginName}-icon.png`;
  if (pluginIcons[iconKey]) {
    return new URL(pluginIcons[iconKey], import.meta.url).href;
  }
  // Fallback to null (will show placeholder)
  return null;
};

const PluginDetails = () => {
  const { pluginId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeConnector } = useConnector();
  const [plugin, setPlugin] = useState(null);
  const [service, setService] = useState(null);
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("configuration");
  const [showActions, setShowActions] = useState(false);
  const [showFormatDropdown, setShowFormatDropdown] = useState(false);
  const [configFormat, setConfigFormat] = useState("structured"); // 'structured' or 'json'
  const [toastMessage, setToastMessage] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (location.state?.toastMessage) {
      setToastMessage(location.state.toastMessage);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  useEffect(() => {
    fetchPlugin();
  }, [pluginId]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = event => {
      if (showActions && !event.target.closest(".actions-dropdown")) {
        setShowActions(false);
      }
      if (showFormatDropdown && !event.target.closest(".format-dropdown")) {
        setShowFormatDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showActions, showFormatDropdown]);

  const removeNulls = obj => {
    if (obj === null) return null;
    if (typeof obj !== "object") return obj;

    if (Array.isArray(obj)) {
      return obj.map(removeNulls).filter(item => item !== null);
    }

    return Object.entries(obj).reduce((acc, [k, v]) => {
      const cleanedValue = removeNulls(v);
      if (cleanedValue === null) return acc;
      if (Array.isArray(cleanedValue) && cleanedValue.length === 0) return acc;
      return { ...acc, [k]: cleanedValue };
    }, {});
  };

  const fetchPlugin = async () => {
    try {
      const response = await client.get(`/kong/plugins/${pluginId}`);
      const data = response.data?.data || response.data;
      setPlugin(data);

      if (data.service?.id) {
        try {
          const serviceRes = await client.get(`/kong/services/${data.service.id}`);
          setService(serviceRes.data?.data || serviceRes.data);
        } catch (e) {
          console.error("Failed to fetch service details", e);
        }
      }

      if (data.route?.id) {
        try {
          const routeRes = await client.get(`/kong/routes/${data.route.id}`);
          setRoute(routeRes.data?.data || routeRes.data);
        } catch (e) {
          console.error("Failed to fetch route details", e);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEnabled = async () => {
    try {
      const updatedPlugin = { ...plugin, enabled: plugin.enabled === false };
      await client.patch(`/kong/plugins/${pluginId}`, { enabled: updatedPlugin.enabled });
      setPlugin(updatedPlugin);
    } catch (err) {
      console.error("Failed to toggle plugin status", err);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await client.delete(`/kong/plugins/${pluginId}`);
      setShowDeleteModal(false);
      navigate("/plugins", { state: { toastMessage: "Plugin deleted successfully!" } });
    } catch (err) {
      console.error("Failed to delete plugin", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopy = text => {
    navigator.clipboard.writeText(text);
    setToastMessage("Copied to clipboard!");
  };

  const formatDate = timestamp => {
    if (!timestamp) return "-";
    return new Date(timestamp * 1000).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hour12: true,
    });
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!plugin) return <div className="p-8">Plugin not found</div>;

  const tabs = [{ id: "configuration", label: "Configuration" }];

  return (
    <div className="w-full relative p-8">
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        entityName={plugin.name || plugin.id}
        entityType="Plugin"
        isLoading={isDeleting}
      />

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
          {activeConnector?.name}
        </span>
        <span className="mx-2">/</span>
        <Link to="/plugins" className="text-[#000933] hover:text-blue-600 font-medium">
          Plugins
        </Link>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="text-gray-500 hover:text-blue-600 transition-colors"
            title="Go back"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2.5}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <div className="flex items-center gap-3">
            <div className="p-1 rounded bg-gray-100">
              {getPluginIcon(plugin.name) ? (
                <img src={getPluginIcon(plugin.name)} alt={plugin.name} className="w-8 h-8" />
              ) : (
                <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"
                  />
                </svg>
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{getPluginDisplayName(plugin.name)}</h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-gray-900">Enabled</span>
            <button
              onClick={handleToggleEnabled}
              className={`relative inline-flex h-6 w-12 items-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                plugin.enabled !== false ? "bg-blue-600" : "bg-gray-200"
              }`}
            >
              <span
                className={`${
                  plugin.enabled !== false ? "opacity-100" : "opacity-100"
                } absolute left-2 text-[10px] font-bold text-white transition-opacity`}
              >
                |
              </span>
              <span
                className={`${
                  plugin.enabled !== false ? "opacity-0" : "opacity-100"
                } absolute right-2 text-[10px] font-bold text-gray-500 transition-opacity`}
              >
                O
              </span>
              <span
                className={`inline-block h-4 w-4 transform rounded bg-white transition-transform ${
                  plugin.enabled !== false ? "translate-x-7" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Actions Dropdown */}
          <div className="relative actions-dropdown">
            <Button
              variant="primary"
              className="text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => setShowActions(!showActions)}
            >
              Plugin Actions{" "}
              <span
                className={`ml-2 inline-block transition-transform duration-200 ${showActions ? "rotate-180" : ""}`}
              >
                ▼
              </span>
            </Button>

            {showActions && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg z-10 border border-gray-200 py-1">
                <button
                  onClick={() => navigate(`/plugins/${pluginId}/edit`)}
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Edit
                </button>
                <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                  Configure Dynamic Ordering
                </button>
                <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                  Documentation
                </button>
                <div className="border-t border-gray-100 my-1"></div>
                <button
                  onClick={() => {
                    setShowActions(false);
                    setShowDeleteModal(true);
                  }}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-base font-bold text-gray-900">About this Plugin</h3>
          <span className="text-xs text-gray-500">
            Created: {formatDate(plugin.created_at)}
            {plugin.updated_at && plugin.updated_at !== plugin.created_at && (
              <> -&gt; Modified: {formatDate(plugin.updated_at)}</>
            )}
          </span>
        </div>

        <div className="flex flex-wrap gap-y-4 gap-x-8 text-sm items-center">
          <div className="flex items-center gap-2">
            <span className="text-gray-500">ID</span>
            <div className="flex items-center bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
              <span className="font-mono text-purple-700 text-sm truncate max-w-[100px]">{plugin.id}</span>
              <button
                onClick={() => handleCopy(plugin.id)}
                className="ml-1 text-purple-400 hover:text-purple-600"
                title="Copy ID"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
              <span className="font-bold text-gray-700 text-sm">{getPluginDisplayName(plugin.name)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-gray-500">Ordering:</span>
            <span className="text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded text-sm">Static</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                whitespace-nowrap py-4 px-1 border-b-2 font-bold text-sm
                ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === "configuration" && (
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex justify-end">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-900">Format:</span>
                <div className="relative format-dropdown">
                  <button
                    type="button"
                    onClick={() => setShowFormatDropdown(!showFormatDropdown)}
                    className="flex items-center justify-between w-40 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <span>{configFormat === "structured" ? "Structured" : "JSON"}</span>
                    <svg
                      className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
                        showFormatDropdown ? "rotate-180" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showFormatDropdown && (
                    <div className="absolute right-0 mt-1 w-40 bg-white rounded-md shadow-lg border border-gray-200 z-10 overflow-hidden">
                      <button
                        onClick={() => {
                          setConfigFormat("structured");
                          setShowFormatDropdown(false);
                        }}
                        className={`block w-full text-left px-4 py-2 text-sm ${
                          configFormat === "structured"
                            ? "bg-blue-50 text-blue-700 font-medium"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        Structured
                      </button>
                      <button
                        onClick={() => {
                          setConfigFormat("json");
                          setShowFormatDropdown(false);
                        }}
                        className={`block w-full text-left px-4 py-2 text-sm ${
                          configFormat === "json"
                            ? "bg-blue-50 text-blue-700 font-medium"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        JSON
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {configFormat === "structured" ? (
              <div className="p-6">
                <div className="space-y-6">
                  {/* Basic Fields */}
                  <div className="grid grid-cols-1 gap-y-6">
                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">ID</div>
                      <div className="flex-1 font-mono text-sm text-gray-900 flex items-center gap-2">
                        {plugin.id}
                        <button
                          onClick={() => handleCopy(plugin.id)}
                          className="text-gray-400 hover:text-gray-600"
                          title="Copy ID"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Name{" "}
                        <Tooltip content="The Plugin name.">
                          <span className="text-gray-400 cursor-help">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              className="w-4 h-4"
                            >
                              <path
                                fillRule="evenodd"
                                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </span>
                        </Tooltip>
                      </div>
                      <div className="flex-1 flex items-center gap-2">
                        {getPluginIcon(plugin.name) ? (
                          <img src={getPluginIcon(plugin.name)} alt={plugin.name} className="w-5 h-5" />
                        ) : (
                          <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"
                            />
                          </svg>
                        )}
                        <span className="text-sm font-bold text-gray-900">{getPluginDisplayName(plugin.name)}</span>
                      </div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Enabled{" "}
                        <Tooltip content="Whether the Plugin is enabled.">
                          <span className="text-gray-400 cursor-help">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              className="w-4 h-4"
                            >
                              <path
                                fillRule="evenodd"
                                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </span>
                        </Tooltip>
                      </div>
                      <div className="flex-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium ${
                            plugin.enabled !== false ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {plugin.enabled !== false ? "Enabled" : "Disabled"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">Last Updated</div>
                      <div className="flex-1 text-sm text-gray-900">{formatDate(plugin.created_at)}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">Created</div>
                      <div className="flex-1 text-sm text-gray-900">{formatDate(plugin.created_at)}</div>
                    </div>

                    {plugin.service?.id && (
                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Gateway Service{" "}
                          <Tooltip content="The Service this Plugin is associated to.">
                            <span className="text-gray-400 cursor-help">
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="w-4 h-4"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </span>
                          </Tooltip>
                        </div>
                        <div
                          className="flex-1 text-sm text-blue-600 font-medium cursor-pointer"
                          onClick={() => navigate(`/services/${plugin.service.id}`)}
                        >
                          {service?.name || plugin.service.id}
                        </div>
                      </div>
                    )}

                    {plugin.route?.id && (
                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Route{" "}
                          <Tooltip content="The Route this Plugin is associated to.">
                            <span className="text-gray-400 cursor-help">
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="w-4 h-4"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </span>
                          </Tooltip>
                        </div>
                        <div
                          className="flex-1 text-sm text-blue-600 font-medium cursor-pointer"
                          onClick={() => navigate(`/routes/${plugin.route.id}`)}
                        >
                          {route?.name || plugin.route.id}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Protocols{" "}
                        <Tooltip content="A list of the protocols this Plugin should allow.">
                          <span className="text-gray-400 cursor-help">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              className="w-4 h-4"
                            >
                              <path
                                fillRule="evenodd"
                                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </span>
                        </Tooltip>
                      </div>
                      <div className="flex-1 flex gap-2">
                        {plugin.protocols?.map(p => (
                          <span
                            key={p}
                            className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-sm font-bold border border-blue-100"
                          >
                            {p}
                          </span>
                        )) || "-"}
                      </div>
                    </div>
                  </div>

                  {/* Plugin Specific Configuration */}
                  <div className="pt-6">
                    <h4 className="text-base font-bold text-gray-900 mb-6">Plugin Specific Configuration</h4>
                    {plugin.name === "request-transformer" ? (
                      <RequestTransformerDetails config={plugin.config} />
                    ) : plugin.name === "proxy-cache" ? (
                      <ProxyCachingDetails config={plugin.config} />
                    ) : plugin.name === "response-ratelimiting" ? (
                      <ResponseRateLimitingDetails config={plugin.config} />
                    ) : (
                      <div className="grid grid-cols-1 gap-y-6">
                        {Object.entries(plugin.config || {}).map(([key, value]) => (
                          <div key={key} className="flex items-center py-2 border-b border-gray-50">
                            <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700 capitalize">
                              {key.replace(/_/g, " ")}
                            </div>
                            <div className="flex-1 text-sm text-gray-900">
                              {typeof value === "boolean" ? (
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium ${
                                    value ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                                  }`}
                                >
                                  {value ? "Enabled" : "Disabled"}
                                </span>
                              ) : Array.isArray(value) ? (
                                <div className="flex gap-1 flex-wrap">
                                  {value.map((v, i) => {
                                    if (["key_names", "header_names", "uri_param_names"].includes(key)) {
                                      return (
                                        <span
                                          key={i}
                                          className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-sm font-bold border border-blue-100"
                                        >
                                          {String(v)}
                                        </span>
                                      );
                                    }

                                    if (
                                      [
                                        "GET",
                                        "POST",
                                        "PUT",
                                        "DELETE",
                                        "PATCH",
                                        "OPTIONS",
                                        "HEAD",
                                        "CONNECT",
                                        "TRACE",
                                      ].includes(v)
                                    ) {
                                      let colorClass = "bg-gray-100 text-gray-700";
                                      if (v === "GET") colorClass = "bg-blue-50 text-blue-700";
                                      else if (v === "POST") colorClass = "bg-green-50 text-green-700";
                                      else if (v === "PUT") colorClass = "bg-yellow-50 text-yellow-700";
                                      else if (v === "DELETE") colorClass = "bg-red-50 text-red-700";
                                      else if (v === "PATCH") colorClass = "bg-cyan-50 text-cyan-700";
                                      else if (v === "OPTIONS") colorClass = "bg-purple-50 text-purple-700";

                                      return (
                                        <span
                                          key={i}
                                          className={`uppercase text-sm font-bold px-3 py-1 rounded ${colorClass}`}
                                        >
                                          {v}
                                        </span>
                                      );
                                    }
                                    return (
                                      <span
                                        key={i}
                                        className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-sm font-medium"
                                      >
                                        {String(v)}
                                      </span>
                                    );
                                  })}
                                </div>
                              ) : value === null ? (
                                <span className="text-gray-400">-</span>
                              ) : typeof value === "object" ? (
                                <div className="bg-gray-50 rounded p-3 text-xs font-mono space-y-1">
                                  {Object.entries(value).map(([k, v]) => (
                                    <div key={k} className="flex">
                                      <span className="text-gray-500 w-32 flex-shrink-0">{k}:</span>
                                      <span className="text-gray-700">
                                        {v === null ? <span className="text-gray-400">null</span> : String(v)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                String(value)
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-0 bg-[#000933] rounded-lg overflow-hidden border border-[#000933]">
                <div className="flex items-center justify-between px-6 py-4 bg-[#000933] group/header">
                  <div className="flex items-center gap-3">
                    <span className="text-[#0044F4] text-xs font-bold px-3 py-1 bg-white rounded">GET</span>
                    <span className="text-gray-300 text-sm font-mono">
                      ...es/plugins/{plugin.id}?expand_partials=true
                    </span>
                  </div>
                  <button
                    onClick={() => handleCopy(`${client.defaults.baseURL}/kong/plugins/${plugin.id}`)}
                    className="text-gray-400 hover:text-white transition-opacity opacity-0 group-hover/header:opacity-100"
                    title="Copy URL"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </button>
                </div>
                <div className="relative group/code px-6 pb-4">
                  <button
                    onClick={() => handleCopy(JSON.stringify(removeNulls(plugin), null, 2))}
                    className="absolute top-0 right-4 text-gray-400 hover:text-white transition-opacity opacity-0 group-hover/code:opacity-100 z-10"
                    title="Copy JSON"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </button>
                  <pre className="text-sm font-mono text-gray-300 overflow-x-auto">
                    {JSON.stringify(removeNulls(plugin), null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PluginDetails;
