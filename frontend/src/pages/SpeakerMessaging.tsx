import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ENDPOINTS } from '../utils/api';
import apiClient from '../api/client';
import {
  Send,
  ArrowLeft,
  MessageSquare,
  Loader2,
  User,
  Calendar,
  Mail
} from 'lucide-react';

interface Event {
  id: number;
  title: string;
  host_name: string;
  event_date: string;
  status: string;
  host: number;
}

interface Message {
  id: number;
  sender: number;
  recipient: number;
  sender_name: string;
  recipient_name: string;
  event: number;
  event_title: string;
  subject: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

const SpeakerMessaging: React.FC = () => {
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      fetchMessages(selectedEvent.id);
    }
  }, [selectedEvent]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch events where the current user is the speaker
      const response = await apiClient.get(ENDPOINTS.SPEAKER_EVENTS);

      if (response.data && response.data.length > 0) {
        setEvents(response.data);
        if (!selectedEvent) {
          setSelectedEvent(response.data[0]);
        }
      } else {
        setError('No conversations found. You will see messages here when hosts contact you about events.');
      }
    } catch (err: any) {
      console.error('Error fetching events:', err);
      setError('Failed to load conversations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (eventId: number) => {
    try {
      const response = await apiClient.get(`${ENDPOINTS.MESSAGES}?event_id=${eventId}`);
      if (response.data) {
        setMessages(response.data);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedEvent || sending) return;

    setSending(true);

    try {
      const payload = {
        event: selectedEvent.id,
        recipient: selectedEvent.host,
        subject: `Re: ${selectedEvent.title}`,
        body: newMessage
      };

      const response = await apiClient.post(ENDPOINTS.MESSAGES, payload);

      if (response.data) {
        setMessages(prev => [...prev, response.data]);
        setNewMessage('');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getUserId = () => {
    const user = localStorage.getItem('user');
    if (user) {
      return JSON.parse(user).id;
    }
    return null;
  };

  const currentUserId = getUserId();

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
        <div className="mb-6">
          <h1 className="text-3xl font-black text-white mb-2">Messages</h1>
          <p className="text-white/80">Communicate with event hosts</p>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-12 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#27465C]" />
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl p-12">
            <div className="text-center">
              <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Messages Yet</h3>
              <p className="text-gray-600">{error}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Conversations List */}
            <div className="lg:col-span-1 bg-white rounded-2xl shadow-xl overflow-hidden">
              <div className="p-4 bg-gradient-to-r from-[#27465C] to-[#1e3a4a] border-b border-gray-200">
                <h2 className="text-lg font-black text-white flex items-center space-x-2">
                  <MessageSquare className="w-5 h-5" />
                  <span>Conversations</span>
                </h2>
              </div>
              <div className="overflow-y-auto max-h-[calc(100vh-300px)]">
                {events.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    No conversations yet
                  </div>
                ) : (
                  events.map((event) => (
                    <button
                      key={event.id}
                      onClick={() => setSelectedEvent(event)}
                      className={`w-full p-4 text-left hover:bg-gray-50 transition-all border-b border-gray-100 ${
                        selectedEvent?.id === event.id ? 'bg-blue-50 border-l-4 border-l-[#27465C]' : ''
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className="w-10 h-10 bg-[#27465C] rounded-full flex items-center justify-center flex-shrink-0">
                          <User className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 truncate text-sm">
                            {event.host_name || 'Event Host'}
                          </h3>
                          <p className="text-xs text-gray-600 truncate">{event.title}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Calendar className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">
                              {new Date(event.event_date).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Messages Panel */}
            <div className="lg:col-span-2 bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col">
              {selectedEvent ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 bg-gradient-to-r from-[#27465C] to-[#1e3a4a] border-b border-gray-200">
                    <h2 className="text-lg font-black text-white">{selectedEvent.title}</h2>
                    <p className="text-sm text-white/80">with {selectedEvent.host_name}</p>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[calc(100vh-450px)]">
                    {messages.length === 0 ? (
                      <div className="flex items-center justify-center h-full">
                        <div className="text-center">
                          <Mail className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                          <p className="text-gray-500">No messages yet. Start the conversation!</p>
                        </div>
                      </div>
                    ) : (
                      messages.map((message) => {
                        const isOwnMessage = message.sender === currentUserId;
                        return (
                          <div
                            key={message.id}
                            className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[70%] rounded-2xl p-4 ${
                                isOwnMessage
                                  ? 'bg-[#27465C] text-white'
                                  : 'bg-gray-100 text-gray-900'
                              }`}
                            >
                              <div className="flex items-center space-x-2 mb-2">
                                <span className="font-bold text-sm">{message.sender_name}</span>
                                <span className={`text-xs ${isOwnMessage ? 'text-white/70' : 'text-gray-500'}`}>
                                  {new Date(message.created_at).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-sm whitespace-pre-wrap">{message.body}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Input */}
                  <div className="p-4 border-t border-gray-200 bg-gray-50">
                    <div className="flex space-x-3">
                      <textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type your message..."
                        rows={2}
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#27465C] focus:border-transparent resize-none"
                      />
                      <button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || sending}
                        className="px-6 py-3 bg-[#27465C] text-white rounded-xl hover:bg-[#1e3a4a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 font-bold"
                      >
                        {sending ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <>
                            <Send className="w-5 h-5" />
                            <span>Send</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-full p-12">
                  <div className="text-center">
                    <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">Select a conversation to start messaging</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpeakerMessaging;
