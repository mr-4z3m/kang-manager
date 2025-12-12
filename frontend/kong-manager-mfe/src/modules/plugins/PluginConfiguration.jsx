import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
import {
  generateConfigPayload,
  generateInitialFormData,
  getPluginSchema,
  parseSchemaFields,
} from "../../api/pluginSchemaService";
import Button from "../../components/Button";
import RouteSelect from "../../components/RouteSelect";
import ServiceSelect from "../../components/ServiceSelect";
import Toast from "../../components/Toast";
import Tooltip from "../../components/Tooltip";
import { useConnector } from "../../context/ConnectorContext";

// Import dynamic fields component for schema-driven form rendering
import DynamicFields from "./components/DynamicFields";

// Import plugin icons (reused from PluginDetails/Selection)
const pluginIcons = import.meta.glob("../../assets/plugins/*.png", { eager: true, import: "default" });

const getPluginIcon = pluginName => {
  const iconKey = `../../assets/plugins/${pluginName}-icon.png`;
  if (pluginIcons[iconKey]) {
    return new URL(pluginIcons[iconKey], import.meta.url).href;
  }
  return null;
};

const formatPluginName = name => {
  if (name === "cors") return "CORS";
  if (name === "acl") return "ACL";
  if (name === "key-auth") return "Key Authentication";
  if (name === "openid-connect") return "OpenID Connect";
  return name
    ?.split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const PluginConfiguration = () => {
  const { pluginId } = useParams(); // This is plugin type name for new, or instance ID for edit
  const location = useLocation();
  const navigate = useNavigate();
  const { activeConnector } = useConnector();

  // Detect edit mode from URL path
  const isEditMode = location.pathname.endsWith("/edit");
  const [pluginName, setPluginName] = useState(isEditMode ? "" : pluginId); // Plugin type name (e.g., "key-auth")
  const [existingPluginId, setExistingPluginId] = useState(isEditMode ? pluginId : null); // Plugin instance UUID

  // State
  const [enabled, setEnabled] = useState(true);
  const [scope, setScope] = useState("global"); // 'global' | 'scoped'
  const [selectedService, setSelectedService] = useState("");
  const [selectedRoute, setSelectedRoute] = useState("");
  const [services, setServices] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showConfigDrawer, setShowConfigDrawer] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [toastType, setToastType] = useState("success");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [kongVersion, setKongVersion] = useState(null);
  const [kongEdition, setKongEdition] = useState(null); // "enterprise" or "community"

  // Dynamic schema state
  const [schema, setSchema] = useState(null);
  const [schemaLoading, setSchemaLoading] = useState(true);
  const [parsedFields, setParsedFields] = useState([]);

  // Form Data
  const [formData, setFormData] = useState({
    protocols: ["grpc", "grpcs", "http", "https"],
    tags: "",
    instance_name: "",
  });

  // Fetch Kong Version and Edition
  useEffect(() => {
    const fetchNodeInfo = async () => {
      try {
        const response = await client.get("/kong/node");
        const data = response.data?.data || response.data;
        const version = data?.version;
        const edition = data?.edition; // "enterprise" or "community"
        if (version) {
          setKongVersion(version);
        }
        if (edition) {
          setKongEdition(edition);
        }
      } catch (err) {
        console.error("Failed to fetch Kong info", err);
      }
    };
    fetchNodeInfo();
  }, []);

  // Fetch plugin schema and initialize form data
  // In edit mode, first fetch existing plugin to get plugin name
  useEffect(() => {
    const fetchExistingPluginAndSchema = async () => {
      try {
        setSchemaLoading(true);

        let actualPluginName = pluginName;

        // In edit mode, fetch the existing plugin first
        if (isEditMode && existingPluginId) {
          const pluginResponse = await client.get(`/kong/plugins/${existingPluginId}`);
          const existingPlugin = pluginResponse.data?.data || pluginResponse.data;
          actualPluginName = existingPlugin.name;
          setPluginName(actualPluginName);

          // Pre-populate form with existing plugin data
          setEnabled(existingPlugin.enabled !== false);

          // Set scope based on existing plugin
          if (existingPlugin.service?.id || existingPlugin.route?.id) {
            setScope("scoped");
            if (existingPlugin.service?.id) {
              setSelectedService(existingPlugin.service.id);
            }
            if (existingPlugin.route?.id) {
              setSelectedRoute(existingPlugin.route.id);
            }
            // Fetch services and routes for the scoped dropdowns
            fetchServices();
            fetchRoutes();
          }

          // Pre-populate protocols and tags
          if (existingPlugin.protocols) {
            setFormData(prev => ({ ...prev, protocols: existingPlugin.protocols }));
          }
          if (existingPlugin.tags) {
            setFormData(prev => ({ ...prev, tags: existingPlugin.tags.join(", ") }));
          }
          if (existingPlugin.instance_name) {
            setFormData(prev => ({ ...prev, instance_name: existingPlugin.instance_name }));
          }

          // Pre-populate config fields from existing plugin
          if (existingPlugin.config) {
            setFormData(prev => ({
              ...prev,
              ...existingPlugin.config,
            }));
          }
        }

        // Fetch plugin schema
        if (actualPluginName) {
          const schemaData = await getPluginSchema(actualPluginName);
          setSchema(schemaData);

          // Parse schema fields
          const fields = parseSchemaFields(schemaData);
          setParsedFields(fields);

          // Only initialize defaults in create mode
          if (!isEditMode) {
            const schemaFormData = generateInitialFormData(fields);
            setFormData(prev => ({
              ...prev,
              ...schemaFormData,
            }));
          }
        }
      } catch (err) {
        console.error("Failed to fetch plugin data", err);
      } finally {
        setSchemaLoading(false);
      }
    };

    if (pluginId || existingPluginId) {
      fetchExistingPluginAndSchema();
    }
  }, [pluginId, isEditMode, existingPluginId]);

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

  // Fetch Services and Routes when scope changes to scoped
  useEffect(() => {
    if (scope === "scoped" && services.length === 0) {
      fetchServices();
      fetchRoutes();
    }
  }, [scope]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = event => {
      if (formData.showLimitByDropdown || formData.showPolicyDropdown) {
        setFormData(prev => ({
          ...prev,
          showLimitByDropdown: false,
          showPolicyDropdown: false,
        }));
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [formData.showLimitByDropdown, formData.showPolicyDropdown]);

  const fetchServices = async () => {
    try {
      const response = await client.get("/kong/services");
      // Handle nested data structure: response.data.data.data
      let servicesList = [];
      if (response.data?.data?.data && Array.isArray(response.data.data.data)) {
        servicesList = response.data.data.data;
      } else if (Array.isArray(response.data?.data)) {
        servicesList = response.data.data;
      }
      setServices(servicesList);
    } catch (err) {
      console.error("Failed to fetch services", err);
      setServices([]);
    }
  };

  const fetchRoutes = async () => {
    try {
      const response = await client.get("/kong/routes");
      // Handle nested data structure: response.data.data.data
      let routesList = [];
      if (response.data?.data?.data && Array.isArray(response.data.data.data)) {
        routesList = response.data.data.data;
      } else if (Array.isArray(response.data?.data)) {
        routesList = response.data.data;
      }
      setRoutes(routesList);
    } catch (err) {
      console.error("Failed to fetch routes", err);
      setRoutes([]);
    }
  };

  const handleProtocolChange = protocol => {
    setFormData(prev => {
      const currentProtocols = prev.protocols || [];
      const newProtocols = currentProtocols.includes(protocol)
        ? currentProtocols.filter(p => p !== protocol)
        : [...currentProtocols, protocol];
      return { ...prev, protocols: newProtocols };
    });
  };

  const handleChange = e => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleArrayChange = (name, index, value) => {
    setFormData(prev => {
      const newArray = [...(prev[name] || [])];
      newArray[index] = value;
      return { ...prev, [name]: newArray };
    });
  };

  const addArrayItem = name => {
    setFormData(prev => ({
      ...prev,
      [name]: [...(prev[name] || []), ""],
    }));
  };

  const removeArrayItem = (name, index) => {
    setFormData(prev => ({
      ...prev,
      [name]: (prev[name] || []).filter((_, i) => i !== index),
    }));
  };

  const removeNulls = obj => {
    if (obj === null || typeof obj !== "object") {
      return obj;
    }
    if (Array.isArray(obj)) {
      return obj.map(removeNulls);
    }
    return Object.entries(obj)
      .filter(([_, v]) => v !== null && v !== "")
      .reduce((acc, [k, v]) => ({ ...acc, [k]: removeNulls(v) }), {});
  };

  const getPayload = () => {
    // Generate config from schema-parsed fields and form data
    const config = generateConfigPayload(parsedFields, formData);

    // Filter out null/undefined values from protocols array
    const validProtocols = formData.protocols ? formData.protocols.filter(p => p != null && p !== "") : [];

    const payload = {
      enabled: enabled,
      protocols: validProtocols.length > 0 ? validProtocols : undefined,
      config: config,
      tags: formData.tags
        ? typeof formData.tags === "string"
          ? formData.tags.split(",").map(t => t.trim())
          : formData.tags
        : [],
      instance_name: formData.instance_name || null,
    };

    // Only include name for new plugins
    if (!isEditMode) {
      payload.name = pluginName;
    }

    if (scope === "scoped") {
      if (selectedService) payload.service = { id: selectedService };
      if (selectedRoute) payload.route = { id: selectedRoute };
    } else {
      // For global scope, explicitly set to null to remove any existing scope
      if (isEditMode) {
        payload.service = null;
        payload.route = null;
      }
    }

    return removeNulls(payload);
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    setToastType("success"); // Default to success
    try {
      const payload = getPayload();

      if (isEditMode && existingPluginId) {
        // Update existing plugin
        await client.patch(`/kong/plugins/${existingPluginId}`, payload);
        navigate("/plugins", { state: { toastMessage: "Plugin updated successfully!" } });
      } else {
        // Create new plugin
        await client.post("/kong/plugins", payload);
        navigate("/plugins", { state: { toastMessage: "Plugin created successfully!" } });
      }
    } catch (err) {
      console.error(err);
      let errorMessage = isEditMode ? "Failed to update plugin" : "Failed to create plugin";
      const errorResponse = err.response?.data;

      if (errorResponse) {
        // Handle structured error from Kong API
        if (errorResponse.error) {
          const { fields, message } = errorResponse.error;
          if (fields) {
            // Extract detailed field errors
            const flattenErrors = (obj, prefix = "") => {
              let messages = [];
              for (const [key, value] of Object.entries(obj)) {
                const newKey = prefix ? `${prefix}.${key}` : key;
                if (Array.isArray(value)) {
                  messages.push(`${newKey}: ${value.join(", ")}`);
                } else if (typeof value === "object" && value !== null) {
                  messages = messages.concat(flattenErrors(value, newKey));
                } else {
                  messages.push(`${newKey}: ${value}`);
                }
              }
              return messages;
            };

            const fieldMessages = flattenErrors(fields);
            errorMessage = fieldMessages.join("; ");
          } else if (message) {
            errorMessage = message;
          }
        } else if (errorResponse.message) {
          // Fallback to top-level message
          errorMessage = errorResponse.message;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }

      setToastType("error");
      setToastMessage(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = text => {
    navigator.clipboard.writeText(text);
    setToastMessage("Copied to clipboard!");
  };

  return (
    <div className="w-full relative p-8 bg-gray-50 min-h-screen">
      {toastMessage && <Toast message={toastMessage} type={toastType} onClose={() => setToastMessage(null)} />}

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#000933] mb-4">
          {isEditMode ? "Edit" : "Configure"} plugin: {formatPluginName(pluginName)}
          {kongVersion && <span className="ml-4 text-sm font-normal text-gray-500">v{kongVersion}</span>}
        </h1>

        {/* Enable Toggle */}
        <div className="flex items-center gap-3 bg-white p-4 rounded-lg border border-gray-200">
          <button
            onClick={() => setEnabled(!enabled)}
            className={`relative inline-flex h-6 w-12 items-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              enabled ? "bg-blue-600" : "bg-gray-200"
            }`}
          >
            <span
              className={`${
                enabled ? "opacity-100" : "opacity-100"
              } absolute left-2 text-[10px] font-bold text-white transition-opacity`}
            >
              |
            </span>
            <span
              className={`${
                enabled ? "opacity-0" : "opacity-100"
              } absolute right-2 text-[10px] font-bold text-gray-500 transition-opacity`}
            >
              O
            </span>
            <span
              className={`inline-block h-4 w-4 transform rounded bg-white transition-transform ${
                enabled ? "translate-x-7" : "translate-x-1"
              }`}
            />
          </button>
          <span className="text-sm text-gray-700">This plugin is {enabled ? "Enabled" : "Disabled"}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Scope Selection */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex gap-8 mb-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="scope"
                checked={scope === "global"}
                onChange={() => setScope("global")}
                className="w-5 h-5 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
              <div>
                <span className="block text-sm font-bold text-gray-900">Global</span>
                <span className="block text-xs text-gray-500">All services, routes, and consumers</span>
              </div>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="scope"
                checked={scope === "scoped"}
                onChange={() => setScope("scoped")}
                className="w-5 h-5 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
              <div>
                <span className="block text-sm font-bold text-gray-900">Scoped</span>
                <span className="block text-xs text-gray-500">Specific Gateway Services and/or Routes</span>
              </div>
            </label>
          </div>

          {scope === "scoped" && (
            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
                  Select a gateway service
                  <Tooltip content="The service this plugin will target.">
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
                </label>
                <ServiceSelect value={selectedService} onChange={setSelectedService} options={services} />
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
                  Select a route
                  <Tooltip content="The route this plugin will target.">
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
                </label>
                <RouteSelect value={selectedRoute} onChange={setSelectedRoute} options={routes} />
              </div>
            </div>
          )}
        </div>

        {/* Plugin Configuration */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-gray-900">Plugin Configuration</h2>
            <button type="button" className="text-blue-600 text-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          <p className="text-sm text-gray-600 mb-6">
            Configuration parameters for this plugin. View advanced parameters for extended configuration.
          </p>

          {pluginId === "acl" && (
            <div className="mb-6 p-4 bg-blue-50 text-blue-700 text-sm rounded-md border border-blue-100 flex items-start gap-2">
              <span className="font-bold">•</span>
              <span>Exactly one of these parameters is required: Allow, Deny</span>
            </div>
          )}

          {pluginId === "ip-restriction" && (
            <div className="mb-6 p-4 bg-blue-50 text-blue-700 text-sm rounded-md border border-blue-100 flex items-start gap-2">
              <span className="font-bold">•</span>
              <span>At least one of the following values is required: Allow, Deny.</span>
            </div>
          )}

          <div className="space-y-6">
            {/* Common Fields: Protocols */}
            {formData.protocols && (
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
                  <span className="text-red-500">●</span> Protocols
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
                </label>
                <div className="flex flex-wrap gap-2">
                  {["grpc", "grpcs", "http", "https", "tcp", "tls", "udp", "ws", "wss"].map(proto => (
                    <button
                      key={proto}
                      type="button"
                      onClick={() => handleProtocolChange(proto)}
                      className={`px-3 py-1 rounded text-sm font-medium flex items-center gap-2 transition-colors ${
                        formData.protocols.includes(proto)
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {proto}
                      {formData.protocols.includes(proto) && <span className="text-blue-500">×</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Dynamic Plugin Fields from Schema */}
            {!schemaLoading && schema && (
              <DynamicFields
                schema={schema}
                formData={formData}
                setFormData={setFormData}
                section="basic"
                maxBasicFields={10}
              />
            )}

            {/* Loading state for schema */}
            {schemaLoading && (
              <div className="text-center py-8 text-gray-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                Loading plugin configuration...
              </div>
            )}

            {/* Advanced Parameters Toggle */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-2 text-blue-600 font-bold text-sm hover:text-blue-800"
              >
                <span className={`transform transition-transform ${showAdvanced ? "rotate-90" : ""}`}>›</span>
                {showAdvanced ? "Hide advanced parameters" : "View advanced parameters"}
              </button>
            </div>

            {/* Advanced Fields */}
            {showAdvanced && (
              <div className="space-y-6 pt-4 border-t border-gray-100">
                <div>
                  <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
                    Instance Name
                    <Tooltip content="An optional custom name to identify an instance of the plugin.">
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
                  </label>
                  <input
                    type="text"
                    name="instance_name"
                    value={formData.instance_name}
                    onChange={handleChange}
                    className="w-full rounded-md border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
                    Tags
                    <Tooltip content="An optional set of strings associated with the Plugin for grouping and filtering.">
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
                  </label>
                  <input
                    type="text"
                    name="tags"
                    value={formData.tags}
                    onChange={handleChange}
                    placeholder="Enter list of tags"
                    className="w-full rounded-md border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">e.g. tag1, tag2, tag3</p>
                </div>

                {/* Dynamic Advanced Fields from Schema */}
                {!schemaLoading && schema && (
                  <DynamicFields
                    schema={schema}
                    formData={formData}
                    setFormData={setFormData}
                    section="advanced"
                    maxBasicFields={10}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-6">
          <button
            type="button"
            onClick={() => setShowConfigDrawer(true)}
            className="text-blue-600 font-bold text-sm hover:text-blue-800"
          >
            View Configuration
          </button>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => navigate("/plugins")} type="button">
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="bg-blue-600 hover:bg-blue-700 text-white">
              {submitting ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </form>

      {/* Configuration Drawer */}
      {showConfigDrawer && (
        <div className="fixed inset-0 overflow-hidden z-50">
          <div className="absolute inset-0 overflow-hidden">
            <div
              className="absolute inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
              onClick={() => setShowConfigDrawer(false)}
            ></div>
            <div className="fixed inset-y-0 right-0 pl-10 max-w-full flex">
              <div className="w-screen max-w-md">
                <div className="h-full flex flex-col bg-white shadow-xl overflow-y-scroll">
                  <div className="py-6 px-4 sm:px-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-medium text-gray-900">Configuration</h2>
                      <div className="ml-3 h-7 flex items-center">
                        <button
                          type="button"
                          className="bg-white rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          onClick={() => setShowConfigDrawer(false)}
                        >
                          <span className="sr-only">Close panel</span>
                          <svg
                            className="h-6 w-6"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-sm text-gray-500">
                        Export configurations for core Kong Gateway objects, like services, routes, and plugins, to
                        either YAML, JSON, or Terraform.
                      </p>
                    </div>
                    <div className="mt-4 flex gap-4 border-b border-gray-200">
                      <button className="pb-2 border-b-2 border-blue-600 text-blue-600 font-bold text-sm">JSON</button>
                      <button className="pb-2 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-medium text-sm">
                        Terraform
                      </button>
                      <button className="pb-2 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-medium text-sm">
                        YAML
                      </button>
                    </div>
                  </div>
                  <div className="relative flex-1 py-6 px-4 sm:px-6">
                    <div className="bg-[#000933] rounded-lg overflow-hidden border border-[#000933]">
                      <div className="flex items-center justify-between px-6 py-4 bg-[#000933] group/header">
                        <div className="flex items-center gap-3">
                          <span className="text-green-600 text-xs font-bold px-3 py-1 bg-white rounded">POST</span>
                          <span className="text-gray-300 text-sm font-mono">..core-entities/plugins</span>
                        </div>
                        <button
                          onClick={() => handleCopy(`${client.defaults.baseURL}/kong/plugins`)}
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
                          onClick={() => handleCopy(JSON.stringify(getPayload(), null, 2))}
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
                          {JSON.stringify(getPayload(), null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PluginConfiguration;
