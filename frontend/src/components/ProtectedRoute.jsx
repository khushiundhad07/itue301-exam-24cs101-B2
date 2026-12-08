import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// No token -> go to login. Wrong role -> go to My Parcels.
function ProtectedRoute({ children, role }) {
  const auth = useAuth();

  if (!auth.token) {
    return <Navigate to="/" replace />;
  }
  if (role && auth.role !== role) {
    return <Navigate to="/my-parcels" replace />;
  }
  return children;
}

export default ProtectedRoute;
