import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { hostApi } from '../utils/hostApi';
import apiClient from '../api/client';

const BookingSpeakerForm = () => {
  const navigate = useNavigate();
  const { speakerId } = useParams<{ speakerId: string }>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [speaker, setSpeaker] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState(1);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    event_date: '',
    event_time: '',
    duration_minutes: 60,
    location: '',
    venue_details: '',
    event_type: 'conference',
    audience: '',
    audience_size: 50,
    requirements: '',
    special_requests: '',
    requested_price: '',
    budget_min: '',
    budget_max: '',
    urgency: 'medium',
  });

  useEffect(() => {
    loadSpeaker();
  }, [speakerId]);

  const loadSpeaker = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await apiClient.get(`/speakers/${speakerId}/public/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSpeaker(response.data);
    } catch (err: any) {
      console.error('Error loading speaker:', err);
      setError('Failed to load speaker details');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleNext = () => {
    setError('');

    // Validation for current step
    if (currentStep === 1) {
      if (!formData.title || !formData.description) {
        setError('Please fill in all required fields');
        return;
      }
      if (formData.title.length > 200) {
        setError('Event title must be 200 characters or less');
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.event_date || !formData.event_time || !formData.location) {
        setError('Please fill in all required fields');
        return;
      }
      if (formData.location.length > 300) {
        setError('Location must be 300 characters or less');
        return;
      }
      if (formData.duration_minutes < 15) {
        setError('Duration must be at least 15 minutes');
        return;
      }
    } else if (currentStep === 3) {
      if (!formData.audience || !formData.audience_size) {
        setError('Please fill in all required fields');
        return;
      }
      if (formData.audience.length > 200) {
        setError('Audience type must be 200 characters or less');
        return;
      }
      if (formData.audience_size < 1) {
        setError('Audience size must be at least 1');
        return;
      }
    }

    setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Combine date and time
      const eventDateTime = `${formData.event_date}T${formData.event_time}:00`;

      const bookingData = {
        speaker_id: parseInt(speakerId!),
        title: formData.title,
        description: formData.description,
        event_date: eventDateTime,
        duration_minutes: parseInt(formData.duration_minutes.toString()),
        location: formData.location,
        venue_details: formData.venue_details,
        event_type: formData.event_type,
        audience: formData.audience,
        audience_size: parseInt(formData.audience_size.toString()),
        requirements: formData.requirements,
        special_requests: formData.special_requests,
        requested_price: formData.requested_price ? parseFloat(formData.requested_price) : undefined,
        budget_min: formData.budget_min ? parseFloat(formData.budget_min) : undefined,
        budget_max: formData.budget_max ? parseFloat(formData.budget_max) : undefined,
        urgency: formData.urgency,
      };

      const result = await hostApi.createBookingRequest(bookingData);
      alert(result.message || 'Booking request sent successfully!');
      navigate('/host/booking-requests');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send booking request');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 1: Event Details</h2>

      <div>
        <label className="block text-sm font-medium mb-2">Event Title *</label>
        <input
          type="text"
          name="title"
          value={formData.title}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          placeholder="e.g., Tech Conference 2024"
          required
          maxLength={200}
        />
        <p className="text-sm text-gray-600 mt-1">{formData.title.length}/200 characters</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Event Description *</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          rows={4}
          placeholder="Describe your event, what you expect from the speaker..."
          required
        />
        <p className="text-sm text-gray-600 mt-1">Provide detailed information about your event</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Event Type *</label>
        <select
          name="event_type"
          value={formData.event_type}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          required
        >
          <option value="conference">Conference</option>
          <option value="workshop">Workshop</option>
          <option value="seminar">Seminar</option>
          <option value="webinar">Webinar</option>
          <option value="panel">Panel Discussion</option>
          <option value="keynote">Keynote</option>
          <option value="training">Training Session</option>
          <option value="other">Other</option>
        </select>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 2: Date, Time & Venue</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Event Date *</label>
          <input
            type="date"
            name="event_date"
            value={formData.event_date}
            onChange={handleChange}
            className="w-full p-2 border rounded"
            min={new Date().toISOString().split('T')[0]}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Event Time *</label>
          <input
            type="time"
            name="event_time"
            value={formData.event_time}
            onChange={handleChange}
            className="w-full p-2 border rounded"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Duration (minutes) *</label>
        <input
          type="number"
          name="duration_minutes"
          value={formData.duration_minutes}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          min="15"
          step="15"
          required
        />
        <p className="text-sm text-gray-600 mt-1">Minimum 15 minutes, in 15-minute increments</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Location *</label>
        <input
          type="text"
          name="location"
          value={formData.location}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          placeholder="City, State"
          required
          maxLength={300}
        />
        <p className="text-sm text-gray-600 mt-1">{formData.location.length}/300 characters</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Venue Details</label>
        <textarea
          name="venue_details"
          value={formData.venue_details}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          rows={3}
          placeholder="Hotel name, address, room details, etc."
        />
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 3: Audience & Requirements</h2>

      <div>
        <label className="block text-sm font-medium mb-2">Audience Type *</label>
        <input
          type="text"
          name="audience"
          value={formData.audience}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          placeholder="e.g., Business Professionals, Students, Tech Enthusiasts"
          required
          maxLength={200}
        />
        <p className="text-sm text-gray-600 mt-1">{formData.audience.length}/200 characters</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Expected Audience Size *</label>
        <input
          type="number"
          name="audience_size"
          value={formData.audience_size}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          min="1"
          required
        />
        <p className="text-sm text-gray-600 mt-1">Minimum 1 person</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Technical Requirements</label>
        <textarea
          name="requirements"
          value={formData.requirements}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          rows={3}
          placeholder="Projector, microphone, whiteboard, etc."
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Special Requests</label>
        <textarea
          name="special_requests"
          value={formData.special_requests}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          rows={3}
          placeholder="Any special requests or accommodations needed"
        />
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Step 4: Budget & Review</h2>

      {speaker && (
        <div className="bg-blue-50 p-4 rounded">
          <h3 className="font-semibold mb-2">Speaker's Pricing</h3>
          {speaker.pricing_type === 'hourly' && (
            <p>Hourly Rate: ₹{speaker.hourly_rate}</p>
          )}
          {speaker.pricing_type === 'per_event' && (
            <p>Per Event Rate: ₹{speaker.per_event_rate}</p>
          )}
          {speaker.pricing_type === 'both' && (
            <>
              <p>Hourly Rate: ₹{speaker.hourly_rate}</p>
              <p>Per Event Rate: ₹{speaker.per_event_rate}</p>
            </>
          )}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-2">Your Proposed Budget (₹)</label>
        <input
          type="number"
          name="requested_price"
          value={formData.requested_price}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          min="0"
          step="100"
          placeholder="Enter your budget"
        />
        <p className="text-sm text-gray-600 mt-1">
          Or specify a range below. Whole numbers only (max 10 digits)
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Budget Min (₹)</label>
          <input
            type="number"
            name="budget_min"
            value={formData.budget_min}
            onChange={handleChange}
            className="w-full p-2 border rounded"
            min="0"
            step="100"
          />
          <p className="text-sm text-gray-600 mt-1">Minimum budget amount</p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Budget Max (₹)</label>
          <input
            type="number"
            name="budget_max"
            value={formData.budget_max}
            onChange={handleChange}
            className="w-full p-2 border rounded"
            min="0"
            step="100"
          />
          <p className="text-sm text-gray-600 mt-1">Maximum budget amount</p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Urgency</label>
        <select
          name="urgency"
          value={formData.urgency}
          onChange={handleChange}
          className="w-full p-2 border rounded"
        >
          <option value="low">Low - Flexible timing</option>
          <option value="medium">Medium - Standard timeline</option>
          <option value="high">High - Urgent</option>
        </select>
      </div>

      <div className="bg-gray-50 p-4 rounded">
        <h3 className="font-semibold mb-2">Review Your Request</h3>
        <div className="space-y-1 text-sm">
          <p><strong>Event:</strong> {formData.title}</p>
          <p><strong>Date:</strong> {formData.event_date} at {formData.event_time}</p>
          <p><strong>Duration:</strong> {formData.duration_minutes} minutes</p>
          <p><strong>Location:</strong> {formData.location}</p>
          <p><strong>Audience:</strong> {formData.audience_size} people</p>
          {formData.requested_price && (
            <p><strong>Proposed Budget:</strong> ₹{formData.requested_price}</p>
          )}
        </div>
      </div>
    </div>
  );

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      default:
        return null;
    }
  };

  if (!speaker) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading speaker details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Speaker Info Header */}
        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <div className="flex items-center gap-4">
            {speaker.profile_image && (
              <img
                src={speaker.profile_image}
                alt={speaker.user_name}
                className="w-16 h-16 rounded-full object-cover"
              />
            )}
            <div>
              <h1 className="text-2xl font-bold">Request Booking: {speaker.user_name}</h1>
              <p className="text-gray-600">{speaker.expertise} • {speaker.experience_years} years experience</p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`w-1/4 h-2 ${
                  step <= currentStep ? 'bg-blue-600' : 'bg-gray-300'
                } ${step === 1 ? 'rounded-l' : ''} ${step === 4 ? 'rounded-r' : ''}`}
              />
            ))}
          </div>
          <p className="text-sm text-gray-600 text-center">
            Step {currentStep} of 4
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700">
            {error}
          </div>
        )}

        {/* Form */}
        <div className="bg-white p-8 rounded-lg shadow">
          <form onSubmit={handleSubmit}>
            {renderStepContent()}

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8 pt-6 border-t">
              <button
                type="button"
                onClick={handleBack}
                disabled={currentStep === 1}
                className="px-6 py-2 border rounded hover:bg-gray-50 disabled:opacity-50"
              >
                Back
              </button>

              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
                >
                  {loading ? 'Sending...' : 'Send Booking Request'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BookingSpeakerForm;
