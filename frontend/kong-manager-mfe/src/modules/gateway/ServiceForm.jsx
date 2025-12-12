import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
import Button from "../../components/Button";
import Checkbox from "../../components/Checkbox";
import Toast from "../../components/Toast";
import Tooltip from "../../components/Tooltip";

const ServiceForm = () => {
  const navigate = useNavigate();
  const { serviceId } = useParams();
  const isEditMode = !!serviceId;
  const [toastMessage, setToastMessage] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    tags: "",
    url: "",
    protocol: "http",
    host: "",
    port: 80,
    path: "",
    retries: 5,
    connect_timeout: 60000,
    write_timeout: 60000,
    read_timeout: 60000,
    client_certificate: "",
    ca_certificates: "",
    tls_verify: null,
  });
  const [endpointType, setEndpointType] = useState("url"); // 'url' or 'elements'
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [showProtocolDropdown, setShowProtocolDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showConfigDrawer, setShowConfigDrawer] = useState(false);

  useEffect(() => {
    if (isEditMode) {
      fetchService();
    }
  }, [isEditMode, serviceId]);

  const fetchService = async () => {
    try {
      setLoading(true);
      const response = await client.get(`/kong/services/${serviceId}`);
      const service = response.data?.data || response.data;

      setFormData({
        name: service.name || "",
        tags: service.tags ? service.tags.join(", ") : "",
        url: "",
        protocol: service.protocol || "http",
        host: service.host || "",
        port: service.port || 80,
        path: service.path || "",
        retries: service.retries ?? 5,
        connect_timeout: service.connect_timeout ?? 60000,
        write_timeout: service.write_timeout ?? 60000,
        read_timeout: service.read_timeout ?? 60000,
        client_certificate: service.client_certificate?.id || "",
        ca_certificates: service.ca_certificates ? service.ca_certificates.map(c => c.id).join(", ") : "",
        tls_verify: service.tls_verify,
      });

      setEndpointType("elements");
      if (service.tags && service.tags.length > 0) {
        setShowTags(true);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to fetch service details");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = e => {
    const { name, value, type, checked } = e.target;

    setFormData(prev => {
      const newData = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };

      // Auto-detect port when protocol changes
      if (name === "protocol") {
        const defaultPorts = {
          http: 80,
          https: 443,
          grpc: 80,
          grpcs: 443,
          tcp: 8000,
          tls: 8443,
        };

        if (defaultPorts[value]) {
          newData.port = defaultPorts[value];
        }
      }

      return newData;
    });
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = event => {
      if (showProtocolDropdown && !event.target.closest(".protocol-dropdown")) {
        setShowProtocolDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showProtocolDropdown]);

  const handleSampleApi = () => {
    setFormData(prev => ({ ...prev, url: "https://api.kong-air.com/flights" }));
  };

  const handleCopy = text => {
    navigator.clipboard.writeText(text);
    // Ideally show a toast, but we might not have a toast state here easily accessible or it might clash.
    // The original ServiceDetails used a toast.
    // Let's add a simple alert or just rely on the user knowing it copied?
    // Better: Add a local toast state or use the global one if available.
    // Looking at imports, Toast is not imported.
    // I will add Toast import and state.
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

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        name: formData.name,
        tags: formData.tags
          ? formData.tags
              .split(",")
              .map(t => t.trim())
              .filter(t => t.length > 0)
          : [],
        retries: formData.retries !== "" ? parseInt(formData.retries, 10) : 5,
        connect_timeout: formData.connect_timeout !== "" ? parseInt(formData.connect_timeout, 10) : 60000,
        write_timeout: formData.write_timeout !== "" ? parseInt(formData.write_timeout, 10) : 60000,
        read_timeout: formData.read_timeout !== "" ? parseInt(formData.read_timeout, 10) : 60000,
      };

      if (formData.client_certificate) payload.client_certificate = { id: formData.client_certificate };
      if (formData.ca_certificates)
        payload.ca_certificates = formData.ca_certificates.split(",").map(id => ({ id: id.trim() }));
      if (formData.tls_verify !== null) payload.tls_verify = formData.tls_verify;

      if (endpointType === "url") {
        payload.url = formData.url;
      } else {
        payload.protocol = formData.protocol;
        payload.host = formData.host;
        payload.port = formData.port !== "" ? parseInt(formData.port, 10) : 80;
        payload.path = formData.path || null;
      }

      let response;
      if (isEditMode) {
        response = await client.patch(`/kong/services/${serviceId}`, payload);
      } else {
        response = await client.post("/kong/services", payload);
      }

      const data = response.data?.data || response.data;
      navigate(`/services/${data.id}`, {
        state: { toastMessage: `Service ${isEditMode ? "updated" : "created"} successfully!` },
      });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to create service");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full relative p-8">
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">
        {isEditMode ? "Edit Gateway Service" : "New Gateway Service"}
      </h1>
      <p className="text-gray-600 mb-8 text-base">
        Service entities are abstractions of each of your own upstream services.{" "}
        <a
          href="https://developer.konghq.com/gateway/entities/service"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline"
        >
          View Documentation <span className="inline-block">↗</span>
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

        {/* Service Endpoint */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Service endpoint</h3>
            <p className="text-sm text-gray-500">Define where this service should send requests.</p>
          </div>
          <div className="md:col-span-2 space-y-6">
            {!isEditMode && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full URL Card */}
                <div
                  className={`cursor-pointer border rounded-lg p-4 flex items-start gap-3 transition-colors ${
                    endpointType === "url"
                      ? "border-blue-500 ring-1 ring-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setEndpointType("url")}
                >
                  <div className="flex items-center h-5">
                    <input
                      id="endpoint-url"
                      name="endpoint-type"
                      type="radio"
                      checked={endpointType === "url"}
                      onChange={() => setEndpointType("url")}
                      className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                    />
                  </div>
                  <div>
                    <label htmlFor="endpoint-url" className="block text-sm font-bold text-gray-900 cursor-pointer">
                      Full URL
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      Define the service using a single, complete API URL for simple setup.
                    </p>
                  </div>
                </div>

                {/* Protocol, Host, Port Card */}
                <div
                  className={`cursor-pointer border rounded-lg p-4 flex items-start gap-3 transition-colors ${
                    endpointType === "elements"
                      ? "border-blue-500 ring-1 ring-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setEndpointType("elements")}
                >
                  <div className="flex items-center h-5">
                    <input
                      id="endpoint-elements"
                      name="endpoint-type"
                      type="radio"
                      checked={endpointType === "elements"}
                      onChange={() => setEndpointType("elements")}
                      className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                    />
                  </div>
                  <div>
                    <label htmlFor="endpoint-elements" className="block text-sm font-bold text-gray-900 cursor-pointer">
                      Protocol, host, port, and path
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      Manually specify each component of the API's URL for advanced configurations.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {endpointType === "url" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-red-500 text-xs font-bold">●</span>
                  <label className="block text-sm font-bold text-gray-900">Full URL</label>
                  <Tooltip content="This is the URL of the API you will manage in Konnect.">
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
                <div className="flex rounded-md shadow-sm">
                  <input
                    type="text"
                    name="url"
                    value={formData.url}
                    onChange={handleChange}
                    className="flex-1 block w-full rounded-l-md border-gray-300 focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                    placeholder="e.g. https://api.kong-air.com/flights"
                  />
                  <button
                    type="button"
                    onClick={handleSampleApi}
                    className="inline-flex items-center px-4 py-2 border border-l-0 border-gray-300 rounded-r-md bg-gray-50 text-sm font-medium text-blue-600 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    Try sample API
                  </button>
                </div>
              </div>
            )}

            {endpointType === "elements" && (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-red-600 font-bold">●</span>
                    <label className="block text-sm font-bold text-gray-900">Protocol</label>
                    <Tooltip content="The protocol used to communicate with the upstream service.">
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
                  <div className="relative protocol-dropdown">
                    <button
                      type="button"
                      onClick={() => setShowProtocolDropdown(!showProtocolDropdown)}
                      className="flex items-center justify-between w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <span>{formData.protocol}</span>
                      <svg
                        className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
                          showProtocolDropdown ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {showProtocolDropdown && (
                      <div className="absolute left-0 mt-1 w-full bg-white rounded-md shadow-lg border border-gray-200 z-10 max-h-60 overflow-y-auto">
                        <div className="py-1">
                          <div className="px-3 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-50">
                            grpc
                          </div>
                          {["grpc", "grpcs"].map(proto => (
                            <button
                              key={proto}
                              type="button"
                              onClick={() => {
                                handleChange({ target: { name: "protocol", value: proto } });
                                setShowProtocolDropdown(false);
                              }}
                              className={`block w-full text-left px-4 py-2 text-sm ${
                                formData.protocol === proto
                                  ? "bg-blue-50 text-blue-700 font-medium"
                                  : "text-gray-700 hover:bg-gray-50"
                              }`}
                            >
                              {proto}
                            </button>
                          ))}

                          <div className="px-3 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-50 border-t border-gray-100">
                            http
                          </div>
                          {["http", "https"].map(proto => (
                            <button
                              key={proto}
                              type="button"
                              onClick={() => {
                                handleChange({ target: { name: "protocol", value: proto } });
                                setShowProtocolDropdown(false);
                              }}
                              className={`block w-full text-left px-4 py-2 text-sm ${
                                formData.protocol === proto
                                  ? "bg-blue-50 text-blue-700 font-medium"
                                  : "text-gray-700 hover:bg-gray-50"
                              }`}
                            >
                              {proto}
                            </button>
                          ))}

                          <div className="px-3 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-50 border-t border-gray-100">
                            tcp
                          </div>
                          {["tcp", "tls"].map(proto => (
                            <button
                              key={proto}
                              type="button"
                              onClick={() => {
                                handleChange({ target: { name: "protocol", value: proto } });
                                setShowProtocolDropdown(false);
                              }}
                              className={`block w-full text-left px-4 py-2 text-sm ${
                                formData.protocol === proto
                                  ? "bg-blue-50 text-blue-700 font-medium"
                                  : "text-gray-700 hover:bg-gray-50"
                              }`}
                            >
                              {proto}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-red-600 font-bold">●</span>
                    <label className="block text-sm font-bold text-gray-900">Host</label>
                    <Tooltip content="The host of the upstream service.">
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
                    type="text"
                    name="host"
                    value={formData.host}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Path</label>
                    <Tooltip content="The path to be used in requests to the upstream service.">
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
                    type="text"
                    name="path"
                    value={formData.path}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Port</label>
                    <Tooltip content="The upstream service port.">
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
                    name="port"
                    value={formData.port}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>
              </div>
            )}

            {/* Advanced Fields Toggle */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-sm text-blue-600 font-bold hover:text-blue-800 flex items-center gap-1"
              >
                <span className={`transform transition-transform ${showAdvanced ? "rotate-90" : ""}`}>›</span>
                View advanced fields
              </button>
            </div>

            {/* Advanced Fields Content */}
            {showAdvanced && (
              <div className="space-y-6 pt-4 border-t border-gray-100">
                {/* Retries */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Retries</label>
                    <Tooltip content="The number of retries to execute upon failure to proxy.">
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
                    name="retries"
                    value={formData.retries}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>

                {/* Connection Timeout */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Connection timeout</label>
                    <Tooltip content="The timeout in milliseconds for establishing a connection to the upstream service.">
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
                    name="connect_timeout"
                    value={formData.connect_timeout}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>

                {/* Write Timeout */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Write timeout</label>
                    <Tooltip content="The timeout in milliseconds between two successive write operations for transmitting a request to the upstream service.">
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
                    name="write_timeout"
                    value={formData.write_timeout}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>

                {/* Read Timeout */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Read timeout</label>
                    <Tooltip content="The timeout in milliseconds between two successive read operations for transmitting a request to the upstream service.">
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
                    name="read_timeout"
                    value={formData.read_timeout}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>

                {/* Client Certificate */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Client certificate</label>
                    <Tooltip content="Certificate to be used as client certificate while TLS handshaking to the upstream server.">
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
                    type="text"
                    name="client_certificate"
                    value={formData.client_certificate}
                    onChange={handleChange}
                    placeholder="Enter a Certificate ID"
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>

                {/* CA Certificates */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">CA certificates</label>
                    <Tooltip content="Array of CA Certificate IDs to be used for validation of the upstream server's certificate.">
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
                    type="text"
                    name="ca_certificates"
                    value={formData.ca_certificates}
                    onChange={handleChange}
                    placeholder="Enter a comma separated list of CA Certificate IDs"
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                  />
                </div>

                {/* TLS Verify */}
                <div className="flex items-start gap-3">
                  <Checkbox
                    name="tls_verify"
                    checked={formData.tls_verify === true}
                    onChange={handleChange}
                    label={
                      <span className="flex items-center gap-2">
                        TLS verify
                        <Tooltip content="Check to verify the upstream server's certificate.">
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
                    description="If unchecked, use default system setting"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* General Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">General Information</h3>
            <p className="text-sm text-gray-500">Provide a name and tags to help identify and manage this service.</p>
          </div>
          <div className="md:col-span-2 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <label className="block text-sm font-bold text-gray-900">Name</label>
                <Tooltip content="The Service name.">
                  <span className="text-gray-400 cursor-help">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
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
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                placeholder="new-service-20251130041128846"
              />
            </div>

            {/* Add tags toggle (simplified as just open for now or matching design) */}
            {/* Design shows "Add tags" as a blue link, then expanded. I'll just show the input for simplicity or implement toggle if needed. 
                Screenshot 1 shows "Add tags" as a link? No, Screenshot 1 shows "Name" then "Tags" input directly. 
                Wait, Screenshot 1 shows "Name" input. Then "Add tags" blue link.
                Screenshot 2 shows "Tags" input visible.
                I'll implement the toggle for Tags to match Screenshot 1 closely.
            */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <button
                  type="button"
                  onClick={() => setShowTags(!showTags)}
                  className="text-sm text-blue-600 font-bold flex items-center gap-1"
                >
                  <span className={`transform transition-transform ${showTags ? "rotate-90" : ""}`}>›</span> Add tags
                </button>
              </div>
              {showTags && (
                <div className="mt-2">
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Tags</label>
                    <Tooltip content="Optionally add tags to the service.">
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
                    type="text"
                    name="tags"
                    value={formData.tags}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                    placeholder="Enter a list of tags separated by comma"
                  />
                  <p className="mt-1 text-xs text-gray-500">e.g. tag1, tag2, tag3</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-6 border-t border-gray-200">
          <div>
            {isEditMode && (
              <Button
                variant="secondary"
                onClick={() => setShowConfigDrawer(true)}
                type="button"
                className="text-gray-700 border border-gray-300 hover:bg-gray-50"
              >
                View Configuration
              </Button>
            )}
          </div>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => navigate(isEditMode ? `/services/${serviceId}` : "/services")}
              type="button"
            >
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
                      <p className="text-sm text-gray-500">
                        Export configurations for core Kong Gateway objects, like services, routes, and plugins, to
                        either YAML or JSON.
                      </p>
                    </div>
                  </div>
                  <div className="relative flex-1 py-6 px-4 sm:px-6">
                    <div className="bg-[#000933] rounded-lg overflow-hidden border border-[#000933]">
                      <div className="flex items-center justify-between px-6 py-4 bg-[#000933] group/header">
                        <div className="flex items-center gap-3">
                          <span className="text-yellow-600 text-xs font-bold px-3 py-1 bg-white rounded">PUT</span>
                          <span className="text-gray-300 text-sm font-mono">..es/{serviceId}</span>
                        </div>
                        <button
                          onClick={() => handleCopy(`${client.defaults.baseURL}/kong/services/${serviceId}`)}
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
                          onClick={() =>
                            handleCopy(
                              JSON.stringify(
                                removeNulls({
                                  name: formData.name,
                                  tags: formData.tags ? formData.tags.split(",").map(t => t.trim()) : [],
                                  protocol: formData.protocol,
                                  host: formData.host,
                                  port: parseInt(formData.port, 10),
                                  path: formData.path,
                                  retries: parseInt(formData.retries, 10),
                                  connect_timeout: parseInt(formData.connect_timeout, 10),
                                  write_timeout: parseInt(formData.write_timeout, 10),
                                  read_timeout: parseInt(formData.read_timeout, 10),
                                  tls_verify: formData.tls_verify,
                                  client_certificate: formData.client_certificate
                                    ? { id: formData.client_certificate }
                                    : null,
                                  ca_certificates: formData.ca_certificates
                                    ? formData.ca_certificates.split(",").map(id => ({ id: id.trim() }))
                                    : null,
                                  enabled: true,
                                }),
                                null,
                                2
                              )
                            )
                          }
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
                          {JSON.stringify(
                            removeNulls({
                              name: formData.name,
                              tags: formData.tags ? formData.tags.split(",").map(t => t.trim()) : [],
                              protocol: formData.protocol,
                              host: formData.host,
                              port: parseInt(formData.port, 10),
                              path: formData.path,
                              retries: parseInt(formData.retries, 10),
                              connect_timeout: parseInt(formData.connect_timeout, 10),
                              write_timeout: parseInt(formData.write_timeout, 10),
                              read_timeout: parseInt(formData.read_timeout, 10),
                              tls_verify: formData.tls_verify,
                              client_certificate: formData.client_certificate
                                ? { id: formData.client_certificate }
                                : null,
                              ca_certificates: formData.ca_certificates
                                ? formData.ca_certificates.split(",").map(id => ({ id: id.trim() }))
                                : null,
                              enabled: true,
                            }),
                            null,
                            2
                          )}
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

export default ServiceForm;
