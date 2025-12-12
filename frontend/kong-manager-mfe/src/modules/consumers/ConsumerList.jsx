import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import client from "../../api/client";
import AdvancedTable from "../../components/AdvancedTable";
import Button from "../../components/Button";
import Checkbox from "../../components/Checkbox";
import DeleteConfirmationModal from "../../components/DeleteConfirmationModal";
import InfoSidebar from "../../components/InfoSidebar";
import TableActionMenu from "../../components/TableActionMenu";
import Toast from "../../components/Toast";
import ConsumerGroupList from "./ConsumerGroupList";

const ConsumerList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [consumers, setConsumers] = useState([]);
  const [filteredConsumers, setFilteredConsumers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [toastMessage, setToastMessage] = useState(null);
  const [showInfoSidebar, setShowInfoSidebar] = useState(false);
  const [activeTab, setActiveTab] = useState("consumers");

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [consumerToDelete, setConsumerToDelete] = useState(null);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState(() => {
    const saved = localStorage.getItem("consumer_list_visible_columns");
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      username: true,
      custom_id: true,
      tags: true,
      created_at: false,
    };
  });
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const columnSelectorRef = useRef(null);

  const [isEnterprise, setIsEnterprise] = useState(false);

  useEffect(() => {
    const fetchNodeInfo = async () => {
      try {
        const response = await client.get("/kong/node");
        const nodeInfo = response.data.data || response.data;
        setIsEnterprise(nodeInfo?.version?.includes("enterprise"));
      } catch (err) {
        console.error("Failed to fetch node info", err);
      }
    };
    fetchNodeInfo();
  }, []);

  useEffect(() => {
    const handleClickOutside = event => {
      if (columnSelectorRef.current && !columnSelectorRef.current.contains(event.target)) {
        setShowColumnSelector(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (location.state?.toastMessage) {
      setToastMessage(location.state.toastMessage);
      // Clear state so it doesn't show again on refresh
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  useEffect(() => {
    fetchConsumers();
  }, []);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredConsumers(consumers);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = consumers.filter(consumer => {
        return Object.keys(visibleColumns).some(key => {
          if (!visibleColumns[key]) return false;

          let value = consumer[key];

          // Handle specific column formatting for search
          if (key === "created_at") {
            if (!value) return false;
            value = new Date(value * 1000).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
          } else if (key === "tags" && Array.isArray(value)) {
            return value.some(tag => tag.toLowerCase().includes(lowerTerm));
          }

          if (value == null) return false;
          return String(value).toLowerCase().includes(lowerTerm);
        });
      });
      setFilteredConsumers(filtered);
    }
  }, [searchTerm, consumers, visibleColumns]);

  const fetchConsumers = async () => {
    try {
      const response = await client.get("/kong/consumers");
      const data = response.data.data?.data || [];
      setConsumers(data);
      setFilteredConsumers(data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch consumers");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyID = id => {
    navigator.clipboard.writeText(id);
    setToastMessage({ type: "success", message: "Consumer ID copied to clipboard" });
  };

  const handleCopyJSON = consumer => {
    navigator.clipboard.writeText(JSON.stringify(consumer, null, 2));
    setToastMessage({ type: "success", message: "Consumer JSON copied to clipboard" });
  };

  const handleDeleteClick = consumer => {
    setConsumerToDelete(consumer);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!consumerToDelete) return;

    try {
      await client.delete(`/kong/consumers/${consumerToDelete.id}`);
      setConsumers(consumers.filter(c => c.id !== consumerToDelete.id));
      setFilteredConsumers(filteredConsumers.filter(c => c.id !== consumerToDelete.id));
      setToastMessage({
        type: "success",
        message: `Consumer "${
          consumerToDelete.username || consumerToDelete.custom_id || consumerToDelete.id
        }" deleted successfully`,
      });
    } catch (err) {
      console.error("Failed to delete consumer", err);
      setToastMessage({ type: "error", message: "Failed to delete consumer" });
    } finally {
      setDeleteModalOpen(false);
      setConsumerToDelete(null);
    }
  };

  const allColumns = [
    {
      key: "username",
      label: "Username",
      render: row => (
        <button
          onClick={() => navigate(`/consumers/${row.id}`)}
          className="font-semibold text-[#000933] hover:text-blue-600 focus:outline-none truncate max-w-full block text-left"
          title={row.username}
        >
          {row.username || "-"}
        </button>
      ),
    },
    { key: "custom_id", label: "Custom ID", render: row => row.custom_id || "-" },
    {
      key: "tags",
      label: "Tags",
      render: row => (
        <div className="flex gap-1 flex-wrap" title={row.tags?.join(", ")}>
          {row.tags?.length > 0
            ? row.tags.map(tag => (
                <span key={tag} className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs border border-blue-100">
                  {tag}
                </span>
              ))
            : "-"}
        </div>
      ),
    },
    {
      key: "created_at",
      label: "Created At",
      render: row =>
        new Date(row.created_at * 1000).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
    },
  ];

  const columns = allColumns.filter(col => visibleColumns[col.key]);

  const actions = row => (
    <TableActionMenu>
      <button
        onClick={() => handleCopyID(row.id)}
        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
      >
        Copy ID
      </button>
      <button
        onClick={() => handleCopyJSON(row)}
        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
      >
        Copy JSON
      </button>
      <div className="border-t border-gray-100 my-1"></div>
      <button
        onClick={() => navigate(`/consumers/${row.id}`)}
        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
      >
        View Details
      </button>
      <button
        onClick={() => navigate(`/consumers/${row.id}/edit`)}
        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
      >
        Edit
      </button>
      <div className="border-t border-gray-100 my-1"></div>
      <button
        onClick={() => handleDeleteClick(row)}
        className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
      >
        Delete
      </button>
    </TableActionMenu>
  );

  const toggleColumn = key => {
    setVisibleColumns(prev => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("consumer_list_visible_columns", JSON.stringify(next));
      return next;
    });
  };

  const [columnSearch, setColumnSearch] = useState("");

  const filteredColumns = allColumns.filter(col => col.label.toLowerCase().includes(columnSearch.toLowerCase()));

  if (error) return <div className="text-red-500 p-4">{error}</div>;

  return (
    <div className="w-full relative p-8">
      {toastMessage && <Toast message={toastMessage.message || toastMessage} onClose={() => setToastMessage(null)} />}
      <div className="flex justify-between items-start mb-6">
        <h1 className="text-2xl font-medium text-[#000933]">Consumers</h1>
        {(activeTab !== "consumers" || consumers.length > 0) && (
          <div className="flex gap-3">
            <button
              onClick={() => setShowInfoSidebar(true)}
              className="p-2 text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition-colors"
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
            <Button onClick={() => navigate(activeTab === "consumers" ? "/consumers/new" : "/consumer-groups/new")}>
              {activeTab === "consumers" ? "+ New consumer" : "+ New consumer group"}
            </Button>
          </div>
        )}
      </div>
      <div className="mb-6 border-b border-gray-200">
        <div className="flex space-x-8">
          <button
            onClick={() => setActiveTab("consumers")}
            className={`pb-2 text-sm font-medium transition-colors relative ${
              activeTab === "consumers" ? "text-[#000933]" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Consumers
            {activeTab === "consumers" && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600"></div>}
          </button>
          <button
            onClick={() => setActiveTab("groups")}
            className={`pb-2 text-sm font-medium transition-colors relative ${
              activeTab === "groups" ? "text-[#000933]" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Consumer groups
            {activeTab === "groups" && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600"></div>}
          </button>
        </div>
      </div>

      {activeTab === "consumers" ? (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
          {consumers.length > 0 && (
            <div className="p-4 flex justify-between items-center">
              <div className="relative w-full">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-4 w-4 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-md leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="Filter..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="relative ml-4" ref={columnSelectorRef}>
                <button
                  onClick={() => setShowColumnSelector(!showColumnSelector)}
                  className={`p-2 rounded hover:bg-gray-100 transition-colors ${
                    showColumnSelector ? "bg-blue-50 text-blue-600" : "text-blue-600"
                  }`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-6 h-6"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 4.5v15m6-15v15m-10.875 0h15.75c.621 0 1.125-.504 1.125-1.125V5.625c0-.621-.504-1.125-1.125-1.125H4.125C3.504 4.5 3 5.004 3 5.625v12.75c0 .621.504 1.125 1.125 1.125z"
                    />
                  </svg>
                </button>

                {showColumnSelector && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg z-20 border border-gray-200 py-2">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                          <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                            />
                          </svg>
                        </div>
                        <input
                          type="text"
                          placeholder="Search columns"
                          className="w-full pl-8 pr-2 py-1 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-500"
                          value={columnSearch}
                          onChange={e => setColumnSearch(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="max-h-60 overflow-y-auto py-1">
                      {filteredColumns.map(col => (
                        <div key={col.key} className="px-4 py-2 hover:bg-gray-50">
                          <Checkbox
                            checked={visibleColumns[col.key]}
                            onChange={() => toggleColumn(col.key)}
                            label={col.label}
                          />
                        </div>
                      ))}
                      {filteredColumns.length === 0 && (
                        <div className="px-4 py-2 text-sm text-gray-500 text-center">No columns found</div>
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
          )}

          <AdvancedTable
            columns={columns}
            data={filteredConsumers}
            loading={loading}
            actions={actions}
            emptyMessage="No consumers found"
            emptyState={{
              title: "Create your first consumer",
              description:
                "Consumers represent users or applications that interact with your APIs through the Kong Gateway.",
              actionLabel: "New consumer",
              onAction: () => navigate("/consumers/new"),
            }}
          />
        </div>
      ) : (
        <ConsumerGroupList />
      )}
      <InfoSidebar
        isOpen={showInfoSidebar}
        onClose={() => setShowInfoSidebar(false)}
        title="Consumers"
        breadcrumbs={[{ label: "Consumers", link: "/consumers" }]}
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
      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        entityName={consumerToDelete?.username || consumerToDelete?.custom_id || consumerToDelete?.id}
        entityType="Consumer"
      />
    </div>
  );
};

export default ConsumerList;
