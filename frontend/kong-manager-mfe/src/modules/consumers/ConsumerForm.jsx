import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
import Button from "../../components/Button";
import Toast from "../../components/Toast";
import DynamicField from "../plugins/components/DynamicField";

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

const ConsumerForm = () => {
  const navigate = useNavigate();
  const { id: consumerId } = useParams();
  const isEditMode = !!consumerId;
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [schema, setSchema] = useState(null);
  const [showConfigDrawer, setShowConfigDrawer] = useState(false);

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

  const handleCopy = text => {
    navigator.clipboard.writeText(text);
    setToastMessage({ type: "success", message: "Copied to clipboard!" });
  };

  const constructPayload = () => {
    const payload = {
      ...formData,
      tags:
        formData.tags && typeof formData.tags === "string"
          ? formData.tags
              .split(",")
              .map(t => t.trim())
              .filter(t => t)
          : [],
    };
    if (!payload.username) delete payload.username;
    if (!payload.custom_id) delete payload.custom_id;
    return payload;
  };

  const [formData, setFormData] = useState({
    username: "",
    custom_id: "",
    tags: "",
  });

  useEffect(() => {
    fetchSchema();
    if (isEditMode) {
      fetchConsumer();
    }
  }, [isEditMode, consumerId]);

  const fetchSchema = async () => {
    try {
      const response = await client.get("/kong/schemas/consumers");
      setSchema(response.data?.data || response.data);
    } catch (err) {
      console.error("Failed to fetch schema", err);
    }
  };

  /* Update fetchConsumer to handling tags as string */
  const fetchConsumer = async () => {
    try {
      setLoading(true);
      const response = await client.get(`/kong/consumers/${consumerId}`);
      const consumer = response.data?.data || response.data;

      setFormData({
        username: consumer.username || "",
        custom_id: consumer.custom_id || "",
        tags: consumer.tags ? consumer.tags.join(", ") : "",
      });
    } catch (err) {
      console.error(err);
      setError("Failed to fetch consumer details");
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

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        ...formData,
        tags:
          formData.tags && typeof formData.tags === "string"
            ? formData.tags
                .split(",")
                .map(t => t.trim())
                .filter(t => t)
            : [],
      };

      // Clean up empty fields if necessary, but schema usually handles optionality.
      // However, for consumers, username OR custom_id is required.
      if (!payload.username && !payload.custom_id) {
        setError("You must provide either a Username or a Custom ID.");
        setLoading(false);
        return;
      }

      if (!payload.username) delete payload.username;
      if (!payload.custom_id) delete payload.custom_id;

      if (isEditMode) {
        await client.patch(`/kong/consumers/${consumerId}`, payload);
      } else {
        await client.post("/kong/consumers", payload);
      }

      navigate("/consumers", {
        state: {
          toastMessage: { type: "success", message: `Consumer ${isEditMode ? "updated" : "created"} successfully!` },
        },
      });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || "Failed to save consumer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full relative p-8">
      {toastMessage && (
        <Toast
          message={toastMessage.message}
          type={toastMessage.type || "success"}
          onClose={() => setToastMessage(null)}
        />
      )}
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">{isEditMode ? "Edit Consumer" : "New Consumer"}</h1>
      <p className="text-gray-600 mb-8 text-base">
        A Consumer represents a User of a Service.{" "}
        <a
          href="https://developer.konghq.com/gateway/entities/consumer"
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left Column: Description */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">General Information</h3>
            <p className="text-sm text-gray-500">General information will help identify and manage added consumer.</p>
          </div>

          {/* Right Column: Fields */}
          <div className="md:col-span-2 space-y-8">
            {/* Consumer Identification Section */}
            <div>
              <div className="mb-2">
                <h4 className="text-sm font-bold text-gray-900">Consumer Identification*</h4>
                <p className="text-xs text-gray-500">
                  A consumer can have both unique username and unique custom ID or one of them.
                </p>
              </div>

              <div className="p-4 border border-gray-200 rounded-md space-y-4">
                <div>
                  {schema && (
                    <DynamicField
                      field={getFieldDef(schema, "username")}
                      value={formData.username}
                      onChange={handleChange}
                      placeholder="Enter a unique username"
                    />
                  )}
                </div>
                <div>
                  {schema && (
                    <DynamicField
                      field={getFieldDef(schema, "custom_id")}
                      value={formData.custom_id}
                      onChange={handleChange}
                      placeholder="Enter a unique custom ID"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Tags Section */}
            <div>
              {schema && (
                <DynamicField
                  field={{ ...getFieldDef(schema, "tags"), type: "string" }}
                  value={formData.tags}
                  onChange={handleChange}
                  placeholder="Enter a list of tags separated by comma"
                />
              )}
              <p className="mt-1 text-xs text-gray-500">e.g. tag1, tag2, tag3</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-4 items-center">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setShowConfigDrawer(true)}
            className="text-gray-700 border border-gray-300 hover:bg-gray-50 mr-auto"
          >
            View Configuration
          </Button>

          <Button type="button" variant="secondary" onClick={() => navigate("/consumers")}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </Button>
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
                          <span className="text-yellow-600 text-xs font-bold px-3 py-1 bg-white rounded">
                            {isEditMode ? "PATCH" : "POST"}
                          </span>
                          <span className="text-gray-300 text-sm font-mono">..es/consumers/{consumerId || ""}</span>
                        </div>
                        <button
                          onClick={() => handleCopy(`${client.defaults.baseURL}/kong/consumers/${consumerId || ""}`)}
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

export default ConsumerForm;
