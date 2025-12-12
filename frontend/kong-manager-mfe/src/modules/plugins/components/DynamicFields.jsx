import { useMemo } from "react";
import { parseSchemaFields } from "../../../api/pluginSchemaService";
import DynamicField from "./DynamicField";

/**
 * DynamicFields component - renders all fields from a plugin schema
 */
const DynamicFields = ({
  schema,
  formData,
  setFormData,
  section = "all", // 'basic', 'advanced', or 'all'
  maxBasicFields = 10, // Number of fields to show in basic section
}) => {
  // Parse schema into field definitions
  const parsedFields = useMemo(() => {
    return parseSchemaFields(schema);
  }, [schema]);

  // Split fields into basic and advanced based on position
  const { basicFields, advancedFields } = useMemo(() => {
    // Sort fields: required fields first, then by name
    const sortedFields = [...parsedFields].sort((a, b) => {
      if (a.required && !b.required) return -1;
      if (!a.required && b.required) return 1;
      return a.name.localeCompare(b.name);
    });

    return {
      basicFields: sortedFields.slice(0, maxBasicFields),
      advancedFields: sortedFields.slice(maxBasicFields),
    };
  }, [parsedFields, maxBasicFields]);

  // Determine which fields to render
  const fieldsToRender = useMemo(() => {
    switch (section) {
      case "basic":
        return basicFields;
      case "advanced":
        return advancedFields;
      case "all":
      default:
        return parsedFields;
    }
  }, [section, basicFields, advancedFields, parsedFields]);

  // Handle simple field value change
  const handleFieldChange = (fieldPath, value) => {
    // Handle nested paths like "redis.host"
    const parts = fieldPath.split(".");

    if (parts.length === 1) {
      setFormData(prev => ({
        ...prev,
        [fieldPath]: value,
      }));
    } else {
      // Handle nested object updates
      setFormData(prev => {
        const newData = { ...prev };
        let current = newData;

        for (let i = 0; i < parts.length - 1; i++) {
          const part = parts[i];
          current[part] = current[part] ? { ...current[part] } : {};
          current = current[part];
        }

        current[parts[parts.length - 1]] = value;
        return newData;
      });
    }
  };

  // Handle array item value change
  const handleArrayChange = (fieldPath, index, value) => {
    const parts = fieldPath.split(".");

    if (parts.length === 1) {
      setFormData(prev => {
        const newArray = [...(prev[fieldPath] || [])];
        newArray[index] = value;
        return { ...prev, [fieldPath]: newArray };
      });
    } else {
      setFormData(prev => {
        const newData = { ...prev };
        let current = newData;

        for (let i = 0; i < parts.length - 1; i++) {
          const part = parts[i];
          current[part] = current[part] ? { ...current[part] } : {};
          current = current[part];
        }

        const fieldName = parts[parts.length - 1];
        const newArray = [...(current[fieldName] || [])];
        newArray[index] = value;
        current[fieldName] = newArray;

        return newData;
      });
    }
  };

  // Add new item to array
  const handleArrayAdd = fieldPath => {
    const parts = fieldPath.split(".");

    if (parts.length === 1) {
      setFormData(prev => ({
        ...prev,
        [fieldPath]: [...(prev[fieldPath] || []), ""],
      }));
    } else {
      setFormData(prev => {
        const newData = { ...prev };
        let current = newData;

        for (let i = 0; i < parts.length - 1; i++) {
          const part = parts[i];
          current[part] = current[part] ? { ...current[part] } : {};
          current = current[part];
        }

        const fieldName = parts[parts.length - 1];
        current[fieldName] = [...(current[fieldName] || []), ""];

        return newData;
      });
    }
  };

  // Remove item from array
  const handleArrayRemove = (fieldPath, index) => {
    const parts = fieldPath.split(".");

    if (parts.length === 1) {
      setFormData(prev => ({
        ...prev,
        [fieldPath]: (prev[fieldPath] || []).filter((_, i) => i !== index),
      }));
    } else {
      setFormData(prev => {
        const newData = { ...prev };
        let current = newData;

        for (let i = 0; i < parts.length - 1; i++) {
          const part = parts[i];
          current[part] = current[part] ? { ...current[part] } : {};
          current = current[part];
        }

        const fieldName = parts[parts.length - 1];
        current[fieldName] = (current[fieldName] || []).filter((_, i) => i !== index);

        return newData;
      });
    }
  };

  // Get value from formData for a given field path
  const getFieldValue = fieldPath => {
    const parts = fieldPath.split(".");
    let value = formData;

    for (const part of parts) {
      if (value === undefined || value === null) {
        return undefined;
      }
      value = value[part];
    }

    return value;
  };

  if (fieldsToRender.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      {fieldsToRender.map(field => (
        <DynamicField
          key={field.name}
          field={field}
          value={getFieldValue(field.name)}
          onChange={handleFieldChange}
          onArrayChange={handleArrayChange}
          onArrayAdd={handleArrayAdd}
          onArrayRemove={handleArrayRemove}
        />
      ))}
    </div>
  );
};

export default DynamicFields;
