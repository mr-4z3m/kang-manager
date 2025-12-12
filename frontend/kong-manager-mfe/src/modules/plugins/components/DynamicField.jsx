import { useState } from "react";
import Checkbox from "../../../components/Checkbox";
import Select from "../../../components/Select";
import Tooltip from "../../../components/Tooltip";

/**
 * Helper icon component for tooltips
 */
const TooltipIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
    <path
      fillRule="evenodd"
      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
      clipRule="evenodd"
    />
  </svg>
);

/**
 * Format field name for display (snake_case to Title Case)
 */
const formatFieldName = name => {
  return name
    .split("_")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

/**
 * DynamicField component - renders form fields based on schema type
 */
const DynamicField = ({
  field,
  value,
  onChange,
  onArrayChange,
  onArrayAdd,
  onArrayRemove,
  prefix = "",
  placeholder,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const fieldPath = prefix ? `${prefix}.${field.name}` : field.name;
  const displayName = formatFieldName(field.name);

  // Determine if field should be rendered as password
  const isSecret =
    field.encrypted ||
    field.name.toLowerCase().includes("secret") ||
    field.name.toLowerCase().includes("password") ||
    (field.name.toLowerCase().includes("key") && !field.name.includes("key_"));

  // Handle boolean fields
  if (field.type === "boolean") {
    return (
      <div className="flex items-center gap-2">
        <Checkbox
          name={fieldPath}
          checked={value || false}
          onChange={e => onChange(fieldPath, e.target.checked)}
          label={displayName}
        />
        {field.description && (
          <Tooltip content={field.description}>
            <span className="text-gray-400 cursor-help">
              <TooltipIcon />
            </span>
          </Tooltip>
        )}
      </div>
    );
  }

  // Handle enum/one_of fields
  if (field.oneOf && field.oneOf.length > 0) {
    return (
      <div>
        <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
          {field.required && <span className="text-red-500">●</span>}
          {displayName}
          {field.description && (
            <Tooltip content={field.description}>
              <span className="text-gray-400 cursor-help">
                <TooltipIcon />
              </span>
            </Tooltip>
          )}
        </label>
        <Select
          value={value || ""}
          onChange={val => onChange(fieldPath, val)}
          options={field.oneOf}
          placeholder={`Select ${displayName.toLowerCase()}...`}
        />
      </div>
    );
  }

  // Handle integer/number fields
  if (field.type === "integer" || field.type === "number") {
    return (
      <div>
        <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
          {field.required && <span className="text-red-500">●</span>}
          {displayName}
          {field.description && (
            <Tooltip content={field.description}>
              <span className="text-gray-400 cursor-help">
                <TooltipIcon />
              </span>
            </Tooltip>
          )}
        </label>
        <input
          type="number"
          name={fieldPath}
          value={value ?? ""}
          onChange={e => onChange(fieldPath, e.target.value)}
          min={field.min}
          max={field.max}
          step={field.type === "integer" ? 1 : "any"}
          className="w-full rounded-md border border-gray-300 p-2.5 text-sm hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
        />
      </div>
    );
  }

  // Handle array fields
  if (field.type === "array" || field.type === "set") {
    const arrayValue = Array.isArray(value) ? value : [];

    // Simple string array
    if (!field.elements || field.elements.type === "string") {
      return (
        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
            {field.required && <span className="text-red-500">●</span>}
            {displayName}
            {field.description && (
              <Tooltip content={field.description}>
                <span className="text-gray-400 cursor-help">
                  <TooltipIcon />
                </span>
              </Tooltip>
            )}
          </label>
          <div className="flex flex-col gap-2">
            {arrayValue.map((item, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={item}
                  onChange={e => onArrayChange(fieldPath, index, e.target.value)}
                  className="w-full rounded-md border border-gray-300 p-2.5 text-sm hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => onArrayRemove(fieldPath, index)}
                  className="text-red-600 hover:text-red-800"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onArrayAdd(fieldPath)}
            className="text-blue-600 text-sm font-bold mt-2 hover:underline"
          >
            + Add
          </button>
        </div>
      );
    }

    // Array of numbers
    if (field.elements.type === "integer" || field.elements.type === "number") {
      return (
        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
            {field.required && <span className="text-red-500">●</span>}
            {displayName}
            {field.description && (
              <Tooltip content={field.description}>
                <span className="text-gray-400 cursor-help">
                  <TooltipIcon />
                </span>
              </Tooltip>
            )}
          </label>
          <div className="flex flex-col gap-2">
            {arrayValue.map((item, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="number"
                  value={item}
                  onChange={e => onArrayChange(fieldPath, index, e.target.value)}
                  className="w-full rounded-md border border-gray-300 p-2.5 text-sm hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => onArrayRemove(fieldPath, index)}
                  className="text-red-600 hover:text-red-800"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onArrayAdd(fieldPath)}
            className="text-blue-600 text-sm font-bold mt-2 hover:underline"
          >
            + Add
          </button>
        </div>
      );
    }

    // Array with one_of elements (enum array)
    if (field.elements.one_of) {
      return (
        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
            {field.required && <span className="text-red-500">●</span>}
            {displayName}
            {field.description && (
              <Tooltip content={field.description}>
                <span className="text-gray-400 cursor-help">
                  <TooltipIcon />
                </span>
              </Tooltip>
            )}
          </label>
          <div className="flex flex-wrap gap-2">
            {field.elements.one_of.map(option => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  const newValue = arrayValue.includes(option)
                    ? arrayValue.filter(v => v !== option)
                    : [...arrayValue, option];
                  onChange(fieldPath, newValue);
                }}
                className={`px-3 py-1 rounded text-sm font-medium flex items-center gap-2 transition-colors ${
                  arrayValue.includes(option)
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                {option}
                {arrayValue.includes(option) && <span className="text-blue-500">×</span>}
              </button>
            ))}
          </div>
        </div>
      );
    }

    // Fallback for complex array types
    return (
      <div>
        <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
          {field.required && <span className="text-red-500">●</span>}
          {displayName}
          {field.description && (
            <Tooltip content={field.description}>
              <span className="text-gray-400 cursor-help">
                <TooltipIcon />
              </span>
            </Tooltip>
          )}
        </label>
        <div className="flex flex-col gap-2">
          {arrayValue.map((item, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={typeof item === "string" ? item : JSON.stringify(item)}
                onChange={e => onArrayChange(fieldPath, index, e.target.value)}
                className="w-full rounded-md border border-gray-300 p-2.5 text-sm hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => onArrayRemove(fieldPath, index)}
                className="text-red-600 hover:text-red-800"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onArrayAdd(fieldPath)}
          className="text-blue-600 text-sm font-bold mt-2 hover:underline"
        >
          + Add
        </button>
      </div>
    );
  }

  // Handle map (key-value) fields
  if (field.type === "map") {
    const mapValue = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const entries = Object.entries(mapValue);

    // Check if values are records with nested fields
    const valueFields = field.values?.fields || [];
    const isRecordValue = field.values?.type === "record" && valueFields.length > 0;

    return (
      <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
        <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-3">
          {field.required && <span className="text-red-500">●</span>}
          {displayName}
          {field.description && (
            <Tooltip content={field.description}>
              <span className="text-gray-400 cursor-help">
                <TooltipIcon />
              </span>
            </Tooltip>
          )}
        </label>

        {entries.length === 0 && (
          <p className="text-gray-500 text-sm mb-2">No entries yet. Click "Add Entry" to create one.</p>
        )}

        <div className="space-y-4">
          {entries.map(([key, entryValue], index) => (
            <div key={index} className="border border-gray-300 rounded-md p-3 bg-white">
              <div className="flex items-center justify-between mb-2">
                <input
                  type="text"
                  value={key}
                  onChange={e => {
                    const newKey = e.target.value;
                    const newMap = { ...mapValue };
                    delete newMap[key];
                    newMap[newKey] = entryValue;
                    onChange(fieldPath, newMap);
                  }}
                  placeholder="Entry name"
                  className="flex-1 rounded-md border border-gray-300 p-2 text-sm font-medium hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => {
                    const newMap = { ...mapValue };
                    delete newMap[key];
                    onChange(fieldPath, newMap);
                  }}
                  className="ml-2 text-red-600 hover:text-red-800"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>

              {isRecordValue ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {valueFields.map(vf => (
                    <div key={vf.name}>
                      <label className="text-xs text-gray-600 mb-1 block">{formatFieldName(vf.name)}</label>
                      <input
                        type={vf.type === "number" || vf.type === "integer" ? "number" : "text"}
                        value={entryValue?.[vf.name] ?? ""}
                        onChange={e => {
                          const newEntryValue = { ...entryValue, [vf.name]: e.target.value };
                          onChange(fieldPath, { ...mapValue, [key]: newEntryValue });
                        }}
                        placeholder={vf.name}
                        min={vf.min || vf.gt}
                        className="w-full rounded-md border border-gray-300 p-2 text-sm hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  value={typeof entryValue === "string" ? entryValue : JSON.stringify(entryValue)}
                  onChange={e => {
                    onChange(fieldPath, { ...mapValue, [key]: e.target.value });
                  }}
                  placeholder="Value"
                  className="w-full rounded-md border border-gray-300 p-2 text-sm hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
                />
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const newKey = `entry_${entries.length + 1}`;
            const newValue = isRecordValue ? {} : "";
            onChange(fieldPath, { ...mapValue, [newKey]: newValue });
          }}
          className="text-blue-600 text-sm font-bold mt-3 hover:underline"
        >
          + Add Entry
        </button>
      </div>
    );
  }

  // Handle record (nested object) fields
  if (field.type === "record" && field.fields) {
    const recordValue = value || {};
    return (
      <div className="border border-gray-200 rounded-md p-4 space-y-4">
        <label className="flex items-center gap-2 text-sm font-bold text-gray-900">
          {field.required && <span className="text-red-500">●</span>}
          {displayName}
          {field.description && (
            <Tooltip content={field.description}>
              <span className="text-gray-400 cursor-help">
                <TooltipIcon />
              </span>
            </Tooltip>
          )}
        </label>
        {field.fields.map(nestedField => (
          <DynamicField
            key={nestedField.name}
            field={nestedField}
            value={recordValue[nestedField.name]}
            onChange={(path, val) => {
              const newRecord = { ...recordValue, [nestedField.name]: val };
              onChange(fieldPath, newRecord);
            }}
            onArrayChange={(path, index, val) => {
              const nestedArr = [...(recordValue[nestedField.name] || [])];
              nestedArr[index] = val;
              const newRecord = { ...recordValue, [nestedField.name]: nestedArr };
              onChange(fieldPath, newRecord);
            }}
            onArrayAdd={path => {
              const nestedArr = [...(recordValue[nestedField.name] || []), ""];
              const newRecord = { ...recordValue, [nestedField.name]: nestedArr };
              onChange(fieldPath, newRecord);
            }}
            onArrayRemove={(path, index) => {
              const nestedArr = (recordValue[nestedField.name] || []).filter((_, i) => i !== index);
              const newRecord = { ...recordValue, [nestedField.name]: nestedArr };
              onChange(fieldPath, newRecord);
            }}
            prefix={fieldPath}
          />
        ))}
      </div>
    );
  }

  // Default: string input (with password toggle for secrets)
  return (
    <div>
      <label className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-2">
        {field.required && <span className="text-red-500">●</span>}
        {displayName}
        {field.description && (
          <Tooltip content={field.description}>
            <span className="text-gray-400 cursor-help">
              <TooltipIcon />
            </span>
          </Tooltip>
        )}
      </label>
      <div className="relative">
        <input
          type={isSecret && !showPassword ? "password" : "text"}
          name={fieldPath}
          value={value ?? ""}
          onChange={e => onChange(fieldPath, e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-md border border-gray-300 p-2.5 text-sm hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors pr-10"
        />
        {isSecret && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {showPassword ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default DynamicField;
