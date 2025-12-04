import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  Calendar,
  MessageSquare,
  Settings,
  Bell,
  TrendingUp,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  Star,
  Edit3,
  Eye,
  LogOut,
  ChevronDown,
  DollarSign,
  Award,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles
} from 'lucide-react';
import { ENDPOINTS } from '../utils/api';
import apiClient from '../api/client';

interface DashboardStats {
  total_requests: number;
  pending_requests: number;
  accepted_requests: number;
  upcoming_events: number;
  completed_events: number;
}

interface ActivityItem {
  id: number;
  type: 'request' | 'response' | 'booking' | 'completion';
  title: string;
  description: string;
  time: string;
  icon: 'request' | 'check' | 'calendar' | 'star';
}

interface RecentRequest {
  id: number;
  title: string;
  event_date: string;
  status: string;
  created_at: string;
  organizer_name: string;
  speaker: {
    id: number;
    user_name: string;
  };
}

const HostDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [hostName, setHostName] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    total_requests: 0,
    pending_requests: 0,
    accepted_requests: 0,
    upcoming_events: 0,
    completed_events: 0
  });

  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>([]);
  const [recentRequests, setRecentRequests] = useState<RecentRequest[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await apiClient.get(ENDPOINTS.HOST_DASHBOARD);

        const { stats, recent_requests, profile } = response.data;
        setStats(stats);
        setRecentRequests(recent_requests);
        setHostName(profile.user.first_name || 'Host');

      } catch (error: any) {
        console.error('Error fetching dashboard data:', error);
        // API client interceptor will handle 401 redirects
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();

    // Get user info from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setHostName(user.first_name || 'Host');
    }

    // Close dropdown when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    localStorage.removeItem('userType');
    navigate('/host-login');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'declined': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-[#27465C]">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <Link to="/" className="text-2xl font-black text-black">
                C&I
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <button className="relative p-2 text-gray-500 hover:text-black">
                <Bell className="w-6 h-6" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              {/* Profile Dropdown */}
              <div className="relative" ref={profileMenuRef}>
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center space-x-3 hover:bg-gray-50 rounded-lg px-3 py-2 transition-colors"
                >
                  <div className="w-8 h-8 bg-[#27465C] rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-black font-medium">{hostName}</span>
                  <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-black">{hostName}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {JSON.parse(localStorage.getItem('user') || '{}').email}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/host/profile/edit');
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                    >
                      <User className="w-4 h-4" />
                      <span>View Profile</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/host/settings');
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Settings</span>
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
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Welcome Section */}
        <div className="mb-6 relative">
          <h1 className="text-lg md:text-xl font-black text-white mb-1">
            Welcome back, {hostName}!
          </h1>
          <p className="text-white/80 text-sm">Here's what's happening with your speaking opportunities today.</p>
        </div>

        {/* Stats Cards - Redesigned */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {/* Pending Requests Card */}
          <div className="bg-white rounded-xl p-3 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 hover:-translate-y-0.5">
            <div className="flex items-center space-x-2 mb-2">
              <div className="p-1.5 bg-[#27465C] rounded-lg shadow-sm">
                <Clock className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-xs font-bold text-gray-700">Pending Requests</h3>
            </div>
            <p className="text-2xl font-black text-[#27465C] text-center mt-1">{stats.pending_requests}</p>
          </div>

          {/* Upcoming Events Card */}
          <div className="bg-white rounded-xl p-3 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 hover:-translate-y-0.5">
            <div className="flex items-center space-x-2 mb-2">
              <div className="p-1.5 bg-[#27465C] rounded-lg shadow-sm">
                <Calendar className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-xs font-bold text-gray-700">Upcoming Events</h3>
            </div>
            <p className="text-2xl font-black text-[#27465C] text-center mt-1">{stats.upcoming_events}</p>
          </div>

          {/* Completed Events Card */}
          <div className="bg-white rounded-xl p-3 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 hover:-translate-y-0.5">
            <div className="flex items-center space-x-2 mb-2">
              <div className="p-1.5 bg-[#27465C] rounded-lg shadow-sm">
                <CheckCircle className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-xs font-bold text-gray-700">Completed Events</h3>
            </div>
            <p className="text-2xl font-black text-[#27465C] text-center mt-1">{stats.completed_events}</p>
          </div>

          {/* Total Requests Card */}
          <div className="bg-white rounded-xl p-3 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 hover:-translate-y-0.5">
            <div className="flex items-center space-x-2 mb-2">
              <div className="p-1.5 bg-[#27465C] rounded-lg shadow-sm">
                <Users className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-xs font-bold text-gray-700">Total Requests</h3>
            </div>
            <p className="text-2xl font-black text-[#27465C] text-center mt-1">{stats.total_requests}</p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent Requests - Takes 2 columns */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-xl overflow-hidden border border-gray-200">
              <div className="px-4 py-3 bg-gradient-to-r from-[#27465C] to-[#1e3a4a] border-b border-white/10">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-black text-white mb-0.5">Speaking Requests</h2>
                    <p className="text-white/80 text-xs">Manage your speaking opportunities</p>
                  </div>
                  <Link
                    to="/host/requests"
                    className="bg-white text-[#27465C] hover:bg-gray-100 font-medium text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center space-x-1"
                  >
                    <span>View All</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              <div className="divide-y divide-gray-100">
                {loading ? (
                  <div className="px-4 py-8 text-center text-gray-500">Loading requests...</div>
                ) : recentRequests.length === 0 ? (
                  <div className="px-4 py-8 text-center text-gray-500">No recent requests</div>
                ) : (
                  recentRequests.map((request) => (
                    <div key={request.id} className="px-4 py-3 hover:bg-gray-50 transition-all duration-200 group">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 pr-3">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-black text-black text-sm group-hover:text-[#27465C] transition-colors">{request.title}</h3>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${getStatusColor(request.status)}`}>
                              {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1.5 mb-1.5">
                            <User className="w-3 h-3 text-gray-400" />
                            <p className="text-xs font-medium text-gray-700">
                              {request.speaker?.user_name || 'Speaker'}
                            </p>
                          </div>
                          <div className="flex items-center space-x-3 text-xs text-gray-500">
                            <div className="flex items-center space-x-1">
                              <Calendar className="w-3 h-3" />
                              <span>{new Date(request.event_date).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>Requested {new Date(request.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <button
                            onClick={() => navigate(`/host/requests/${request.id}`)}
                            className="p-1.5 text-gray-400 hover:text-[#27465C] hover:bg-gray-100 rounded-lg transition-all"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions - Takes 1 column */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-xl overflow-hidden sticky top-4 border border-gray-200">
              <div className="px-4 py-3 bg-gradient-to-r from-[#27465C] to-[#1e3a4a] border-b border-white/10">
                <h3 className="text-lg font-black text-white mb-0.5">Quick Actions</h3>
                <p className="text-white/80 text-xs">Manage your bookings</p>
              </div>
              <div className="p-4 space-y-3">
                <Link
                  to="/find-speaker"
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-[#27465C] to-[#1e3a4a] hover:from-[#1e3a4a] hover:to-[#27465C] text-white rounded-lg transition-all shadow-md hover:shadow-lg"
                >
                  <div className="flex items-center space-x-2">
                    <Users className="w-5 h-5" />
                    <span className="font-bold">Find Speakers</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/host/requests"
                  className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 text-gray-900 rounded-lg transition-all"
                >
                  <div className="flex items-center space-x-2">
                    <MessageSquare className="w-5 h-5" />
                    <span className="font-bold">View All Requests</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/host/messages"
                  className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 text-gray-900 rounded-lg transition-all"
                >
                  <div className="flex items-center space-x-2">
                    <MessageSquare className="w-5 h-5" />
                    <span className="font-bold">Messages</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/host/profile/edit"
                  className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 text-gray-900 rounded-lg transition-all"
                >
                  <div className="flex items-center space-x-2">
                    <Settings className="w-5 h-5" />
                    <span className="font-bold">Edit Profile</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HostDashboard;