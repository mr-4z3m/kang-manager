const ResponseRateLimitingDetails = ({ config }) => {
  return (
    <div className="grid grid-cols-1 gap-y-6">
      {Object.entries(config || {}).map(([key, value]) => {
        if (key === "limits" && value && typeof value === "object") {
          return (
            <div key={key} className="flex flex-col py-2 border-b border-gray-50">
              <div className="text-sm font-bold text-gray-700 capitalize mb-2">Limits</div>
              <div className="bg-gray-50 rounded p-4 space-y-4">
                {Object.entries(value).map(([limitName, limitValues]) => (
                  <div key={limitName} className="border border-gray-200 bg-white rounded p-3">
                    <div className="font-bold text-sm text-blue-600 mb-2">{limitName}</div>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.entries(limitValues).map(([unit, limit]) => (
                        <div key={unit} className="flex items-center text-xs">
                          <span className="text-gray-500 font-medium capitalize w-16">{unit}:</span>
                          <span className="text-gray-900 bg-gray-100 px-2 py-0.5 rounded">{limit}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {Object.keys(value).length === 0 && <span className="text-gray-400 text-sm">No limits configured</span>}
              </div>
            </div>
          );
        }

        // Skip rendering nested redis object if it exists (though flat structure is expected based on user input, but newer designs might nest it)
        // User provided example shows flat structure for Redis fields in `config`.

        return (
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
              ) : value === null ? (
                <span className="text-gray-400">-</span>
              ) : (
                String(value)
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ResponseRateLimitingDetails;
