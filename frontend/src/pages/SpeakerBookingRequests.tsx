import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin, Users, DollarSign, CheckCircle, XCircle, MessageSquare } from 'lucide-react';
import {
  getIncomingBookingRequests,
  acceptBookingRequest,
  declineBookingRequest,
  counterOfferBooking
} from '../utils/speakerApi';

const SpeakerBookingRequests = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Modal states
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [showCounterOfferModal, setShowCounterOfferModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);

  // Form states
  const [acceptPrice, setAcceptPrice] = useState('');
  const [responseNotes, setResponseNotes] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [counterPrice, setCounterPrice] = useState('');
  const [counterNotes, setCounterNotes] = useState('');

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      setLoading(true);
      const data = await getIncomingBookingRequests();
      setBookings(data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load booking requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!selectedBooking) return;

    try {
      setActionLoading(selectedBooking.id);
      const price = acceptPrice ? parseFloat(acceptPrice) : undefined;
      const result = await acceptBookingRequest(selectedBooking.id, price, responseNotes);
      alert(result.message);
      setShowAcceptModal(false);
      resetForms();
      loadBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to accept booking');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDecline = async () => {
    if (!selectedBooking || !declineReason.trim()) {
      alert('Please provide a reason for declining');
      return;
    }

    try {
      setActionLoading(selectedBooking.id);
      const result = await declineBookingRequest(selectedBooking.id, declineReason);
      alert(result.message);
      setShowDeclineModal(false);
      resetForms();
      loadBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to decline booking');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCounterOffer = async () => {
    if (!selectedBooking || !counterPrice) {
      alert('Please enter a price');
      return;
    }

    try {
      setActionLoading(selectedBooking.id);
      const result = await counterOfferBooking(
        selectedBooking.id,
        parseFloat(counterPrice),
        counterNotes
      );
      alert(result.message);
      setShowCounterOfferModal(false);
      resetForms();
      loadBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to send counter-offer');
    } finally {
      setActionLoading(null);
    }
  };

  const resetForms = () => {
    setAcceptPrice('');
    setResponseNotes('');
    setDeclineReason('');
    setCounterPrice('');
    setCounterNotes('');
    setSelectedBooking(null);
  };

  const openAcceptModal = (booking: any) => {
    setSelectedBooking(booking);
    setAcceptPrice(booking.requested_price?.toString() || '');
    setShowAcceptModal(true);
  };

  const openDeclineModal = (booking: any) => {
    setSelectedBooking(booking);
    setShowDeclineModal(true);
  };

  const openCounterOfferModal = (booking: any) => {
    setSelectedBooking(booking);
    setCounterPrice(booking.requested_price?.toString() || '');
    setShowCounterOfferModal(true);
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
      <div className="min-h-screen bg-[#27465C] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
          <p className="mt-4 text-white">Loading booking requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#27465C]">
      {/* Navigation */}
      <nav className="w-full py-6 px-4 md:px-8 border-b border-white/10 bg-white/5 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <Link to="/speaker/dashboard" className="cursor-pointer">
            <div className="text-white text-3xl font-black">C&I</div>
            <div className="text-white/80 text-sm">Connect and Inspire</div>
          </Link>
          <button
            onClick={() => navigate('/speaker/dashboard')}
            className="flex items-center space-x-2 text-white hover:text-white/80 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back to Dashboard</span>
          </button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white mb-2">Incoming Booking Requests</h1>
          <p className="text-white/80">Review and respond to booking requests from event organizers</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700">
            {error}
          </div>
        )}

        {/* Bookings List */}
        {bookings.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl shadow-xl text-center">
            <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Booking Requests</h3>
            <p className="text-gray-600">No pending booking requests at the moment.</p>
            <p className="text-sm text-gray-500 mt-2">
              Make sure your profile is published to receive booking requests.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <div key={booking.id} className="bg-white p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all">
                {/* Booking Header */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold mb-2">{booking.title}</h3>
                    <p className="text-gray-600">
                      From: {booking.host_name || booking.organizer_name}
                      {booking.host_company && ` (${booking.host_company})`}
                    </p>
                  </div>
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                    Awaiting Response
                  </span>
                </div>

                {/* Booking Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-600">Event Date</p>
                    <p className="font-medium">{formatDate(booking.event_date)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Duration</p>
                    <p className="font-medium">{booking.duration_minutes} minutes</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Location</p>
                    <p className="font-medium">{booking.location}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Event Type</p>
                    <p className="font-medium">{booking.event_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Audience</p>
                    <p className="font-medium">{booking.audience_size} people</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Proposed Budget</p>
                    <p className="font-medium text-green-600">
                      {booking.requested_price
                        ? `₹${booking.requested_price}`
                        : booking.budget_min && booking.budget_max
                        ? `₹${booking.budget_min} - ₹${booking.budget_max}`
                        : 'Negotiable'}
                    </p>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-1">Event Description:</p>
                  <p className="text-sm">{booking.description}</p>
                </div>

                {/* Special Requests */}
                {booking.special_requests && (
                  <div className="bg-blue-50 p-3 rounded mb-4">
                    <p className="text-sm font-medium text-blue-800">Special Requests:</p>
                    <p className="text-sm text-blue-700">{booking.special_requests}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-4 border-t">
                  <button
                    onClick={() => openAcceptModal(booking)}
                    disabled={actionLoading === booking.id}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => openCounterOfferModal(booking)}
                    disabled={actionLoading === booking.id}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                  >
                    Counter-Offer
                  </button>
                  <button
                    onClick={() => openDeclineModal(booking)}
                    disabled={actionLoading === booking.id}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:bg-gray-400"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => navigate(`/speaker/booking/${booking.id}`)}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                  >
                    View Full Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Accept Modal */}
        {showAcceptModal && selectedBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <h3 className="text-xl font-bold mb-4">Accept Booking Request</h3>

              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">
                  Confirm Price (₹)
                </label>
                <input
                  type="number"
                  value={acceptPrice}
                  onChange={(e) => setAcceptPrice(e.target.value)}
                  className="w-full p-2 border rounded"
                  placeholder="Enter final price"
                />
                <p className="text-sm text-gray-600 mt-1">
                  Proposed: ₹{selectedBooking.requested_price || 'Not specified'}
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">
                  Message to Host (Optional)
                </label>
                <textarea
                  value={responseNotes}
                  onChange={(e) => setResponseNotes(e.target.value)}
                  className="w-full p-2 border rounded"
                  rows={3}
                  placeholder="Add any notes or requirements..."
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleAccept}
                  disabled={actionLoading !== null}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
                >
                  {actionLoading ? 'Processing...' : 'Confirm Accept'}
                </button>
                <button
                  onClick={() => {
                    setShowAcceptModal(false);
                    resetForms();
                  }}
                  className="px-4 py-2 border rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Counter-Offer Modal */}
        {showCounterOfferModal && selectedBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <h3 className="text-xl font-bold mb-4">Send Counter-Offer</h3>

              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">
                  Your Price (₹) *
                </label>
                <input
                  type="number"
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(e.target.value)}
                  className="w-full p-2 border rounded"
                  placeholder="Enter your price"
                  required
                />
                <p className="text-sm text-gray-600 mt-1">
                  Their budget: ₹{selectedBooking.requested_price || 'Not specified'}
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">
                  Explanation (Optional)
                </label>
                <textarea
                  value={counterNotes}
                  onChange={(e) => setCounterNotes(e.target.value)}
                  className="w-full p-2 border rounded"
                  rows={3}
                  placeholder="Explain your pricing..."
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleCounterOffer}
                  disabled={actionLoading !== null || !counterPrice}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {actionLoading ? 'Sending...' : 'Send Counter-Offer'}
                </button>
                <button
                  onClick={() => {
                    setShowCounterOfferModal(false);
                    resetForms();
                  }}
                  className="px-4 py-2 border rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Decline Modal */}
        {showDeclineModal && selectedBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <h3 className="text-xl font-bold mb-4">Decline Booking Request</h3>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">
                  Reason for Declining *
                </label>
                <textarea
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  className="w-full p-2 border rounded"
                  rows={4}
                  placeholder="Please provide a reason (not available, schedule conflict, etc.)"
                  required
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleDecline}
                  disabled={actionLoading !== null || !declineReason.trim()}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:bg-gray-400"
                >
                  {actionLoading ? 'Processing...' : 'Confirm Decline'}
                </button>
                <button
                  onClick={() => {
                    setShowDeclineModal(false);
                    resetForms();
                  }}
                  className="px-4 py-2 border rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpeakerBookingRequests;
