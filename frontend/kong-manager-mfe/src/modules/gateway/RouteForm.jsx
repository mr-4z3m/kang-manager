import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
import Button from "../../components/Button";
import Checkbox from "../../components/Checkbox";
import MultiSelect from "../../components/MultiSelect";
import ServiceSelect from "../../components/ServiceSelect";
import Toast from "../../components/Toast";
import Tooltip from "../../components/Tooltip";

const RouteForm = () => {
  const { serviceId, routeId } = useParams();
  const isEditMode = !!routeId;
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("basic"); // 'basic' or 'advanced'
  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(serviceId || "");
  const [showConfigDrawer, setShowConfigDrawer] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await client.get("/kong/services");
        // Handle nested data structure: response.data.data.data
        let servicesList = [];
        if (response.data?.data?.data && Array.isArray(response.data.data.data)) {
          servicesList = response.data.data.data;
        } else if (Array.isArray(response.data?.data)) {
          servicesList = response.data.data;
        } else if (Array.isArray(response.data)) {
          servicesList = response.data;
        }
        setServices(servicesList);

        // If serviceId is present in URL, ensure it's selected
        if (serviceId) {
          setSelectedServiceId(serviceId);
        }
      } catch (err) {
        console.error("Failed to fetch services:", err);
      }
    };
    fetchServices();
  }, [serviceId]);

  useEffect(() => {
    if (isEditMode) {
      fetchRoute();
    }
  }, [isEditMode, routeId]);

  const fetchRoute = async () => {
    try {
      setLoading(true);
      const response = await client.get(`/kong/routes/${routeId}`);
      const route = response.data?.data || response.data;

      // Populate form data
      setFormData({
        name: route.name || "",
        tags: route.tags ? route.tags.join(", ") : "",
        path: route.paths && route.paths.length === 1 ? route.paths[0] : "",
        strip_path: route.strip_path ?? true,
        methods: route.methods || [],
        host: route.hosts && route.hosts.length === 1 ? route.hosts[0] : "",
        protocols: route.protocols || ["http", "https"],
        paths: route.paths || [""],
        hosts: route.hosts || [""],
        headers: route.headers
          ? Object.entries(route.headers).map(([key, value]) => ({
              key,
              value: Array.isArray(value) ? value[0] : value,
            }))
          : [{ key: "", value: "" }],
        snis: route.snis || [""],
        https_redirect_status_code: route.https_redirect_status_code || 426,
        regex_priority: route.regex_priority || 0,
        preserve_host: route.preserve_host || false,
        request_buffering: route.request_buffering ?? true,
        response_buffering: route.response_buffering ?? true,
      });

      if (route.service?.id) {
        setSelectedServiceId(route.service.id);
      }

      // Determine mode
      const isBasic =
        (!route.protocols ||
          (route.protocols.length === 2 && route.protocols.includes("http") && route.protocols.includes("https"))) &&
        (!route.paths || route.paths.length <= 1) &&
        (!route.hosts || route.hosts.length <= 1) &&
        (!route.headers || Object.keys(route.headers).length === 0) &&
        (!route.snis || route.snis.length === 0);

      setMode(isBasic ? "basic" : "advanced");
    } catch (err) {
      console.error("Failed to fetch route:", err);
      setError("Failed to fetch route details");
    } finally {
      setLoading(false);
    }
  };

  const [formData, setFormData] = useState({
    name: "",
    tags: "",
    // Basic fields
    path: "",
    strip_path: true,
    methods: [],
    host: "",
    // Advanced fields
    protocols: ["http", "https"],
    paths: [""],
    hosts: [""],
    headers: [{ key: "", value: "" }], // Array of { key: '', value: '' }
    snis: [""],
    https_redirect_status_code: 426,
    regex_priority: 0,
    preserve_host: false,
    request_buffering: true,
    response_buffering: true,
  });

  const [showTags, setShowTags] = useState(false);
  const [showProtocolsDropdown, setShowProtocolsDropdown] = useState(false);
  const [showRedirectDropdown, setShowRedirectDropdown] = useState(false);

  // Helper to handle simple input changes
  const handleChange = e => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Helper for array fields (paths, hosts, snis)
  const handleArrayChange = (field, index, value) => {
    setFormData(prev => {
      const newArray = [...prev[field]];
      newArray[index] = value;
      return { ...prev, [field]: newArray };
    });
  };

  const addArrayItem = field => {
    setFormData(prev => ({
      ...prev,
      [field]: [...prev[field], ""],
    }));
  };

  const removeArrayItem = (field, index) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  };

  // Helper for headers (key-value pairs)
  const handleHeaderChange = (index, field, value) => {
    setFormData(prev => {
      const newHeaders = [...prev.headers];
      newHeaders[index] = { ...newHeaders[index], [field]: value };
      return { ...prev, headers: newHeaders };
    });
  };

  const addHeader = () => {
    setFormData(prev => ({
      ...prev,
      headers: [...prev.headers, { key: "", value: "" }],
    }));
  };

  const removeHeader = index => {
    setFormData(prev => ({
      ...prev,
      headers: prev.headers.filter((_, i) => i !== index),
    }));
  };

  // Methods handling
  const availableMethods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "TRACE", "CONNECT"];

  // Protocols options
  const protocolOptions = [
    { label: "GRPC", value: ["grpc"] },
    { label: "GRPCS", value: ["grpcs"] },
    { label: "GRPC, GRPCS", value: ["grpc", "grpcs"] },
    { label: "HTTP", value: ["http"] },
    { label: "HTTPS", value: ["https"] },
    { label: "HTTP, HTTPS", value: ["http", "https"] },
    { label: "TCP", value: ["tcp"] },
    { label: "TLS", value: ["tls"] },
    { label: "TLS, UDP", value: ["tls", "udp"] },
    { label: "TCP, UDP", value: ["tcp", "udp"] },
    { label: "TCP, TLS", value: ["tcp", "tls"] },
    { label: "TCP, TLS, UDP", value: ["tcp", "tls", "udp"] },
    { label: "TCP_PASSTHROUGH", value: ["tls_passthrough"] },
    { label: "UDP", value: ["udp"] },
    { label: "WS", value: ["ws"] },
    { label: "WSS", value: ["wss"] },
    { label: "WS, WSS", value: ["ws", "wss"] },
  ];

  const handleProtocolSelect = option => {
    setFormData(prev => ({ ...prev, protocols: option.value }));
    setShowProtocolsDropdown(false);
  };

  const getCurrentProtocolLabel = () => {
    if (formData.protocols.length === 0) return "Select protocols";
    const currentSet = new Set(formData.protocols);
    const found = protocolOptions.find(
      opt => opt.value.length === currentSet.size && opt.value.every(v => currentSet.has(v))
    );
    return found ? found.label : formData.protocols.join(", ").toUpperCase();
  };

  const redirectOptions = [426, 301, 302, 307, 308];

  const handleRedirectStatusSelect = status => {
    setFormData(prev => ({ ...prev, https_redirect_status_code: status }));
    setShowRedirectDropdown(false);
  };

  // Determine which fields should be visible based on selected protocols
  const getVisibleFields = () => {
    const protocols = formData.protocols;
    const hasHttp = protocols.includes("http") || protocols.includes("https");
    const hasGrpc = protocols.includes("grpc") || protocols.includes("grpcs");
    const hasWs = protocols.includes("ws") || protocols.includes("wss");
    const hasTcp =
      protocols.includes("tcp") ||
      protocols.includes("tls") ||
      protocols.includes("udp") ||
      protocols.includes("tls_passthrough");

    return {
      paths: hasHttp || hasGrpc || hasWs,
      stripPath: hasHttp || hasWs,
      methods: hasHttp || hasWs,
      hosts: hasHttp || hasGrpc || hasWs || hasTcp,
      headers: hasHttp || hasGrpc || hasWs,
      snis: hasTcp || protocols.includes("https") || protocols.includes("grpcs") || protocols.includes("wss"),
      httpsRedirect: hasHttp || hasGrpc,
      regexPriority: true, // Always show
      preserveHost: hasHttp || hasGrpc || hasWs,
      requestBuffering: hasHttp || hasGrpc,
      responseBuffering: hasHttp || hasGrpc,
    };
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = event => {
      if (showProtocolsDropdown && !event.target.closest(".protocols-dropdown")) {
        setShowProtocolsDropdown(false);
      }
      if (showRedirectDropdown && !event.target.closest(".redirect-dropdown")) {
        setShowRedirectDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showProtocolsDropdown, showRedirectDropdown]);

  const handleCopy = text => {
    navigator.clipboard.writeText(text);
    setToastMessage("Copied to clipboard!");
  };

  const removeNulls = obj => {
    if (obj === null || typeof obj !== "object") {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(removeNulls);
    }

    return Object.entries(obj)
      .filter(([_, v]) => v !== null)
      .reduce((acc, [k, v]) => ({ ...acc, [k]: removeNulls(v) }), {});
  };

  const constructPayload = () => {
    const payload = {
      name: formData.name || null,
      tags: formData.tags
        ? formData.tags
            .split(",")
            .map(t => t.trim())
            .filter(t => t)
        : [],
      service: { id: selectedServiceId },
      strip_path: formData.strip_path,
    };

    if (mode === "basic") {
      payload.protocols = ["http", "https"];
      payload.paths = formData.path ? [formData.path] : null;
      payload.hosts = formData.host ? [formData.host] : null;
      payload.methods = formData.methods.length > 0 ? formData.methods : null;
    } else {
      payload.protocols = formData.protocols;
      payload.paths = formData.paths.filter(p => p.trim()).length > 0 ? formData.paths.filter(p => p.trim()) : null;
      payload.hosts = formData.hosts.filter(h => h.trim()).length > 0 ? formData.hosts.filter(h => h.trim()) : null;
      payload.methods = formData.methods.length > 0 ? formData.methods : null;
      payload.snis = formData.snis.filter(s => s.trim()).length > 0 ? formData.snis.filter(s => s.trim()) : null;
      payload.https_redirect_status_code = parseInt(formData.https_redirect_status_code, 10);
      payload.regex_priority = parseInt(formData.regex_priority, 10);
      payload.preserve_host = formData.preserve_host;
      payload.request_buffering = formData.request_buffering;
      payload.response_buffering = formData.response_buffering;

      if (formData.headers.length > 0) {
        const headersMap = {};
        formData.headers.forEach(h => {
          if (h.key.trim()) {
            headersMap[h.key.trim()] = h.value.trim() ? [h.value.trim()] : null;
          }
        });
        if (Object.keys(headersMap).length > 0) {
          payload.headers = headersMap;
        }
      }
    }
    return payload;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!selectedServiceId) {
        setError("Please select a service");
        setLoading(false);
        return;
      }

      const payload = constructPayload();

      // Use selectedServiceId for the URL if creating route for a specific service
      if (isEditMode) {
        await client.patch(`/kong/routes/${routeId}`, payload);
      } else {
        await client.post(`/kong/services/${selectedServiceId}/routes`, payload);
      }

      // Navigate back to service details or routes list depending on context
      if (serviceId) {
        navigate(`/services/${serviceId}`, {
          state: { toastMessage: `Route ${isEditMode ? "updated" : "created"} successfully!` },
        });
      } else {
        navigate("/routes", { state: { toastMessage: `Route ${isEditMode ? "updated" : "created"} successfully!` } });
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to create route");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full relative p-8">
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">{isEditMode ? "Edit Route" : "Add a Route"}</h1>
      <p className="text-gray-600 mb-8 text-base">
        A Route defines rules to match client requests, and is associated with a Gateway Service.{" "}
        <a
          href="https://developer.konghq.com/gateway/entities/route"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline"
        >
          View Documentaion <span className="inline-block">↗</span>
        </a>
      </p>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* General Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">General Information</h3>
            <p className="text-sm text-gray-500">General information will help you identify and manage this route</p>
          </div>
          <div className="md:col-span-2 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <label className="block text-sm font-bold text-gray-900">Name</label>
              </div>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                placeholder="Enter a unique name"
              />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <label className="block text-sm font-bold text-gray-900">Service</label>
              </div>
              <ServiceSelect value={selectedServiceId} onChange={setSelectedServiceId} options={services} />
              {!!serviceId && <p className="mt-1 text-xs text-gray-500">Service is pre-selected based on context.</p>}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <label className="block text-sm font-bold text-gray-900">Tags</label>
              </div>
              <input
                type="text"
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                placeholder="Enter a list of tags separated by commas"
              />
              <p className="mt-1 text-xs text-gray-500">e.g. tag1, tag2, tag3</p>
            </div>
          </div>
        </div>

        {/* Route Configuration */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Route Configuration</h3>
            <p className="text-sm text-gray-500">
              Route configuration determines how this route will handle incoming requests
            </p>
          </div>
          <div className="md:col-span-2 space-y-6">
            {/* Mode Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Basic Card */}
              <div
                className={`cursor-pointer border rounded-lg p-4 flex items-start gap-3 transition-colors ${
                  mode === "basic"
                    ? "border-blue-500 ring-1 ring-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => setMode("basic")}
              >
                <div className="flex items-center h-5">
                  <input
                    type="radio"
                    checked={mode === "basic"}
                    onChange={() => setMode("basic")}
                    className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-900 cursor-pointer">Basic</label>
                  <p className="text-xs text-gray-500 mt-1">
                    Quickly set up a route with HTTP & HTTPS protocol with the essentials: path, method, and host.
                  </p>
                </div>
              </div>

              {/* Advanced Card */}
              <div
                className={`cursor-pointer border rounded-lg p-4 flex items-start gap-3 transition-colors ${
                  mode === "advanced"
                    ? "border-blue-500 ring-1 ring-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => setMode("advanced")}
              >
                <div className="flex items-center h-5">
                  <input
                    type="radio"
                    checked={mode === "advanced"}
                    onChange={() => setMode("advanced")}
                    className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-900 cursor-pointer">Advanced</label>
                  <p className="text-xs text-gray-500 mt-1">
                    Define complex route logic with other protocols or additional paths or attributes such as headers.
                  </p>
                </div>
              </div>
            </div>

            {/* Configuration Fields Container */}
            <div className="border border-gray-200 rounded-lg p-6">
              {mode === "advanced" && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <label className="block text-sm font-bold text-gray-900">Define by</label>
                  </div>
                  <div className="flex rounded-md shadow-sm">
                    <button
                      type="button"
                      className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-500 rounded-l-md z-10 focus:outline-none"
                    >
                      Traditional Form
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 border-l-0 rounded-r-md hover:bg-gray-50 focus:outline-none"
                    >
                      Expressions Editor <span className="text-blue-600">ⓘ</span>
                    </button>
                  </div>
                  <div className="mt-4 p-3 bg-blue-50 text-blue-700 text-sm rounded border border-blue-100">
                    The format of the route cannot be changed once created.
                  </div>
                </div>
              )}

              {mode === "advanced" && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-red-500 font-bold">●</span>
                    <label className="block text-sm font-bold text-gray-900">Protocols</label>
                    <Tooltip content="A list of the protocols this Route should allow.">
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
                  <div className="relative protocols-dropdown">
                    <button
                      type="button"
                      onClick={() => setShowProtocolsDropdown(!showProtocolsDropdown)}
                      className="flex items-center justify-between w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <span>{getCurrentProtocolLabel()}</span>
                      <svg
                        className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
                          showProtocolsDropdown ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {showProtocolsDropdown && (
                      <div className="absolute left-0 mt-1 w-full bg-white rounded-md shadow-lg border border-gray-200 z-10 max-h-60 overflow-y-auto">
                        <div className="py-1">
                          {protocolOptions.map((option, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => handleProtocolSelect(option)}
                              className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                                JSON.stringify(formData.protocols.sort()) === JSON.stringify([...option.value].sort())
                                  ? "bg-blue-50 text-blue-700 font-medium"
                                  : "text-gray-700"
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {mode === "advanced" &&
                (() => {
                  const visibleFields = getVisibleFields();
                  const options = [];
                  if (visibleFields.paths) options.push("path");
                  if (visibleFields.methods) options.push("method");
                  if (visibleFields.hosts) options.push("host");
                  if (visibleFields.headers) options.push("header");
                  if (visibleFields.snis) options.push("SNI");
                  return <p className="text-gray-500 text-sm mb-6">Choose at least one {options.join(", ")} option.</p>;
                })()}
              {mode === "basic" && (
                <p className="text-gray-500 text-sm mb-6">
                  Choose at least one path, method, host option. To add more than one, use the Advanced options.
                </p>
              )}

              {/* Paths */}
              {(mode === "basic" || getVisibleFields().paths) && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">
                      {mode === "basic" ? "Path" : "Paths"}
                    </label>
                    <Tooltip content="A list of paths that match this Route.">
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

                  {mode === "basic" ? (
                    <input
                      type="text"
                      name="path"
                      value={formData.path}
                      onChange={handleChange}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                      placeholder="e.g. /api/v1"
                    />
                  ) : (
                    <div className="space-y-2">
                      {formData.paths.map((path, index) => (
                        <div key={index} className="flex gap-2">
                          <input
                            type="text"
                            value={path}
                            onChange={e => handleArrayChange("paths", index, e.target.value)}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                            placeholder="e.g. /api/v1"
                          />
                          <button
                            type="button"
                            onClick={() => removeArrayItem("paths", index)}
                            className="text-gray-400 hover:text-red-500"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addArrayItem("paths")}
                        className="text-blue-600 font-bold text-sm flex items-center gap-1 hover:text-blue-800"
                      >
                        <span>+</span> Add a path
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Strip Path */}
              {(mode === "basic" || getVisibleFields().stripPath) && (
                <div className="mb-6">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      name="strip_path"
                      checked={formData.strip_path}
                      onChange={handleChange}
                      label={
                        <span className="flex items-center gap-2">
                          Strip Path
                          <Tooltip content="When matching a Route via one of the paths, strip the matching prefix from the upstream request URL.">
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
                        </span>
                      }
                    />
                  </div>
                </div>
              )}

              {/* Methods */}
              {(mode === "basic" || getVisibleFields().methods) && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Methods</label>
                    <Tooltip content="A list of HTTP methods that match this Route.">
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
                  <div className="relative">
                    <MultiSelect
                      value={formData.methods}
                      onChange={newMethods => setFormData(prev => ({ ...prev, methods: newMethods }))}
                      options={availableMethods}
                      placeholder="Search for a method or enter a custom method"
                    />
                  </div>
                </div>
              )}

              {/* Hosts */}
              {(mode === "basic" || getVisibleFields().hosts) && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">
                      {mode === "basic" ? "Host" : "Hosts"}
                    </label>
                    <Tooltip content="A list of domain names that match this Route.">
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

                  {mode === "basic" ? (
                    <input
                      type="text"
                      name="host"
                      value={formData.host}
                      onChange={handleChange}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                      placeholder="e.g. example.com"
                    />
                  ) : (
                    <div className="space-y-2">
                      {formData.hosts.map((host, index) => (
                        <div key={index} className="flex gap-2">
                          <input
                            type="text"
                            value={host}
                            onChange={e => handleArrayChange("hosts", index, e.target.value)}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                            placeholder="e.g. example.com"
                          />
                          <button
                            type="button"
                            onClick={() => removeArrayItem("hosts", index)}
                            className="text-gray-400 hover:text-red-500"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addArrayItem("hosts")}
                        className="text-blue-600 font-bold text-sm flex items-center gap-1 hover:text-blue-800"
                      >
                        <span>+</span> Add a host
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Advanced Only Fields */}
              {mode === "advanced" && (
                <>
                  {/* Headers */}
                  {getVisibleFields().headers && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-1">
                        <label className="block text-sm font-bold text-gray-900">Headers</label>
                        <Tooltip content="A list of headers that match this Route.">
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
                      <div className="space-y-2">
                        {formData.headers.map((header, index) => (
                          <div key={index} className="flex gap-2">
                            <input
                              type="text"
                              value={header.key}
                              onChange={e => handleHeaderChange(index, "key", e.target.value)}
                              className="block w-1/2 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                              placeholder="e.g. x-api-version"
                            />
                            <input
                              type="text"
                              value={header.value}
                              onChange={e => handleHeaderChange(index, "value", e.target.value)}
                              className="block w-1/2 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                              placeholder="e.g. v1"
                            />
                            <button
                              type="button"
                              onClick={() => removeHeader(index)}
                              className="text-gray-400 hover:text-red-500"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={addHeader}
                          className="text-blue-600 font-bold text-sm flex items-center gap-1 hover:text-blue-800"
                        >
                          <span>+</span> Add a header
                        </button>
                      </div>
                    </div>
                  )}

                  {/* SNIs */}
                  {getVisibleFields().snis && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-1">
                        <label className="block text-sm font-bold text-gray-900">SNIs</label>
                        <Tooltip content="A list of SNIs that match this Route.">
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
                      <div className="space-y-2">
                        {formData.snis.map((sni, index) => (
                          <div key={index} className="flex gap-2">
                            <input
                              type="text"
                              value={sni}
                              onChange={e => handleArrayChange("snis", index, e.target.value)}
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                              placeholder="e.g. api.example.com"
                            />
                            <button
                              type="button"
                              onClick={() => removeArrayItem("snis", index)}
                              className="text-gray-400 hover:text-red-500"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addArrayItem("snis")}
                          className="text-blue-600 font-bold text-sm flex items-center gap-1 hover:text-blue-800"
                        >
                          <span>+</span> Add an SNI
                        </button>
                      </div>
                    </div>
                  )}

                  {/* HTTPS Redirect Status Code */}
                  {getVisibleFields().httpsRedirect && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-1">
                        <label className="block text-sm font-bold text-gray-900">HTTPS Redirect Status Code</label>
                        <Tooltip content="The status code Kong responds with when all properties of a Route match except the protocol.">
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
                      <div className="relative redirect-dropdown">
                        <button
                          type="button"
                          onClick={() => setShowRedirectDropdown(!showRedirectDropdown)}
                          className="flex items-center justify-between w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <span>{formData.https_redirect_status_code}</span>
                          <svg
                            className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
                              showRedirectDropdown ? "rotate-180" : ""
                            }`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>

                        {showRedirectDropdown && (
                          <div className="absolute left-0 mt-1 w-full bg-white rounded-md shadow-lg border border-gray-200 z-10 max-h-60 overflow-y-auto">
                            <div className="py-1">
                              {redirectOptions.map(status => (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={() => handleRedirectStatusSelect(status)}
                                  className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                                    parseInt(formData.https_redirect_status_code) === status
                                      ? "bg-blue-50 text-blue-700 font-medium"
                                      : "text-gray-700"
                                  }`}
                                >
                                  {status}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Regex Priority */}
                  {getVisibleFields().regexPriority && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-1">
                        <label className="block text-sm font-bold text-gray-900">Regex Priority</label>
                        <Tooltip content="A number used to choose which regex Route should be used when multiple regex Routes match a request.">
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
                      <input
                        type="number"
                        name="regex_priority"
                        value={formData.regex_priority}
                        onChange={handleChange}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                      />
                    </div>
                  )}

                  {/* Preserve Host */}
                  {getVisibleFields().preserveHost && (
                    <div className="mb-6">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          name="preserve_host"
                          checked={formData.preserve_host}
                          onChange={handleChange}
                          label={
                            <span className="flex items-center gap-2">
                              Preserve Host
                              <Tooltip content="When matching a Route via one of the hosts, use the request Host header in the upstream request headers.">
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
                            </span>
                          }
                        />
                      </div>
                    </div>
                  )}

                  {/* Request Buffering */}
                  {getVisibleFields().requestBuffering && (
                    <div className="mb-6">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          name="request_buffering"
                          checked={formData.request_buffering}
                          onChange={handleChange}
                          label={
                            <span className="flex items-center gap-2">
                              Request buffering
                              <Tooltip content="Whether to enable request body buffering.">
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
                            </span>
                          }
                        />
                      </div>
                    </div>
                  )}

                  {/* Response Buffering */}
                  {getVisibleFields().responseBuffering && (
                    <div className="mb-6">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          name="response_buffering"
                          checked={formData.response_buffering}
                          onChange={handleChange}
                          label={
                            <span className="flex items-center gap-2">
                              Response buffering
                              <Tooltip content="Whether to enable response body buffering.">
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
                            </span>
                          }
                        />
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-6 border-t border-gray-200">
          <div>
            <Button
              variant="secondary"
              onClick={() => setShowConfigDrawer(true)}
              type="button"
              className="text-gray-700 border border-gray-300 hover:bg-gray-50"
            >
              View Configuration
            </Button>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => navigate(-1)} type="button">
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save"}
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
                            aria-hidden="true"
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
                      <p className="text-sm text-gray-500">Export configurations for core Kong Gateway objects.</p>
                    </div>
                  </div>
                  <div className="relative flex-1 py-6 px-4 sm:px-6">
                    <div className="bg-[#000933] rounded-lg overflow-hidden border border-[#000933]">
                      <div className="flex items-center justify-between px-6 py-4 bg-[#000933] group/header">
                        <div className="flex items-center gap-3">
                          <span className="text-yellow-600 text-xs font-bold px-3 py-1 bg-white rounded">PUT</span>
                          <span className="text-gray-300 text-sm font-mono">..es/routes/{routeId || "new"}</span>
                        </div>
                        <button
                          onClick={() => handleCopy(`${client.defaults.baseURL}/kong/routes/${routeId || ""}`)}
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
                          onClick={() => handleCopy(JSON.stringify(removeNulls(constructPayload()), null, 2))}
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
                          {JSON.stringify(removeNulls(constructPayload()), null, 2)}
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

export default RouteForm;
