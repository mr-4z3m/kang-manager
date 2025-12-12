import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
import Button from "../../components/Button";
import CertificateSelect from "../../components/CertificateSelect";
import Toast from "../../components/Toast";
import Tooltip from "../../components/Tooltip";
import DynamicField from "../plugins/components/DynamicField";

const TooltipIcon = () => (
  <span className="text-gray-400 cursor-help">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
        clipRule="evenodd"
      />
    </svg>
  </span>
);

const getFieldDef = (schema, path) => {
  if (!schema || !schema.fields) return null;
  const parts = path.split(".");
  let currentFields = schema.fields;
  let field = null;

  for (const part of parts) {
    if (!currentFields) return null;
    field = currentFields.find(f => f[part]);
    if (field) {
      const fieldDef = field[part];
      if (fieldDef.fields) {
        currentFields = fieldDef.fields;
      }

      // Normalize field definition for DynamicField
      field = {
        name: part,
        ...fieldDef,
        oneOf: fieldDef.one_of || fieldDef.oneOf, // Handle snake_case to camelCase
      };

      // Handle set type as array
      if (field.type === "set") {
        field.type = "array";
      }
    } else {
      return null;
    }
  }
  return field;
};

const UpstreamForm = () => {
  const navigate = useNavigate();
  // ... (rest of the file until algorithm)
  // I will split this into multiple calls or chunks to be safe with context limits if needed,
  // but since I can use multiple chunks, I will try to do it efficiently.
  // Actually, I should just use `multi_replace_file_content`.

  const { upstreamId } = useParams();
  const isEditMode = !!upstreamId;
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [certificates, setCertificates] = useState([]);
  const [schema, setSchema] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    tags: [],
    host_header: "",
    client_certificate: "",
    algorithm: "round-robin",
    slots: 10000,
    hash_on: "none",
    hash_fallback: "none",
    hash_on_header: "",
    hash_fallback_header: "",
    hash_on_cookie: "",
    hash_on_cookie_path: "/",
    hash_on_query_arg: "",
    hash_fallback_query_arg: "",
    hash_on_uri_capture: "",
    hash_fallback_uri_capture: "",
    use_srv_name: false,
    sticky_sessions_cookie: "",
    sticky_sessions_cookie_path: "/",

    // Healthchecks
    healthchecks: {
      active: {
        https_verify_certificate: true,
        unhealthy: {
          http_statuses: [429, 404, 500, 501, 502, 503, 504, 505],
          tcp_failures: 0,
          timeouts: 0,
          http_failures: 0,
          interval: 0,
        },
        type: "http",
        http_path: "/",
        timeout: 1,
        healthy: {
          http_statuses: [200, 302],
          interval: 0,
          successes: 0,
        },
        concurrency: 10,
        headers: {},
      },
      passive: {
        unhealthy: {
          http_statuses: [429, 500, 503],
          tcp_failures: 0,
          timeouts: 0,
          http_failures: 0,
        },
        type: "http",
        healthy: {
          http_statuses: [
            200, 201, 202, 203, 204, 205, 206, 207, 208, 226, 300, 301, 302, 303, 304, 305, 306, 307, 308,
          ],
          successes: 0,
        },
      },
      threshold: 0,
    },
  });

  const [activeTab, setActiveTab] = useState("general"); // general, load-balancing, health-checks

  useEffect(() => {
    fetchSchema();
    fetchCertificates();
    if (isEditMode) {
      fetchUpstream();
    }
  }, [isEditMode, upstreamId]);

  const fetchCertificates = async () => {
    try {
      const response = await client.get("/kong/certificates");
      setCertificates(response.data?.data?.data || response.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch certificates", err);
    }
  };

  const fetchSchema = async () => {
    try {
      const response = await client.get("/kong/schemas/upstreams");
      setSchema(response.data?.data || response.data);
    } catch (err) {
      console.error("Failed to fetch schema", err);
    }
  };

  const fetchUpstream = async () => {
    try {
      setLoading(true);
      const response = await client.get(`/kong/upstreams/${upstreamId}`);
      const upstream = response.data?.data || response.data;

      // Transform API data to Form data
      const transformedData = {
        ...formData,
        ...upstream,
        tags: upstream.tags || [],
        client_certificate: upstream.client_certificate?.id || "",
        // Deep merge healthchecks if present, otherwise keep defaults
        healthchecks: upstream.healthchecks
          ? {
              ...formData.healthchecks,
              ...upstream.healthchecks,
              active: { ...formData.healthchecks.active, ...upstream.healthchecks.active },
              passive: { ...formData.healthchecks.passive, ...upstream.healthchecks.passive },
            }
          : formData.healthchecks,
      };

      setFormData(transformedData);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch upstream details");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (eOrName, value) => {
    let name, val;
    if (eOrName && eOrName.target) {
      const { name: targetName, value: targetValue, type, checked } = eOrName.target;
      name = targetName;
      val = type === "checkbox" ? checked : targetValue;
    } else {
      name = eOrName;
      val = value;
    }
    setFormData(prev => ({
      ...prev,
      [name]: val,
    }));
  };

  const handleArrayChange = (fieldPath, index, value) => {
    setFormData(prev => {
      const currentArray = prev[fieldPath] || [];
      const newArray = [...currentArray];
      newArray[index] = value;
      return { ...prev, [fieldPath]: newArray };
    });
  };

  const handleArrayAdd = fieldPath => {
    setFormData(prev => {
      const currentArray = prev[fieldPath] || [];
      return { ...prev, [fieldPath]: [...currentArray, ""] };
    });
  };

  const handleArrayRemove = (fieldPath, index) => {
    setFormData(prev => {
      const currentArray = prev[fieldPath] || [];
      return { ...prev, [fieldPath]: currentArray.filter((_, i) => i !== index) };
    });
  };

  const handleHealthCheckChange = (type, section, field, value) => {
    setFormData(prev => ({
      ...prev,
      healthchecks: {
        ...prev.healthchecks,
        [type]: {
          ...prev.healthchecks[type],
          [section]: {
            ...prev.healthchecks[type][section],
            [field]: value,
          },
        },
      },
    }));
  };

  const handleActiveTopLevelChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      healthchecks: {
        ...prev.healthchecks,
        active: {
          ...prev.healthchecks.active,
          [field]: value,
        },
      },
    }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        ...formData,
        tags: formData.tags || [],
        slots: parseInt(formData.slots, 10),
        client_certificate: formData.client_certificate ? { id: formData.client_certificate } : null,
      };

      // Clean up conditional fields based on hash_on
      if (payload.hash_on !== "header") delete payload.hash_on_header;
      if (payload.hash_on !== "cookie") {
        delete payload.hash_on_cookie;
        delete payload.hash_on_cookie_path;
      }
      if (payload.hash_on !== "query_arg") delete payload.hash_on_query_arg;
      if (payload.hash_on !== "uri_capture") delete payload.hash_on_uri_capture;

      if (payload.hash_fallback !== "header") delete payload.hash_fallback_header;
      if (payload.hash_fallback !== "query_arg") delete payload.hash_fallback_query_arg;
      if (payload.hash_fallback !== "uri_capture") delete payload.hash_fallback_uri_capture;
      if (payload.hash_fallback !== "uri_capture") delete payload.hash_fallback_uri_capture;
      // Note: hash_fallback cannot be 'cookie' based on schema one_of, but let's be safe.

      if (payload.algorithm !== "sticky-sessions") {
        delete payload.sticky_sessions_cookie;
        delete payload.sticky_sessions_cookie_path;
      }

      if (isEditMode) {
        await client.patch(`/kong/upstreams/${upstreamId}`, payload);
      } else {
        await client.post("/kong/upstreams", payload);
      }

      navigate("/upstreams", {
        state: { toastMessage: `Upstream ${isEditMode ? "updated" : "created"} successfully!` },
      });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || "Failed to save upstream");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full relative p-8">
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">{isEditMode ? "Edit Upstream" : "New Upstream"}</h1>
      <p className="text-gray-600 mb-8 text-base">
        The upstream object represents a virtual hostname and can be used to load balance incoming requests over
        multiple services (targets).{" "}
        <a
          href="https://docs.konghq.com/gateway/latest/admin-api/#upstream-object"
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

        {/* General Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 border-b border-gray-100 pb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">General Information</h3>
            <p className="text-sm text-gray-500">General information will help identify and manage this Upstream.</p>
          </div>
          <div className="md:col-span-2 space-y-6">
            <div>
              {schema && (
                <DynamicField field={getFieldDef(schema, "name")} value={formData.name} onChange={handleChange} />
              )}
            </div>

            <div>
              {schema && (
                <DynamicField
                  field={getFieldDef(schema, "host_header")}
                  value={formData.host_header}
                  onChange={handleChange}
                />
              )}
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-1">
                Client Certificate
                <Tooltip content="If set, the client certificate to be used when proxying requests through this upstream.">
                  <TooltipIcon />
                </Tooltip>
              </label>
              <CertificateSelect
                value={formData.client_certificate}
                onChange={value => handleChange({ target: { name: "client_certificate", value } })}
                options={certificates}
                placeholder="Select a Certificate"
              />
            </div>

            <div>
              {schema && (
                <DynamicField
                  field={getFieldDef(schema, "tags")}
                  value={formData.tags}
                  onChange={handleChange}
                  onArrayChange={handleArrayChange}
                  onArrayAdd={handleArrayAdd}
                  onArrayRemove={handleArrayRemove}
                />
              )}
            </div>
          </div>
        </div>

        {/* Load Balancing */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 border-b border-gray-100 pb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Load Balancing</h3>
            <p className="text-sm text-gray-500">
              Active health checks actively probe targets for their health. Currently only support HTTP/HTTPS targets.
            </p>
          </div>
          <div className="md:col-span-2 space-y-6">
            <div>
              {schema && (
                <DynamicField
                  field={getFieldDef(schema, "algorithm")}
                  value={formData.algorithm}
                  onChange={handleChange}
                />
              )}
              {/* Conditional Fields for Sticky Sessions */}
              {formData.algorithm === "sticky-sessions" && (
                <div className="mt-4 animate-fadeIn space-y-4 p-4 bg-gray-50 rounded-md border border-gray-200">
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "sticky_sessions_cookie")}
                        value={formData.sticky_sessions_cookie}
                        onChange={handleChange}
                      />
                    )}
                  </div>
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "sticky_sessions_cookie_path")}
                        value={formData.sticky_sessions_cookie_path}
                        onChange={handleChange}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            <div>
              {schema && (
                <DynamicField
                  field={getFieldDef(schema, "use_srv_name")}
                  value={formData.use_srv_name}
                  onChange={handleChange}
                />
              )}
            </div>

            <div>
              {schema && (
                <DynamicField field={getFieldDef(schema, "slots")} value={formData.slots} onChange={handleChange} />
              )}
            </div>

            <div className="p-4 border border-gray-200 rounded-md">
              <div className="mb-4">
                {schema && (
                  <DynamicField
                    field={getFieldDef(schema, "hash_on")}
                    value={formData.hash_on}
                    onChange={handleChange}
                  />
                )}

                {/* Conditional Fields for Hash On */}
                {formData.hash_on === "header" && (
                  <div className="mt-4 animate-fadeIn">
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "hash_on_header")}
                        value={formData.hash_on_header}
                        onChange={handleChange}
                      />
                    )}
                  </div>
                )}
                {formData.hash_on === "cookie" && (
                  <div className="mt-4 animate-fadeIn space-y-4">
                    <div>
                      {schema && (
                        <DynamicField
                          field={getFieldDef(schema, "hash_on_cookie")}
                          value={formData.hash_on_cookie}
                          onChange={handleChange}
                        />
                      )}
                    </div>
                    <div>
                      {schema && (
                        <DynamicField
                          field={getFieldDef(schema, "hash_on_cookie_path")}
                          value={formData.hash_on_cookie_path}
                          onChange={handleChange}
                        />
                      )}
                    </div>
                  </div>
                )}
                {formData.hash_on === "query_arg" && (
                  <div className="mt-4 animate-fadeIn">
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "hash_on_query_arg")}
                        value={formData.hash_on_query_arg}
                        onChange={handleChange}
                      />
                    )}
                  </div>
                )}
                {formData.hash_on === "uri_capture" && (
                  <div className="mt-4 animate-fadeIn">
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "hash_on_uri_capture")}
                        value={formData.hash_on_uri_capture}
                        onChange={handleChange}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border border-gray-200 rounded-md bg-gray-50">
              <div className="mb-4">
                {schema && (
                  <DynamicField
                    field={getFieldDef(schema, "hash_fallback")}
                    value={formData.hash_fallback}
                    onChange={handleChange}
                  />
                )}

                {/* Conditional Fields for Hash Fallback */}
                {formData.hash_fallback === "header" && (
                  <div className="mt-4 animate-fadeIn">
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "hash_fallback_header")}
                        value={formData.hash_fallback_header}
                        onChange={handleChange}
                      />
                    )}
                  </div>
                )}
                {formData.hash_fallback === "query_arg" && (
                  <div className="mt-4 animate-fadeIn">
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "hash_fallback_query_arg")}
                        value={formData.hash_fallback_query_arg}
                        onChange={handleChange}
                      />
                    )}
                  </div>
                )}
                {formData.hash_fallback === "uri_capture" && (
                  <div className="mt-4 animate-fadeIn">
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "hash_fallback_uri_capture")}
                        value={formData.hash_fallback_uri_capture}
                        onChange={handleChange}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Health Checks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Health Checks</h3>
            <p className="text-sm text-gray-500">Configure active and passive health checks or circuit breakers.</p>
          </div>
          <div className="md:col-span-2 space-y-6">
            {/* Active Health Checks */}
            <div className="border border-gray-200 rounded-lg p-6">
              <h4 className="text-md font-bold text-gray-900 mb-4">Active Health Checks</h4>
              <p className="text-sm text-gray-500 mb-4">Actively probe the targets for their health.</p>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "healthchecks.active.type")}
                        value={formData.healthchecks.active.type}
                        onChange={(_, val) => handleActiveTopLevelChange("type", val)}
                      />
                    )}
                  </div>
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "healthchecks.active.timeout")}
                        value={formData.healthchecks.active.timeout}
                        onChange={(_, val) => handleActiveTopLevelChange("timeout", val)}
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "healthchecks.active.http_path")}
                        value={formData.healthchecks.active.http_path}
                        onChange={(_, val) => handleActiveTopLevelChange("http_path", val)}
                      />
                    )}
                  </div>
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "healthchecks.active.concurrency")}
                        value={formData.healthchecks.active.concurrency}
                        onChange={(_, val) => handleActiveTopLevelChange("concurrency", val)}
                      />
                    )}
                  </div>
                </div>

                <div>
                  {schema && (
                    <DynamicField
                      field={getFieldDef(schema, "healthchecks.active.https_verify_certificate")}
                      value={formData.healthchecks.active.https_verify_certificate}
                      onChange={(_, val) => handleActiveTopLevelChange("https_verify_certificate", val)}
                    />
                  )}
                </div>

                <div>
                  {schema && (
                    <DynamicField
                      field={getFieldDef(schema, "healthchecks.active.headers")}
                      value={formData.healthchecks.active.headers}
                      onChange={(_, val) => handleActiveTopLevelChange("headers", val)}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-100">
                  {/* Healthy */}
                  <div className="space-y-3">
                    <h5 className="font-semibold text-green-700 text-sm">Healthy Condition</h5>
                    <div>
                      {schema && (
                        <DynamicField
                          field={getFieldDef(schema, "healthchecks.active.healthy.interval")}
                          value={formData.healthchecks.active.healthy.interval}
                          onChange={(_, val) => handleHealthCheckChange("active", "healthy", "interval", val)}
                        />
                      )}
                    </div>
                    <div>
                      {schema && (
                        <DynamicField
                          field={getFieldDef(schema, "healthchecks.active.healthy.successes")}
                          value={formData.healthchecks.active.healthy.successes}
                          onChange={(_, val) => handleHealthCheckChange("active", "healthy", "successes", val)}
                        />
                      )}
                    </div>
                  </div>
                  {/* Unhealthy */}
                  <div className="space-y-3">
                    <h5 className="font-semibold text-red-700 text-sm">Unhealthy Condition</h5>
                    <div>
                      {schema && (
                        <DynamicField
                          field={getFieldDef(schema, "healthchecks.active.unhealthy.interval")}
                          value={formData.healthchecks.active.unhealthy.interval}
                          onChange={(_, val) => handleHealthCheckChange("active", "unhealthy", "interval", val)}
                        />
                      )}
                    </div>
                    <div>
                      {schema && (
                        <DynamicField
                          field={getFieldDef(schema, "healthchecks.active.unhealthy.http_failures")}
                          value={formData.healthchecks.active.unhealthy.http_failures}
                          onChange={(_, val) => handleHealthCheckChange("active", "unhealthy", "http_failures", val)}
                        />
                      )}
                    </div>
                    <div>
                      {schema && (
                        <DynamicField
                          field={getFieldDef(schema, "healthchecks.active.unhealthy.tcp_failures")}
                          value={formData.healthchecks.active.unhealthy.tcp_failures}
                          onChange={(_, val) => handleHealthCheckChange("active", "unhealthy", "tcp_failures", val)}
                        />
                      )}
                    </div>
                    <div>
                      {schema && (
                        <DynamicField
                          field={getFieldDef(schema, "healthchecks.active.unhealthy.timeouts")}
                          value={formData.healthchecks.active.unhealthy.timeouts}
                          onChange={(_, val) => handleHealthCheckChange("active", "unhealthy", "timeouts", val)}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Passive Health Checks */}
            <div className="border border-gray-200 rounded-lg p-6">
              <h4 className="text-md font-bold text-gray-900 mb-4">Passive Health Checks / Circuit Breakers</h4>
              <p className="text-sm text-gray-500 mb-4">
                Checks performed based on the requests being proxied by Kong (HTTP/HTTPS/TCP), with no additional
                traffic being generated.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                {/* Healthy */}
                <div className="space-y-3">
                  <h5 className="font-semibold text-green-700 text-sm">Healthy Condition</h5>
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "healthchecks.passive.healthy.successes")}
                        value={formData.healthchecks.passive.healthy.successes}
                        onChange={(_, val) => handleHealthCheckChange("passive", "healthy", "successes", val)}
                      />
                    )}
                  </div>
                </div>
                {/* Unhealthy */}
                <div className="space-y-3">
                  <h5 className="font-semibold text-red-700 text-sm">Unhealthy Condition</h5>
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "healthchecks.passive.unhealthy.http_failures")}
                        value={formData.healthchecks.passive.unhealthy.http_failures}
                        onChange={(_, val) => handleHealthCheckChange("passive", "unhealthy", "http_failures", val)}
                      />
                    )}
                  </div>
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "healthchecks.passive.unhealthy.tcp_failures")}
                        value={formData.healthchecks.passive.unhealthy.tcp_failures}
                        onChange={(_, val) => handleHealthCheckChange("passive", "unhealthy", "tcp_failures", val)}
                      />
                    )}
                  </div>
                  <div>
                    {schema && (
                      <DynamicField
                        field={getFieldDef(schema, "healthchecks.passive.unhealthy.timeouts")}
                        value={formData.healthchecks.passive.unhealthy.timeouts}
                        onChange={(_, val) => handleHealthCheckChange("passive", "unhealthy", "timeouts", val)}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Healthchecks Threshold */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 pb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1 flex items-center">
              Healthchecks Threshold
              <Tooltip content="The minimum percentage of the upstream's targets' weight that must be available for the whole upstream to be considered healthy.">
                <TooltipIcon />
              </Tooltip>
            </h3>
          </div>
          <div className="md:col-span-2">
            {schema && (
              <DynamicField
                field={getFieldDef(schema, "healthchecks.threshold")}
                value={formData.healthchecks.threshold}
                onChange={(_, val) =>
                  setFormData(prev => ({
                    ...prev,
                    healthchecks: { ...prev.healthchecks, threshold: val },
                  }))
                }
              />
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t border-gray-200">
          <Button variant="secondary" onClick={() => navigate("/upstreams")}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default UpstreamForm;
