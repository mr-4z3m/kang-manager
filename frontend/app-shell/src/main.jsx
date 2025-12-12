import React, { Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'

// Lazy load remotes
const IamAuth = React.lazy(() => import('iamApp/Auth'))
const IamRbac = React.lazy(() => import('iamApp/Rbac'))
const DashboardOverview = React.lazy(() => import('dashboardApp/Overview'))
const DashboardLogs = React.lazy(() => import('dashboardApp/ActivityLogs'))
const KongManagerApp = React.lazy(() => import('kongManagerApp/App'))

// Helper to wrap content in Kong Manager Layout
// Since KongManagerApp has its own Routes, we might need to adjust how we compose this.
// Ideally, KongManagerApp should export its Layout component separately, or we use it as the shell.
// For now, let's assume KongManagerApp is the main entry and we mount it.
// But wait, if we mount KongManagerApp at /*, it takes over routing.
// We need KongManagerApp to be able to render children or specific slots.
//
// BETTER APPROACH:
// Let's make KongManagerApp handle the routing for its own internal pages,
// and for the "external" pages (Logs, Admin), we need to tell it to render them.
//
// However, since we can't easily pass components *into* a remote Route definition without complex setup,
// we will try to make App Shell render the Layout if possible, OR
// make KongManagerApp the "master" router.
//
// Given the user wants "Kong Manager style", let's try to use KongManagerApp as the main container.
// But KongManagerApp's Router is inside it.
//
// Let's try to expose `Layout` from `kong-manager-mfe` and use it here.
// But first, we need to update `kong-manager-mfe` to expose `Layout`.

function App() {
  // Mock Auth State (Replace with real auth logic later)
  const isAuthenticated = true; // TODO: Check token

  if (!isAuthenticated) {
    return (
      <Suspense fallback={<div>Loading...</div>}>
        <IamAuth />
      </Suspense>
    );
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<div>Loading Manager...</div>}>
        <Routes>
          {/* 
            We want KongManagerApp to handle the layout. 
            If KongManagerApp has a wildcard route *, it will catch everything.
            We need to inject our Dashboard/Admin routes INTO it.
            
            Since that's hard with simple federation, let's assume for this step
            we just mount KongManagerApp and let it handle its own routes.
            For Admin/Logs, we might need to mount them AT specific paths that KongManagerApp recognizes
            and renders a "RemoteComponent" placeholder.
            
            For now, let's just route to KongManagerApp for everything and see if the Sidebar links work.
            The Sidebar links point to /logs and /admin.
            If KongManagerApp has routes for /logs and /admin, it will render... what?
            It needs to render the remote content.
            
            So `kong-manager-mfe` needs to import `dashboardApp` and `iamApp`.
            
            Let's update `kong-manager-mfe` to consume the other remotes!
            This is the cleanest way to have a single "App" with a Sidebar.
          */}
          <Route path="/*" element={<KongManagerApp />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
