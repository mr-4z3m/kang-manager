import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
import Button from "../../components/Button";
import DynamicField from "../plugins/components/DynamicField";

const FALLBACK_SCHEMAS = {
  "key-auth": {
    fields: [
      {
        name: "key",
        type: "string",
        required: false,
        description: "You can optionally set your own Key. If you don't, one will be generated for you.",
      },
      { name: "tags", type: "set", elements: { type: "string" } },
    ],
  },
  "basic-auth": {
    fields: [
      { name: "username", type: "string", required: true },
      {
        name: "password",
        type: "string",
        required: false,
        description:
          "If you don't provide a password, you can only use this credential for plugins that don't require password verification.",
      },
      { name: "tags", type: "set", elements: { type: "string" } },
    ],
  },
  "hmac-auth": {
    fields: [
      { name: "username", type: "string", required: true },
      {
        name: "secret",
        type: "string",
        required: false,
        description: "If you don't provide a secret, one will be generated for you.",
      },
      { name: "tags", type: "set", elements: { type: "string" } },
    ],
  },
  jwt: {
    fields: [
      {
        name: "key",
        type: "string",
        required: false,
        description: "A unique string identifying the credential. If you leave it blank, one will be generated.",
      },
      { name: "algorithm", type: "string", oneOf: ["HS256", "RS256", "ES256"], default: "HS256" },
      {
        name: "rsa_public_key",
        type: "string",
        description:
          "If algorithm is RS256 or ES256, the public key (in PEM format) to use for verifying the token's signature.",
      },
      {
        name: "secret",
        type: "string",
        description:
          "If algorithm is HS256, the secret used to sign the JWT. If you don't provide one, it will be generated.",
      },
      { name: "tags", type: "set", elements: { type: "string" } },
    ],
  },
  acl: {
    fields: [
      { name: "group", type: "string", required: true },
      { name: "tags", type: "set", elements: { type: "string" } },
    ],
  },
};

const getFieldDef = (schema, path) => {
  if (!schema || !schema.fields) return null;
  // Simple flat search for now as credential schemas are usually flat
  // But keeping structure for consistency
  const parts = path.split(".");
  let currentFields = schema.fields;
  let field = null;

  for (const part of parts) {
    if (!currentFields) return null;
    field = currentFields.find(f => f[part]);
    if (field) {
      // format is { [name]: { ...props } } in some responses, or { name: "...", ...props } in others
      // Wait, kong/schemas usually returns { fields: [ { name: { ... } } ] }
      // Let's normalize.
      // Based on UpstreamForm: field is the object in the array.
      // field[part] contains the details if it's the { name: { details } } format.

      let fieldDef = field[part];

      // If hardcoded fallback, structure might be { name: "key", type: "string" } directly
      if (!fieldDef && field.name === part) {
        fieldDef = field;
      }

      if (!fieldDef) return null;

      if (fieldDef.fields) {
        currentFields = fieldDef.fields;
      }

      field = {
        name: part,
        ...fieldDef,
        oneOf: fieldDef.one_of || fieldDef.oneOf,
      };

      if (field.type === "set") {
        field.type = "array";
      }
    } else if (currentFields.find(f => f.name === part)) {
      // Handle fallback structure where name is a property
      field = currentFields.find(f => f.name === part);
      if (field.type === "set") {
        field.type = "array";
      }
    } else {
      return null;
    }
  }
  return field;
};

const CredentialForm = () => {
  const navigate = useNavigate();
  const { id: consumerId, plugin, credentialId } = useParams();
  const isEditMode = !!credentialId;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [schema, setSchema] = useState(null);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    // Initialize form data based on plugin type (fallback schemas help define what keys to expect)
    // But mainly rely on schema fields.
    if (FALLBACK_SCHEMAS[plugin]) {
      const initial = {};
      FALLBACK_SCHEMAS[plugin].fields.forEach(f => {
        if (f.default) initial[f.name] = f.default;
      });
      // Don't overwrite if we have data or if waiting for schema
    }

    fetchSchema();
    if (isEditMode) {
      fetchCredential();
    }
  }, [plugin, isEditMode, credentialId]);

  const fetchSchema = async () => {
    try {
      // Try plural first or singular??
      // Kong API endpoint for schemas is usually singular for plugin names, but maybe plural for entities.
      // Let's try singular first as per 'key-auth', then try fallback.
      // Actually, for ACL it is 'acls'?? No, schema is 'acls' probably.

      let schemaName = plugin;
      if (plugin === "acl") schemaName = "acls"; // Probe showed acls worked

      const response = await client.get(`/kong/schemas/${schemaName}`);
      setSchema(response.data?.data || response.data);
    } catch (err) {
      console.warn(`Could not fetch schema for ${plugin}, using fallback.`);
      setSchema(FALLBACK_SCHEMAS[plugin] || null);
    }
  };

  const fetchCredential = async () => {
    try {
      setLoading(true);
      let endpoint = `/kong/consumers/${consumerId}/${plugin}/${credentialId}`;
      if (plugin === "acl") endpoint = `/kong/consumers/${consumerId}/acls/${credentialId}`;

      const response = await client.get(endpoint);
      const data = response.data?.data || response.data;
      setFormData(data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch credential details");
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
      let endpoint = `/kong/consumers/${consumerId}/${plugin}`;
      if (plugin === "acl") endpoint = `/kong/consumers/${consumerId}/acls`;

      if (isEditMode) {
        endpoint += `/${credentialId}`;
      }

      // Clean empty strings for optional fields?
      // Some fields like 'key' in key-auth are auto-generated if omitted.
      // If user entered empty string, send null or omit?
      // Safest is to omit if strictly empty string and not required?
      // But schema knows best. For now, let's keep it simple.
      const payload = { ...formData };
      Object.keys(payload).forEach(k => {
        if (payload[k] === "") delete payload[k];
      });

      if (isEditMode) {
        await client.patch(endpoint, payload);
      } else {
        await client.post(endpoint, payload);
      }

      navigate(-1); // Go back to credentials list
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || "Failed to save credential");
    } finally {
      setLoading(false);
    }
  };

  if (!schema && !FALLBACK_SCHEMAS[plugin]) {
    return <div className="p-8">Unknown credential type: {plugin}</div>;
  }

  const fieldsToRender = schema?.fields || FALLBACK_SCHEMAS[plugin].fields || [];
  // If schema.fields is array of objects { key: { ... } }, convert to flat array of keys for iteration
  // But FALLBACK is flat array.
  // Real schema is [{ key: { ... } }, { ... }]

  // Normalize fields for rendering list
  const fieldNames = fieldsToRender.map(f => {
    if (f.name) return f.name; // Fallback structure
    return Object.keys(f)[0]; // Schema structure
  });

  return (
    <div className="w-full relative p-8">
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">
        {isEditMode ? "Edit" : "New"} {plugin.replace("-", " ").toUpperCase()} Credential
      </h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 max-w-3xl mt-6">
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <div className="space-y-6">
          {fieldNames.map(fieldName => {
            // Skip system fields
            if (["id", "created_at", "consumer", "ttl"].includes(fieldName)) return null;

            // Helper to get definition using our robust getter
            // We pass a dummy object if schema is just the fallback array
            const effectiveSchema = schema || { fields: FALLBACK_SCHEMAS[plugin].fields };
            const fieldDef = getFieldDef(effectiveSchema, fieldName);

            if (!fieldDef) return null;

            return (
              <DynamicField
                key={fieldName}
                field={fieldDef}
                value={formData[fieldName]}
                onChange={handleChange}
                onArrayChange={handleArrayChange}
                onArrayAdd={handleArrayAdd}
                onArrayRemove={handleArrayRemove}
              />
            );
          })}
        </div>

        <div className="mt-8 flex justify-end gap-4">
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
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

export default CredentialForm;
