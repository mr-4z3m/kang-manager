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
import { getPluginDisplayName } from "./pluginData";

// Import all plugin icons at build time for proper bundling in MFE context
const pluginIcons = import.meta.glob("../../assets/plugins/*.png", {
  eager: true,
  import: "default",
});

const getPluginIcon = pluginName => {
  // Try with -icon suffix first (standard naming convention)
  const iconKey = `../../assets/plugins/${pluginName}-icon.png`;
  if (pluginIcons[iconKey]) {
    return new URL(pluginIcons[iconKey], import.meta.url).href;
  }
  // Fallback to embedded SVG placeholder
  return null;
};

const PluginList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [plugins, setPlugins] = useState([]);
  const [filteredPlugins, setFilteredPlugins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [toastMessage, setToastMessage] = useState(null);
  const [showInfoSidebar, setShowInfoSidebar] = useState(false);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pluginToDelete, setPluginToDelete] = useState(null);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState(() => {
    const saved = localStorage.getItem("plugin_list_visible_columns");
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      name: true,
      applied_to: true,
      resource_name: true,
      enabled: true,
      ordering: true,
      tags: true,
    };
  });
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const columnSelectorRef = useRef(null);
  const [columnSearch, setColumnSearch] = useState("");

  // Store service and route names
  const [entityNames, setEntityNames] = useState({});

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
    fetchPlugins();
  }, []);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredPlugins(plugins);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = plugins.filter(plugin => {
        // Check resource name (service/route name)
        const resourceName = plugin.route
          ? entityNames[`route-${plugin.route.id}`]
          : plugin.service
          ? entityNames[`service-${plugin.service.id}`]
          : null;

        if (resourceName && resourceName.toLowerCase().includes(lowerTerm)) {
          return true;
        }

        // Check other visible columns
        return Object.keys(visibleColumns).some(key => {
          if (!visibleColumns[key]) return false;

          let value = plugin[key];

          if (key === "applied_to") {
            if (plugin.consumer) value = "Consumer";
            else if (plugin.route) value = "Route";
            else if (plugin.service) value = "Service";
            else value = "Global";
          } else if (key === "tags" && Array.isArray(value)) {
            return value.some(tag => tag.toLowerCase().includes(lowerTerm));
          }

          if (value == null) return false;
          return String(value).toLowerCase().includes(lowerTerm);
        });
      });
      setFilteredPlugins(filtered);
    }
  }, [searchTerm, plugins, visibleColumns, entityNames]);

  const fetchPlugins = async () => {
    try {
      const response = await client.get("/kong/plugins");
      const data = response.data.data?.data || [];
      setPlugins(data);
      setFilteredPlugins(data);

      // Fetch service and route names
      const names = {};
      await Promise.all(
        data.map(async plugin => {
          if (plugin.service?.id) {
            try {
              const serviceRes = await client.get(`/kong/services/${plugin.service.id}`);
              const serviceName = serviceRes.data?.data?.name || serviceRes.data?.name;
              names[`service-${plugin.service.id}`] = serviceName;
            } catch (e) {
              console.error("Failed to fetch service name", e);
            }
          }
          if (plugin.route?.id) {
            try {
              const routeRes = await client.get(`/kong/routes/${plugin.route.id}`);
              const routeName = routeRes.data?.data?.name || routeRes.data?.name;
              names[`route-${plugin.route.id}`] = routeName;
            } catch (e) {
              console.error("Failed to fetch route name", e);
            }
          }
        })
      );
      setEntityNames(names);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch plugins");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEnabled = async plugin => {
    try {
      const updatedPlugin = { ...plugin, enabled: plugin.enabled === false };
      await client.patch(`/kong/plugins/${plugin.id}`, {
        enabled: updatedPlugin.enabled,
      });

      setPlugins(plugins.map(p => (p.id === plugin.id ? updatedPlugin : p)));
      setFilteredPlugins(filteredPlugins.map(p => (p.id === plugin.id ? updatedPlugin : p)));
    } catch (err) {
      console.error("Failed to toggle plugin status", err);
    }
  };

  const handleDeleteClick = plugin => {
    setPluginToDelete(plugin);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!pluginToDelete) return;

    try {
      await client.delete(`/kong/plugins/${pluginToDelete.id}`);
      setPlugins(plugins.filter(p => p.id !== pluginToDelete.id));
      setFilteredPlugins(filteredPlugins.filter(p => p.id !== pluginToDelete.id));
      setToastMessage({
        type: "success",
        message: `Plugin "${pluginToDelete.name}" deleted successfully`,
      });
    } catch (err) {
      console.error("Failed to delete plugin", err);
      setToastMessage({ type: "error", message: "Failed to delete plugin" });
    } finally {
      setDeleteModalOpen(false);
      setPluginToDelete(null);
    }
  };

  const toggleColumn = key => {
    setVisibleColumns(prev => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("plugin_list_visible_columns", JSON.stringify(next));
      return next;
    });
  };

  const allColumns = [
    {
      key: "name",
      label: "Name",
      render: row => {
        const iconSrc = getPluginIcon(row.name);
        return (
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 h-8 w-8 rounded bg-gray-100 flex items-center justify-center border border-gray-200">
              {iconSrc ? (
                <img src={iconSrc} alt={row.name} className="h-5 w-5 opacity-70" />
              ) : (
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"
                  />
                </svg>
              )}
            </div>
            <button
              onClick={() => navigate(`/plugins/${row.id}`)}
              className="font-semibold text-[#000933] hover:text-blue-600 focus:outline-none text-left"
            >
              {getPluginDisplayName(row.name)}
            </button>
          </div>
        );
      },
    },
    {
      key: "applied_to",
      label: "Applied To",
      render: row => {
        let label = "Global";
        let className = "bg-gray-100 text-gray-700";

        if (row.consumer) {
          label = "Consumer";
          className = "bg-green-50 text-green-700 border-green-100";
        } else if (row.route) {
          label = "Route";
          className = "bg-yellow-50 text-yellow-700 border-yellow-100";
        } else if (row.service) {
          label = "Service";
          className = "bg-blue-50 text-blue-700 border-blue-100";
        } else {
          label = "Global";
          className = "bg-blue-50 text-blue-700 border-blue-100";
        }

        return <span className={`px-2 py-0.5 rounded text-xs font-medium border ${className}`}>{label}</span>;
      },
    },
    {
      key: "resource_name",
      label: "Resource Name",
      render: row => {
        let entityName = null;
        let entityLink = null;

        if (row.route) {
          entityName = entityNames[`route-${row.route.id}`] || row.route.id;
          entityLink = `/routes/${row.route.id}`;
        } else if (row.service) {
          entityName = entityNames[`service-${row.service.id}`] || row.service.id;
          entityLink = `/services/${row.service.id}`;
        }

        if (entityName && entityLink) {
          return (
            <button
              onClick={() => navigate(entityLink)}
              className="text-blue-600 hover:text-blue-800 font-medium text-sm focus:outline-none"
            >
              {entityName}
            </button>
          );
        }

        return <span className="text-gray-400">-</span>;
      },
    },
    {
      key: "enabled",
      label: "Enabled",
      render: row => (
        <button
          onClick={() => handleToggleEnabled(row)}
          className={`relative inline-flex h-6 w-12 items-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
            row.enabled !== false ? "bg-blue-600" : "bg-gray-200"
          }`}
        >
          <span
            className={`${
              row.enabled !== false ? "opacity-100" : "opacity-100"
            } absolute left-2 text-[10px] font-bold text-white transition-opacity`}
          >
            |
          </span>
          <span
            className={`${
              row.enabled !== false ? "opacity-0" : "opacity-100"
            } absolute right-2 text-[10px] font-bold text-gray-500 transition-opacity`}
          >
            O
          </span>
          <span
            className={`inline-block h-4 w-4 transform rounded bg-white transition-transform ${
              row.enabled !== false ? "translate-x-7" : "translate-x-1"
            }`}
          />
        </button>
      ),
    },
    {
      key: "ordering",
      label: "Ordering",
      render: () => (
        <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-medium border border-blue-100">
          Static
        </span>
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
                  className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs border border-blue-100 truncate max-w-full"
                >
                  {tag}
                </span>
              ))
            : "-"}
        </div>
      ),
    },
  ];

  const columns = allColumns.filter(col => visibleColumns[col.key]);
  const filteredColumns = allColumns.filter(col => col.label.toLowerCase().includes(columnSearch.toLowerCase()));

  const handleCopyID = id => {
    navigator.clipboard.writeText(id);
    setToastMessage({
      type: "success",
      message: "Plugin ID copied to clipboard",
    });
  };

  const handleCopyJSON = plugin => {
    navigator.clipboard.writeText(JSON.stringify(plugin, null, 2));
    setToastMessage({
      type: "success",
      message: "Plugin JSON copied to clipboard",
    });
  };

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
        onClick={() => navigate(`/plugins/${row.id}`)}
        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
      >
        View Details
      </button>
      <button
        onClick={() => navigate(`/plugins/${row.id}/edit`)}
        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
      >
        Edit
      </button>
      <button
        onClick={() => console.log("Configure Dynamic Ordering")}
        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
      >
        Configure Dynamic Ordering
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
      {toastMessage && (
        <Toast
          message={toastMessage.message || toastMessage}
          type={toastMessage.type || "success"}
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="flex justify-between items-start mb-6">
        <h1 className="text-2xl font-medium text-[#000933]">Plugins</h1>
        {plugins.length > 0 && (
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
            <Button onClick={() => navigate("/plugins/new")}>+ New plugin</Button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        {plugins.length > 0 && (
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
                placeholder="Filter by name"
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
          data={filteredPlugins}
          loading={loading}
          actions={actions}
          emptyMessage="No plugins found"
          emptyState={{
            title: "Configure your first plugin",
            description:
              "Plugins extend gateways functionalities, offering features like authentication, rate limiting, and request transformations to enhance security and performance.",
            actionLabel: "New plugin",
            onAction: () => navigate("/plugins/new"),
          }}
        />
      </div>

      <InfoSidebar
        isOpen={showInfoSidebar}
        onClose={() => setShowInfoSidebar(false)}
        title="Plugins"
        breadcrumbs={[
          { label: "Gateway Manager", link: "/" },
          { label: "Plugins", link: "/plugins" },
        ]}
      >
        <h3 className="text-lg font-bold text-[#000933] mb-2">What are Plugins?</h3>
        <p className="mb-6 text-gray-700">
          Think of Plugins as building blocks for your Kong Konnect experience. They add functionalities and
          flexibility, allowing you to create a custom-made API management environment that perfectly suits your needs.
        </p>
      </InfoSidebar>

      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        entityName={pluginToDelete?.name}
        entityType="Plugin"
      />
    </div>
  );
};

export default PluginList;
