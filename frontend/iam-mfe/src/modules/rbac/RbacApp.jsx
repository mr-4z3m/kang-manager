import { useEffect, useState } from 'react';
import RoleList from './RoleList';
import UserList from './UserList';

const RbacApp = () => {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login'; // Redirect to login if no token
      return;
    }

    try {
      // Decode JWT payload (base64)
      const payload = JSON.parse(atob(token.split('.')[1]));
      
      // Check for 'admin' role
      // Assuming payload has a 'role' field or 'roles' array
      const role = payload.role || payload.roles?.[0]; // Adjust based on actual token structure
      
      if (role === 'admin') {
        setAuthorized(true);
      } else {
        setAuthorized(false);
      }
    } catch (e) {
      console.error('Invalid token', e);
      setAuthorized(false);
    } finally {
      setChecking(false);
    }
  };

  if (checking) {
    return <div className="p-8 text-center text-gray-500">Checking authorization...</div>;
  }

  if (!authorized) {
    return (
      <div className="p-12 text-center">
        <div className="text-4xl mb-4">🚫</div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-600">You do not have permission to view this page.</p>
        <p className="text-sm text-gray-500 mt-2">Required role: admin</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <UserList />
      <hr className="my-8 border-gray-200" />
      <RoleList />
    </div>
  );
};

export default RbacApp;
