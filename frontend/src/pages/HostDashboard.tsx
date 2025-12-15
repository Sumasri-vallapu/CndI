import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  Calendar,
  MessageSquare,
  Settings,
  Users,
  Clock,
  CheckCircle,
  Eye,
  LogOut,
  ChevronDown,
  TrendingUp,
  FileText,
  TrendingDown,
  Activity,
  ArrowUpRight
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ENDPOINTS } from '../utils/api';
import apiClient from '../api/client';

interface DashboardStats {
  total_requests: number;
  pending_requests: number;
  accepted_requests: number;
  upcoming_events: number;
  completed_events: number;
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

  const [recentRequests, setRecentRequests] = useState<RecentRequest[]>([]);
  const [trends, setTrends] = useState<any>({});
  const [requestsTrendData, setRequestsTrendData] = useState<any[]>([]);
  const [statusDistributionData, setStatusDistributionData] = useState<any[]>([]);
  const [activityData, setActivityData] = useState<any[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<any>({});

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await apiClient.get(ENDPOINTS.HOST_DASHBOARD);

        const { stats, trends, monthly_trend, status_distribution, weekly_activity, performance_metrics, recent_requests, profile } = response.data;

        setStats(stats);
        setTrends(trends);
        setRecentRequests(recent_requests);
        setHostName(profile.user.first_name || 'Host');

        // Set chart data
        setRequestsTrendData(monthly_trend || []);

        // Map status distribution with colors
        const statusColors: { [key: string]: string } = {
          'Pending': '#EAB308',
          'Accepted': '#22C55E',
          'Completed': '#3B82F6',
        };
        setStatusDistributionData((status_distribution || []).map((item: any) => ({
          ...item,
          color: statusColors[item.name] || '#6B7280'
        })));

        setActivityData(weekly_activity || []);
        setPerformanceMetrics(performance_metrics || {});

      } catch (error: any) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();

    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setHostName(user.first_name || 'Host');
    }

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
      case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'accepted': return 'bg-green-100 text-green-700 border-green-200';
      case 'declined': return 'bg-red-100 text-red-700 border-red-200';
      case 'confirmed': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-[#27465C] rounded flex items-center justify-center">
                  <span className="text-white font-bold text-sm">C&I</span>
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-gray-900">Connect & Inspire</h1>
                </div>
              </Link>
            </div>

            <div className="flex items-center space-x-2">
              {/* Quick Actions */}
              <Link
                to="/find-speaker"
                className="hidden md:flex items-center space-x-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Find Speakers"
              >
                <Users className="w-5 h-5" />
                <span className="text-sm font-medium">Find Speakers</span>
              </Link>

              <Link
                to="/host/requests"
                className="hidden md:flex items-center space-x-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="All Requests"
              >
                <FileText className="w-5 h-5" />
                <span className="text-sm font-medium">Requests</span>
              </Link>

              <Link
                to="/host/messages"
                className="relative p-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                title="Messages"
              >
                <MessageSquare className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full"></span>
              </Link>

              <div className="h-8 w-px bg-gray-300 mx-2"></div>

              <div className="relative" ref={profileMenuRef}>
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center space-x-2 px-3 py-2 rounded hover:bg-gray-100"
                >
                  <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center">
                    <User className="w-4 h-4 text-gray-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{hostName}</span>
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{hostName}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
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
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {/* Pending Requests */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs font-medium text-gray-600 mb-2">Pending Requests</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.pending_requests}</p>
              </div>
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs font-medium text-gray-600 mb-2">Upcoming Events</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.upcoming_events}</p>
              </div>
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Calendar className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </div>

          {/* Completed Events */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs font-medium text-gray-600 mb-2">Completed Events</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.completed_events}</p>
              </div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </div>

          {/* Total Requests */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs font-medium text-gray-600 mb-2">Total Requests</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.total_requests}</p>
              </div>
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Requests Trend Chart */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-6 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Booking Requests Trend</h3>
                <p className="text-sm text-gray-500 mt-1">Monthly request overview</p>
              </div>
              <button className="text-sm text-[#27465C] hover:text-[#1e3a4a] font-medium flex items-center self-start sm:self-auto">
                View Report <ArrowUpRight className="w-4 h-4 ml-1" />
              </button>
            </div>
            <div className="w-full overflow-x-auto">
              <div className="min-w-[400px]">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={requestsTrendData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" stroke="#6b7280" style={{ fontSize: '12px' }} />
                    <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="requests"
                      stroke="#27465C"
                      strokeWidth={3}
                      dot={{ fill: '#27465C', r: 5 }}
                      activeDot={{ r: 7 }}
                      name="Requests"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Status Distribution */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 overflow-hidden">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Request Status</h3>
              <p className="text-sm text-gray-500 mt-1">Current distribution</p>
            </div>
            <div className="flex justify-center">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-6 space-y-3">
              {statusDistributionData.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }}></div>
                    <span className="text-sm text-gray-600">{item.name}</span>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Weekly Activity & Performance Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Weekly Activity */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-6 overflow-hidden">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Weekly Activity</h3>
              <p className="text-sm text-gray-500 mt-1">Events scheduled this week</p>
            </div>
            <div className="w-full overflow-x-auto">
              <div className="min-w-[400px]">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={activityData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="day" stroke="#6b7280" style={{ fontSize: '12px' }} />
                    <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="events" fill="#27465C" radius={[8, 8, 0, 0]} name="Events" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Performance Metrics</h3>
              <p className="text-sm text-gray-500 mt-1">Key indicators</p>
            </div>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600 font-medium">Response Rate</span>
                  <span className="font-semibold text-gray-900">{performanceMetrics.response_rate || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div className="bg-green-600 h-2.5 rounded-full transition-all" style={{ width: `${performanceMetrics.response_rate || 0}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600 font-medium">Success Rate</span>
                  <span className="font-semibold text-gray-900">{performanceMetrics.success_rate || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div className="bg-blue-600 h-2.5 rounded-full transition-all" style={{ width: `${performanceMetrics.success_rate || 0}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600 font-medium">Avg. Response Time</span>
                  <span className="font-semibold text-gray-900">{performanceMetrics.avg_response_time || 0} hrs</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div className="bg-yellow-600 h-2.5 rounded-full transition-all" style={{ width: `${Math.min(100, (24 - (performanceMetrics.avg_response_time || 0)) / 24 * 100)}%` }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default HostDashboard;
