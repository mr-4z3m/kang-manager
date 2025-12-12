import { useEffect, useState } from 'react';
import client from '../../api/client';

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Assignment State
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [assignMessage, setAssignMessage] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, rolesRes] = await Promise.all([
        client.get('/auth/users'),
        client.get('/rbac/roles')
      ]);
      setUsers(usersRes.data.data || []);
      setRoles(rolesRes.data.data?.roles || []);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignClick = (user) => {
    setSelectedUser(user);
    setSelectedRoles([]); // Ideally fetch existing roles for user here
    setAssignMessage('');
  };

  const handleRoleToggle = (roleId) => {
    setSelectedRoles(prev => 
      prev.includes(roleId) 
        ? prev.filter(id => id !== roleId)
        : [...prev, roleId]
    );
  };

  const submitAssignment = async () => {
    if (!selectedUser) return;
    try {
      await client.post(`/rbac/users/${selectedUser.id}/roles`, {
        role_ids: selectedRoles
      });
      setAssignMessage('Roles assigned successfully!');
      setTimeout(() => {
        setSelectedUser(null);
        setAssignMessage('');
      }, 2000);
    } catch (err) {
      setAssignMessage('Failed to assign roles: ' + (err.response?.data?.message || err.message));
    }
  };

  const columns = [
    { key: 'username', label: 'Username', render: (row) => <span className="font-medium text-kong-blue">{row.username}</span> },
    { key: 'email', label: 'Email', render: (row) => <span className="text-sm text-gray-600">{row.email}</span> },
    { key: 'created_at', label: 'Created At', render: (row) => new Date(row.created_at).toLocaleDateString() },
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
            <h1 className="text-3xl font-bold text-kong-text mb-2">Users</h1>
            <p className="text-gray-600 max-w-3xl">
              Manage users and assign roles.
            </p>
          </div>
        </div>
      </div>

      {selectedUser && (
        <div className="mb-6 p-6 border border-blue-200 rounded-lg bg-blue-50">
          <h3 className="text-lg font-semibold text-blue-900 mb-4">Assign Roles to {selectedUser.username}</h3>
          <div className="flex gap-4 flex-wrap mb-4">
            {roles.map(role => (
              <label key={role.id} className="flex items-center cursor-pointer bg-white px-3 py-2 rounded border border-blue-100 hover:border-blue-300 transition-colors">
                <input 
                  type="checkbox" 
                  checked={selectedRoles.includes(role.id)}
                  onChange={() => handleRoleToggle(role.id)}
                  className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-sm text-gray-700">{role.name}</span>
              </label>
            ))}
          </div>
          <div className="flex gap-2 items-center">
            <button 
              onClick={submitAssignment} 
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium transition-colors"
            >
              Save Assignments
            </button>
            <button 
              onClick={() => setSelectedUser(null)} 
              className="px-4 py-2 bg-gray-400 text-white rounded hover:bg-gray-500 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            {assignMessage && <span className="ml-4 text-sm font-medium text-blue-800">{assignMessage}</span>}
          </div>
        </div>
      )}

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
                <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {users.length > 0 ? (
                users.map((row, rowIdx) => (
                  <tr key={row.id || rowIdx} className="hover:bg-gray-50 transition-colors">
                    {columns.map((col, colIdx) => (
                      <td key={colIdx} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button 
                        onClick={() => handleAssignClick(row)}
                        className="text-blue-600 hover:text-blue-900 mr-4 font-medium"
                      >
                        Assign Role
                      </button>
                      <button className="text-red-600 hover:text-red-900 font-medium">Delete</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length + 1} className="p-0 border-none">
                    <div className="w-full bg-white p-12 text-center">
                      <div className="text-4xl mb-4">📭</div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
                      <p className="text-gray-500">Users will appear here once registered.</p>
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

export default UserList;
