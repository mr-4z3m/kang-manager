import AuthApp from './modules/auth/AuthApp'
import RbacApp from './modules/rbac/RbacApp'

function App() {
  return (
    <div>
      <h1>IAM MFE (Dev Mode)</h1>
      <AuthApp />
      <RbacApp />
    </div>
  )
}

export default App
