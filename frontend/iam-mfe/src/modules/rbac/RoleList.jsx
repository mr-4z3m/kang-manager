import { useEffect, useState } from 'react';
import client from '../../api/client';

const RoleList = () => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const response = await client.get('/rbac/roles'); 
      setRoles(response.data.data?.roles || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch roles');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Name', render: (row) => <span className="font-medium text-kong-blue">{row.name}</span> },
    { key: 'description', label: 'Description', render: (row) => <span className="text-sm text-gray-600">{row.description}</span> },
    { key: 'permissions', label: 'Permissions', render: (row) => (
      <div className="flex gap-1 flex-wrap">
        {row.permissions?.map(p => (
          <span key={p} className="text-xs bg-gray-100 px-2 py-1 rounded border border-gray-200">{p}</span>
        )) || '-'}
      </div>
    )},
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
            <h1 className="text-3xl font-bold text-kong-text mb-2">Roles</h1>
            <p className="text-gray-600 max-w-3xl">
              Manage roles and their associated permissions within the system.
            </p>
          </div>
          <button 
            className="bg-kong-blue text-white px-4 py-2 rounded font-medium hover:bg-blue-700 transition-colors"
            onClick={() => console.log('Create Role')}
          >
            + New Role
          </button>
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
              {roles.length > 0 ? (
                roles.map((row, rowIdx) => (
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
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No roles found</h3>
                      <p className="text-gray-500">Create a new role to get started.</p>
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

export default RoleList;
