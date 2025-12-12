import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import client from "../../api/client";
import AdvancedTable from "../../components/AdvancedTable";
import Button from "../../components/Button";
import Toast from "../../components/Toast";

const KeyList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [keys, setKeys] = useState([]);
  const [filteredKeys, setFilteredKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (location.state?.toastMessage) {
      setToastMessage(location.state.toastMessage);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  useEffect(() => {
    fetchKeys();
  }, []);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredKeys(keys);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = keys.filter(
        key =>
          (key.name && key.name.toLowerCase().includes(lowerTerm)) ||
          (key.kid && key.kid.toLowerCase().includes(lowerTerm))
      );
      setFilteredKeys(filtered);
    }
  }, [searchTerm, keys]);

  const fetchKeys = async () => {
    try {
      const response = await client.get("/kong/keys");
      const data = response.data.data?.data || [];
      setKeys(data);
      setFilteredKeys(data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch keys");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: "name",
      label: "Name",
      render: row => <span className="font-semibold text-[#000933]">{row.name}</span>,
    },
    { key: "kid", label: "KID" },
    {
      key: "set",
      label: "Key Set",
      render: row => row.set?.name || "-",
    },
    {
      key: "created_at",
      label: "Created",
      render: row => new Date(row.created_at * 1000).toLocaleDateString(),
    },
  ];

  if (error) return <div className="text-red-500 p-4">{error}</div>;

  return (
    <div className="w-full relative p-8">
      {toastMessage && <Toast message={toastMessage.message || toastMessage} onClose={() => setToastMessage(null)} />}

      <div className="flex justify-between items-start mb-6">
        <h1 className="text-2xl font-medium text-[#000933]">Keys</h1>
        {keys.length > 0 && <Button onClick={() => console.log("New Key")}>+ New key</Button>}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        {keys.length > 0 && (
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
          </div>
        )}

        <AdvancedTable
          columns={columns}
          data={filteredKeys}
          loading={loading}
          emptyMessage="No keys found"
          emptyState={{
            title: "Add your first key",
            description: "Keys are used for cryptographic operations such as signing and verification.",
            actionLabel: "New key",
            onAction: () => console.log("New Key"),
          }}
        />
      </div>
    </div>
  );
};

export default KeyList;
