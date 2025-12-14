import { useNavigate, Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  User,
  Settings,
  LogOut,
  ChevronDown,
  Calendar,
  Clock,
  MapPin,
  Users,
  DollarSign,
  CheckCircle,
  XCircle,
  MessageSquare,
  Star,
  FileText,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Activity
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ENDPOINTS } from '../utils/api';
import apiClient from '../api/client';

interface EventRequest {
  id: number;
  title: string;
  event_date: string;
  duration_minutes: number;
  location: string;
  audience_size: number;
  status: string;
  created_at: string;
  organizer_name: string;
  event_type: string;
  requested_price: number | null;
}

interface DashboardStats {
  total_requests: number;
  pending_requests: number;
  accepted_requests: number;
  upcoming_events: number;
  completed_events: number;
  average_rating: number;
}

export default function SpeakerDashboard() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<EventRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [speakerName, setSpeakerName] = useState('');
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const [stats, setStats] = useState<DashboardStats>({
    total_requests: 0,
    pending_requests: 0,
    accepted_requests: 0,
    upcoming_events: 0,
    completed_events: 0,
    average_rating: 0
  });

  const [trends, setTrends] = useState<any>({});
  const [earningsData, setEarningsData] = useState<any[]>([]);
  const [statusDistributionData, setStatusDistributionData] = useState<any[]>([]);
  const [weeklyActivityData, setWeeklyActivityData] = useState<any[]>([]);
  const [ratingTrendData, setRatingTrendData] = useState<any[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<any>({});

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await apiClient.get(ENDPOINTS.SPEAKER_DASHBOARD);

        const { stats, trends, monthly_data, status_distribution, weekly_activity, rating_trend, performance_metrics, recent_requests, profile } = response.data;

        setStats(stats);
        setTrends(trends);
        setRequests(recent_requests);
        setSpeakerName(`${profile.user.first_name} ${profile.user.last_name}`.trim() || 'Speaker');

        // Set chart data
        setEarningsData(monthly_data || []);
        setWeeklyActivityData(weekly_activity || []);
        setRatingTrendData(rating_trend || []);

        // Map status distribution with colors
        const statusColors: { [key: string]: string } = {
          'Pending': '#EAB308',
          'Accepted': '#22C55E',
          'Upcoming': '#3B82F6',
          'Completed': '#8B5CF6',
        };
        setStatusDistributionData((status_distribution || []).map((item: any) => ({
          ...item,
          color: statusColors[item.name] || '#6B7280'
        })));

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
      setSpeakerName(user.first_name || 'Speaker');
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
    navigate('/speaker-login');
  };

  const handleRequestAction = (requestId: number) => {
    navigate(`/speaker/requests/${requestId}`);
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
                  <p className="text-xs text-gray-500">Speaker Dashboard</p>
                </div>
              </Link>
            </div>

            <div className="flex items-center space-x-2">
              {/* Quick Actions */}
              <Link
                to="/speaker/profile-setup"
                className="hidden md:flex items-center space-x-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Edit Profile"
              >
                <User className="w-5 h-5" />
                <span className="text-sm font-medium">Profile</span>
              </Link>

              <Link
                to={`/speaker/calendar/${JSON.parse(localStorage.getItem('user') || '{}').id || ''}`}
                className="hidden md:flex items-center space-x-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Manage Calendar"
              >
                <Calendar className="w-5 h-5" />
                <span className="text-sm font-medium">Calendar</span>
              </Link>

              <Link
                to="/speaker/requests"
                className="hidden md:flex items-center space-x-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="All Requests"
              >
                <FileText className="w-5 h-5" />
                <span className="text-sm font-medium">Requests</span>
              </Link>

              <Link
                to="/speaker/messages"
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
                  <span className="text-sm font-medium text-gray-700">{speakerName}</span>
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{speakerName}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {JSON.parse(localStorage.getItem('user') || '{}').email}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/speaker/profile-setup');
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                    >
                      <User className="w-4 h-4" />
                      <span>View Profile</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/speaker/settings');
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900">Dashboard</h2>
          <p className="text-sm text-gray-600 mt-1">Manage your speaking requests and events</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Pending Requests */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Requests</p>
                <p className="text-3xl font-semibold text-gray-900 mt-2">{stats.pending_requests}</p>
                <div className="flex items-center mt-2 text-sm">
                  {trends.pending_requests >= 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-600 mr-1" />
                  )}
                  <span className={`${trends.pending_requests >= 0 ? 'text-green-600' : 'text-red-600'} font-medium`}>
                    {Math.abs(trends.pending_requests || 0)}%
                  </span>
                  <span className="text-gray-500 ml-1">vs last week</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Upcoming Events</p>
                <p className="text-3xl font-semibold text-gray-900 mt-2">{stats.upcoming_events}</p>
                <div className="flex items-center mt-2 text-sm">
                  {trends.upcoming_events >= 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-600 mr-1" />
                  )}
                  <span className={`${trends.upcoming_events >= 0 ? 'text-green-600' : 'text-red-600'} font-medium`}>
                    {Math.abs(trends.upcoming_events || 0)}%
                  </span>
                  <span className="text-gray-500 ml-1">vs last month</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          {/* Completed Events */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completed Events</p>
                <p className="text-3xl font-semibold text-gray-900 mt-2">{stats.completed_events}</p>
                <div className="flex items-center mt-2 text-sm">
                  {trends.completed_events >= 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-600 mr-1" />
                  )}
                  <span className={`${trends.completed_events >= 0 ? 'text-green-600' : 'text-red-600'} font-medium`}>
                    {Math.abs(trends.completed_events || 0)}%
                  </span>
                  <span className="text-gray-500 ml-1">vs last month</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          {/* Average Rating */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Rating</p>
                <p className="text-3xl font-semibold text-gray-900 mt-2">{stats.average_rating.toFixed(1)}</p>
                <div className="flex items-center mt-2 text-sm">
                  {trends.average_rating >= 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-600 mr-1" />
                  )}
                  <span className={`${trends.average_rating >= 0 ? 'text-green-600' : 'text-red-600'} font-medium`}>
                    {trends.average_rating >= 0 ? '+' : ''}{trends.average_rating || 0}
                  </span>
                  <span className="text-gray-500 ml-1">from last month</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <Star className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Earnings & Events Trend */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Earnings & Events Trend</h3>
                <p className="text-sm text-gray-500 mt-1">Monthly performance overview</p>
              </div>
              <button className="text-sm text-[#27465C] hover:text-[#1e3a4a] font-medium flex items-center">
                View Details <ArrowUpRight className="w-4 h-4 ml-1" />
              </button>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={earningsData}>
                <defs>
                  <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#27465C" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#27465C" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0}/>
                  </linearGradient>
                </defs>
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
                  formatter={(value: any, name: string) => {
                    if (name === 'earnings') return [`₹${value.toLocaleString()}`, 'Earnings'];
                    return [value, 'Events'];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="earnings"
                  stroke="#27465C"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorEarnings)"
                  name="Earnings (₹)"
                />
                <Area
                  type="monotone"
                  dataKey="events"
                  stroke="#22C55E"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorEvents)"
                  name="Events"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Request Status Distribution */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Request Status</h3>
            <p className="text-sm text-gray-500 mb-6">Current distribution</p>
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
            <div className="mt-4 space-y-2">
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
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Weekly Activity</h3>
                <p className="text-sm text-gray-500 mt-1">Speaking sessions this week</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyActivityData}>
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
                <Bar dataKey="sessions" fill="#27465C" radius={[8, 8, 0, 0]} name="Sessions" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Performance Metrics */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Performance Metrics</h3>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Acceptance Rate</span>
                  <span className="font-semibold text-gray-900">{performanceMetrics.acceptance_rate || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-green-600 h-2 rounded-full" style={{ width: `${performanceMetrics.acceptance_rate || 0}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Completion Rate</span>
                  <span className="font-semibold text-gray-900">{performanceMetrics.completion_rate || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${performanceMetrics.completion_rate || 0}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Avg. Response Time</span>
                  <span className="font-semibold text-gray-900">{performanceMetrics.avg_response_time || 0} hrs</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-amber-600 h-2 rounded-full" style={{ width: `${Math.min(100, (24 - (performanceMetrics.avg_response_time || 0)) / 24 * 100)}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Profile Completeness</span>
                  <span className="font-semibold text-gray-900">{performanceMetrics.profile_completeness || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-purple-600 h-2 rounded-full" style={{ width: `${performanceMetrics.profile_completeness || 0}%` }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rating Trend */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Rating Trend</h3>
                <p className="text-sm text-gray-500 mt-1">Average rating over time</p>
              </div>
              <div className="flex items-center text-sm">
                {trends.average_rating >= 0 ? (
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-red-600 mr-1" />
                )}
                <span className={`${trends.average_rating >= 0 ? 'text-green-600' : 'text-red-600'} font-medium`}>
                  {trends.average_rating >= 0 ? '+' : ''}{trends.average_rating || 0}
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={ratingTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" stroke="#6b7280" style={{ fontSize: '12px' }} />
                <YAxis domain={[0, 5]} stroke="#6b7280" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                  formatter={(value: any) => [`${value.toFixed(1)} ⭐`, 'Rating']}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="rating"
                  stroke="#F59E0B"
                  strokeWidth={3}
                  dot={{ fill: '#F59E0B', r: 6 }}
                  activeDot={{ r: 8 }}
                  name="Rating"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </main>
    </div>
  );
}
