import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import client from "../../api/client";
import Button from "../../components/Button";
import DeleteConfirmationModal from "../../components/DeleteConfirmationModal";
import InfoSidebar from "../../components/InfoSidebar";
import Toast from "../../components/Toast";
import Tooltip from "../../components/Tooltip";
import { useConnector } from "../../context/ConnectorContext";
import ConsumerCredentials from "./ConsumerCredentials";

const ConsumerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeConnector } = useConnector();
  const [consumer, setConsumer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("configuration");
  const [showActions, setShowActions] = useState(false);
  const [showFormatDropdown, setShowFormatDropdown] = useState(false);
  const [configFormat, setConfigFormat] = useState("structured"); // 'structured' or 'json'
  const [toastMessage, setToastMessage] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showInfoSidebar, setShowInfoSidebar] = useState(false);

  useEffect(() => {
    if (location.state?.toastMessage) {
      setToastMessage(location.state.toastMessage);
    }
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab);
    }
    // Clear state after reading
    if (location.state?.toastMessage || location.state?.activeTab) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  useEffect(() => {
    fetchConsumer();
  }, [id]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = event => {
      if (showActions && !event.target.closest(".actions-dropdown")) {
        setShowActions(false);
      }
      if (showFormatDropdown && !event.target.closest(".format-dropdown")) {
        setShowFormatDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showActions, showFormatDropdown]);

  const removeNulls = obj => {
    if (obj === null || typeof obj !== "object") {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(removeNulls);
    }

    return Object.entries(obj)
      .filter(([_, v]) => v !== null)
      .reduce((acc, [k, v]) => ({ ...acc, [k]: removeNulls(v) }), {});
  };

  const fetchConsumer = async () => {
    try {
      const response = await client.get(`/kong/consumers/${id}`);
      const data = response.data?.data || response.data;
      setConsumer(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await client.delete(`/kong/consumers/${id}`);
      setShowDeleteModal(false);
      navigate("/consumers", { state: { toastMessage: "Consumer deleted successfully!" } });
    } catch (err) {
      console.error("Failed to delete consumer", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopy = text => {
    navigator.clipboard.writeText(text);
    setToastMessage("Copied to clipboard!");
  };

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(consumer, null, 2));
    setToastMessage("JSON copied to clipboard!");
    setShowActions(false);
  };

  const formatDate = timestamp => {
    if (!timestamp) return "-";
    return new Date(timestamp * 1000).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hour12: true,
    });
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!consumer) return <div className="p-8">Consumer not found</div>;

  const tabs = [
    { id: "configuration", label: "Configuration" },
    { id: "credentials", label: "Credentials" },
    { id: "plugins", label: "Plugins" },
  ];

  return (
    <div className="w-full relative p-8">
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        entityName={consumer.username || consumer.custom_id || consumer.id}
        entityType="Consumer"
        isLoading={isDeleting}
      />

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        entityName={consumer.username || consumer.custom_id || consumer.id}
        entityType="Consumer"
        isLoading={isDeleting}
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
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
          {activeConnector?.name}
        </span>
        <span className="mx-2">/</span>
        <Link to="/consumers" className="text-[#000933] hover:text-blue-600 font-medium">
          Consumers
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
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2.5}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{consumer.username || consumer.custom_id || consumer.id}</h1>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setShowInfoSidebar(true);
            }}
            className="p-2 text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition-colors z-10 relative"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
              />
            </svg>
          </button>

          {/* Actions Dropdown */}
          <div className="relative actions-dropdown">
            <Button
              variant="primary"
              className="text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => setShowActions(!showActions)}
            >
              Actions{" "}
              <span
                className={`ml-2 inline-block transition-transform duration-200 ${showActions ? "rotate-180" : ""}`}
              >
                ▼
              </span>
            </Button>

            {showActions && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border border-gray-200 py-1">
                <button
                  onClick={() => navigate(`/consumers/${id}/edit`)}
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
          <h3 className="text-base font-bold text-gray-900">About this Consumer</h3>
          <span className="text-xs text-gray-500">
            Created: {formatDate(consumer.created_at)}
            {consumer.updated_at && consumer.updated_at !== consumer.created_at && (
              <> -&gt; Modified: {formatDate(consumer.updated_at)}</>
            )}
          </span>
        </div>

        <div className="flex flex-wrap gap-y-4 gap-x-8 text-sm items-center">
          <div className="flex items-center gap-2">
            <span className="text-gray-500">ID</span>
            <div className="flex items-center bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
              <span className="font-mono text-purple-700 text-sm truncate max-w-[100px]">{consumer.id}</span>
              <button
                onClick={() => handleCopy(consumer.id)}
                className="ml-1 text-purple-400 hover:text-purple-600"
                title="Copy ID"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
              </button>
            </div>
          </div>

          {consumer.tags && consumer.tags.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-gray-500">Tags:</span>
              <div className="flex gap-1">
                {consumer.tags.map(tag => (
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
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                whitespace-nowrap py-4 px-1 border-b-2 font-bold text-sm
                ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === "configuration" && (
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
                    <span>{configFormat === "structured" ? "Structured" : "JSON"}</span>
                    <svg
                      className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
                        showFormatDropdown ? "rotate-180" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showFormatDropdown && (
                    <div className="absolute right-0 mt-1 w-40 bg-white rounded-md shadow-lg border border-gray-200 z-10 overflow-hidden">
                      <button
                        onClick={() => {
                          setConfigFormat("structured");
                          setShowFormatDropdown(false);
                        }}
                        className={`block w-full text-left px-4 py-2 text-sm ${
                          configFormat === "structured"
                            ? "bg-blue-50 text-blue-700 font-medium"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        Structured
                      </button>
                      <button
                        onClick={() => {
                          setConfigFormat("json");
                          setShowFormatDropdown(false);
                        }}
                        className={`block w-full text-left px-4 py-2 text-sm ${
                          configFormat === "json"
                            ? "bg-blue-50 text-blue-700 font-medium"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        JSON
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {configFormat === "structured" ? (
              <div className="p-6">
                <div className="space-y-6">
                  {/* Basic Fields */}
                  <div className="grid grid-cols-1 gap-y-6">
                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">ID</div>
                      <div className="flex-1 font-mono text-sm text-gray-900 flex items-center gap-2">
                        {consumer.id}
                        <button
                          onClick={() => handleCopy(consumer.id)}
                          className="text-gray-400 hover:text-gray-600"
                          title="Copy ID"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {consumer.username && (
                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Username{" "}
                          <Tooltip content="The unique username of the consumer.">
                            <span className="text-gray-400 cursor-help">
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="w-4 h-4"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </span>
                          </Tooltip>
                        </div>
                        <div className="flex-1 text-sm text-gray-900">{consumer.username}</div>
                      </div>
                    )}

                    {consumer.custom_id && (
                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Custom ID{" "}
                          <Tooltip content="A custom identifier for the consumer.">
                            <span className="text-gray-400 cursor-help">
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="w-4 h-4"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </span>
                          </Tooltip>
                        </div>
                        <div className="flex-1 text-sm text-gray-900">{consumer.custom_id}</div>
                      </div>
                    )}

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">Last Updated</div>
                      <div className="flex-1 text-sm text-gray-900">
                        {formatDate(consumer.updated_at || consumer.created_at)}
                      </div>
                    </div>

                    <div className="flex items-center py-2 border-b border-gray-50">
                      <div className="w-1/4 text-sm font-bold text-gray-700">Created</div>
                      <div className="flex-1 text-sm text-gray-900">{formatDate(consumer.created_at)}</div>
                    </div>

                    {consumer.tags && consumer.tags.length > 0 && (
                      <div className="flex items-center py-2 border-b border-gray-50">
                        <div className="w-1/4 flex items-center gap-1 text-sm font-bold text-gray-700">
                          Tags{" "}
                          <Tooltip content="Tags associated with the consumer.">
                            <span className="text-gray-400 cursor-help">
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="w-4 h-4"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </span>
                          </Tooltip>
                        </div>
                        <div className="flex-1 flex gap-2">
                          {consumer.tags.map(tag => (
                            <span
                              key={tag}
                              className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-sm font-bold border border-blue-100"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-0 bg-[#000933] rounded-lg overflow-hidden border border-[#000933]">
                <div className="flex items-center justify-between px-6 py-4 bg-[#000933] group/header">
                  <div className="flex items-center gap-3">
                    <span className="text-[#0044F4] text-xs font-bold px-3 py-1 bg-white rounded">GET</span>
                    <span className="text-gray-300 text-sm font-mono">...es/consumers/{consumer.id}</span>
                  </div>
                  <button
                    onClick={() => handleCopy(`${client.defaults.baseURL}/kong/consumers/${consumer.id}`)}
                    className="text-gray-400 hover:text-white transition-opacity opacity-0 group-hover/header:opacity-100"
                    title="Copy URL"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </button>
                </div>
                <div className="relative group/code px-6 pb-4">
                  <button
                    onClick={() => handleCopy(JSON.stringify(removeNulls(consumer), null, 2))}
                    className="absolute top-0 right-4 text-gray-400 hover:text-white transition-opacity opacity-0 group-hover/code:opacity-100 z-10"
                    title="Copy JSON"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </button>
                  <pre className="text-sm font-mono text-gray-300 overflow-x-auto">
                    {JSON.stringify(removeNulls(consumer), null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "credentials" && <ConsumerCredentials />}

        {activeTab === "plugins" && (
          <div className="text-center py-16 bg-white rounded-lg border border-gray-200">
            <div className="mx-auto w-12 h-12 bg-cyan-50 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Configure your first plugin</h3>
            <p className="text-gray-500 max-w-md mx-auto mb-6 text-sm">
              Plugins extend gateways functionalities, offering features like authentication, rate limiting, and request
              transformations to enhance security and performance.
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
        title="Consumers"
        breadcrumbs={[
          { label: "Consumers", link: "/consumers" },
          { label: consumer.username || consumer.custom_id || consumer.id, link: `/consumers/${consumer.id}` },
        ]}
      >
        <p className="mb-6 text-sm text-gray-600">
          Consumers represent users or applications that interact with your APIs through the Kong Gateway. They are the
          clients of your services, for which you can generate and manage credentials. With Consumers, you can:
        </p>
        <ul className="space-y-4 list-disc pl-5 text-sm text-gray-600">
          <li>
            <span className="font-bold text-black">Secure Your APIs:</span> Ensure only authorized consumers can
            interact with your services.
          </li>
          <li>
            <span className="font-bold text-black">Manage Access Levels:</span> Define different permissions for various
            consumers, such as read-only access for external users or full access for internal applications.
          </li>
          <li>
            <span className="font-bold text-black">Monitor Usage:</span> Track and analyze API usage patterns based on
            consumer activity.
          </li>
        </ul>
      </InfoSidebar>
    </div>
  );
};

export default ConsumerDetails;
