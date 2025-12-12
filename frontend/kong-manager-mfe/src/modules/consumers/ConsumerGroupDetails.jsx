import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import client from '../../api/client';
import AdvancedTable from '../../components/AdvancedTable';
import Button from '../../components/Button';
import DeleteConfirmationModal from '../../components/DeleteConfirmationModal';
import InfoSidebar from '../../components/InfoSidebar';
import Toast from '../../components/Toast';
import Tooltip from '../../components/Tooltip';

const ConsumerGroupDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('configuration');
  const [showActions, setShowActions] = useState(false);
  const [showFormatDropdown, setShowFormatDropdown] = useState(false);
  const [configFormat, setConfigFormat] = useState('structured'); // 'structured' or 'json'
  const [toastMessage, setToastMessage] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showInfoSidebar, setShowInfoSidebar] = useState(false);

  // Consumers tab state
  const [consumers, setConsumers] = useState([]);
  const [consumersLoading, setConsumersLoading] = useState(false);
  const [showAddConsumer, setShowAddConsumer] = useState(false);
  const [availableConsumers, setAvailableConsumers] = useState([]);
  const [selectedConsumerToAdd, setSelectedConsumerToAdd] = useState('');

  useEffect(() => {
    if (location.state?.toastMessage) {
      setToastMessage(location.state.toastMessage);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  useEffect(() => {
    fetchGroup();
  }, [id]);

  useEffect(() => {
    if (activeTab === 'consumers') {
      fetchGroupConsumers();
    }
  }, [activeTab, id]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showActions && !event.target.closest('.actions-dropdown')) {
        setShowActions(false);
      }
      if (showFormatDropdown && !event.target.closest('.format-dropdown')) {
        setShowFormatDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showActions, showFormatDropdown]);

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

  const fetchGroup = async () => {
    try {
      const response = await client.get(`/kong/consumer_groups/${id}`);
      const data = response.data?.data || response.data;
      setGroup(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGroupConsumers = async () => {
    setConsumersLoading(true);
    try {
      // Note: The endpoint might vary based on Kong version. 
      // Assuming /consumer_groups/:id/consumers or similar.
      // If not available, we might need to fetch all consumers and filter (inefficient).
      // Let's try the standard endpoint.
      const response = await client.get(`/kong/consumer_groups/${id}/consumers`);
      setConsumers(response.data?.data?.data || response.data?.data || []);
    } catch (err) {
      console.error('Failed to fetch group consumers', err);
      // Fallback or error handling
    } finally {
      setConsumersLoading(false);
    }
  };

  const fetchAvailableConsumers = async () => {
      try {
          const response = await client.get('/kong/consumers');
          setAvailableConsumers(response.data?.data?.data || []);
      } catch (err) {
          console.error('Failed to fetch consumers', err);
      }
  };

  const handleAddConsumer = async () => {
      if (!selectedConsumerToAdd) return;
      try {
          await client.post(`/kong/consumer_groups/${id}/consumers`, { consumer: selectedConsumerToAdd });
          setToastMessage('Consumer added to group successfully');
          setShowAddConsumer(false);
          setSelectedConsumerToAdd('');
          fetchGroupConsumers();
      } catch (err) {
          console.error('Failed to add consumer to group', err);
          setToastMessage('Failed to add consumer to group');
      }
  };

  const handleRemoveConsumer = async (consumerId) => {
      try {
          await client.delete(`/kong/consumer_groups/${id}/consumers/${consumerId}`);
          setToastMessage('Consumer removed from group successfully');
          fetchGroupConsumers();
      } catch (err) {
          console.error('Failed to remove consumer from group', err);
          setToastMessage('Failed to remove consumer from group');
      }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await client.delete(`/kong/consumer_groups/${id}`);
      setShowDeleteModal(false);
      navigate('/consumers', { state: { toastMessage: 'Consumer group deleted successfully!' } });
    } catch (err) {
      console.error('Failed to delete consumer group', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setToastMessage('Copied to clipboard!');
  };

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(group, null, 2));
    setToastMessage('JSON copied to clipboard!');
    setShowActions(false);
  };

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

  if (loading) return <div className="p-8">Loading...</div>;
  if (!group) return <div className="p-8">Consumer Group not found</div>;

  const tabs = [
    { id: 'configuration', label: 'Configuration' },
    { id: 'consumers', label: 'Consumers' },
    { id: 'plugins', label: 'Plugins' },
  ];

  const consumerColumns = [
      { key: 'username', label: 'Username', render: (row) => (
          <button 
            onClick={() => navigate(`/consumers/${row.id}`)}
            className="font-bold text-[#000933] hover:text-blue-600 focus:outline-none truncate max-w-full block text-left"
          >
            {row.username || '-'}
          </button>
      )},
      { key: 'custom_id', label: 'Custom ID', render: (row) => row.custom_id || '-' },
      { key: 'tags', label: 'Tags', render: (row) => (
        <div className="flex gap-1 flex-wrap">
          {row.tags?.length > 0 ? row.tags.map(tag => (
            <span key={tag} className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-medium border border-blue-100">
              {tag}
            </span>
          )) : '-'}
        </div>
      )},
  ];

  const consumerActions = (row) => (
      <div className="relative">
          <button 
            onClick={(e) => {
                e.stopPropagation();
                if (confirm('Are you sure you want to remove this consumer from the group?')) {
                    handleRemoveConsumer(row.id);
                }
            }}
            className="text-gray-400 hover:text-red-600 p-1 rounded-full hover:bg-red-50 transition-colors"
            title="Remove from group"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
          </button>
      </div>
  );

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
        entityName={group.name || group.id}
        entityType="Consumer Group"
        isLoading={isDeleting}
      />

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/consumers')}
            className="text-gray-500 hover:text-blue-600 transition-colors"
            title="Go back"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{group.name || group.id}</h1>
        </div>
        <div className="flex items-center gap-4">
          <button 
              type="button"
              onClick={() => {
                setShowInfoSidebar(true);
              }}
              className="p-2 text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition-colors z-10 relative"
          >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
              </svg>
          </button>
          
          {/* Actions Dropdown */}
          <div className="relative actions-dropdown">
            <Button variant="primary" className="text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white" onClick={() => setShowActions(!showActions)}>
              Actions <span className={`ml-2 inline-block transition-transform duration-200 ${showActions ? 'rotate-180' : ''}`}>▼</span>
            </Button>
            
            {showActions && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border border-gray-200 py-1">
                <button
                  onClick={() => navigate(`/consumer-groups/${id}/edit`)}
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Edit Configuration
                </button>
                <button
                  onClick={handleCopyJSON}
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Copy JSON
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
          <h3 className="text-base font-bold text-gray-900">About this Consumer Group</h3>
          <span className="text-xs text-gray-500">
            Created: {formatDate(group.created_at)}
            {group.updated_at && group.updated_at !== group.created_at && (
              <> -&gt; Modified: {formatDate(group.updated_at)}</>
            )}
          </span>
        </div>
        
        <div className="flex flex-wrap gap-y-4 gap-x-8 text-sm items-center">
          <div className="flex items-center gap-2">
            <span className="text-gray-500">ID</span>
            <div className="flex items-center bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
              <span className="font-mono text-purple-700 text-sm truncate max-w-[100px]">{group.id}</span>
              <button 
                onClick={() => handleCopy(group.id)}
                className="ml-1 text-purple-400 hover:text-purple-600"
                title="Copy ID"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
              </button>
            </div>
          </div>

          {group.tags && group.tags.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-gray-500">Tags:</span>
              <div className="flex gap-1">
                {group.tags.map(tag => (
                  <span key={tag} className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-sm font-bold">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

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
                  ? 'border-blue-500 text-blue-600'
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
                        {group.id}
                        <button 
                          onClick={() => handleCopy(group.id)}
                          className="text-gray-400 hover:text-gray-600"
                          title="Copy ID"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                        Name <Tooltip content="The name of the consumer group."><span className="text-gray-400 cursor-help">ⓘ</span></Tooltip>
                      </div>
                      <div className="flex-1 text-sm text-gray-900">{group.name}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">Last Updated</div>
                      <div className="flex-1 text-sm text-gray-900">{formatDate(group.updated_at || group.created_at)}</div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">Created</div>
                      <div className="flex-1 text-sm text-gray-900">{formatDate(group.created_at)}</div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-0 bg-[#000933] rounded-lg overflow-hidden border border-[#000933]">
                <div className="flex items-center justify-between px-6 py-4 bg-[#000933] group/header">
                  <div className="flex items-center gap-3">
                    <span className="text-[#0044F4] text-xs font-bold px-3 py-1 bg-white rounded">GET</span>
                    <span className="text-gray-300 text-sm font-mono">...es/consumer_groups/{group.id}</span>
                  </div>
                  <button
                    onClick={() => handleCopy(`${client.defaults.baseURL}/kong/consumer_groups/${group.id}`)}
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
                    onClick={() => handleCopy(JSON.stringify(removeNulls(group), null, 2))}
                    className="absolute top-0 right-4 text-gray-400 hover:text-white transition-opacity opacity-0 group-hover/code:opacity-100 z-10"
                    title="Copy JSON"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                  <pre className="text-sm font-mono text-gray-300 overflow-x-auto">
                    {JSON.stringify(removeNulls(group), null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'consumers' && (
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="p-4 flex justify-between items-center">
                  <div className="flex items-center gap-4">
                      <div className="text-sm font-bold text-gray-700">Scope:</div>
                      <div className="flex rounded-md border border-blue-600 overflow-hidden">
                          <button className="px-4 py-1.5 bg-blue-50 text-blue-700 text-sm font-bold">Control plane</button>
                          <button className="px-4 py-1.5 bg-white text-blue-600 text-sm font-medium hover:bg-gray-50 border-l border-blue-600">Realm</button>
                      </div>
                  </div>
                  <div className="flex gap-3">
                      {showAddConsumer ? (
                          <div className="flex gap-2 items-center">
                              <select 
                                  value={selectedConsumerToAdd}
                                  onChange={(e) => setSelectedConsumerToAdd(e.target.value)}
                                  className="border border-gray-300 rounded px-2 py-1.5 text-sm w-64"
                                  onClick={() => {
                                      if (availableConsumers.length === 0) fetchAvailableConsumers();
                                  }}
                              >
                                  <option value="">Select consumer...</option>
                                  {availableConsumers.map(c => (
                                      <option key={c.id} value={c.id}>{c.username || c.custom_id || c.id}</option>
                                  ))}
                              </select>
                              <Button onClick={handleAddConsumer} disabled={!selectedConsumerToAdd}>Add</Button>
                              <button onClick={() => setShowAddConsumer(false)} className="text-gray-500 hover:text-gray-700">Cancel</button>
                          </div>
                      ) : (
                        <Button onClick={() => setShowAddConsumer(true)}>+ Add Consumer</Button>
                      )}
                  </div>
              </div>
              <AdvancedTable 
                  columns={consumerColumns} 
                  data={consumers} 
                  loading={consumersLoading} 
                  actions={consumerActions}
                  emptyMessage="No consumers in this group"
              />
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

      <InfoSidebar
        isOpen={showInfoSidebar}
        onClose={() => setShowInfoSidebar(false)}
        title="Consumer Groups"
        breadcrumbs={[
            { label: 'Consumer Groups', link: '/consumers' }, // Redirects to consumers page but user sees it as parent
            { label: group.name || group.id, link: `/consumer-groups/${group.id}` }
        ]}
      >
        <p className="mb-6 text-sm text-gray-600">
          Consumer groups allow you to manage custom rate limiting configuration for subsets of consumers.
        </p>
      </InfoSidebar>
    </div>
  );
};

export default ConsumerGroupDetails;
