import React, { Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import { ConnectorProvider } from "./context/ConnectorContext";
import CaCertificateList from "./modules/certificates/CaCertificateList";
import CertificateList from "./modules/certificates/CertificateList";
import ConsumerDetails from "./modules/consumers/ConsumerDetails";
import ConsumerForm from "./modules/consumers/ConsumerForm";
import ConsumerGroupDetails from "./modules/consumers/ConsumerGroupDetails";
import ConsumerGroupForm from "./modules/consumers/ConsumerGroupForm";
import ConsumerList from "./modules/consumers/ConsumerList";
import KeyList from "./modules/keys/KeyList";
import KeySetList from "./modules/keys/KeySetList";
import OverviewApp from "./modules/overview/OverviewApp";
import PluginConfiguration from "./modules/plugins/PluginConfiguration";
import PluginDetails from "./modules/plugins/PluginDetails";
import PluginList from "./modules/plugins/PluginList";
import PluginSelection from "./modules/plugins/PluginSelection";
import SniList from "./modules/snis/SniList";
import UpstreamList from "./modules/upstreams/UpstreamList";
import VaultList from "./modules/vaults/VaultList";
const CredentialForm = React.lazy(() => import("./modules/consumers/CredentialForm"));
const ServiceList = React.lazy(() => import("./modules/gateway/ServiceList"));
const ServiceForm = React.lazy(() => import("./modules/gateway/ServiceForm"));
const ServiceDetails = React.lazy(() => import("./modules/gateway/ServiceDetails"));
const RouteForm = React.lazy(() => import("./modules/gateway/RouteForm"));
const RouteList = React.lazy(() => import("./modules/gateway/RouteList"));
const RouteDetails = React.lazy(() => import("./modules/gateway/RouteDetails"));
const UpstreamForm = React.lazy(() => import("./modules/upstreams/UpstreamForm"));

// Lazy load remotes
const DashboardLogs = React.lazy(() => import("dashboardApp/ActivityLogs"));
const IamRbac = React.lazy(() => import("iamApp/Rbac"));
const IamAuth = React.lazy(() => import("iamApp/Auth"));

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

import { useEffect, useState } from "react";
import client from "./api/client";
import { useConnector } from "./context/ConnectorContext";
import Register from "./modules/auth/Register";
import Setup from "./modules/setup/Setup";

const AppContent = () => {
  const { connectors, loading: connectorsLoading } = useConnector();
  const [isInitialized, setIsInitialized] = useState(null);
  const [initLoading, setInitLoading] = useState(true);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const checkInit = async () => {
      try {
        const response = await client.get("/auth/init-check");
        setIsInitialized(response.data.data.initialized);
      } catch (error) {
        console.error("Failed to check initialization status:", error);
        // Fallback to true to avoid getting stuck on register if API fails
        setIsInitialized(true);
      } finally {
        setInitLoading(false);
      }
    };

    checkInit();
  }, []);

  if (initLoading || connectorsLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading configuration...</div>;
  }

  // 1. If not initialized (no users), show Register
  if (isInitialized === false) {
    return (
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/register" replace />} />
      </Routes>
    );
  }

  // 2. If initialized but no token, show Login
  if (!token) {
    return (
      <Routes>
        <Route
          path="/login"
          element={
            <Suspense fallback={<div>Loading Login...</div>}>
              <IamAuth />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // 3. If logged in but no connectors, show Setup
  if (connectors.length === 0) {
    return (
      <Routes>
        <Route path="/setup" element={<Setup />} />
        <Route path="*" element={<Navigate to="/setup" replace />} />
      </Routes>
    );
  }

  // 4. Main App
  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/register" element={<Navigate to="/" replace />} />

      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<OverviewApp />} />
                <Route path="/services" element={<ServiceList />} />
                <Route path="/services/new" element={<ServiceForm />} />
                <Route path="/services/:serviceId" element={<ServiceDetails />} />
                <Route path="/services/:serviceId/edit" element={<ServiceForm />} />
                <Route path="/services/:serviceId/routes/new" element={<RouteForm />} />
                <Route path="/routes/new" element={<RouteForm />} />
                <Route path="/routes" element={<RouteList />} />
                <Route path="/routes/:routeId" element={<RouteDetails />} />
                <Route path="/routes/:routeId/edit" element={<RouteForm />} />
                <Route path="/services/:serviceId/routes/:routeId/edit" element={<RouteForm />} />
                <Route path="/consumers" element={<ConsumerList />} />
                <Route path="/consumers/new" element={<ConsumerForm />} />
                <Route path="/consumers/:id" element={<ConsumerDetails />} />
                <Route path="/consumers/:id/credentials/:plugin/new" element={<CredentialForm />} />
                <Route path="/consumers/:id/credentials/:plugin/:credentialId/edit" element={<CredentialForm />} />
                <Route path="/consumers/:id/edit" element={<ConsumerForm />} />
                <Route path="/consumer-groups/new" element={<ConsumerGroupForm />} />
                <Route path="/consumer-groups/:id" element={<ConsumerGroupDetails />} />
                <Route path="/consumer-groups/:id/edit" element={<ConsumerGroupForm />} />
                <Route path="/plugins" element={<PluginList />} />
                <Route path="/plugins/new" element={<PluginSelection />} />
                <Route path="/plugins/:pluginId/new" element={<PluginConfiguration />} />
                <Route path="/plugins/:pluginId/edit" element={<PluginConfiguration />} />
                <Route path="/plugins/:pluginId" element={<PluginDetails />} />
                <Route path="/upstreams" element={<UpstreamList />} />
                <Route path="/upstreams/new" element={<UpstreamForm />} />
                <Route path="/upstreams/:upstreamId" element={<UpstreamForm />} />
                <Route path="/upstreams/:upstreamId/edit" element={<UpstreamForm />} />
                <Route path="/certificates" element={<CertificateList />} />
                <Route path="/ca-certificates" element={<CaCertificateList />} />
                <Route path="/snis" element={<SniList />} />
                <Route path="/vaults" element={<VaultList />} />
                <Route path="/keys" element={<KeyList />} />
                <Route path="/key-sets" element={<KeySetList />} />
                <Route
                  path="/logs"
                  element={
                    <Suspense fallback={<div>Loading Logs...</div>}>
                      <DashboardLogs />
                    </Suspense>
                  }
                />
                <Route
                  path="/admin/*"
                  element={
                    <Suspense fallback={<div>Loading Admin...</div>}>
                      <IamRbac />
                    </Suspense>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

function App() {
  return (
    <ConnectorProvider>
      <AppContent />
    </ConnectorProvider>
  );
}

export default App;
