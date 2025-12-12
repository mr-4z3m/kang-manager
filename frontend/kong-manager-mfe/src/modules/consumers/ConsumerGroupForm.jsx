import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import client from '../../api/client';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import Tooltip from '../../components/Tooltip';

const ConsumerGroupForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;
  const [toastMessage, setToastMessage] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    tags: '',
    consumers: [] // Array of consumer IDs
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showConfigDrawer, setShowConfigDrawer] = useState(false);
  
  // For consumer selection
  const [availableConsumers, setAvailableConsumers] = useState([]);
  const [consumerSearch, setConsumerSearch] = useState('');

  useEffect(() => {
    fetchConsumers();
    if (isEditMode) {
      fetchGroup();
    }
  }, [isEditMode, id]);

  const fetchConsumers = async () => {
    try {
      const response = await client.get('/kong/consumers');
      setAvailableConsumers(response.data.data?.data || []);
    } catch (err) {
      console.error('Failed to fetch consumers', err);
    }
  };

  const fetchGroup = async () => {
    try {
      setLoading(true);
      const response = await client.get(`/kong/consumer_groups/${id}`);
      const group = response.data?.data || response.data;
      
      setFormData({
        name: group.name || '',
        tags: group.tags ? group.tags.join(', ') : '',
        consumers: [] // We might need to fetch consumers in this group separately if the API doesn't return them here
      });
      
      // Fetch consumers in this group if needed, but for now let's assume we just edit name/tags
      // If we want to show pre-selected consumers, we'd need to fetch them.
      // For now, let's keep it simple.
    } catch (err) {
      console.error(err);
      setError('Failed to fetch consumer group details');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setToastMessage('Copied to clipboard!');
  };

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

  const handleConsumerChange = (e) => {
      // Simple multi-select implementation or just a placeholder for now
      // Since the UI for multi-select can be complex, I'll use a simple select multiple for now
      const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
      setFormData(prev => ({
          ...prev,
          consumers: selectedOptions
      }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.name) {
      setError('Name is required');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        name: formData.name,
      };
      
      // Handle tags
      if (formData.tags) {
        payload.tags = formData.tags.split(',').map(t => t.trim()).filter(t => t.length > 0);
      } else {
        payload.tags = [];
      }

      let response;
      if (isEditMode) {
        response = await client.patch(`/kong/consumer_groups/${id}`, payload);
      } else {
        response = await client.post('/kong/consumer_groups', payload);
      }
      
      const group = response.data?.data || response.data;

      // Handle adding consumers to the group if any selected (only for new groups for now to keep it simple)
      // Or we can do it for both.
      if (formData.consumers.length > 0) {
          // We need to add consumers to the group one by one or via bulk endpoint if available.
          // Standard Kong API: POST /consumer_groups/:consumer_group/consumers
          // Body: { consumer: "consumer_id_or_username" }
          // But wait, usually we add consumer to group.
          // Let's check if we can do it in parallel.
          await Promise.all(formData.consumers.map(consumerId => 
              client.post(`/kong/consumer_groups/${group.id}/consumers`, { consumer: consumerId })
          ));
      }
      
      navigate('/consumers', { state: { toastMessage: `Consumer group ${isEditMode ? 'updated' : 'created'} successfully!` } });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to save consumer group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full relative p-8">
      {toastMessage && (
        <Toast 
          message={toastMessage} 
          onClose={() => setToastMessage(null)} 
        />
      )}
      <h1 className="text-2xl font-bold text-gray-900 mb-2">{isEditMode ? 'Edit Consumer Group' : 'New Consumer Group'}</h1>
      <p className="text-gray-600 mb-8 text-base">
        Use consumer groups to manage custom rate limiting configuration for subsets of consumers. <a href="#" className="text-blue-600 hover:underline">Learn more <span className="inline-block">↗</span></a>
      </p>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">General Information</h3>
            <p className="text-sm text-gray-500">
              General information will help identify and manage this consumer group.
            </p>
          </div>
          <div className="md:col-span-2 space-y-6">
            <div>
              <h4 className="text-base font-bold text-gray-900 mb-1">Name*</h4>
              
              <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
                {/* Name */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Name</label>
                  </div>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                    placeholder="Enter a unique name for this consumer group"
                  />
                </div>

                {/* Tags */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <label className="block text-sm font-bold text-gray-900">Tags</label>
                    <Tooltip content="Optionally add tags to the consumer group.">
                      <span className="text-gray-400 cursor-help">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                      </span>
                    </Tooltip>
                  </div>
                  <input
                    type="text"
                    name="tags"
                    value={formData.tags}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                    placeholder="Enter a list of tags separated by comma"
                  />
                  <p className="mt-1 text-xs text-gray-500">e.g. tag1, tag2, tag3</p>
                </div>
              </div>
            </div>

            {/* Consumers */}
            <div>
                <h4 className="text-base font-bold text-gray-900 mb-1">Consumers</h4>
                <p className="text-sm text-gray-500 mb-4">
                    Add or remove consumers from this group
                </p>
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center gap-2 mb-1">
                        <label className="block text-sm font-bold text-gray-900">Consumers</label>
                    </div>
                    <select 
                        multiple 
                        value={formData.consumers} 
                        onChange={handleConsumerChange}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border h-32"
                    >
                        {availableConsumers.map(consumer => (
                            <option key={consumer.id} value={consumer.id}>
                                {consumer.username || consumer.custom_id || consumer.id}
                            </option>
                        ))}
                    </select>
                    <p className="mt-1 text-xs text-gray-500">Hold Ctrl/Cmd to select multiple consumers</p>
                </div>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-6 border-t border-gray-200">
          <div>
            {isEditMode && (
              <Button variant="secondary" onClick={() => setShowConfigDrawer(true)} type="button" className="text-blue-600 hover:text-blue-800 font-bold border-none shadow-none px-0 hover:bg-transparent">
                View Configuration
              </Button>
            )}
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => navigate('/consumers')} type="button">
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>
      </form>

      {/* Configuration Drawer */}
      {showConfigDrawer && (
        <div className="fixed inset-0 overflow-hidden z-50">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowConfigDrawer(false)}></div>
            <div className="fixed inset-y-0 right-0 pl-10 max-w-full flex">
              <div className="w-screen max-w-md">
                <div className="h-full flex flex-col bg-white shadow-xl overflow-y-scroll">
                  <div className="py-6 px-4 sm:px-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-medium text-gray-900">Configuration</h2>
                      <div className="ml-3 h-7 flex items-center">
                        <button
                          type="button"
                          className="bg-white rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          onClick={() => setShowConfigDrawer(false)}
                        >
                          <span className="sr-only">Close panel</span>
                          <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-sm text-gray-500">
                        Export configurations for core Kong Gateway objects.
                      </p>
                    </div>
                  </div>
                  <div className="relative flex-1 py-6 px-4 sm:px-6">
                    <div className="bg-[#000933] rounded-lg overflow-hidden border border-[#000933]">
                      <div className="flex items-center justify-between px-6 py-4 bg-[#000933] group/header">
                        <div className="flex items-center gap-3">
                           <span className="text-yellow-600 text-xs font-bold px-3 py-1 bg-white rounded">PUT</span>
                           <span className="text-gray-300 text-sm font-mono">..sumer_groups/{id}</span>
                        </div>
                        <button
                          onClick={() => handleCopy(`${client.defaults.baseURL}/kong/consumer_groups/${id}`)}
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
                          onClick={() => handleCopy(JSON.stringify(removeNulls({
                            name: formData.name || null,
                            tags: formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(t => t.length > 0) : [],
                          }), null, 2))}
                          className="absolute top-0 right-4 text-gray-400 hover:text-white transition-opacity opacity-0 group-hover/code:opacity-100 z-10"
                          title="Copy JSON"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </button>
                        <pre className="text-sm font-mono text-gray-300 overflow-x-auto">
                          {JSON.stringify(removeNulls({
                            name: formData.name || null,
                            tags: formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(t => t.length > 0) : [],
                          }), null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConsumerGroupForm;
