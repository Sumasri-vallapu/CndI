import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { hostApi } from '../utils/hostApi';
import { getBookingDetails as getSpeakerBookingDetails } from '../utils/speakerApi';
import EventCompletionModal from '../components/EventCompletionModal';
import EventRatingModal from '../components/EventRatingModal';

const BookingDetails = () => {
  const { bookingId, userType } = useParams<{ bookingId: string; userType?: string }>();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Phase 3 state
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [payment, setPayment] = useState<any>(null);

  // Determine user type from URL or localStorage
  const role = userType || localStorage.getItem('user_role') || 'host';

  useEffect(() => {
    loadBookingDetails();
    loadPaymentDetails();
  }, [bookingId]);

  const loadBookingDetails = async () => {
    try {
      setLoading(true);
      let data;

      if (role === 'speaker') {
        data = await getSpeakerBookingDetails(parseInt(bookingId!));
      } else {
        data = await hostApi.getBookingDetails(parseInt(bookingId!));
      }

      setBooking(data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load booking details');
    } finally {
      setLoading(false);
    }
  };

  const loadPaymentDetails = async () => {
    if (role !== 'host') return; // Only hosts can see payments

    try {
      const paymentData = await hostApi.getEventPayment(parseInt(bookingId!));
      setPayment(paymentData);
    } catch (err: any) {
      // Payment doesn't exist yet, that's okay
      setPayment(null);
    }
  };

  const handleCreatePayment = async () => {
    try {
      const result = await hostApi.createEventPayment(parseInt(bookingId!));
      setPayment(result);
      alert('Payment created successfully!');
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to create payment');
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'yellow',
      inquiry: 'blue',
      accepted: 'green',
      declined: 'red',
      confirmed: 'purple',
      completed: 'gray',
      cancelled: 'gray',
    };
    return colors[status] || 'gray';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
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
          <p className="mt-4 text-gray-600">Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-red-50 p-6 rounded-lg border border-red-200">
            <p className="text-red-700">{error || 'Booking not found'}</p>
            <button
              onClick={() => navigate(-1)}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const statusColor = getStatusColor(booking.status);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="text-blue-600 hover:text-blue-800 mb-4"
          >
            ← Back
          </button>
          <div className="flex justify-between items-start">
            <h1 className="text-3xl font-bold">{booking.title}</h1>
            <span
              className={`px-4 py-2 bg-${statusColor}-100 text-${statusColor}-800 rounded-full font-medium`}
            >
              {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
            </span>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {/* Event Details */}
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold mb-4">Event Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-600 mb-1">Date & Time</p>
                <p className="font-medium">{formatDate(booking.event_date)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Duration</p>
                <p className="font-medium">{booking.duration_minutes} minutes</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Location</p>
                <p className="font-medium">{booking.location}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Event Type</p>
                <p className="font-medium">{booking.event_type}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Audience</p>
                <p className="font-medium">{booking.audience}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Audience Size</p>
                <p className="font-medium">{booking.audience_size} people</p>
              </div>
            </div>

            {booking.venue_details && (
              <div className="mt-6">
                <p className="text-sm text-gray-600 mb-1">Venue Details</p>
                <p className="font-medium">{booking.venue_details}</p>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold mb-4">Description</h2>
            <p className="text-gray-700">{booking.description}</p>
          </div>

          {/* Participants */}
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold mb-4">Participants</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-600 mb-1">Speaker</p>
                <p className="font-medium">{booking.speaker_name}</p>
                <p className="text-sm text-gray-500">{booking.speaker_email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Host/Organizer</p>
                <p className="font-medium">{booking.host_name || booking.organizer_name}</p>
                {booking.host_company && (
                  <p className="text-sm text-gray-500">{booking.host_company}</p>
                )}
                <p className="text-sm text-gray-500">{booking.host_email || booking.organizer_email}</p>
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold mb-4">Pricing</h2>
            <div className="space-y-3">
              {booking.requested_price && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Requested Price:</span>
                  <span className="font-medium">₹{booking.requested_price}</span>
                </div>
              )}
              {booking.quoted_price && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Quoted Price:</span>
                  <span className="font-medium text-blue-600">₹{booking.quoted_price}</span>
                </div>
              )}
              {booking.final_price && (
                <div className="flex justify-between text-lg">
                  <span className="text-gray-600 font-semibold">Final Price:</span>
                  <span className="font-bold text-green-600">₹{booking.final_price}</span>
                </div>
              )}
              {booking.budget_min && booking.budget_max && !booking.requested_price && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Budget Range:</span>
                  <span className="font-medium">₹{booking.budget_min} - ₹{booking.budget_max}</span>
                </div>
              )}
            </div>
          </div>

          {/* Requirements & Special Requests */}
          {(booking.requirements || booking.special_requests) && (
            <div className="p-6 border-b">
              <h2 className="text-xl font-semibold mb-4">Requirements & Special Requests</h2>
              {booking.requirements && (
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-1">Technical Requirements:</p>
                  <p className="text-gray-700">{booking.requirements}</p>
                </div>
              )}
              {booking.special_requests && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Special Requests:</p>
                  <p className="text-gray-700">{booking.special_requests}</p>
                </div>
              )}
            </div>
          )}

          {/* Response Notes */}
          {(booking.response_notes || booking.counter_offer_notes || booking.declined_reason) && (
            <div className="p-6 border-b">
              <h2 className="text-xl font-semibold mb-4">Communication</h2>
              {booking.response_notes && (
                <div className="mb-4 bg-blue-50 p-4 rounded">
                  <p className="text-sm text-blue-800 font-medium mb-1">Speaker's Response:</p>
                  <p className="text-blue-700">{booking.response_notes}</p>
                </div>
              )}
              {booking.counter_offer_notes && (
                <div className="mb-4 bg-yellow-50 p-4 rounded">
                  <p className="text-sm text-yellow-800 font-medium mb-1">Counter-Offer Notes:</p>
                  <p className="text-yellow-700">{booking.counter_offer_notes}</p>
                </div>
              )}
              {booking.declined_reason && (
                <div className="bg-red-50 p-4 rounded">
                  <p className="text-sm text-red-800 font-medium mb-1">Decline Reason:</p>
                  <p className="text-red-700">{booking.declined_reason}</p>
                </div>
              )}
            </div>
          )}

          {/* Timeline */}
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-4">Timeline</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Created:</span>
                <span>{new Date(booking.created_at).toLocaleString()}</span>
              </div>
              {booking.responded_at && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Responded:</span>
                  <span>{new Date(booking.responded_at).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600">Last Updated:</span>
                <span>{new Date(booking.updated_at).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex gap-2">
          {role === 'host' && booking.status === 'accepted' && (
            <button
              onClick={async () => {
                try {
                  const result = await hostApi.confirmBooking(booking.id);
                  alert(result.message);
                  loadBookingDetails();
                } catch (err: any) {
                  alert(err.response?.data?.error || 'Failed to confirm booking');
                }
              }}
              className="px-6 py-3 bg-green-600 text-white rounded hover:bg-green-700"
            >
              Confirm Booking
            </button>
          )}

          {['pending', 'accepted', 'confirmed'].includes(booking.status) && (
            <button
              onClick={() => {
                const reason = prompt('Reason for cancellation:');
                if (reason) {
                  if (role === 'host') {
                    hostApi.cancelBooking(booking.id, reason)
                      .then(() => {
                        alert('Booking cancelled');
                        loadBookingDetails();
                      })
                      .catch((err) => alert(err.response?.data?.error || 'Failed to cancel'));
                  }
                }
              }}
              className="px-6 py-3 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Cancel Booking
            </button>
          )}

          <button
            onClick={() => navigate(`/${role}/messages?booking=${booking.id}`)}
            className="px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Message {role === 'host' ? 'Speaker' : 'Host'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingDetails;
