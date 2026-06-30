import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout, reset } from '../store/slices/authSlice';
import { LogOut, User, CompassIcon, ShieldAlert } from 'lucide-react';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const onLogout = () => {
    dispatch(logout());
    dispatch(reset());
    navigate('/');
  };

  return (
    <nav className="glass sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2">
        <CompassIcon className="w-6 h-6 text-brand" />
        <span className="text-2xl font-bold tracking-tight">Trust<span className="text-brand">Share</span></span>
      </Link>

      <div className="flex items-center gap-4">
        <Link to="/discover" className="text-gray-700 font-medium hover:text-primary-600 transition mr-2">
          Discover
        </Link>
        <Link to="/chat" className="text-gray-700 font-medium hover:text-primary-600 transition mr-2">
          Chat
        </Link>
        <Link to="/ai-check" className="text-brand font-medium hover:text-brand-hover transition mr-2 flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-brand animate-pulse"></span>
          AI Vision
        </Link>

        {user ? (
          <>
            {/* Notification Bell */}
            <NotificationBell />

            {user.role === 'admin' && (
              <Link to="/admin" className="flex items-center gap-2 text-brand font-black hover:scale-105 transition mr-4">
                <ShieldAlert className="w-5 h-5" />
                <span>Admin</span>
              </Link>
            )}

            <Link to="/dashboard" className="flex items-center gap-2 text-gray-700 hover:text-primary-600 transition">
              <User className="w-5 h-5" />
              <span className="font-medium">{user.name}</span>
            </Link>
            <button
              onClick={onLogout}
              className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gray-200 transition"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="text-gray-700 font-medium hover:text-primary-600 transition">
              Login
            </Link>
            <Link to="/register" className="bg-brand text-white px-5 py-2 rounded-full font-semibold hover:bg-brand-hover shadow-md transition transform hover:scale-105">
              Sign Up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
