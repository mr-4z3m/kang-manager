import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import client from "../../api/client";
import AdvancedTable from "../../components/AdvancedTable";
import DeleteConfirmationModal from "../../components/DeleteConfirmationModal";
import Toast from "../../components/Toast";

const ConsumerGroupList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [groups, setGroups] = useState([]);
  const [filteredGroups, setFilteredGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [toastMessage, setToastMessage] = useState(null);

  // Menu state
  const [activeActionMenu, setActiveActionMenu] = useState(null);
  const [activeRow, setActiveRow] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const actionMenuRef = useRef(null);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState(null);

  useEffect(() => {
    const handleClickOutside = event => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target)) {
        setActiveActionMenu(null);
        setActiveRow(null);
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
    fetchGroups();
  }, []);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredGroups(groups);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = groups.filter(group => {
        return (
          group.name?.toLowerCase().includes(lowerTerm) ||
          group.id?.toLowerCase().includes(lowerTerm) ||
          (group.tags && group.tags.some(tag => tag.toLowerCase().includes(lowerTerm)))
        );
      });
      setFilteredGroups(filtered);
    }
  }, [searchTerm, groups]);

  const fetchGroups = async () => {
    try {
      const response = await client.get("/kong/consumer_groups");
      const data = response.data.data?.data || [];
      setGroups(data);
      setFilteredGroups(data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch consumer groups");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyID = id => {
    navigator.clipboard.writeText(id);
    setToastMessage({ type: "success", message: "Group ID copied to clipboard" });
    setActiveActionMenu(null);
    setActiveRow(null);
  };

  const handleCopyJSON = group => {
    navigator.clipboard.writeText(JSON.stringify(group, null, 2));
    setToastMessage({ type: "success", message: "Group JSON copied to clipboard" });
    setActiveActionMenu(null);
    setActiveRow(null);
  };

  const handleDeleteClick = group => {
    setGroupToDelete(group);
    setDeleteModalOpen(true);
    setActiveActionMenu(null);
    setActiveRow(null);
  };

  const handleConfirmDelete = async () => {
    if (!groupToDelete) return;

    try {
      await client.delete(`/kong/consumer_groups/${groupToDelete.id}`);
      setGroups(groups.filter(g => g.id !== groupToDelete.id));
      setFilteredGroups(filteredGroups.filter(g => g.id !== groupToDelete.id));
      setToastMessage({
        type: "success",
        message: `Consumer group "${groupToDelete.name || groupToDelete.id}" deleted successfully`,
      });
    } catch (err) {
      console.error("Failed to delete consumer group", err);
      setToastMessage({ type: "error", message: "Failed to delete consumer group" });
    } finally {
      setDeleteModalOpen(false);
      setGroupToDelete(null);
    }
  };

  const columns = [
    {
      key: "name",
      label: "Name",
      render: row => (
        <button
          onClick={() => navigate(`/consumer-groups/${row.id}`)}
          className="font-bold text-[#000933] hover:text-blue-600 focus:outline-none truncate max-w-full block text-left"
          title={row.name}
        >
          {row.name || "-"}
        </button>
      ),
    },
    {
      key: "tags",
      label: "Tags",
      render: row => (
        <div className="flex gap-1 flex-wrap" title={row.tags?.join(", ")}>
          {row.tags?.length > 0
            ? row.tags.map(tag => (
                <span
                  key={tag}
                  className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-medium border border-blue-100"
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

  const actions = row => (
    <div className="relative">
      <button
        onClick={e => {
          e.stopPropagation();
          if (activeActionMenu === row.id) {
            setActiveActionMenu(null);
            setActiveRow(null);
          } else {
            const rect = e.currentTarget.getBoundingClientRect();
            setMenuPosition({
              top: rect.bottom,
              left: rect.right,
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

  if (error) return <div className="text-red-500 p-4">{error}</div>;

  return (
    <div className="w-full relative p-8">
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        {toastMessage && <Toast message={toastMessage.message || toastMessage} onClose={() => setToastMessage(null)} />}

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
              placeholder="Filter by exact name or ID"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="ml-4">{/* Placeholder for column selector if needed */}</div>
        </div>

        <AdvancedTable
          columns={columns}
          data={filteredGroups}
          loading={loading}
          actions={actions}
          emptyMessage="No consumer groups found"
          emptyState={{
            title: "Configure your first consumer group",
            description:
              "Organize consumers into groups to easily apply policies like rate limiting and authentication across the entire group.",
            actionLabel: "New consumer group",
            onAction: () => navigate("/consumer-groups/new"),
            secondaryActionLabel: "Learn more",
            onSecondaryAction: () =>
              window.open("https://docs.konghq.com/gateway/latest/kong-enterprise/consumer-groups/", "_blank"),
            secondaryActionIcon: (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5 text-blue-600"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                />
              </svg>
            ),
            icon: (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-8 h-8 text-cyan-500"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            ),
          }}
        />

        <DeleteConfirmationModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
          entityName={groupToDelete?.name || groupToDelete?.id}
          entityType="Consumer Group"
        />

        {/* Action Menu Portal */}
        {activeActionMenu && activeRow && (
          <div
            ref={actionMenuRef}
            className="fixed bg-white rounded-md shadow-lg z-50 border border-gray-200 py-1 w-48"
            style={{
              top: `${menuPosition.top + 8}px`,
              left: `${menuPosition.left - 192}px`, // Align right edge (192px is width)
            }}
          >
            <button
              onClick={() => handleCopyID(activeRow.id)}
              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
            >
              Copy ID
            </button>
            <button
              onClick={() => handleCopyJSON(activeRow)}
              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
            >
              Copy JSON
            </button>
            <div className="border-t border-gray-100 my-1"></div>
            <button
              onClick={() => navigate(`/consumer-groups/${activeRow.id}`)}
              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
            >
              View Details
            </button>
            <button
              onClick={() => navigate(`/consumer-groups/${activeRow.id}/edit`)}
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
    </div>
  );
};

export default ConsumerGroupList;
