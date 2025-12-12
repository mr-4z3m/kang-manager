import { useEffect, useState } from 'react';
import client from '../../api/client';

const ActivityLogTable = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await client.get('/logs'); 
      setLogs(response.data.data?.logs || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch activity logs');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: 'user_id', label: 'User ID', render: (row) => <span className="font-mono text-xs">{row.user_id}</span> },
    { key: 'action', label: 'Action', render: (row) => <span className="font-medium text-kong-blue">{row.action}</span> },
    { key: 'resource', label: 'Resource', render: (row) => <span className="text-sm text-gray-600">{row.resource}</span> },
    { key: 'details', label: 'Details', render: (row) => <span className="font-mono text-xs text-gray-500 truncate max-w-xs block" title={JSON.stringify(row.details)}>{JSON.stringify(row.details)}</span> },
    { key: 'created_at', label: 'Time', render: (row) => new Date(row.created_at).toLocaleString() },
  ];

  if (loading) {
    return (
      <div className="w-full bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (error) return <div className="text-red-500 p-4">{error}</div>;

  return (
    <div>
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-kong-text mb-2">Activity Logs</h1>
            <p className="text-gray-600 max-w-3xl">
              View and audit all activities performed within the system.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                {columns.map((col, idx) => (
                  <th
                    key={idx}
                    scope="col"
                    className="px-6 py-3 text-left text-sm font-bold text-gray-900 tracking-wider"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white">
              {logs.length > 0 ? (
                logs.map((row, rowIdx) => (
                  <tr key={row.id || rowIdx} className="hover:bg-gray-50 transition-colors">
                    {columns.map((col, colIdx) => (
                      <td key={colIdx} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="p-0 border-none">
                    <div className="w-full bg-white p-12 text-center">
                      <div className="text-4xl mb-4">📭</div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No activity logs found</h3>
                      <p className="text-gray-500">Activity logs will appear here once actions are performed.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ActivityLogTable;
