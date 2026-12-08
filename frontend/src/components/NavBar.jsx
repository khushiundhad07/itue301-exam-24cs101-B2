import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <strong>SwiftParcel</strong>
      {token ? (
        <>
          <Link to="/book">Book Parcel</Link>
          <Link to="/my-parcels">My Parcels</Link>
          {role === 'agent' && <Link to="/agent">Agent Panel</Link>}
          <span className="nav-user">{customer?.name}</span>
          <button onClick={handleLogout}>Logout</button>
        </>
      ) : (
        <Link to="/">Login</Link>
      )}
    </nav>
  );
}

export default NavBar;
