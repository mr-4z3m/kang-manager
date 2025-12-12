
const RequestTransformerDetails = ({ config }) => {
  const renderSection = (title, data) => {
    if (!data) return null;
    return (
      <div className="mb-6">
        <h5 className="text-sm font-bold text-gray-900 mb-4">{title}</h5>
        <div className="space-y-4">
          {renderField('Body', data.body)}
          {renderField('Headers', data.headers)}
          {renderField('Querystring', data.querystring)}
        </div>
      </div>
    );
  };

  const renderField = (label, value) => (
    <div className="flex items-center py-3 bg-gray-50 rounded px-4">
      <div className="w-1/4 text-sm font-bold text-gray-700">{label}</div>
      <div className="flex-1 text-sm text-gray-900">
        {Array.isArray(value) && value.length > 0 ? (
          <div className="flex gap-2 flex-wrap">
            {value.map((item, index) => (
              <span key={index} className="bg-white border border-gray-200 px-2 py-1 rounded text-xs font-mono">
                {item}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-gray-400">[]</span>
        )}
      </div>
    </div>
  );

  const renderSimpleField = (label, value) => (
    <div className="flex items-center py-3 bg-white border-b border-gray-100">
      <div className="w-1/4 text-sm font-bold text-gray-700">{label}</div>
      <div className="flex-1 text-sm text-gray-900">
        {value ? value : <span className="text-gray-400">-</span>}
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {renderSection('Add', config.add)}
      {renderSection('Append', config.append)}
      {renderSection('Remove', config.remove)}
      {renderSection('Rename', config.rename)}
      {renderSection('Replace', config.replace)}

      <div className="pt-4 border-t border-gray-100">
        {renderSimpleField('Uri', config.replace?.uri)}
        {renderSimpleField('Http Method', config.http_method)}
      </div>
    </div>
  );
};

export default RequestTransformerDetails;
