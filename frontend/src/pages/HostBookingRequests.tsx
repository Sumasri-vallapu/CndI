import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { hostApi } from '../utils/hostApi';

const HostBookingRequests = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<any[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadBookings();
  }, []);

  useEffect(() => {
    filterBookings();
  }, [statusFilter, bookings]);

  const loadBookings = async () => {
    try {
      setLoading(true);
      const data = await hostApi.getBookingRequests();
      setBookings(data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load booking requests');
    } finally {
      setLoading(false);
    }
  };

  const filterBookings = () => {
    if (statusFilter === 'all') {
      setFilteredBookings(bookings);
    } else {
      setFilteredBookings(bookings.filter(b => b.status === statusFilter));
    }
  };

  const handleConfirmBooking = async (eventId: number) => {
    if (!confirm('Confirm this booking? This will lock in the final price and block the speaker\'s calendar.')) {
      return;
    }

    try {
      const result = await hostApi.confirmBooking(eventId);
      alert(result.message);
      loadBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to confirm booking');
    }
  };

  const handleCancelBooking = async (eventId: number) => {
    const reason = prompt('Please provide a reason for cancellation:');
    if (!reason) return;

    try {
      const result = await hostApi.cancelBooking(eventId, reason);
      alert(result.message);
      loadBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to cancel booking');
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      inquiry: 'bg-blue-100 text-blue-800',
      accepted: 'bg-green-100 text-green-800',
      declined: 'bg-red-100 text-red-800',
      confirmed: 'bg-purple-100 text-purple-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };

    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your booking requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">My Booking Requests</h1>
          <p className="text-gray-600">Manage all your speaker booking requests</p>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 py-2 rounded ${
                statusFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All ({bookings.length})
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-4 py-2 rounded ${
                statusFilter === 'pending' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Pending ({bookings.filter(b => b.status === 'pending').length})
            </button>
            <button
              onClick={() => setStatusFilter('accepted')}
              className={`px-4 py-2 rounded ${
                statusFilter === 'accepted' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Accepted ({bookings.filter(b => b.status === 'accepted').length})
            </button>
            <button
              onClick={() => setStatusFilter('confirmed')}
              className={`px-4 py-2 rounded ${
                statusFilter === 'confirmed' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Confirmed ({bookings.filter(b => b.status === 'confirmed').length})
            </button>
            <button
              onClick={() => setStatusFilter('declined')}
              className={`px-4 py-2 rounded ${
                statusFilter === 'declined' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Declined ({bookings.filter(b => b.status === 'declined').length})
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700">
            {error}
          </div>
        )}

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <div className="bg-white p-8 rounded-lg shadow text-center">
            <p className="text-gray-600">No booking requests found.</p>
            <button
              onClick={() => navigate('/find-speaker')}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Find Speakers
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => (
              <div key={booking.id} className="bg-white p-6 rounded-lg shadow hover:shadow-md transition">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">{booking.title}</h3>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span>Speaker: {booking.speaker_name}</span>
                      <span>•</span>
                      <span>{formatDate(booking.event_date)}</span>
                      <span>•</span>
                      <span>{booking.duration_minutes} min</span>
                    </div>
                  </div>
                  <div>{getStatusBadge(booking.status)}</div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <p className="text-gray-600">Location:</p>
                    <p className="font-medium">{booking.location}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Event Type:</p>
                    <p className="font-medium">{booking.event_type}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Audience Size:</p>
                    <p className="font-medium">{booking.audience_size} people</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Budget:</p>
                    <p className="font-medium">
                      {booking.requested_price
                        ? `₹${booking.requested_price}`
                        : booking.budget_min && booking.budget_max
                        ? `₹${booking.budget_min} - ₹${booking.budget_max}`
                        : 'Not specified'}
                    </p>
                  </div>
                </div>

                {/* Status-specific information */}
                {booking.status === 'accepted' && booking.quoted_price && (
                  <div className="bg-green-50 border-l-4 border-green-500 p-3 rounded mb-4">
                    <p className="text-sm font-bold text-green-800">
                      ✅ Speaker Accepted Your Request!
                    </p>
                    <p className="text-sm font-medium text-green-800 mt-1">
                      Quoted Price: ₹{booking.quoted_price}
                    </p>
                    {booking.counter_offer_notes && (
                      <p className="text-sm text-green-700 mt-1">Note: {booking.counter_offer_notes}</p>
                    )}
                    <p className="text-sm text-green-700 mt-2 font-medium">
                      → Click "Pay Now" to confirm and secure this booking
                    </p>
                  </div>
                )}

                {booking.status === 'declined' && booking.declined_reason && (
                  <div className="bg-red-50 p-3 rounded mb-4">
                    <p className="text-sm font-medium text-red-800">Declined</p>
                    <p className="text-sm text-red-700 mt-1">Reason: {booking.declined_reason}</p>
                  </div>
                )}

                {booking.status === 'confirmed' && (
                  <div className="bg-purple-50 p-3 rounded mb-4">
                    <p className="text-sm font-medium text-purple-800">
                      Booking Confirmed! Final Price: ₹{booking.final_price}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-4 border-t">
                  <button
                    onClick={() => navigate(`/host/booking/${booking.id}`)}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                  >
                    View Details
                  </button>

                  {booking.status === 'accepted' && (
                    <button
                      onClick={() => navigate(`/payment/${booking.id}?amount=${booking.quoted_price || booking.requested_price || booking.budget_max}`)}
                      className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium"
                    >
                      💳 Pay Now to Confirm
                    </button>
                  )}

                  {['pending', 'accepted', 'confirmed'].includes(booking.status) && (
                    <button
                      onClick={() => handleCancelBooking(booking.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    onClick={() => navigate(`/host/messages?booking=${booking.id}`)}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Message Speaker
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HostBookingRequests;
