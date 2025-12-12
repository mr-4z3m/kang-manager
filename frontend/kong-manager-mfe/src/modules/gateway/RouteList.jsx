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

const RouteList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [routes, setRoutes] = useState([]);
  const [filteredRoutes, setFilteredRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [toastMessage, setToastMessage] = useState(null);
  const [showInfoSidebar, setShowInfoSidebar] = useState(false);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [routeToDelete, setRouteToDelete] = useState(null);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState(() => {
    const saved = localStorage.getItem("route_list_visible_columns");
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      name: true,
      protocols: true,
      hosts: true,
      service_name: true,
      methods: false,
      paths: true,
      expression: false,
      tags: true,
      updated_at: true,
      created_at: false,
    };
  });
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const columnSelectorRef = useRef(null);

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
    fetchRoutes();
  }, []);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredRoutes(routes);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = routes.filter(route => {
        return Object.keys(visibleColumns).some(key => {
          if (!visibleColumns[key]) return false;

          let value = route[key];

          if (key === "updated_at" || key === "created_at") {
            if (!value) return false;
            value = new Date(value * 1000).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
          } else if (
            (key === "protocols" || key === "methods" || key === "hosts" || key === "paths" || key === "tags") &&
            Array.isArray(value)
          ) {
            return value.some(item => item.toLowerCase().includes(lowerTerm));
          }

          if (value == null) return false;
          return String(value).toLowerCase().includes(lowerTerm);
        });
      });
      setFilteredRoutes(filtered);
    }
  }, [searchTerm, routes, visibleColumns]);

  const fetchRoutes = async () => {
    try {
      const [routesRes, servicesRes] = await Promise.all([client.get("/kong/routes"), client.get("/kong/services")]);

      const routesData = routesRes.data.data?.data || [];
      const servicesData = servicesRes.data.data?.data || [];

      const serviceMap = servicesData.reduce((acc, service) => {
        acc[service.id] = service.name || service.id;
        return acc;
      }, {});

      const enrichedRoutes = routesData.map(route => ({
        ...route,
        service_name: route.service?.id ? serviceMap[route.service.id] : null,
      }));

      setRoutes(enrichedRoutes);
      setFilteredRoutes(enrichedRoutes);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch routes");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyID = id => {
    navigator.clipboard.writeText(id);
    setToastMessage({ type: "success", message: "Route ID copied to clipboard" });
  };

  const handleCopyJSON = route => {
    navigator.clipboard.writeText(JSON.stringify(route, null, 2));
    setToastMessage({ type: "success", message: "Route JSON copied to clipboard" });
  };

  const handleDeleteClick = route => {
    setRouteToDelete(route);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!routeToDelete) return;

    try {
      await client.delete(`/kong/routes/${routeToDelete.id}`);
      setRoutes(routes.filter(r => r.id !== routeToDelete.id));
      setFilteredRoutes(filteredRoutes.filter(r => r.id !== routeToDelete.id));
      setToastMessage({
        type: "success",
        message: `Route "${routeToDelete.name || routeToDelete.id}" deleted successfully`,
      });
    } catch (err) {
      console.error("Failed to delete route", err);
      setToastMessage({ type: "error", message: "Failed to delete route" });
    } finally {
      setDeleteModalOpen(false);
      setRouteToDelete(null);
    }
  };

  const allColumns = [
    {
      key: "name",
      label: "Name",
      flexGrow: 1,
      flexShrink: 6, // Priority 2
      render: row => (
        <button
          onClick={() => navigate(`/routes/${row.id}`)}
          className="font-semibold text-[#000933] hover:text-blue-600 focus:outline-none truncate max-w-full block text-left"
          title={row.name}
        >
          {row.name || "-"}
        </button>
      ),
    },
    {
      key: "protocols",
      label: "Protocols",
      flexGrow: 0,
      flexShrink: 3, // Priority 6
      render: row => (
        <div className="flex gap-1 flex-wrap">
          {row.protocols?.map(p => (
            <span key={p} className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
              {p}
            </span>
          )) || "-"}
        </div>
      ),
    },
    {
      key: "hosts",
      label: "Hosts",
      flexGrow: 1,
      flexShrink: 8, // Priority 1 (highest shrink factor)
      render: row => (
        <div className="truncate w-full" title={row.hosts?.join(", ")}>
          {row.hosts?.join(", ") || "-"}
        </div>
      ),
    },
    {
      key: "service_name",
      label: "Gateway Service",
      flexGrow: 1,
      flexShrink: 5,
      render: row => (
        <div className="truncate w-full" title={row.service_name}>
          {row.service?.id ? (
            <button
              onClick={() => navigate(`/services/${row.service.id}`)}
              className="text-blue-600 hover:text-blue-800 hover:underline truncate"
            >
              {row.service_name || row.service.id}
            </button>
          ) : (
            "-"
          )}
        </div>
      ),
    },
    {
      key: "methods",
      label: "Methods",
      flexGrow: 0,
      flexShrink: 5, // Priority 4
      render: row => (
        <div className="flex gap-1 flex-wrap">
          {row.methods?.map(m => {
            let colorClass = "bg-gray-100 text-gray-700";
            if (m === "GET") colorClass = "bg-blue-50 text-blue-700";
            else if (m === "POST") colorClass = "bg-green-50 text-green-700";
            else if (m === "PUT") colorClass = "bg-yellow-50 text-yellow-700";
            else if (m === "DELETE") colorClass = "bg-red-50 text-red-700";
            else if (m === "PATCH") colorClass = "bg-cyan-50 text-cyan-700";
            else if (m === "OPTIONS") colorClass = "bg-purple-50 text-purple-700";

            return (
              <span
                key={m}
                className={`uppercase text-xs font-bold px-2 py-1 rounded border border-transparent ${colorClass}`}
              >
                {m}
              </span>
            );
          }) || "-"}
        </div>
      ),
    },
    {
      key: "paths",
      label: "Paths",
      flexGrow: 0,
      flexShrink: 8, // Priority 3
      render: row => (
        <div className="flex flex-col gap-1 items-start" title={row.paths?.join(", ")}>
          {row.paths?.map(p => (
            <span
              key={p}
              title={p}
              className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs font-mono border border-gray-200 truncate max-w-[300px]"
            >
              {p}
            </span>
          )) || "-"}
        </div>
      ),
    },
    {
      key: "expression",
      label: "Expression",
      flexGrow: 1,
      flexShrink: 1, // Lowest priority
      render: row => (
        <div className="truncate w-full" title={row.expression}>
          {row.expression || "-"}
        </div>
      ),
    },
    {
      key: "tags",
      label: "Tags",
      flexGrow: 1,
      flexShrink: 2, // Priority 7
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
      key: "updated_at",
      label: "Last Modified",
      flexGrow: 0,
      flexShrink: 4, // Priority 5
      format: row =>
        new Date(row.updated_at * 1000).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      render: row => {
        const date = new Date(row.updated_at * 1000).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        return (
          <div className="truncate w-full" title={date}>
            {date}
          </div>
        );
      },
    },
    {
      key: "created_at",
      label: "Created At",
      flexGrow: 0,
      flexShrink: 4, // Priority 5
      format: row =>
        new Date(row.created_at * 1000).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      render: row => {
        const date = new Date(row.created_at * 1000).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        return (
          <div className="truncate w-full" title={date}>
            {date}
          </div>
        );
      },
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
        onClick={() => navigate(`/routes/${row.id}`)}
        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-blue-600"
      >
        View Details
      </button>
      <button
        onClick={() => navigate(`/routes/${row.id}/edit`)}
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
      localStorage.setItem("route_list_visible_columns", JSON.stringify(next));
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
        <h1 className="text-2xl font-medium text-[#000933]">Routes</h1>
        {routes.length > 0 && (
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
            <Button onClick={() => navigate("/routes/new")}>+ New Route</Button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        {routes.length > 0 && (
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
          data={filteredRoutes}
          loading={loading}
          actions={actions}
          layoutMode="flex"
          emptyMessage="No routes found"
          emptyState={{
            title: "Configure your first route",
            description:
              "Routes direct incoming API requests to the appropriate gateway service based on paths, methods, and headers, ensuring efficient traffic flow.",
            actionLabel: "New route",
            onAction: () => navigate("/routes/new"),
            icon: (
              <svg className="w-8 h-8 text-cyan-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            ),
          }}
        />
      </div>

      <InfoSidebar
        isOpen={showInfoSidebar}
        onClose={() => setShowInfoSidebar(false)}
        title="Routes"
        breadcrumbs={[{ label: "Routes", link: "/routes" }]}
      >
        <p className="mb-6">
          Routes define the path (URL) that users take to access your backend service through the Kong Gateway. It acts
          like a map, directing incoming requests to the appropriate gateway service based on specific rules. You can
          configure aspects like:
        </p>
        <ul className="space-y-4 list-disc pl-5">
          <li>
            <span className="font-bold text-black">Path:</span> The specific URL users will use to access your API
            (e.g., /api/data).
          </li>
          <li>
            <span className="font-bold text-black">Methods:</span> The HTTP methods allowed (GET, POST, PUT, etc.).
          </li>
          <li>
            <span className="font-bold text-black">Matching Rules:</span> Conditions for routing requests to a specific
            service (e.g., based on headers or parameters).
          </li>
        </ul>
      </InfoSidebar>

      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        entityName={routeToDelete?.name || routeToDelete?.id}
        entityType="Route"
      />
    </div>
  );
};

export default RouteList;
