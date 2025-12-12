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

const UpstreamList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [upstreams, setUpstreams] = useState([]);
  const [filteredUpstreams, setFilteredUpstreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [toastMessage, setToastMessage] = useState(null);
  const [showInfoSidebar, setShowInfoSidebar] = useState(false);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [upstreamToDelete, setUpstreamToDelete] = useState(null);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState(() => {
    const saved = localStorage.getItem("upstream_list_visible_columns");
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      name: true,
      algorithm: true,
      slots: true,
      hash_on: true,
      hash_fallback: true,
      tags: true,
      created_at: true,
    };
  });
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const columnSelectorRef = useRef(null);
  const [columnSearch, setColumnSearch] = useState("");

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
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  useEffect(() => {
    fetchUpstreams();
  }, []);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredUpstreams(upstreams);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = upstreams.filter(upstream => {
        return Object.keys(visibleColumns).some(key => {
          if (!visibleColumns[key]) return false;
          let value = upstream[key];

          if (key === "created_at") {
            if (!value) return false;
            value = new Date(value * 1000).toLocaleDateString();
          } else if (key === "tags" && Array.isArray(value)) {
            return value.some(tag => tag.toLowerCase().includes(lowerTerm));
          }

          if (value == null) return false;
          return String(value).toLowerCase().includes(lowerTerm);
        });
      });
      setFilteredUpstreams(filtered);
    }
  }, [searchTerm, upstreams, visibleColumns]);

  const fetchUpstreams = async () => {
    try {
      const response = await client.get("/kong/upstreams");
      const data = response.data.data?.data || [];
      setUpstreams(data);
      setFilteredUpstreams(data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch upstreams");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyID = id => {
    navigator.clipboard.writeText(id);
    setToastMessage({ type: "success", message: "Upstream ID copied to clipboard" });
  };

  const handleCopyJSON = upstream => {
    navigator.clipboard.writeText(JSON.stringify(upstream, null, 2));
    setToastMessage({ type: "success", message: "Upstream JSON copied to clipboard" });
  };

  const handleDeleteClick = upstream => {
    setUpstreamToDelete(upstream);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!upstreamToDelete) return;

    try {
      await client.delete(`/kong/upstreams/${upstreamToDelete.id}`);
      setUpstreams(upstreams.filter(u => u.id !== upstreamToDelete.id));
      setFilteredUpstreams(filteredUpstreams.filter(u => u.id !== upstreamToDelete.id));
      setToastMessage({
        type: "success",
        message: `Upstream "${upstreamToDelete.name || upstreamToDelete.id}" deleted successfully`,
      });
    } catch (err) {
      console.error("Failed to delete upstream", err);
      setToastMessage({ type: "error", message: "Failed to delete upstream" });
    } finally {
      setDeleteModalOpen(false);
      setUpstreamToDelete(null);
    }
  };

  const toggleColumn = key => {
    setVisibleColumns(prev => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("upstream_list_visible_columns", JSON.stringify(next));
      return next;
    });
  };

  const allColumns = [
    {
      key: "name",
      label: "Name",
      flexGrow: 1,
      flexShrink: 1,
      render: row => (
        <button
          onClick={() => navigate(`/upstreams/${row.id}`)}
          className="font-semibold text-[#000933] hover:text-blue-600 focus:outline-none w-full truncate block text-left"
        >
          {row.name}
        </button>
      ),
    },
    { key: "algorithm", label: "Algorithm", flexGrow: 0, flexShrink: 2 },
    { key: "slots", label: "Slots", flexGrow: 0, flexShrink: 3 },
    { key: "hash_on", label: "Hash On", flexGrow: 0, flexShrink: 2 },
    { key: "hash_fallback", label: "Hash Fallback", flexGrow: 0, flexShrink: 2 },
    {
      key: "tags",
      label: "Tags",
      flexGrow: 1,
      flexShrink: 4,
      render: row => (
        <div className="flex gap-1 flex-wrap" title={row.tags?.join(", ")}>
          {row.tags?.length > 0
            ? row.tags.map(tag => (
                <span
                  key={tag}
                  title={tag}
                  className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs border border-blue-100 truncate max-w-[200px]"
                >
                  {tag}
                </span>
              ))
            : "-"}
        </div>
      ),
    },
    {
      key: "created_at",
      label: "Created",
      flexGrow: 0,
      flexShrink: 5,
      render: row => new Date(row.created_at * 1000).toLocaleDateString(),
    },
  ];

  const columns = allColumns.filter(col => visibleColumns[col.key]);
  const filteredColumns = allColumns.filter(col => col.label.toLowerCase().includes(columnSearch.toLowerCase()));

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
        onClick={() => navigate(`/upstreams/${row.id}/edit`)}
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

  if (error) return <div className="text-red-500 p-4">{error}</div>;

  return (
    <div className="w-full relative p-8">
      {toastMessage && <Toast message={toastMessage.message || toastMessage} onClose={() => setToastMessage(null)} />}

      <div className="flex justify-between items-start mb-6">
        <h1 className="text-2xl font-medium text-[#000933]">Upstreams</h1>
        {upstreams.length > 0 && (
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
            <Button onClick={() => navigate("/upstreams/new")}>+ New upstream</Button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        {upstreams.length > 0 && (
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
                    <input
                      type="text"
                      placeholder="Search columns"
                      className="w-full px-2 py-1 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-500"
                      value={columnSearch}
                      onChange={e => setColumnSearch(e.target.value)}
                    />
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
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <AdvancedTable
          columns={columns}
          data={filteredUpstreams}
          loading={loading}
          actions={actions}
          emptyMessage="No upstreams found"
          emptyState={{
            title: "Configure your first upstream",
            description:
              "Upstreams represent virtual hostnames for load balancing incoming requests over multiple services (targets).",
            actionLabel: "New upstream",
            onAction: () => navigate("/upstreams/new"),
          }}
        />
      </div>

      <InfoSidebar
        isOpen={showInfoSidebar}
        onClose={() => setShowInfoSidebar(false)}
        title="Upstreams"
        breadcrumbs={[{ label: "Upstreams", link: "/upstreams" }]}
      >
        <p className="mb-6">
          Upstreams sit between the Kong Gateway and your backend services (API servers). They handle load balancing and
          look up the backend service by hostname.
        </p>
      </InfoSidebar>

      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        entityName={upstreamToDelete?.name || upstreamToDelete?.id}
      />
    </div>
  );
};

export default UpstreamList;
