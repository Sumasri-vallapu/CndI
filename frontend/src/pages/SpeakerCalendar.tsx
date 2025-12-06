import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Save,
  AlertCircle,
  Info
} from 'lucide-react';
import { ENDPOINTS } from '../utils/api';
import apiClient from '../api/client';

interface Event {
  id: number;
  title: string;
  event_date: string;
  duration_minutes: number;
  status: string;
  location: string;
  host_name: string;
}

interface AvailabilitySlot {
  date: string;
  is_available: boolean;
  notes: string;
}

const SpeakerCalendar: React.FC = () => {
  const navigate = useNavigate();

  const [availability, setAvailability] = useState<Map<string, AvailabilitySlot>>(new Map());
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Range selection states
  const [rangeMode, setRangeMode] = useState(false);
  const [rangeStart, setRangeStart] = useState<string>('');
  const [rangeEnd, setRangeEnd] = useState<string>('');

  // Modal states
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [currentNotes, setCurrentNotes] = useState('');
  const [tempNotes, setTempNotes] = useState('');

  useEffect(() => {
    fetchCalendarData();
  }, []);

  const fetchCalendarData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch speaker dashboard data to get events and speaker ID
      const dashboardResponse = await apiClient.get(ENDPOINTS.SPEAKER_DASHBOARD);
      const { upcoming_events, speaker } = dashboardResponse.data;
      setEvents(upcoming_events || []);

      // Fetch speaker's availability
      try {
        const today = new Date();
        const endDate = new Date(today);
        endDate.setDate(today.getDate() + 90); // Fetch next 90 days

        const availabilityResponse = await apiClient.get(
          ENDPOINTS.SPEAKER_AVAILABILITY_BY_ID(speaker.id),
          {
            params: {
              start_date: today.toISOString().split('T')[0],
              end_date: endDate.toISOString().split('T')[0]
            }
          }
        );

        const availabilityArray = availabilityResponse.data || [];
        const availabilityMap = new Map<string, AvailabilitySlot>();

        // Initialize all dates as available
        for (let i = 0; i < 90; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() + i);
          const dateString = date.toISOString().split('T')[0];
          availabilityMap.set(dateString, {
            date: dateString,
            is_available: true,
            notes: ''
          });
        }

        // Override with actual availability data from backend
        availabilityArray.forEach((slot: any) => {
          availabilityMap.set(slot.date, {
            date: slot.date,
            is_available: slot.is_available,
            notes: slot.notes || ''
          });
        });

        setAvailability(availabilityMap);
      } catch (availErr) {
        console.error('Error fetching availability:', availErr);
        // If availability fetch fails, initialize with default (all available)
        const availabilityMap = new Map<string, AvailabilitySlot>();
        const today = new Date();
        for (let i = 0; i < 90; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() + i);
          const dateString = date.toISOString().split('T')[0];
          availabilityMap.set(dateString, {
            date: dateString,
            is_available: true,
            notes: ''
          });
        }
        setAvailability(availabilityMap);
      }
    } catch (err: any) {
      console.error('Error fetching calendar data:', err);
      setError('Failed to load calendar data');
    } finally {
      setLoading(false);
    }
  };

  const toggleAvailability = (date: string) => {
    const isPast = new Date(date) < new Date(new Date().toISOString().split('T')[0]);
    if (isPast) return; // Can't modify past dates

    const hasEvent = events.some(event => event.event_date.split('T')[0] === date);
    if (hasEvent) {
      alert('Cannot mark as unavailable - you have a confirmed event on this date');
      return;
    }

    setAvailability(prev => {
      const newMap = new Map(prev);
      const current = newMap.get(date) || { date, is_available: true, notes: '' };
      newMap.set(date, { ...current, is_available: !current.is_available });
      return newMap;
    });

    setSuccessMessage('Availability updated. Remember to save changes!');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleDateClick = (date: string) => {
    const isPast = new Date(date) < new Date(new Date().toISOString().split('T')[0]);
    if (isPast) return;

    if (rangeMode) {
      // Range selection mode
      if (!rangeStart) {
        setRangeStart(date);
        setRangeEnd('');
      } else if (!rangeEnd) {
        // Ensure end date is after start date
        if (new Date(date) >= new Date(rangeStart)) {
          setRangeEnd(date);
        } else {
          // If clicked date is before start, make it the new start
          setRangeEnd(rangeStart);
          setRangeStart(date);
        }
      } else {
        // Reset and start new range
        setRangeStart(date);
        setRangeEnd('');
      }
    } else {
      // Single date mode
      setSelectedDate(date);
    }
  };

  const applyRangeAvailability = (isAvailable: boolean) => {
    if (!rangeStart || !rangeEnd) {
      alert('Please select both start and end dates for the range');
      return;
    }

    const start = new Date(rangeStart);
    const end = new Date(rangeEnd);
    const today = new Date(new Date().toISOString().split('T')[0]);

    setAvailability(prev => {
      const newMap = new Map(prev);
      const current = new Date(start);

      while (current <= end) {
        const dateString = current.toISOString().split('T')[0];

        // Skip past dates and dates with events
        const isPast = current < today;
        const hasEvent = events.some(event => event.event_date.split('T')[0] === dateString);

        if (!isPast && !hasEvent) {
          const existing = newMap.get(dateString) || { date: dateString, is_available: true, notes: '' };
          newMap.set(dateString, { ...existing, is_available: isAvailable });
        }

        current.setDate(current.getDate() + 1);
      }

      return newMap;
    });

    const action = isAvailable ? 'available' : 'unavailable';
    setSuccessMessage(`Range marked as ${action}. Remember to save changes!`);
    setTimeout(() => setSuccessMessage(''), 3000);

    // Clear range selection
    setRangeStart('');
    setRangeEnd('');
  };

  const clearRange = () => {
    setRangeStart('');
    setRangeEnd('');
  };

  const isDateInRange = (date: string): boolean => {
    if (!rangeStart) return false;
    if (!rangeEnd) return date === rangeStart;

    const dateObj = new Date(date);
    const start = new Date(rangeStart);
    const end = new Date(rangeEnd);

    return dateObj >= start && dateObj <= end;
  };

  const openNotesModal = (date: string) => {
    const slot = availability.get(date) || { date, is_available: true, notes: '' };
    setSelectedDate(date);
    setCurrentNotes(slot.notes);
    setTempNotes(slot.notes);
    setShowNotesModal(true);
  };

  const saveNotes = () => {
    if (!selectedDate) return;

    setAvailability(prev => {
      const newMap = new Map(prev);
      const current = newMap.get(selectedDate) || { date: selectedDate, is_available: true, notes: '' };
      newMap.set(selectedDate, { ...current, notes: tempNotes });
      return newMap;
    });

    setShowNotesModal(false);
    setSuccessMessage('Notes saved. Remember to save all changes!');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const saveAvailability = async () => {
    try {
      setSaving(true);
      setError('');

      // Convert Map to array for API
      const availabilityArray = Array.from(availability.values());

      // Send to backend
      await apiClient.post(ENDPOINTS.BULK_UPDATE_AVAILABILITY, {
        availability: availabilityArray
      });

      setSuccessMessage('Availability saved successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      console.error('Error saving availability:', err);
      setError(err.response?.data?.error || 'Failed to save availability. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const hasEvent = (date: string) => {
    return events.some(event => event.event_date.split('T')[0] === date);
  };

  const getDateClass = (date: string) => {
    const today = new Date();
    const todayString = formatDate(today);
    const isToday = todayString === date;
    const isPast = new Date(date) < new Date(todayString);
    const slot = availability.get(date);
    const isAvailable = slot?.is_available ?? true;
    const hasEventOnDate = hasEvent(date);
    const hasNotes = slot?.notes && slot.notes.length > 0;
    const inRange = isDateInRange(date);

    let baseClass = "h-12 w-12 flex items-center justify-center text-sm rounded-md cursor-pointer transition-all relative font-medium ";

    if (isPast) {
      baseClass += "text-gray-400 cursor-not-allowed bg-gray-50 ";
    } else if (inRange && rangeMode) {
      // Highlight range selection
      baseClass += "bg-indigo-100 text-indigo-900 font-semibold ring-2 ring-indigo-500 ";
    } else if (isToday) {
      baseClass += "ring-2 ring-[#27465C] font-semibold ";
      baseClass += hasEventOnDate ? "bg-blue-600 text-white " : isAvailable ? "bg-emerald-500 text-white " : "bg-slate-500 text-white ";
    } else if (hasEventOnDate) {
      baseClass += "bg-blue-600 text-white font-medium shadow-sm hover:bg-blue-700 ";
    } else if (isAvailable) {
      baseClass += "bg-emerald-50 text-emerald-700 border border-emerald-500/30 hover:bg-emerald-100 hover:border-emerald-500 ";
    } else {
      baseClass += "bg-slate-100 text-slate-600 border border-slate-400/30 hover:bg-slate-200 hover:border-slate-400 ";
    }

    if (selectedDate === date && !isPast && !rangeMode) {
      baseClass += "ring-2 ring-[#27465C] ring-offset-2 ";
    }

    return baseClass;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      if (direction === 'prev') {
        newMonth.setMonth(prev.getMonth() - 1);
      } else {
        newMonth.setMonth(prev.getMonth() + 1);
      }
      return newMonth;
    });
  };

  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentMonth);
    const firstDay = getFirstDayOfMonth(currentMonth);
    const days = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-12 w-12"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
      const dateString = formatDate(date);
      const isPast = new Date(dateString) < new Date(new Date().toISOString().split('T')[0]);
      const slot = availability.get(dateString);
      const hasNotes = slot?.notes && slot.notes.length > 0;

      days.push(
        <div
          key={day}
          className={getDateClass(dateString)}
          onClick={() => {
            if (!isPast) {
              handleDateClick(dateString);
            }
          }}
        >
          <span>{day}</span>
          {hasNotes && (
            <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-yellow-500 rounded-full"></div>
          )}
        </div>
      );
    }

    return days;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#27465C] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
          <p className="mt-4 text-white">Loading calendar...</p>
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
        <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-black text-white mb-2">Manage Availability</h1>
            <p className="text-white/80 font-medium">Set your available dates for speaking engagements</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                setRangeMode(!rangeMode);
                setRangeStart('');
                setRangeEnd('');
                setSelectedDate('');
              }}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all border ${
                rangeMode
                  ? 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  : 'bg-[#27465C] text-white border-[#27465C] hover:bg-[#1e3a4a]'
              }`}
            >
              {rangeMode ? 'Single Date Selection' : 'Range Selection'}
            </button>
            <button
              onClick={saveAvailability}
              disabled={saving}
              className="flex items-center space-x-2 px-6 py-2.5 bg-white text-[#27465C] rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all border border-gray-300 shadow-sm"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#27465C]"></div>
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 flex items-center space-x-2">
            <CheckCircle className="w-5 h-5" />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center space-x-2">
            <AlertCircle className="w-5 h-5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-xl p-6">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-black text-gray-900">
                  {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex space-x-2">
                  <button
                    onClick={() => navigateMonth('prev')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => navigateMonth('next')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-6 mb-6 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3.5 h-3.5 bg-emerald-50 border border-emerald-500 rounded-sm"></div>
                  <span className="text-gray-700">Available</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3.5 h-3.5 bg-slate-100 border border-slate-400 rounded-sm"></div>
                  <span className="text-gray-700">Unavailable</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3.5 h-3.5 bg-blue-600 rounded-sm"></div>
                  <span className="text-gray-700">Confirmed Event</span>
                </div>
                {rangeMode && (
                  <div className="flex items-center space-x-2">
                    <div className="w-3.5 h-3.5 bg-indigo-100 border-2 border-indigo-500 rounded-sm"></div>
                    <span className="text-gray-700">Selected Range</span>
                  </div>
                )}
                <div className="flex items-center space-x-2">
                  <div className="w-3.5 h-3.5 ring-2 ring-[#27465C] ring-offset-1 rounded-sm"></div>
                  <span className="text-gray-700">Today</span>
                </div>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="h-10 flex items-center justify-center text-sm font-bold text-gray-700">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-1">
                {renderCalendarDays()}
              </div>
            </div>
          </div>

          {/* Selected Date Panel */}
          <div className="lg:col-span-1 space-y-6">
            {rangeMode ? (
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-5 pb-3 border-b border-gray-200">
                  Range Selection
                </h3>

                <div className="space-y-3 mb-5">
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-xs font-medium text-gray-600 mb-1">Start Date</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {rangeStart ? new Date(rangeStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Click a date to select'}
                    </p>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-xs font-medium text-gray-600 mb-1">End Date</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {rangeEnd ? new Date(rangeEnd).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : rangeStart ? 'Click another date' : 'Select start date first'}
                    </p>
                  </div>
                </div>

                {rangeStart && rangeEnd && (
                  <div className="space-y-2.5 mb-5">
                    <button
                      onClick={() => applyRangeAvailability(true)}
                      className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg font-medium transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Mark as Available</span>
                    </button>

                    <button
                      onClick={() => applyRangeAvailability(false)}
                      className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-slate-600 text-white hover:bg-slate-700 rounded-lg font-medium transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Mark as Unavailable</span>
                    </button>

                    <button
                      onClick={clearRange}
                      className="w-full px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                    >
                      Clear Selection
                    </button>
                  </div>
                )}

                {(!rangeStart || !rangeEnd) && (
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold">Tip:</span> Click two dates to select a range. Selected dates will be highlighted.
                    </p>
                  </div>
                )}
              </div>
            ) : selectedDate ? (
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-5 pb-3 border-b border-gray-200">
                  {new Date(selectedDate).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </h3>

                {hasEvent(selectedDate) ? (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 mb-4">
                    <div className="flex items-center text-blue-700 mb-3">
                      <CheckCircle className="w-5 h-5 mr-2" />
                      <span className="font-semibold">Confirmed Event</span>
                    </div>
                    {events.filter(e => e.event_date.split('T')[0] === selectedDate).map(event => (
                      <div key={event.id} className="mt-3 text-sm space-y-1">
                        <p className="font-semibold text-gray-900">{event.title}</p>
                        <p className="text-gray-600">Host: {event.host_name}</p>
                        <p className="text-gray-600">Location: {event.location}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="space-y-2.5 mb-5">
                      <button
                        onClick={() => toggleAvailability(selectedDate)}
                        className={`w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg font-medium transition-colors ${
                          availability.get(selectedDate)?.is_available
                            ? 'bg-slate-600 text-white hover:bg-slate-700'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {availability.get(selectedDate)?.is_available ? (
                          <>
                            <XCircle className="w-4 h-4" />
                            <span>Mark as Unavailable</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4" />
                            <span>Mark as Available</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => openNotesModal(selectedDate)}
                        className="w-full px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                      >
                        {availability.get(selectedDate)?.notes ? 'Edit Notes' : 'Add Notes'}
                      </button>
                    </div>

                    {availability.get(selectedDate)?.notes && (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                        <p className="text-xs font-medium text-amber-700 mb-1">Notes</p>
                        <p className="text-sm text-gray-900">{availability.get(selectedDate)?.notes}</p>
                      </div>
                    )}

                    <div className={`p-3 rounded-lg border ${
                      availability.get(selectedDate)?.is_available
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}>
                      <p className={`text-sm ${
                        availability.get(selectedDate)?.is_available
                          ? 'text-gray-700'
                          : 'text-gray-700'
                      }`}>
                        {availability.get(selectedDate)?.is_available
                          ? 'You are available on this date. Hosts can send booking requests.'
                          : 'You are unavailable on this date. Hosts will see this when booking.'}
                      </p>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <div className="text-center text-gray-500 py-8">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Select a date to manage availability</p>
                </div>
              </div>
            )}

            {/* Upcoming Events */}
            {events.length > 0 && (
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h3 className="text-lg font-black text-gray-900 mb-4">Upcoming Events</h3>
                <div className="space-y-3">
                  {events.slice(0, 3).map(event => (
                    <div key={event.id} className="p-3 bg-blue-50 rounded-lg">
                      <p className="font-bold text-sm text-gray-900 mb-1">{event.title}</p>
                      <div className="flex items-center text-xs font-medium text-gray-600 space-x-2">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(event.event_date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center text-xs font-medium text-gray-600 space-x-2 mt-1">
                        <MapPin className="w-3 h-3" />
                        <span>{event.location}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Banner - Moved to bottom */}
        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start space-x-3">
          <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">How to manage your availability:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><span className="font-medium">Single Mode:</span> Click on a date to select it individually and toggle availability</li>
              <li><span className="font-medium">Range Mode:</span> Click on two dates to select a range and apply availability to all dates in between</li>
              <li><span className="font-medium">Add notes</span> by clicking the buttons in the sidebar for individual dates</li>
              <li><span className="font-medium">Blue dates</span> show confirmed events that cannot be changed</li>
              <li><span className="font-medium">Purple highlight</span> shows your selected range (in Range Mode)</li>
              <li><span className="font-medium">Click "Save Changes"</span> when you're done to update your availability</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Notes Modal */}
      {showNotesModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-black text-gray-900 mb-4">
              Add Notes for {new Date(selectedDate).toLocaleDateString()}
            </h3>
            <textarea
              value={tempNotes}
              onChange={(e) => setTempNotes(e.target.value)}
              placeholder="e.g., Attending conference, Out of town, etc."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#27465C] focus:border-transparent resize-none"
              rows={4}
            />
            <div className="flex justify-end space-x-3 mt-4">
              <button
                onClick={() => {
                  setShowNotesModal(false);
                  setTempNotes('');
                }}
                className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveNotes}
                className="px-4 py-2 bg-[#27465C] text-white rounded-lg hover:bg-[#1e3a4a] font-medium transition-colors"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpeakerCalendar;
