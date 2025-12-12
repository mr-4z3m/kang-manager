import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import client from '../../api/client';
import AdvancedTable from '../../components/AdvancedTable';
import Button from '../../components/Button';
import Checkbox from '../../components/Checkbox';
import DeleteConfirmationModal from '../../components/DeleteConfirmationModal';
import Toast from '../../components/Toast';

const KeyCell = ({ value, onCopy }) => {
  const [isVisible, setIsVisible] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(value);
    onCopy();
  };

  return (
    <div className="flex items-center gap-2">
      <span className="font-bold text-gray-900 font-mono">
        {isVisible ? value : '••••••••••••'}
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsVisible(!isVisible);
        }}
        className="text-gray-400 hover:text-blue-600 focus:outline-none p-1 rounded hover:bg-gray-100"
        title={isVisible ? "Hide key" : "Show key"}
      >
        {isVisible ? (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        )}
      </button>
      <button
        onClick={handleCopy}
        className="text-gray-400 hover:text-blue-600 focus:outline-none p-1 rounded hover:bg-gray-100"
        title="Copy key"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
        </svg>
      </button>
    </div>
  );
};

const ConsumerCredentials = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('acl');
  const [credentials, setCredentials] = useState([]);
  const [filteredCredentials, setFilteredCredentials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Menu state
  const [activeActionMenu, setActiveActionMenu] = useState(null);
  const [activeRow, setActiveRow] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const actionMenuRef = useRef(null);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [credentialToDelete, setCredentialToDelete] = useState(null);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({});
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const [columnSearch, setColumnSearch] = useState('');
  const columnSelectorRef = useRef(null);

  const tabs = [
    { id: 'acl', label: 'ACL' },
    { id: 'basic-auth', label: 'Basic Authentication' },
    { id: 'key-auth', label: 'Key Authentication' },
    { id: 'hmac-auth', label: 'HMAC Authentication' },
    { id: 'jwt', label: 'JWT' },
  ];

  useEffect(() => {
    fetchCredentials();
  }, [activeTab, id]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target)) {
        setActiveActionMenu(null);
        setActiveRow(null);
      }
      if (columnSelectorRef.current && !columnSelectorRef.current.contains(event.target)) {
        setShowColumnSelector(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initialize visible columns when tab changes
  useEffect(() => {
    const saved = localStorage.getItem(`consumer_credentials_${activeTab}_visible_columns`);
    if (saved) {
      setVisibleColumns(JSON.parse(saved));
    } else {
      // Default visibility
      const allCols = getAllColumns(activeTab);
      const defaults = {};
      allCols.forEach(col => {
        defaults[col.key] = true;
      });
      setVisibleColumns(defaults);
    }
  }, [activeTab]);

  // Filter credentials based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredCredentials(credentials);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = credentials.filter(cred => {
        // Always search id if present
        if (cred.id && cred.id.toLowerCase().includes(lowerTerm)) {
          return true;
        }

        // Search other visible columns
        return Object.keys(visibleColumns).some(key => {
          if (!visibleColumns[key]) return false;
          
          let value = cred[key];
          
          if (key === 'created_at') {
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
      setFilteredCredentials(filtered);
    }
  }, [searchTerm, credentials, visibleColumns]);

  const fetchCredentials = async () => {
    setLoading(true);
    setError('');
    try {
      let endpoint = `/kong/consumers/${id}/${activeTab}`;
      if (activeTab === 'acl') endpoint = `/kong/consumers/${id}/acls`;
      
      const response = await client.get(endpoint);
      let data = response.data?.data;

      // Handle pagination structure: { data: [...], next: ... }
      if (data && !Array.isArray(data) && Array.isArray(data.data)) {
        data = data.data;
      }

      const creds = Array.isArray(data) ? data : [];
      setCredentials(creds);
      setFilteredCredentials(creds);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (credential) => {
    setCredentialToDelete(credential);
    setDeleteModalOpen(true);
    setActiveActionMenu(null);
    setActiveRow(null);
  };

  const handleConfirmDelete = async () => {
    if (!credentialToDelete) return;
    
    try {
      let endpoint = `/kong/consumers/${id}/${activeTab}/${credentialToDelete.id}`;
      if (activeTab === 'acl') endpoint = `/kong/consumers/${id}/acls/${credentialToDelete.id}`;

      await client.delete(endpoint);
      const updatedCreds = credentials.filter(c => c.id !== credentialToDelete.id);
      setCredentials(updatedCreds);
      setFilteredCredentials(updatedCreds.filter(c => filteredCredentials.includes(c))); // Re-apply filter implicitly by updating source, but effect will handle it
      setToastMessage({ type: 'success', message: 'Credential deleted successfully' });
    } catch (err) {
      console.error('Failed to delete credential', err);
      setToastMessage({ type: 'error', message: 'Failed to delete credential' });
    } finally {
      setDeleteModalOpen(false);
      setCredentialToDelete(null);
    }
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

  const handleCopy = () => {
    setToastMessage({ type: 'success', message: 'Copied to clipboard' });
  };

  const getAllColumns = (tab) => {
    const commonColumns = [
      { key: 'created_at', label: 'Created At', render: (row) => formatDate(row.created_at) },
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

    switch (tab) {
      case 'acl':
        return [{ key: 'group', label: 'Group', render: (row) => <span className="font-bold text-gray-900">{row.group}</span> }, ...commonColumns];
      case 'basic-auth':
        return [{ key: 'username', label: 'Username', render: (row) => <span className="font-bold text-gray-900">{row.username}</span> }, ...commonColumns];
      case 'key-auth':
        return [{ key: 'key', label: 'Key', render: (row) => <KeyCell value={row.key} onCopy={handleCopy} /> }, ...commonColumns];
      case 'hmac-auth':
        return [
          { key: 'username', label: 'Username', render: (row) => <span className="font-bold text-gray-900">{row.username}</span> },
          { key: 'secret', label: 'Secret', render: (row) => <KeyCell value={row.secret} onCopy={handleCopy} /> },
          ...commonColumns
        ];
      case 'jwt':
        return [
          { key: 'key', label: 'Key', render: (row) => <KeyCell value={row.key} onCopy={handleCopy} /> }, 
          { key: 'algorithm', label: 'Algorithm', render: (row) => row.algorithm },
          ...commonColumns
        ];
      default:
        return commonColumns;
    }
  };

  const allColumns = getAllColumns(activeTab);
  const columns = allColumns.filter(col => visibleColumns[col.key]);

  const filteredColumnsForSelector = allColumns.filter(col => 
    col.label.toLowerCase().includes(columnSearch.toLowerCase())
  );

  const toggleColumn = (key) => {
    setVisibleColumns(prev => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(`consumer_credentials_${activeTab}_visible_columns`, JSON.stringify(next));
      return next;
    });
  };

  const actions = (row) => (
    <div className="relative">
      <button 
        onClick={(e) => {
          e.stopPropagation();
          if (activeActionMenu === row.id) {
            setActiveActionMenu(null);
            setActiveRow(null);
          } else {
            const rect = e.currentTarget.getBoundingClientRect();
            setMenuPosition({ 
              top: rect.bottom, 
              left: rect.right 
            });
            setActiveActionMenu(row.id);
            setActiveRow(row);
          }
        }}
        className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
      >
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>
    </div>
  );

  const getButtonLabel = () => {
    switch (activeTab) {
      case 'acl': return 'New ACL Credential';
      case 'basic-auth': return 'New Basic Auth Credential';
      case 'key-auth': return 'New Key Auth Credential';
      case 'hmac-auth': return 'New HMAC Auth Credential';
      case 'jwt': return 'New JWT Credential';
      default: return 'New Credential';
    }
  };

  const getEmptyStateTitle = () => {
    switch (activeTab) {
      case 'acl': return 'Configure a New ACL Credential';
      case 'basic-auth': return 'Configure a New Basic Auth Credential';
      case 'key-auth': return 'Configure a New Key Auth Credential';
      case 'hmac-auth': return 'Configure a New HMAC Auth Credential';
      case 'jwt': return 'Configure a New JWT Credential';
      default: return 'Configure a New Credential';
    }
  };

  return (
    <div className="mt-6">
      {toastMessage && (
        <Toast 
          message={toastMessage.message || toastMessage} 
          type={toastMessage.type || 'success'}
          onClose={() => setToastMessage(null)} 
        />
      )}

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

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        {credentials.length > 0 && (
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
                placeholder="Filter..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                variant="primary" 
                className="bg-blue-600 text-white hover:bg-blue-700 font-bold"
                onClick={() => navigate(`/consumers/${id}/credentials/${activeTab}/new`)}
              >
                + {getButtonLabel()}
              </Button>

              <div className="relative" ref={columnSelectorRef}>
                <button 
                    onClick={() => setShowColumnSelector(!showColumnSelector)}
                    className={`p-2 rounded transition-colors ${showColumnSelector ? 'bg-blue-50 text-blue-600' : 'text-blue-600 hover:bg-blue-50'}`}
                    title="Show/Hide Columns"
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
                                    placeholder="Search columns" 
                                    className="w-full pl-8 pr-2 py-1 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-500"
                                    value={columnSearch}
                                    onChange={(e) => setColumnSearch(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="max-h-60 overflow-y-auto py-1">
                            {filteredColumnsForSelector.map(col => (
                                <div key={col.key} className="px-4 py-2 hover:bg-gray-50">
                                    <Checkbox
                                        checked={!!visibleColumns[col.key]}
                                        onChange={() => toggleColumn(col.key)}
                                        label={col.label}
                                    />
                                </div>
                            ))}
                            {filteredColumnsForSelector.length === 0 && (
                                <div className="px-4 py-2 text-sm text-gray-500 text-center">
                                    No columns found
                                </div>
                            )}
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
        )}

        {error && <div className="text-red-500 mb-4 p-4">{error}</div>}

        <AdvancedTable 
          columns={columns} 
          data={filteredCredentials} 
          loading={loading} 
          actions={actions}
          emptyMessage="No credentials found"
          emptyState={{
            title: getEmptyStateTitle(),
            description: "",
            actionLabel: getButtonLabel(),
            onAction: () => navigate(`/consumers/${id}/credentials/${activeTab}/new`)
          }}
        />
      </div>

      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        entityName={credentialToDelete?.id}
        entityType={(() => {
          switch (activeTab) {
            case 'acl': return 'ACL Credential';
            case 'basic-auth': return 'Basic Auth Credential';
            case 'key-auth': return 'Key Auth Credential';
            case 'hmac-auth': return 'HMAC Auth Credential';
            case 'jwt': return 'JWT Credential';
            default: return 'Credential';
          }
        })()}
        title={(() => {
          switch (activeTab) {
            case 'acl': return 'Delete an ACL Credential';
            case 'basic-auth': return 'Delete a Basic Auth Credential';
            case 'key-auth': return 'Delete a Key Auth Credential';
            case 'hmac-auth': return 'Delete an HMAC Auth Credential';
            case 'jwt': return 'Delete a JWT Credential';
            default: return 'Delete a Credential';
          }
        })()}
        requireTyping={false}
        description={
          <span>
            Are you sure you want to delete this <span className="font-bold text-gray-900">{(() => {
              switch (activeTab) {
                case 'acl': return 'ACL Credential';
                case 'basic-auth': return 'Basic Auth Credential';
                case 'key-auth': return 'Key Auth Credential';
                case 'hmac-auth': return 'HMAC Auth Credential';
                case 'jwt': return 'JWT Credential';
                default: return 'Credential';
              }
            })()}</span>?
          </span>
        }
        warning="This action cannot be reversed."
      />

      {/* Action Menu Portal */}
      {activeActionMenu && activeRow && (
        <div 
          ref={actionMenuRef}
          className="fixed bg-white rounded-md shadow-lg z-50 border border-gray-200 py-1 w-48"
          style={{ 
            top: `${menuPosition.top + 8}px`, 
            left: `${menuPosition.left - 192}px`
          }}
        >
          <button
            onClick={() => {
              navigator.clipboard.writeText(activeRow.id);
              setToastMessage({ type: 'success', message: 'Credential ID copied to clipboard' });
              setActiveActionMenu(null);
              setActiveRow(null);
            }}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
          >
            Copy ID
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(JSON.stringify(activeRow, null, 2));
              setToastMessage({ type: 'success', message: 'Credential JSON copied to clipboard' });
              setActiveActionMenu(null);
              setActiveRow(null);
            }}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
          >
            Copy JSON
          </button>
          <button
            onClick={() => {
              navigate(`/consumers/${id}/credentials/${activeTab}/${activeRow.id}/edit`);
              setActiveActionMenu(null);
              setActiveRow(null);
            }}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
          >
            Edit
          </button>
          <div className="border-t border-gray-100 my-1"></div>
          <button
            onClick={() => handleDeleteClick(activeRow)}
            className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
};

export default ConsumerCredentials;
