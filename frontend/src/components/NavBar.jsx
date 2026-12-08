import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const homeRoute = !token
    ? '/'
    : role === 'admin'
    ? '/admin'
    : role === 'doctor'
    ? '/doctor'
    : '/my-appointments';

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to={homeRoute}>MediSlot</Link>
      </div>
      <div className="nav-links">
        {token ? (
          <>
            {role === 'patient' && (
              <>
                <Link to="/book" className="nav-link">Book Appointment</Link>
                <Link to="/my-appointments" className="nav-link">My Appointments</Link>
              </>
            )}
            {role === 'doctor' && (
              <Link to="/doctor" className="nav-link nav-link-doctor">Doctor Panel</Link>
            )}
            {role === 'admin' && (
              <Link to="/admin" className="nav-link nav-link-doctor">Admin Panel</Link>
            )}
            <div className="nav-user">
              <span className="user-info">{user?.name || user?.email || 'User'} ({role})</span>
              <button onClick={handleLogout} className="btn-logout">Logout</button>
            </div>
          </>
        ) : (
          <Link to="/" className="btn-login-link">Login</Link>
        )}
      </div>
    </nav>
  );
};

export default NavBar;
