import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Loader2, Send, User, Mail, Building, FileText, Clock, MapPin, Users as UsersIcon, DollarSign } from 'lucide-react';
import apiClient from '../api/client';

interface Speaker {
  id: number;
  user_name: string;
  expertise: string;
  profile_image: string;
  user_email: string;
  hourly_rate?: number;
}

interface AvailabilitySlot {
  date: string;
  is_available: boolean;
  notes?: string;
}

interface BookingFormData {
  title: string;
  description: string;
  eventDate: string;
  eventTime: string;
  duration: string;
  location: string;
  eventType: string;
  audience: string;
  audienceSize: number;
  budgetMin: number;
  budgetMax: number;
  requirements: string;
  organizerName: string;
  organizerEmail: string;
  organizerCompany: string;
  organizerPhone: string;
}

const ViewSpeakerCalendar: React.FC = () => {
  const navigate = useNavigate();
  const { speakerId } = useParams<{ speakerId: string }>();
  const [speaker, setSpeaker] = useState<Speaker | null>(null);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState<BookingFormData>({
    title: '',
    description: '',
    eventDate: '',
    eventTime: '',
    duration: '60',
    location: '',
    eventType: 'conference',
    audience: '',
    audienceSize: 50,
    budgetMin: 1000,
    budgetMax: 5000,
    requirements: '',
    organizerName: '',
    organizerEmail: '',
    organizerCompany: '',
    organizerPhone: ''
  });

  useEffect(() => {
    if (speakerId) {
      loadSpeakerAndAvailability();
    }
  }, [speakerId, currentMonth]);

  const loadSpeakerAndAvailability = async () => {
    try {
      setLoading(true);

      // Load speaker info
      const speakerResponse = await apiClient.get(`/speakers/${speakerId}/public/`);
      setSpeaker(speakerResponse.data);

      // Load availability for current month
      const startDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const endDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

      const availabilityResponse = await apiClient.get(`/speaker-availability/${speakerId}/`, {
        params: {
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0]
        }
      });

      setAvailability(availabilityResponse.data);
    } catch (error) {
      console.error('Error loading speaker calendar:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty slots for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add actual days
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const isDateAvailable = (date: Date | null) => {
    if (!date) return false;
    const dateString = date.toISOString().split('T')[0];
    const slot = availability.find(a => a.date === dateString);
    return slot ? slot.is_available : true;
  };

  const handleDateClick = (date: Date | null) => {
    if (!date) return;

    const isPast = date < new Date(new Date().setHours(0, 0, 0, 0));
    if (isPast) return;

    const isAvailable = isDateAvailable(date);
    if (!isAvailable) {
      setErrorMessage('This date is marked as unavailable by the speaker');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setSelectedDate(date);
    setFormData(prev => ({
      ...prev,
      eventDate: date.toISOString().split('T')[0]
    }));
    setErrorMessage('');
  };

  const handleInputChange = (field: keyof BookingFormData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.eventDate) {
      setErrorMessage('Please select a date from the calendar');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage('');

      const eventDateTime = `${formData.eventDate}T${formData.eventTime}:00`;

      const payload = {
        speaker_id: speakerId,
        title: formData.title,
        description: formData.description,
        event_date: eventDateTime,
        duration_minutes: parseInt(formData.duration),
        location: formData.location,
        event_type: formData.eventType,
        audience: formData.audience,
        audience_size: formData.audienceSize,
        budget_min: formData.budgetMin,
        budget_max: formData.budgetMax,
        requirements: formData.requirements,
        organizer_name: formData.organizerName,
        organizer_email: formData.organizerEmail,
        organizer_company: formData.organizerCompany,
        organizer_phone: formData.organizerPhone
      };

      await apiClient.post('/bookings/create/', payload);

      setSuccessMessage('Booking request sent successfully!');
      setTimeout(() => {
        navigate('/host/dashboard');
      }, 2000);
    } catch (error: any) {
      setErrorMessage(error.response?.data?.error || 'Failed to send booking request');
    } finally {
      setSubmitting(false);
    }
  };

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#27465C] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-white animate-spin" />
      </div>
    );
  }

  if (!speaker) {
    return (
      <div className="min-h-screen bg-[#27465C] flex items-center justify-center">
        <div className="text-white text-xl">Speaker not found</div>
      </div>
    );
  }

  const days = getDaysInMonth();
  const monthName = currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-[#27465C]">
      {/* Navigation */}
      <nav className="w-full py-6 px-4 md:px-8 border-b border-white/10 bg-white/5 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="cursor-pointer" onClick={() => navigate('/')}>
            <div className="text-white text-3xl font-black">C&I</div>
            <div className="text-white/80 text-sm">Connect and Inspire</div>
          </div>
          <button
            onClick={() => navigate(`/speaker/${speakerId}`)}
            className="flex items-center space-x-2 text-white hover:text-white/80 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back to Profile</span>
          </button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 mb-8">
          <div className="flex items-center gap-4">
            <Calendar className="w-8 h-8 text-white" />
            <div>
              <h1 className="text-2xl font-black text-white">{speaker.user_name}</h1>
              <p className="text-white/80">{speaker.expertise}</p>
            </div>
          </div>
        </div>

        {/* Success/Error Messages */}
        {successMessage && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
            {successMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {errorMessage}
          </div>
        )}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Calendar Section */}
          <div className="bg-white rounded-2xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <button
                onClick={previousMonth}
                className="px-4 py-2 bg-[#27465C] text-white rounded-lg hover:bg-[#1e3a4a] transition-colors font-medium"
              >
                ← Previous
              </button>
              <h2 className="text-xl font-black text-[#27465C]">{monthName}</h2>
              <button
                onClick={nextMonth}
                className="px-4 py-2 bg-[#27465C] text-white rounded-lg hover:bg-[#1e3a4a] transition-colors font-medium"
              >
                Next →
              </button>
            </div>

            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                <div key={idx} className="text-center font-medium text-gray-600 text-xs py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((date, index) => {
                const isAvailable = isDateAvailable(date);
                const isToday = date && date.toDateString() === new Date().toDateString();
                const isPast = date && date < new Date(new Date().setHours(0, 0, 0, 0));
                const isSelected = selectedDate && date && date.toDateString() === selectedDate.toDateString();

                return (
                  <button
                    key={index}
                    onClick={() => handleDateClick(date)}
                    disabled={!date || isPast}
                    className={`
                      h-9 w-full flex items-center justify-center rounded text-xs font-medium transition-all
                      ${!date ? 'bg-transparent cursor-default' : ''}
                      ${date && isAvailable && !isPast ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer' : ''}
                      ${date && !isAvailable && !isPast ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed' : ''}
                      ${date && isPast ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : ''}
                      ${isToday ? 'ring-2 ring-[#27465C]' : ''}
                      ${isSelected ? 'ring-2 ring-blue-500 bg-blue-100' : ''}
                    `}
                  >
                    {date ? date.getDate() : ''}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-emerald-50 border border-emerald-200 rounded-sm"></div>
                <span className="text-gray-600">Available</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-slate-100 border border-slate-200 rounded-sm"></div>
                <span className="text-gray-600">Unavailable</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-blue-100 ring-2 ring-blue-500 rounded-sm"></div>
                <span className="text-gray-600">Selected</span>
              </div>
            </div>
          </div>

          {/* Booking Form Section */}
          <div className="bg-white rounded-2xl p-6 shadow-xl">
            <h3 className="text-xl font-black text-[#27465C] mb-6">Booking Request</h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  placeholder="e.g., Leadership Workshop"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  placeholder="Describe the event..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Event Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.eventDate}
                    onChange={(e) => handleInputChange('eventDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={formData.eventTime}
                    onChange={(e) => handleInputChange('eventTime', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration (min)</label>
                  <select
                    value={formData.duration}
                    onChange={(e) => handleInputChange('duration', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  >
                    <option value="30">30 min</option>
                    <option value="45">45 min</option>
                    <option value="60">1 hour</option>
                    <option value="90">1.5 hours</option>
                    <option value="120">2 hours</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Event Type</label>
                  <select
                    value={formData.eventType}
                    onChange={(e) => handleInputChange('eventType', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  >
                    <option value="conference">Conference</option>
                    <option value="workshop">Workshop</option>
                    <option value="seminar">Seminar</option>
                    <option value="webinar">Webinar</option>
                    <option value="keynote">Keynote</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
                <input
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  placeholder="Event location"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.organizerName}
                    onChange={(e) => handleInputChange('organizerName', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Your Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.organizerEmail}
                    onChange={(e) => handleInputChange('organizerEmail', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#27465C] focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !formData.eventDate}
                className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-[#27465C] text-white rounded-xl hover:bg-[#1e3a4a] disabled:opacity-50 disabled:cursor-not-allowed font-bold transition-colors shadow-lg"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Sending Request...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Send Booking Request</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewSpeakerCalendar;
