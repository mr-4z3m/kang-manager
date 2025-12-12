import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { menuItems } from '../constants/menuItems';
import { useConnector } from '../context/ConnectorContext';

const Sidebar = () => {
  const location = useLocation();
  const { connectors, activeConnector, setActiveConnector, addConnector, removeConnector } = useConnector();
  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    // Special case for Routes tab when adding a new route
    if (path === '/routes' && (location.pathname.includes('/routes/new') || location.pathname.startsWith('/routes'))) {
      return true;
    }
    // Ensure Gateway Services is NOT active when adding a route (unless we want it to be, but user asked for Routes tab to be active)
    if (path === '/services' && location.pathname.includes('/routes/new')) {
      return false;
    }
    return location.pathname.startsWith(path);
  };
  const [showConnectorMenu, setShowConnectorMenu] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newConnectorName, setNewConnectorName] = useState('');
  const [newConnectorUrl, setNewConnectorUrl] = useState('');
  const [newConnectorProxyUrl, setNewConnectorProxyUrl] = useState('');
  
  const connectorMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (connectorMenuRef.current && !connectorMenuRef.current.contains(event.target)) {
        setShowConnectorMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddConnector = async (e) => {
    e.preventDefault();
    if (newConnectorName && newConnectorUrl) {
      await addConnector({ name: newConnectorName, url: newConnectorUrl, proxy_url: newConnectorProxyUrl });
      setNewConnectorName('');
      setNewConnectorUrl('');
      setNewConnectorProxyUrl('');
      setShowAddModal(false);
      setShowConnectorMenu(false);
    }
  };

  const handleSwitchConnector = (connector) => {
    setActiveConnector(connector);
    setShowConnectorMenu(false);
    // Auto-refresh as requested
    window.location.reload(); 
  };

  if (!activeConnector) {
     // If no connector is active, we might want to show a placeholder or nothing
     // But App.jsx will likely block the view anyway.
     // Let's render a minimal sidebar or just the add button if we are in a state where Sidebar is visible but no connector.
     return (
        <div className="w-64 h-screen flex flex-col bg-[#000933] text-white">
            <div className="px-6 pt-6 pb-2">
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-white"></div>
                <span className="text-lg tracking-tight">Kang</span>
                </h1>
            </div>
            <div className="flex-1 flex items-center justify-center p-4">
                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md w-full"
                >
                  + Add Connector
                </button>
            </div>
             {/* Add Connector Modal (Duplicate code, should probably refactor but keeping inline for now) */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-6 w-96 text-gray-900 shadow-xl">
                    <h2 className="text-xl font-bold mb-4">Add Kong Connector</h2>
                    <form onSubmit={handleAddConnector}>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                        <input
                        type="text"
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g. Kong Dev"
                        value={newConnectorName}
                        onChange={(e) => setNewConnectorName(e.target.value)}
                        />
                    </div>
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Admin URL</label>
                        <input
                        type="url"
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="http://kong-cp:8001"
                        value={newConnectorUrl}
                        onChange={(e) => setNewConnectorUrl(e.target.value)}
                        />
                    </div>
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Proxy URL</label>
                        <input
                        type="url"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="https://api-dev.local.dev"
                        value={newConnectorProxyUrl}
                        onChange={(e) => setNewConnectorProxyUrl(e.target.value)}
                        />
                    </div>
                    <div className="flex justify-end gap-3">
                        <button
                        type="button"
                        onClick={() => setShowAddModal(false)}
                        className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md"
                        >
                        Cancel
                        </button>
                        <button
                        type="submit"
                        className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md"
                        >
                        Add Connector
                        </button>
                    </div>
                    </form>
                </div>
                </div>
            )}
        </div>
     );
  }

  return (
    <div className="w-64 h-screen flex flex-col bg-[#000933] text-white">
      <div className="px-6 pt-6 pb-2">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-white"></div>
          <span className="text-lg tracking-tight">Kang</span>
        </h1>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 sidebar-scrollbar">
        <ul className="space-y-1">
          {menuItems.map((item, index) => {
            if (item.group === 'Gateway Manager') {
              return (
                <li key={index} className="mb-8 px-4">
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 mt-4 pl-2">
                    {item.group}
                  </div>
                  <div className="bg-[#1C2041] rounded-lg py-2">
                    <div className="px-4 py-2 mb-2 flex items-center gap-3 border-b border-gray-700/50 pb-3 mx-2">
                      <div className="p-1.5 bg-[#00FABE] rounded-md text-[#000933]">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[#00FABE] text-sm font-bold leading-tight">API Gateway</span>
                        <span className="text-gray-400 text-xs">{activeConnector?.name || 'Loading...'}</span>
                      </div>
                    </div>
                    <ul className="space-y-2">
                      {item.items.map((subItem) => (
                        <li key={subItem.path}>
                          <Link
                            to={subItem.path}
                            className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-l-2 ${
                              isActive(subItem.path)
                                ? 'text-[#00FABE] border-[#00FABE] bg-[#2C3051]'
                                : 'text-gray-400 hover:text-white border-transparent'
                            }`}
                          >
                            {/* {subItem.icon}  -- Icon is not shown in the list inside the card in the image provided, but user might want it. The image shows text only for list items. Let's keep text only for now to match image closely. */}
                            {subItem.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            }
            
            if (item.group === 'Management') {
               return (
                <li key={index} className="mb-4 px-4">
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 mt-4 pl-2">
                    {item.group}
                  </div>
                  <ul className="space-y-2">
                    {item.items.map((subItem) => (
                      <li key={subItem.path}>
                        <Link
                          to={subItem.path}
                          className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors rounded-lg ${
                            isActive(subItem.path)
                              ? 'bg-[#1C2041] text-[#00FABE]'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          {subItem.icon}
                          {subItem.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            }

            // Top level items (Welcome)
            return (
              <li key={item.path} className="mb-2 px-4">
                <Link
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors rounded-lg ${
                    isActive(item.path)
                      ? 'bg-[#1C2041] text-[#00FABE]'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {item.icon}
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      {/* Connector Menu at Bottom */}
      <div className="p-4">
        <div className="relative" ref={connectorMenuRef}>
          <button 
            onClick={() => setShowConnectorMenu(!showConnectorMenu)}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-[#1C2041] transition-colors focus:outline-none border border-gray-700"
          >
            <div className="h-6 w-6 rounded bg-indigo-500 text-white flex items-center justify-center font-bold text-xs">
              {activeConnector.name.charAt(0)}
            </div>
            <div className="flex-1 text-left overflow-hidden">
              <p className="text-sm font-medium text-gray-200 truncate">{activeConnector.name}</p>
              <p className="text-xs text-gray-400 truncate">{activeConnector.url}</p>
            </div>
            <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
            </svg>
          </button>

          {showConnectorMenu && (
            <div className="absolute bottom-full left-0 w-full mb-2 bg-white rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5 z-20 max-h-60 overflow-y-auto">
              <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Switch Connector
              </div>
              {connectors.map((connector, index) => (
                <button
                  key={index}
                  onClick={() => handleSwitchConnector(connector)}
                  className={`block w-full text-left px-4 py-2 text-sm ${
                    activeConnector.id === connector.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="font-medium">{connector.name}</div>
                  <div className="text-xs text-gray-500 truncate">{connector.url}</div>
                </button>
              ))}
              <div className="border-t border-gray-100 mt-1 pt-1">
                <button
                  onClick={() => setShowAddModal(true)}
                  className="block w-full text-left px-4 py-2 text-sm text-indigo-600 hover:bg-indigo-50 font-medium"
                >
                  + Add New Connector
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Connector Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 text-gray-900 shadow-xl">
            <h2 className="text-xl font-bold mb-4">Add Kong Connector</h2>
            <form onSubmit={handleAddConnector}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g. Kong Dev"
                  value={newConnectorName}
                  onChange={(e) => setNewConnectorName(e.target.value)}
                />
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">Admin URL</label>
                <input
                  type="url"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="http://kong-cp:8001"
                  value={newConnectorUrl}
                  onChange={(e) => setNewConnectorUrl(e.target.value)}
                />
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">Proxy URL</label>
                <input
                  type="url"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="https://api-dev.local.dev"
                  value={newConnectorProxyUrl}
                  onChange={(e) => setNewConnectorProxyUrl(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md"
                >
                  Add Connector
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
