import client from "./client";

/**
 * Fetch available plugins from Kong node info
 * @returns {Promise<Object>} Map of plugin names to their info (priority, version)
 */
export const getAvailablePlugins = async () => {
  const response = await client.get("/kong/node");
  return response.data?.data?.plugins?.available_on_server || response.data?.plugins?.available_on_server || {};
};

/**
 * Fetch plugin schema from Kong
 * @param {string} pluginName - The name of the plugin
 * @returns {Promise<Object>} The plugin schema
 */
export const getPluginSchema = async pluginName => {
  const response = await client.get(`/kong/schemas/plugins/${pluginName}`);
  return response.data?.data || response.data;
};

/**
 * Parse Kong plugin schema and extract field definitions
 * @param {Object} schema - The raw schema from Kong
 * @returns {Array} Array of parsed field objects
 */
export const parseSchemaFields = schema => {
  if (!schema || !schema.fields) {
    return [];
  }

  const fields = [];

  // Iterate through schema fields
  for (const fieldObj of schema.fields) {
    const [fieldName, fieldDef] = Object.entries(fieldObj)[0];

    // Skip non-config fields (protocols, consumer, route, service are handled separately)
    if (fieldName === "protocols" || fieldName === "consumer" || fieldName === "route" || fieldName === "service") {
      continue;
    }

    // Handle config field specially - it contains the actual plugin config fields
    if (fieldName === "config") {
      const configFields = parseConfigFields(fieldDef);
      fields.push(...configFields);
    }
  }

  return fields;
};

/**
 * Parse config field definition and extract nested fields
 * @param {Object} configDef - The config field definition
 * @returns {Array} Array of parsed field objects
 */
const parseConfigFields = configDef => {
  if (!configDef || !configDef.fields) {
    return [];
  }

  const fields = [];

  for (const fieldObj of configDef.fields) {
    const [fieldName, fieldDef] = Object.entries(fieldObj)[0];
    fields.push(parseFieldDefinition(fieldName, fieldDef));
  }

  return fields;
};

/**
 * Parse a single field definition
 * @param {string} name - Field name
 * @param {Object} def - Field definition
 * @returns {Object} Parsed field object
 */
const parseFieldDefinition = (name, def) => {
  const field = {
    name,
    type: def.type || "string",
    required: def.required || false,
    default: def.default,
    description: def.description || "",
    encrypted: def.encrypted || false,
    referenceable: def.referenceable || false,
  };

  // Handle one_of constraint (enum-like)
  if (def.one_of) {
    field.oneOf = def.one_of;
  }

  // Handle array element types
  if (def.type === "array" && def.elements) {
    field.elements = def.elements;
  }

  // Handle set element types (treated similar to array)
  if (def.type === "set" && def.elements) {
    field.elements = def.elements;
    field.type = "array"; // Treat set as array for UI purposes
  }

  // Handle record (nested object) fields
  if (def.type === "record" && def.fields) {
    field.fields = def.fields.map(f => {
      const [nestedName, nestedDef] = Object.entries(f)[0];
      return parseFieldDefinition(nestedName, nestedDef);
    });
  }

  // Handle map type
  if (def.type === "map") {
    field.keys = def.keys;
    field.values = def.values;
    // Parse nested fields in map values if they exist
    if (def.values?.type === "record" && def.values?.fields) {
      field.values = {
        ...def.values,
        fields: def.values.fields.map(f => {
          const [nestedName, nestedDef] = Object.entries(f)[0];
          return parseFieldDefinition(nestedName, nestedDef);
        }),
      };
    }
  }

  // Handle between constraint (min/max for numbers)
  if (def.between) {
    field.min = def.between[0];
    field.max = def.between[1];
  }

  // Handle len_min/len_max for strings/arrays
  if (def.len_min !== undefined) {
    field.lenMin = def.len_min;
  }
  if (def.len_max !== undefined) {
    field.lenMax = def.len_max;
  }

  return field;
};

/**
 * Get default value for a field based on its type and definition
 * @param {Object} field - Parsed field object
 * @returns {*} Default value for the field
 */
export const getFieldDefaultValue = field => {
  if (field.default !== undefined) {
    return field.default;
  }

  switch (field.type) {
    case "boolean":
      return false;
    case "integer":
    case "number":
      return null;
    case "array":
    case "set":
      return [];
    case "record":
      if (field.fields) {
        const obj = {};
        for (const nestedField of field.fields) {
          obj[nestedField.name] = getFieldDefaultValue(nestedField);
        }
        return obj;
      }
      return {};
    case "map":
      return {};
    case "string":
    default:
      return "";
  }
};

/**
 * Generate initial form data from schema
 * @param {Array} fields - Parsed fields array
 * @returns {Object} Initial form data object
 */
export const generateInitialFormData = fields => {
  const formData = {
    tags: "",
    instance_name: "",
    protocols: ["grpc", "grpcs", "http", "https"],
  };

  for (const field of fields) {
    formData[field.name] = getFieldDefaultValue(field);
  }

  return formData;
};

/**
 * Generate plugin config payload from form data
 * @param {Array} fields - Parsed fields array
 * @param {Object} formData - Form data object
 * @returns {Object} Config payload for API
 */
export const generateConfigPayload = (fields, formData) => {
  const config = {};

  for (const field of fields) {
    const value = formData[field.name];

    // Skip empty values
    if (value === "" || value === null || value === undefined) {
      continue;
    }

    // Skip empty arrays
    if (Array.isArray(value) && value.length === 0) {
      continue;
    }

    // Skip empty objects
    if (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0) {
      continue;
    }

    // Convert types as needed
    if (field.type === "integer" || field.type === "number") {
      const numValue = parseFloat(value);
      if (!isNaN(numValue)) {
        config[field.name] = field.type === "integer" ? Math.floor(numValue) : numValue;
      }
    } else if (field.type === "record" && field.fields) {
      // Handle nested record
      const nestedConfig = generateConfigPayload(field.fields, value || {});
      if (Object.keys(nestedConfig).length > 0) {
        config[field.name] = nestedConfig;
      }
    } else if (field.type === "map" && typeof value === "object") {
      // Handle map type - convert nested record values if needed
      const mapConfig = {};
      const valueFields = field.values?.fields || [];

      for (const [key, entryValue] of Object.entries(value)) {
        if (key && entryValue !== undefined) {
          if (valueFields.length > 0 && typeof entryValue === "object") {
            // Convert nested record values (e.g., limits map with second/minute/hour)
            const convertedEntry = {};
            for (const vf of valueFields) {
              const fieldValue = entryValue[vf.name];
              if (fieldValue !== undefined && fieldValue !== "" && fieldValue !== null) {
                if (vf.type === "integer" || vf.type === "number") {
                  const numVal = parseFloat(fieldValue);
                  if (!isNaN(numVal)) {
                    convertedEntry[vf.name] = vf.type === "integer" ? Math.floor(numVal) : numVal;
                  }
                } else {
                  convertedEntry[vf.name] = fieldValue;
                }
              }
            }
            if (Object.keys(convertedEntry).length > 0) {
              mapConfig[key] = convertedEntry;
            }
          } else {
            mapConfig[key] = entryValue;
          }
        }
      }

      if (Object.keys(mapConfig).length > 0) {
        config[field.name] = mapConfig;
      }
    } else {
      config[field.name] = value;
    }
  }

  return config;
};

export default {
  getAvailablePlugins,
  getPluginSchema,
  parseSchemaFields,
  generateInitialFormData,
  generateConfigPayload,
};
