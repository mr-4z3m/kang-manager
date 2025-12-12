import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import client from "../../api/client";
import AdvancedTable from "../../components/AdvancedTable";
import Button from "../../components/Button";
import Toast from "../../components/Toast";

const CaCertificateList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [certificates, setCertificates] = useState([]);
  const [filteredCertificates, setFilteredCertificates] = useState([]);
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
    fetchCertificates();
  }, []);

  useEffect(() => {
    if (!searchTerm) {
      setFilteredCertificates(certificates);
    } else {
      const lowerTerm = searchTerm.toLowerCase();
      const filtered = certificates.filter(cert => cert.id && cert.id.toLowerCase().includes(lowerTerm));
      setFilteredCertificates(filtered);
    }
  }, [searchTerm, certificates]);

  const fetchCertificates = async () => {
    try {
      const response = await client.get("/kong/ca_certificates");
      const data = response.data.data?.data || [];
      setCertificates(data);
      setFilteredCertificates(data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch CA certificates");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: "id",
      label: "ID",
      render: row => <span className="font-mono text-xs">{row.id}</span>,
    },
    {
      key: "tags",
      label: "Tags",
      render: row => row.tags?.join(", ") || "-",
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
        <h1 className="text-2xl font-medium text-[#000933]">CA Certificates</h1>
        {certificates.length > 0 && (
          <Button onClick={() => console.log("New CA Certificate")}>+ New CA certificate</Button>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        {certificates.length > 0 && (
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
          data={filteredCertificates}
          loading={loading}
          emptyMessage="No CA certificates found"
          emptyState={{
            title: "Add your first CA certificate",
            description: "CA certificates are used to verify the validity of client or server certificates.",
            actionLabel: "New CA certificate",
            onAction: () => console.log("New CA Certificate"),
          }}
        />
      </div>
    </div>
  );
};

export default CaCertificateList;
