import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Settings, LogOut, ChevronDown } from 'lucide-react';

const ProfileButton: React.FC = () => {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Get user info from localStorage
    const role = localStorage.getItem('userType') || localStorage.getItem('userRole');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    setUserRole(role || '');
    setUserName(user.name || user.first_name || user.email?.split('@')[0] || 'User');

    // Close menu when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleViewProfile = () => {
    setShowMenu(false);
    if (userRole === 'speaker') {
      navigate('/speaker/profile/setup');
    } else if (userRole === 'host') {
      navigate('/host/profile/edit');
    }
  };

  const handleDashboard = () => {
    setShowMenu(false);
    if (userRole === 'speaker') {
      navigate('/speaker/dashboard');
    } else if (userRole === 'host') {
      navigate('/host/dashboard');
    }
  };

  // Only show if user is logged in
  const isLoggedIn = localStorage.getItem('access_token');
  if (!isLoggedIn) return null;

  return (
    <div className="flex items-center space-x-3">
      {/* Profile Menu */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setShowMenu(!showMenu)}
          className="flex items-center space-x-2 hover:bg-white/10 rounded-lg px-3 py-2 transition-colors"
        >
          <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-[#27465C]" />
          </div>
          <span className="text-white font-medium hidden sm:block">{userName}</span>
          <ChevronDown className={`w-4 h-4 text-white transition-transform ${showMenu ? 'rotate-180' : ''}`} />
        </button>

        {/* Dropdown Menu */}
        {showMenu && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-medium text-black capitalize">{userName}</p>
            <p className="text-xs text-gray-500 mt-1 capitalize">
              {userRole} Account
            </p>
          </div>

          <button
            onClick={handleDashboard}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
          >
            <User className="w-4 h-4" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={handleViewProfile}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
          >
            <Settings className="w-4 h-4" />
            <span>Profile Settings</span>
          </button>

          <div className="border-t border-gray-100 my-1"></div>

          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
        )}
      </div>
    </div>
  );
};

export default ProfileButton;
