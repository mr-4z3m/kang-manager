import ActivityLogApp from './modules/logs/ActivityLogApp'
import DashboardApp from './modules/overview/DashboardApp'

function App() {
  return (
    <div>
      <h1>Dashboard MFE (Dev Mode)</h1>
      <DashboardApp />
      <ActivityLogApp />
    </div>
  )
}

export default App
