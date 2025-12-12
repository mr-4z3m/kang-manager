import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import client from '../../api/client';
import Button from '../../components/Button';
import Checkbox from '../../components/Checkbox';
import DeleteConfirmationModal from '../../components/DeleteConfirmationModal';
import EntityTable from '../../components/EntityTable';
import Toast from '../../components/Toast';
import Tooltip from '../../components/Tooltip';
import { useConnector } from '../../context/ConnectorContext';

const ServiceDetails = () => {
  const { activeConnector } = useConnector();
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [service, setService] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('configuration');
  const [showActions, setShowActions] = useState(false);
  const [showFormatDropdown, setShowFormatDropdown] = useState(false);
  const [configFormat, setConfigFormat] = useState('structured'); // 'structured' or 'json'
  const [toastMessage, setToastMessage] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredRoutes, setFilteredRoutes] = useState([]);
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const [columnSearchTerm, setColumnSearchTerm] = useState('');
  const [visibleColumns, setVisibleColumns] = useState({
    protocols: true,
    hosts: true,
    methods: true,
    paths: true,
    expression: false,
    tags: false,
    updated_at: true
  });

  // Route Actions State
  const [activeActionMenu, setActiveActionMenu] = useState(null);
  const [actionMenuPosition, setActionMenuPosition] = useState({ top: 0, left: 0 });
  const actionMenuRef = useRef(null);
  const [routeToDelete, setRouteToDelete] = useState(null);
  const [showRouteDeleteModal, setShowRouteDeleteModal] = useState(false);

  useEffect(() => {
    if (location.state?.toastMessage) {
      setToastMessage(location.state.toastMessage);
      // Clear state so it doesn't show again on refresh
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  useEffect(() => {
    fetchServiceAndRoutes();
  }, [serviceId]);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredRoutes(routes);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = routes.filter(route => {
        // Always search name and id
        if ((route.name && route.name.toLowerCase().includes(lowerTerm)) ||
            (route.id && route.id.toLowerCase().includes(lowerTerm))) {
          return true;
        }

        // Search other visible columns
        return Object.keys(visibleColumns).some(key => {
          if (!visibleColumns[key]) return false;
          
          let value = route[key];
          
          if (key === 'updated_at') {
            if (!value) return false;
            value = new Date(value * 1000).toLocaleString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: 'numeric',
              hour12: true
            });
          } else if (Array.isArray(value)) {
            return value.some(item => String(item).toLowerCase().includes(lowerTerm));
          }
          
          if (value == null) return false;
          return String(value).toLowerCase().includes(lowerTerm);
        });
      });
      setFilteredRoutes(filtered);
    }
  }, [searchTerm, routes, visibleColumns]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showActions && !event.target.closest('.actions-dropdown')) {
        setShowActions(false);
      }
      if (showFormatDropdown && !event.target.closest('.format-dropdown')) {
        setShowFormatDropdown(false);
      }
      if (showColumnSelector && !event.target.closest('.column-selector')) {
        setShowColumnSelector(false);
      }
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target)) {
        setActiveActionMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showActions, showFormatDropdown, showColumnSelector]);

  const removeNulls = (obj) => {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }
    
    if (Array.isArray(obj)) {
      return obj.map(removeNulls);
    }
    
    return Object.entries(obj)
      .filter(([_, v]) => v !== null)
      .reduce((acc, [k, v]) => ({ ...acc, [k]: removeNulls(v) }), {});
  };

  const fetchServiceAndRoutes = async () => {
    try {
      const [serviceRes, routesRes] = await Promise.all([
        client.get(`/kong/services/${serviceId}`),
        client.get(`/kong/services/${serviceId}/routes`)
      ]);
      
      // Handle potential data wrapping from adapter/kong
      const serviceData = serviceRes.data?.data || serviceRes.data;
      setService(serviceData);

      const routesData = routesRes.data?.data?.data || routesRes.data?.data || [];
      setRoutes(routesData);
      setFilteredRoutes(routesData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEnabled = async () => {
    try {
      const updatedService = { ...service, enabled: service.enabled === false };
      await client.patch(`/kong/services/${serviceId}`, { enabled: updatedService.enabled });
      setService(updatedService);
    } catch (err) {
      console.error('Failed to toggle service status', err);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await client.delete(`/kong/services/${serviceId}`);
      setShowDeleteModal(false);
      navigate('/services', { state: { toastMessage: 'Service deleted successfully!' } });
    } catch (err) {
      console.error('Failed to delete service', err);
      // Optional: Show error toast here
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setToastMessage('Copied to clipboard!');
  };

  // Route Action Handlers
  const handleCopyID = (id) => {
    navigator.clipboard.writeText(id);
    setToastMessage('Route ID copied to clipboard');
    setActiveActionMenu(null);
  };

  const handleCopyJSON = (route) => {
    navigator.clipboard.writeText(JSON.stringify(route, null, 2));
    setToastMessage('Route JSON copied to clipboard');
    setActiveActionMenu(null);
  };

  const handleRouteDeleteClick = (route) => {
    setRouteToDelete(route);
    setShowRouteDeleteModal(true);
    setActiveActionMenu(null);
  };

  const handleConfirmRouteDelete = async () => {
    if (!routeToDelete) return;
    
    try {
      await client.delete(`/kong/routes/${routeToDelete.id}`);
      setRoutes(routes.filter(r => r.id !== routeToDelete.id));
      setFilteredRoutes(filteredRoutes.filter(r => r.id !== routeToDelete.id));
      setToastMessage(`Route "${routeToDelete.name || routeToDelete.id}" deleted successfully`);
    } catch (err) {
      console.error('Failed to delete route', err);
      setToastMessage('Failed to delete route');
    } finally {
      setShowRouteDeleteModal(false);
      setRouteToDelete(null);
    }
  };

  const handleActionMenuClick = (e, route) => {
    e.stopPropagation();
    if (activeActionMenu === route.id) {
      setActiveActionMenu(null);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      setActionMenuPosition({
        top: rect.bottom + window.scrollY,
        left: rect.right + window.scrollX - 192 // 192px is w-48 (12rem)
      });
      setActiveActionMenu(route.id);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!service) return <div className="p-8">Service not found</div>;

  const tabs = [
    { id: 'configuration', label: 'Configuration' },
    { id: 'routes', label: 'Routes' },
    { id: 'plugins', label: 'Plugins' },
    // Analytics removed as per request
  ];

  const formatDate = (timestamp) => {
    if (!timestamp) return '-';
    return new Date(timestamp * 1000).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    });
  };

  return (
    <div className="w-full relative p-8">
      {toastMessage && (
        <Toast 
          message={toastMessage} 
          onClose={() => setToastMessage(null)} 
        />
      )}

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        entityName={service.name || service.id}
        isLoading={isDeleting}
      />

      <DeleteConfirmationModal
        isOpen={showRouteDeleteModal}
        onClose={() => setShowRouteDeleteModal(false)}
        onConfirm={handleConfirmRouteDelete}
        entityName={routeToDelete?.name || routeToDelete?.id}
        entityType="Route"
      />

      {/* Breadcrumbs */}
      <div className="flex items-center text-sm text-gray-500 mb-4">
        <span className="flex items-center gap-2">
          <svg className="w-4 h-4 text-cyan-600" viewBox="0 0 24 24" fill="currentColor">
            <path d="M2 5a2 2 0 012-2h6a2 2 0 012 2v14a2 2 0 01-2 2H4a2 2 0 01-2-2V5z" />
            <path d="M14 5a2 2 0 012-2h6a2 2 0 012 2v14a2 2 0 01-2 2h-6a2 2 0 01-2-2V5z" fillOpacity="0.5" />
          </svg>
          Gateway Manager
        </span>
        <span className="mx-2">/</span>
        <span className="flex items-center gap-2">
           <svg className="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
           </svg>
           {activeConnector?.name}
        </span>
        <span className="mx-2">/</span>
        <Link to="/services" className="text-[#000933] hover:text-blue-600 font-medium">
          Gateway Services
        </Link>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(-1)}
            className="text-gray-500 hover:text-blue-600 transition-colors"
            title="Go back"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-semibold text-gray-900">{service.name || service.id}</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-gray-900">Enabled</span>
            <button 
              onClick={handleToggleEnabled}
              className={`relative inline-flex h-6 w-12 items-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${service.enabled !== false ? 'bg-blue-600' : 'bg-gray-200'}`}
            >
              <span className={`${service.enabled !== false ? 'opacity-100' : 'opacity-100'} absolute left-2 text-[10px] font-bold text-white transition-opacity`}>|</span>
              <span className={`${service.enabled !== false ? 'opacity-0' : 'opacity-100'} absolute right-2 text-[10px] font-bold text-gray-500 transition-opacity`}>O</span>
              <span className={`inline-block h-4 w-4 transform rounded bg-white transition-transform ${service.enabled !== false ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>
          
          {/* Actions Dropdown */}
          <div className="relative actions-dropdown">
            <Button variant="primary" className="text-sm font-bold" onClick={() => setShowActions(!showActions)}>
              Actions <span className={`ml-2 inline-block transition-transform duration-200 ${showActions ? 'rotate-180' : ''}`}>▼</span>
            </Button>
            
            {showActions && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border border-gray-200 py-1">
                <button
                  onClick={() => navigate(`/services/${serviceId}/edit`)}
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Edit
                </button>
                <div className="border-t border-gray-100 my-1"></div>
                <button
                  onClick={() => {
                    setShowActions(false);
                    setShowDeleteModal(true);
                  }}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-base font-semibold text-gray-900">About this Gateway Service</h3>
          <span className="text-xs text-gray-500">
            Created: {formatDate(service.created_at)}
            {service.updated_at && service.updated_at !== service.created_at && (
              <> -&gt; Modified: {formatDate(service.updated_at)}</>
            )}
          </span>
        </div>
        
        <div className="flex flex-wrap gap-y-4 gap-x-8 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-gray-500">Proxy URL:</span>
            <div className="flex items-center bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
              <span className="font-bold text-purple-700 text-sm">
                {activeConnector?.proxy_url || 'N/A'}
              </span>
              <button 
                onClick={() => handleCopy(activeConnector?.proxy_url || '')}
                className="ml-1 text-purple-400 hover:text-purple-600"
                title="Copy Proxy URL"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-gray-500">ID</span>
            <div className="flex items-center bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
              <span className="font-mono text-purple-700 text-sm truncate max-w-[150px]">{service.id}</span>
              <button 
                onClick={() => handleCopy(service.id)}
                className="ml-1 text-purple-400 hover:text-purple-600"
                title="Copy ID"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-gray-500">Upstream URL:</span>
            <div className="flex items-center bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
              <span className="font-bold text-purple-700 text-sm">
                {service.protocol}://{service.host}{service.path !== '/' ? service.path : ''}
              </span>
              <button 
                onClick={() => handleCopy(`${service.protocol}://${service.host}${service.path !== '/' ? service.path : ''}`)}
                className="ml-1 text-purple-400 hover:text-purple-600"
                title="Copy Upstream URL"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
              </button>
            </div>
          </div>

{service.tags && service.tags.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-gray-500">Tags:</span>
              <div className="flex gap-1">
                {service.tags.map(tag => (
                  <span key={tag} className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-sm font-medium">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Route Banner */}
      {routes.length === 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-8 flex justify-between items-center">
          <p className="text-[#0044F4] text-sm">Add a route to this Gateway Service to start receiving traffic</p>
          <Button variant="secondary" className="bg-white !text-[#0044F4] !border-[#0044F4] font-bold hover:bg-blue-50 border-2 rounded-lg" onClick={() => navigate(`/services/${serviceId}/routes/new`)}>Add a Route</Button>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                whitespace-nowrap py-4 px-1 border-b-2 font-bold text-sm
                ${activeTab === tab.id
                  ? 'border-blue-500 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
              `}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'configuration' && (
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex justify-end">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-900">Format:</span>
                <div className="relative format-dropdown">
                  <button 
                    type="button"
                    onClick={() => setShowFormatDropdown(!showFormatDropdown)}
                    className="flex items-center justify-between w-40 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <span>{configFormat === 'structured' ? 'Structured' : 'JSON'}</span>
                    <svg className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${showFormatDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {showFormatDropdown && (
                    <div className="absolute right-0 mt-1 w-40 bg-white rounded-md shadow-lg border border-gray-200 z-10 overflow-hidden">
                      <button
                        onClick={() => {
                          setConfigFormat('structured');
                          setShowFormatDropdown(false);
                        }}
                        className={`block w-full text-left px-4 py-2 text-sm ${configFormat === 'structured' ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
                      >
                        Structured
                      </button>
                      <button
                        onClick={() => {
                          setConfigFormat('json');
                          setShowFormatDropdown(false);
                        }}
                        className={`block w-full text-left px-4 py-2 text-sm ${configFormat === 'json' ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
                      >
                        JSON
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {configFormat === 'structured' ? (
              <div className="p-6">
                <div className="space-y-6">
                  {/* Basic Fields */}
                  <div className="grid grid-cols-1 gap-y-6">
                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">ID</div>
                      <div className="flex-1 font-mono text-sm text-gray-900 flex items-center gap-2">
                        {service.id}
                        <button 
                          onClick={() => handleCopy(service.id)}
                          className="text-gray-400 hover:text-gray-600"
                          title="Copy ID"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Name <Tooltip content="The Service name."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                      </div>
                      <div className="flex-1 text-sm text-gray-900">{service.name}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Enabled <Tooltip content="Whether the Service is enabled."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                      </div>
                      <div className="flex-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium ${service.enabled !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {service.enabled !== false ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">Last Updated</div>
                      <div className="flex-1 text-sm text-gray-900">{formatDate(service.updated_at)}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">Created</div>
                      <div className="flex-1 text-sm text-gray-900">{formatDate(service.created_at)}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Host <Tooltip content="The host of the upstream service."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                      </div>
                      <div className="flex-1 text-sm text-gray-900">{service.host}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Path <Tooltip content="The path to be used in requests to the upstream service."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                      </div>
                      <div className="flex-1 text-sm text-gray-900">{service.path}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Port <Tooltip content="The upstream service port."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                      </div>
                      <div className="flex-1 text-sm text-gray-900">{service.port}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Protocol <Tooltip content="The protocol used to communicate with the upstream service."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                      </div>
                      <div className="flex-1 text-sm text-gray-900">{service.protocol}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Tags <Tooltip content="Tags associated with the service."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                      </div>
                      <div className="flex-1 flex gap-2">
                        {service.tags?.map(tag => (
                          <span key={tag} className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-sm font-bold border border-blue-100">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Advanced Section */}
                  <div className="pt-6">
                    <h4 className="text-base font-bold text-gray-900 mb-6">Advanced</h4>
                    <div className="grid grid-cols-1 gap-y-6">
                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Retries <Tooltip content="The number of retries to execute upon failure to proxy."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                        </div>
                        <div className="flex-1 text-sm text-gray-900">{service.retries}</div>
                      </div>

                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Connect Timeout <Tooltip content="The timeout in milliseconds for establishing a connection to the upstream service."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                        </div>
                        <div className="flex-1 text-sm text-gray-900">{service.connect_timeout}</div>
                      </div>

                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Write Timeout <Tooltip content="The timeout in milliseconds between two successive write operations for transmitting a request to the upstream service."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                        </div>
                        <div className="flex-1 text-sm text-gray-900">{service.write_timeout}</div>
                      </div>

                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Read Timeout <Tooltip content="The timeout in milliseconds between two successive read operations for transmitting a request to the upstream service."><span className="text-gray-400 cursor-help"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg></span></Tooltip>
                        </div>
                        <div className="flex-1 text-sm text-gray-900">{service.read_timeout}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-0 bg-[#000933] rounded-lg overflow-hidden border border-[#000933]">
                <div className="flex items-center justify-between px-6 py-4 bg-[#000933] group/header">
                  <div className="flex items-center gap-3">
                    <span className="text-[#0044F4] text-xs font-bold px-3 py-1 bg-white rounded">GET</span>
                    <span className="text-gray-300 text-sm font-mono">...es/services/{service.id}</span>
                  </div>
                  <button
                    onClick={() => handleCopy(`${client.defaults.baseURL}/kong/services/${service.id}`)}
                    className="text-gray-400 hover:text-white transition-opacity opacity-0 group-hover/header:opacity-100"
                    title="Copy URL"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
                <div className="relative group/code px-6 pb-4">
                  <button
                    onClick={() => handleCopy(JSON.stringify(removeNulls(service), null, 2))}
                    className="absolute top-0 right-4 text-gray-400 hover:text-white transition-opacity opacity-0 group-hover/code:opacity-100 z-10"
                    title="Copy JSON"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                  <pre className="text-sm font-mono text-gray-300 overflow-x-auto">
                    {JSON.stringify(removeNulls(service), null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'routes' && (
          <div>
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="p-4 flex justify-between items-center border-b border-gray-200 gap-4">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-4 w-4 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-md leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="Filter by name, host, path..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button onClick={() => navigate(`/services/${serviceId}/routes/new`)} className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded flex items-center gap-2">
                    <span className="text-lg leading-none">+</span> New route
                  </Button>
                  
                  <div className="relative column-selector">
                    <button 
                      onClick={() => setShowColumnSelector(!showColumnSelector)}
                      className={`p-2 rounded transition-colors ${showColumnSelector ? 'bg-blue-50 text-blue-600' : 'text-blue-600 hover:bg-blue-50'}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-10.875 0h15.75c.621 0 1.125-.504 1.125-1.125V5.625c0-.621-.504-1.125-1.125-1.125H4.125C3.504 4.5 3 5.004 3 5.625v12.75c0 .621.504 1.125 1.125 1.125z" />
                      </svg>
                    </button>

                    {showColumnSelector && (
                      <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg z-20 border border-gray-200 py-2">
                        <div className="px-4 py-2 border-b border-gray-100">
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                              <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                              </svg>
                            </div>
                            <input
                              type="text"
                              className="w-full pl-8 pr-2 py-1 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-500"
                              placeholder="Search columns"
                              value={columnSearchTerm}
                              onChange={(e) => setColumnSearchTerm(e.target.value)}
                            />
                          </div>
                        </div>
                        
                        <div className="max-h-60 overflow-y-auto py-1">
                          {Object.keys(visibleColumns)
                            .filter(key => key.toLowerCase().includes(columnSearchTerm.toLowerCase()))
                            .map(key => (
                              <div key={key} className="px-4 py-2 hover:bg-gray-50">
                                <Checkbox
                                  checked={visibleColumns[key]}
                                  onChange={() => setVisibleColumns(prev => ({ ...prev, [key]: !prev[key] }))}
                                  label={<span className="capitalize">{key.replace('_', ' ')}</span>}
                                />
                              </div>
                            ))
                          }
                        </div>

                        <div className="px-4 py-2 border-t border-gray-100 text-right">
                          <button 
                            onClick={() => setShowColumnSelector(false)}
                            className="text-sm font-bold text-blue-600 hover:text-blue-800"
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <EntityTable
                data={filteredRoutes}
                loading={loading}
                emptyMessage="No routes found"
                emptyState={{
                  title: "Configure your first route",
                  description: "Routes direct incoming API requests to the appropriate gateway service based on paths, methods, and headers, ensuring efficient traffic flow.",
                  actionLabel: "New route",
                  onAction: () => navigate(`/services/${serviceId}/routes/new`),
                  icon: (
                    <div className="w-12 h-12 bg-cyan-50 rounded-lg flex items-center justify-center">
                      <span className="text-cyan-500 text-xl">→</span>
                    </div>
                  )
                }}
                columns={[
                  { 
                    key: 'name', 
                    label: 'Name', 
                    render: (row) => (
                      <button 
                        onClick={() => navigate(`/routes/${row.id}`)}
                        className="font-bold text-gray-900 hover:text-blue-600 text-left"
                      >
                        {row.name || row.id}
                      </button>
                    )
                  },
                  visibleColumns.protocols && { 
                    key: 'protocols', 
                    label: 'Protocols', 
                    render: (row) => (
                      <div className="flex gap-1">
                        {row.protocols?.map(p => (
                          <span key={p} className="text-xs font-medium bg-gray-200 text-gray-700 px-2 py-1 rounded-sm">{p}</span>
                        ))}
                      </div>
                    )
                  },
                  visibleColumns.hosts && { 
                    key: 'hosts', 
                    label: 'Hosts', 
                    render: (row) => row.hosts?.join(', ') || '-' 
                  },
                  visibleColumns.methods && { 
                    key: 'methods', 
                    label: 'Methods', 
                    render: (row) => (
                      <div className="flex gap-1 flex-wrap">
                        {row.methods?.map(m => {
                          let colorClass = 'bg-gray-100 text-gray-700';
                          if (m === 'GET') colorClass = 'bg-blue-50 text-blue-700';
                          else if (m === 'POST') colorClass = 'bg-green-50 text-green-700';
                          else if (m === 'PUT') colorClass = 'bg-yellow-50 text-yellow-700';
                          else if (m === 'DELETE') colorClass = 'bg-red-50 text-red-700';
                          else if (m === 'PATCH') colorClass = 'bg-cyan-50 text-cyan-700';
                          else if (m === 'OPTIONS') colorClass = 'bg-purple-50 text-purple-700';
                          
                          return (
                            <span key={m} className={`uppercase text-xs font-bold px-2 py-1 rounded-sm ${colorClass}`}>
                              {m}
                            </span>
                          );
                        }) || '-'}
                      </div>
                    )
                  },
                  visibleColumns.paths && { 
                    key: 'paths', 
                    label: 'Paths', 
                    render: (row) => (
                      <div className="flex gap-1 flex-wrap">
                        {row.paths?.map(p => (
                          <span key={p} className="bg-gray-200 text-gray-700 px-2 py-1 rounded-sm text-xs font-mono">
                            {p}
                          </span>
                        )) || '-'}
                      </div>
                    )
                  },
                  visibleColumns.expression && { 
                    key: 'expression', 
                    label: 'Expression', 
                    render: () => '-' 
                  },
                  visibleColumns.tags && { 
                    key: 'tags', 
                    label: 'Tags', 
                    render: (row) => row.tags?.join(', ') || '-' 
                  },
                  visibleColumns.updated_at && { 
                    key: 'updated_at', 
                    label: 'Last Modified', 
                    render: (row) => (
                      <span className="text-gray-900">
                        {new Date(row.updated_at * 1000).toLocaleString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: 'numeric',
                          hour12: true
                        })}
                      </span>
                    )
                  }
                ].filter(Boolean)}
                actions={(row) => (
                  <button 
                    onClick={(e) => handleActionMenuClick(e, row)}
                    className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </button>
                )}
              />
            </div>
          </div>
        )}

        {activeTab === 'plugins' && (
          <div className="text-center py-16 bg-white rounded-lg border border-gray-200">
            <div className="mx-auto w-12 h-12 bg-cyan-50 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Configure your first plugin</h3>
            <p className="text-gray-500 max-w-md mx-auto mb-6 text-sm">
              Plugins extend gateways functionalities, offering features like authentication, rate limiting, and request transformations to enhance security and performance.
            </p>
            <div className="flex justify-center gap-3">
              <Button>+ New plugin</Button>
            </div>
          </div>
        )}
      </div>

      {activeActionMenu && createPortal(
        <div 
          ref={actionMenuRef}
          className="fixed bg-white rounded-md shadow-lg z-[9999] border border-gray-200 py-1"
          style={{ 
            top: `${actionMenuPosition.top}px`, 
            left: `${actionMenuPosition.left}px`,
            width: '12rem'
          }}
        >
          <button
            onClick={() => handleCopyID(activeActionMenu)}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
          >
            Copy ID
          </button>
          <button
            onClick={() => {
              const route = routes.find(r => r.id === activeActionMenu);
              if (route) handleCopyJSON(route);
            }}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
          >
            Copy JSON
          </button>
          <div className="border-t border-gray-100 my-1"></div>
          <button
            onClick={() => navigate(`/routes/${activeActionMenu}`)}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
          >
            View Details
          </button>
          <button
            onClick={() => navigate(`/services/${serviceId}/routes/${activeActionMenu}/edit`)}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
          >
            Edit
          </button>
          <div className="border-t border-gray-100 my-1"></div>
          <button
            onClick={() => {
              const route = routes.find(r => r.id === activeActionMenu);
              if (route) handleRouteDeleteClick(route);
            }}
            className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>,
        document.body
      )}
    </div>
  );
};

export default ServiceDetails;
