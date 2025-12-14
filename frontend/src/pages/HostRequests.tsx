import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  Filter,
  Calendar,
  MapPin,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  MessageSquare,
  Building,
  DollarSign,
  Briefcase,
  ChevronDown,
  Check,
  TrendingUp,
  AlertCircle,
  Home,
  Loader2
} from 'lucide-react';
import { Event, hostApi } from '../utils/hostApi';

const HostRequests: React.FC = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<Event[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<Event[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedRequest, setSelectedRequest] = useState<Event | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load booking requests on mount and when status filter changes
  useEffect(() => {
    loadBookingRequests();
  }, [statusFilter]);

  const loadBookingRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      // Pass status filter to backend (send undefined if 'all' to get all requests)
      const statusParam = statusFilter === 'all' ? undefined : statusFilter;
      const data = await hostApi.getBookingRequests(statusParam);
      setRequests(data);
      setFilteredRequests(data);
    } catch (err: any) {
      console.error('Error loading booking requests:', err);
      setError(err.response?.data?.error || 'Failed to load booking requests');
    } finally {
      setLoading(false);
    }
  };

  // Frontend search filtering (searches across multiple fields)
  useEffect(() => {
    let filtered = requests;

    if (searchTerm) {
      filtered = filtered.filter(request =>
        request.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.speaker_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredRequests(filtered);
  }, [searchTerm, requests]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-700 border border-yellow-500/40';
      case 'accepted': return 'bg-green-500/20 text-green-700 border border-green-500/40';
      case 'declined': return 'bg-red-500/20 text-red-700 border border-red-500/40';
      case 'completed': return 'bg-blue-500/20 text-blue-700 border border-blue-500/40';
      default: return 'bg-gray-500/20 text-gray-700 border border-gray-500/40';
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case 'high': return { color: 'bg-red-500', text: 'Urgent', icon: <AlertCircle className="w-3 h-3" /> };
      case 'medium': return { color: 'bg-yellow-500', text: 'Medium', icon: <Clock className="w-3 h-3" /> };
      case 'low': return { color: 'bg-green-500', text: 'Low', icon: <TrendingUp className="w-3 h-3" /> };
      default: return { color: 'bg-gray-500', text: 'Normal', icon: null };
    }
  };

  const viewRequestDetails = (request: Event) => {
    setSelectedRequest(request);
    setShowDetails(true);
  };

  const statusOptions = [
    { value: 'all', label: 'All Status', color: 'text-white', count: requests.length },
    { value: 'pending', label: 'Pending', color: 'text-yellow-400', count: requests.filter(r => r.status === 'pending').length },
    { value: 'accepted', label: 'Accepted', color: 'text-green-400', count: requests.filter(r => r.status === 'accepted').length },
    { value: 'declined', label: 'Declined', color: 'text-red-400', count: requests.filter(r => r.status === 'declined').length },
    { value: 'completed', label: 'Completed', color: 'text-blue-400', count: requests.filter(r => r.status === 'completed').length }
  ];

  const selectedOption = statusOptions.find(opt => opt.value === statusFilter) || statusOptions[0];

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'pending').length,
    accepted: requests.filter(r => r.status === 'accepted').length,
    completed: requests.filter(r => r.status === 'completed').length
  };

  return (
    <div className="min-h-screen bg-[#27465C] font-['Roboto']">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#27465C] to-[#1e3a4a] shadow-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => navigate('/host/dashboard')}
                  className="flex items-center text-white/80 hover:text-white transition-colors group"
                >
                  <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
                  <span className="font-medium">Back to Dashboard</span>
                </button>
              </div>
              <Link to="/" className="text-white/80 hover:text-white transition-colors">
                <Home className="w-5 h-5" />
              </Link>
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-2">Booking Requests</h1>
            <p className="text-white/80">View and manage your speaker booking requests</p>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pb-5">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
              <div className="text-white/70 text-xs mb-1">Total Requests</div>
              <div className="text-xl font-black text-white">{stats.total}</div>
            </div>
            <div className="bg-yellow-500/20 backdrop-blur-sm rounded-lg p-3 border border-yellow-500/30">
              <div className="text-yellow-200 text-xs mb-1">Pending</div>
              <div className="text-xl font-black text-yellow-100">{stats.pending}</div>
            </div>
            <div className="bg-green-500/20 backdrop-blur-sm rounded-lg p-3 border border-green-500/30">
              <div className="text-green-200 text-xs mb-1">Accepted</div>
              <div className="text-xl font-black text-green-100">{stats.accepted}</div>
            </div>
            <div className="bg-blue-500/20 backdrop-blur-sm rounded-lg p-3 border border-blue-500/30">
              <div className="text-blue-200 text-xs mb-1">Completed</div>
              <div className="text-xl font-black text-blue-100">{stats.completed}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 shadow-lg mb-5 border border-white/20">
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-white/60" />
              <input
                type="text"
                placeholder="Search by event title, speaker, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white/20 border-2 border-white/30 rounded-xl text-white placeholder:text-white/60 focus:bg-white/30 focus:border-white/50 focus:outline-none transition-all"
              />
            </div>
            {/* Custom Dropdown */}
            <div className="relative w-full sm:w-56">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="w-full px-4 py-3 bg-white/20 border-2 border-white/30 rounded-xl flex items-center justify-between hover:bg-white/30 transition-all duration-200 focus:outline-none focus:border-white/50"
              >
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-white/80" />
                  <span className={`font-bold ${selectedOption.color}`}>
                    {selectedOption.label}
                  </span>
                  <span className="text-white/60 text-sm">({selectedOption.count})</span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-white/80 transition-transform duration-200 ${
                    showDropdown ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Dropdown Menu */}
              {showDropdown && (
                <>
                  {/* Backdrop */}
                  <div
                    className="fixed inset-0 z-[9998]"
                    onClick={() => setShowDropdown(false)}
                  />

                  {/* Dropdown List */}
                  <div className="absolute top-full left-0 right-0 sm:left-auto sm:right-0 sm:w-64 mt-2 bg-[#1e3a4a] border-2 border-white/20 rounded-xl shadow-2xl z-[9999] overflow-hidden max-h-96 overflow-y-auto">
                    {statusOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => {
                          setStatusFilter(option.value);
                          setShowDropdown(false);
                        }}
                        className={`w-full px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors duration-150 ${
                          statusFilter === option.value ? 'bg-white/20' : ''
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <span className={`font-bold ${option.color}`}>
                            {option.label}
                          </span>
                          <span className="text-white/60 text-sm">({option.count})</span>
                        </div>
                        {statusFilter === option.value && (
                          <Check className="w-5 h-5 text-white" />
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Request Cards */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-white animate-spin" />
            </div>
          ) : error ? (
            <div className="bg-red-500/20 backdrop-blur-sm rounded-xl p-8 text-center shadow-lg border border-red-500/30">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-400" />
              <h3 className="text-xl font-black text-white mb-2">Error Loading Requests</h3>
              <p className="text-white/80 text-sm mb-4">{error}</p>
              <button
                onClick={loadBookingRequests}
                className="px-6 py-2 bg-white text-black font-bold rounded-lg hover:bg-gray-100 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : filteredRequests.map((request) => {
            const urgency = getUrgencyBadge(request.urgency);
            return (
              <div key={request.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center flex-wrap gap-2 mb-2">
                        <h3 className="text-lg md:text-xl font-black text-gray-900">{request.title}</h3>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(request.status)}`}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </span>
                        {request.urgency === 'high' && (
                          <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold ${urgency.color} text-white`}>
                            {urgency.icon}
                            <span>{urgency.text}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-gray-600 mb-3 leading-relaxed text-sm">{request.description}</p>
                    </div>
                  </div>

                  {/* Event Details Grid */}
                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-3 mb-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 bg-blue-500 rounded-lg">
                          <Building className="w-3.5 h-3.5 text-white" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Speaker</div>
                          <div className="font-bold text-gray-900 text-sm">{request.speaker_name}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 bg-green-500 rounded-lg">
                          <Calendar className="w-3.5 h-3.5 text-white" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Date</div>
                          <div className="font-bold text-gray-900 text-sm">{new Date(request.event_date).toLocaleDateString()}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 bg-purple-500 rounded-lg">
                          <MapPin className="w-3.5 h-3.5 text-white" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Location</div>
                          <div className="font-bold text-gray-900 text-sm">{request.location}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 bg-orange-500 rounded-lg">
                          <Users className="w-3.5 h-3.5 text-white" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Audience</div>
                          <div className="font-bold text-gray-900 text-sm">{request.audience_size} attendees</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 bg-indigo-500 rounded-lg">
                          <Clock className="w-3.5 h-3.5 text-white" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Duration</div>
                          <div className="font-bold text-gray-900 text-sm">{request.duration_minutes} minutes</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 bg-emerald-500 rounded-lg">
                          <DollarSign className="w-3.5 h-3.5 text-white" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Budget</div>
                          <div className="font-bold text-gray-900 text-sm">{request.budget_range || `$${request.budget_min} - $${request.budget_max}`}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                    <div className="text-xs text-gray-600">
                      Sent to <span className="font-bold text-gray-900">{request.speaker_name}</span> on {new Date(request.created_at).toLocaleDateString()}
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => viewRequestDetails(request)}
                        className="flex items-center space-x-1.5 px-3 py-1.5 bg-gray-100 text-gray-900 hover:bg-gray-200 rounded-lg font-bold transition-colors text-sm"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        onClick={() => navigate(`/host/booking/${request.id}`)}
                        className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#27465C] text-white hover:bg-[#1e3a4a] rounded-lg font-bold transition-all shadow-lg text-sm"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {!loading && !error && filteredRequests.length === 0 && (
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 text-center shadow-lg border border-white/20">
              <div className="w-16 h-16 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center">
                <MessageSquare className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-black text-white mb-2">No booking requests found</h3>
              <p className="text-white/80 text-sm mb-4">
                {searchTerm || statusFilter !== 'all'
                  ? "No requests match your current filters. Try adjusting your search."
                  : "You haven't sent any booking requests yet. Find speakers and send your first request!"}
              </p>
              {!searchTerm && statusFilter === 'all' && (
                <button
                  onClick={() => navigate('/find-speaker')}
                  className="mt-4 px-6 py-3 bg-white text-black font-bold rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Find Speakers
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Request Details Modal */}
      {showDetails && selectedRequest && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-slideUp">
            <div className="sticky top-0 bg-gradient-to-r from-[#27465C] to-[#1e3a4a] px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="text-xl font-black text-white">Request Details</h2>
              <button
                onClick={() => setShowDetails(false)}
                className="text-white/80 hover:text-white hover:bg-white/10 p-1.5 rounded-lg transition-all"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <h3 className="text-xl font-black text-gray-900 mb-2">{selectedRequest.title}</h3>
                <p className="text-gray-600 leading-relaxed text-sm">{selectedRequest.description}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                  <h4 className="font-black text-gray-900 mb-3 flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <span>Event Information</span>
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-start">
                      <Calendar className="w-3.5 h-3.5 mr-2 text-blue-600 mt-0.5" />
                      <div>
                        <div className="text-gray-500 text-xs">Date</div>
                        <div className="font-bold text-gray-900 text-sm">{new Date(selectedRequest.event_date).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <div className="flex items-start">
                      <Clock className="w-3.5 h-3.5 mr-2 text-blue-600 mt-0.5" />
                      <div>
                        <div className="text-gray-500 text-xs">Duration</div>
                        <div className="font-bold text-gray-900 text-sm">{selectedRequest.duration_minutes} minutes</div>
                      </div>
                    </div>
                    <div className="flex items-start">
                      <MapPin className="w-3.5 h-3.5 mr-2 text-blue-600 mt-0.5" />
                      <div>
                        <div className="text-gray-500 text-xs">Location</div>
                        <div className="font-bold text-gray-900 text-sm">{selectedRequest.location}</div>
                      </div>
                    </div>
                    <div className="flex items-start">
                      <Users className="w-3.5 h-3.5 mr-2 text-blue-600 mt-0.5" />
                      <div>
                        <div className="text-gray-500 text-xs">Audience Size</div>
                        <div className="font-bold text-gray-900 text-sm">{selectedRequest.audience_size} attendees</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                  <h4 className="font-black text-gray-900 mb-3 flex items-center space-x-2 text-sm">
                    <Building className="w-4 h-4 text-purple-600" />
                    <span>Speaker Information</span>
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div>
                      <div className="text-gray-500 text-xs mb-1">Speaker</div>
                      <div className="font-bold text-gray-900 text-sm">{selectedRequest.speaker_name}</div>
                    </div>
                    <div>
                      <div className="text-gray-500 text-xs mb-1">Status</div>
                      <div className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${getStatusColor(selectedRequest.status)}`}>
                        {selectedRequest.status.charAt(0).toUpperCase() + selectedRequest.status.slice(1)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                <h4 className="font-black text-gray-900 mb-3 flex items-center space-x-2 text-sm">
                  <Briefcase className="w-4 h-4 text-green-600" />
                  <span>Event Details</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-gray-500 text-xs mb-1">Event Type</div>
                    <div className="font-bold text-gray-900 text-sm">{selectedRequest.event_type}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 text-xs mb-1">Budget</div>
                    <div className="font-bold text-gray-900 text-sm">{selectedRequest.budget_range || `$${selectedRequest.budget_min} - $${selectedRequest.budget_max}`}</div>
                  </div>
                  <div className="md:col-span-2">
                    <div className="text-gray-500 text-xs mb-1">Target Audience</div>
                    <div className="font-bold text-gray-900 text-sm">{selectedRequest.audience}</div>
                  </div>
                </div>
              </div>

              {selectedRequest.requirements && (
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
                  <h4 className="font-black text-gray-900 mb-2 flex items-center space-x-2 text-sm">
                    <AlertCircle className="w-4 h-4 text-orange-600" />
                    <span>Special Requirements</span>
                  </h4>
                  <p className="text-xs text-gray-700 leading-relaxed">{selectedRequest.requirements}</p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 pt-3 border-t border-gray-200">
                <button
                  onClick={() => navigate(`/host/booking/${selectedRequest.id}`)}
                  className="flex-1 bg-[#27465C] text-white font-black py-3 px-5 rounded-lg hover:bg-[#1e3a4a] flex items-center justify-center space-x-2 transition-all transform hover:-translate-y-1 shadow-lg text-sm"
                >
                  <Eye className="w-4 h-4" />
                  <span>View Full Details</span>
                </button>
                <button
                  onClick={() => setShowDetails(false)}
                  className="px-6 py-3 bg-gray-200 text-gray-900 font-bold rounded-lg hover:bg-gray-300 transition-colors text-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HostRequests;
