import apiClient from '../api/client';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
};

// ==================== SPEAKER PROFILE ====================

export const getSpeakerProfile = async () => {
  const response = await apiClient.get('/speaker/profile/', getAuthHeaders());
  return response.data;
};

export const updateSpeakerProfile = async (data: any) => {
  const response = await apiClient.put('/speaker/profile/', data, getAuthHeaders());
  return response.data;
};

export const getSpeakerPublicProfile = async (speakerId: number) => {
  const response = await apiClient.get(`/speakers/${speakerId}/public/`);
  return response.data;
};

// ==================== PORTFOLIO ITEMS ====================

export const getPortfolioItems = async () => {
  const response = await apiClient.get('/speaker/portfolio/', getAuthHeaders());
  return response.data;
};

export const createPortfolioItem = async (data: {
  item_type: 'video' | 'image' | 'document';
  title: string;
  description?: string;
  url: string;
  thumbnail_url?: string;
  display_order?: number;
  is_featured?: boolean;
}) => {
  const response = await apiClient.post('/speaker/portfolio/', data, getAuthHeaders());
  return response.data;
};

export const updatePortfolioItem = async (itemId: number, data: any) => {
  const response = await apiClient.put(`/speaker/portfolio/${itemId}/`, data, getAuthHeaders());
  return response.data;
};

export const deletePortfolioItem = async (itemId: number) => {
  const response = await apiClient.delete(`/speaker/portfolio/${itemId}/`, getAuthHeaders());
  return response.data;
};

// ==================== PRICING PACKAGES ====================

export const getPricingPackages = async () => {
  const response = await apiClient.get('/speaker/pricing-packages/', getAuthHeaders());
  return response.data;
};

export const createPricingPackage = async (data: {
  package_name: string;
  package_type: 'talk' | 'workshop' | 'training' | 'keynote' | 'panel' | 'consultation' | 'custom';
  description: string;
  price: number;
  duration_hours: number;
  includes_qa?: boolean;
  includes_materials?: boolean;
  includes_recording?: boolean;
  max_audience_size?: number;
  additional_features?: string[];
  display_order?: number;
}) => {
  const response = await apiClient.post('/speaker/pricing-packages/', data, getAuthHeaders());
  return response.data;
};

export const updatePricingPackage = async (packageId: number, data: any) => {
  const response = await apiClient.put(`/speaker/pricing-packages/${packageId}/`, data, getAuthHeaders());
  return response.data;
};

export const deletePricingPackage = async (packageId: number) => {
  const response = await apiClient.delete(`/speaker/pricing-packages/${packageId}/`, getAuthHeaders());
  return response.data;
};

// ==================== PROFILE STATUS ====================

export const publishProfile = async () => {
  const response = await apiClient.post('/speaker/profile/publish/', {}, getAuthHeaders());
  return response.data;
};

export const pauseProfile = async () => {
  const response = await apiClient.post('/speaker/profile/pause/', {}, getAuthHeaders());
  return response.data;
};

export const unpublishProfile = async () => {
  const response = await apiClient.post('/speaker/profile/unpublish/', {}, getAuthHeaders());
  return response.data;
};

// ==================== DASHBOARD ====================

export const getSpeakerDashboard = async () => {
  const response = await apiClient.get('/speaker/dashboard/', getAuthHeaders());
  return response.data;
};

export const getSpeakerEvents = async () => {
  const response = await apiClient.get('/speaker/events/', getAuthHeaders());
  return response.data;
};

// ==================== BOOKING REQUESTS (PHASE 2) ====================

export const getIncomingBookingRequests = async (status?: string) => {
  const params = status ? { status } : {};
  const response = await apiClient.get('/bookings/speaker/incoming/', { ...getAuthHeaders(), params });
  return response.data;
};

export const getBookingDetails = async (eventId: number) => {
  const response = await apiClient.get(`/bookings/${eventId}/`, getAuthHeaders());
  return response.data;
};

export const acceptBookingRequest = async (eventId: number, acceptPrice?: number, responseNotes?: string) => {
  const response = await apiClient.post(
    `/bookings/${eventId}/accept/`,
    { accept_price: acceptPrice, response_notes: responseNotes },
    getAuthHeaders()
  );
  return response.data;
};

export const declineBookingRequest = async (eventId: number, declinedReason: string) => {
  const response = await apiClient.post(
    `/bookings/${eventId}/decline/`,
    { declined_reason: declinedReason },
    getAuthHeaders()
  );
  return response.data;
};

export const counterOfferBooking = async (eventId: number, quotedPrice: number, counterOfferNotes?: string) => {
  const response = await apiClient.post(
    `/bookings/${eventId}/counter-offer/`,
    { quoted_price: quotedPrice, counter_offer_notes: counterOfferNotes },
    getAuthHeaders()
  );
  return response.data;
};

export const cancelBooking = async (eventId: number, cancellationReason?: string) => {
  const response = await apiClient.post(
    `/bookings/${eventId}/cancel/`,
    { cancellation_reason: cancellationReason },
    getAuthHeaders()
  );
  return response.data;
};

// ==================== PHASE 3: POST-BOOKING MANAGEMENT ====================

export const markEventComplete = async (eventId: number, completionNotes?: string) => {
  const response = await apiClient.post(
    `/events/${eventId}/complete/`,
    { completion_notes: completionNotes },
    getAuthHeaders()
  );
  return response.data;
};

export const getSpeakerStatistics = async (speakerId: number) => {
  const response = await apiClient.get(`/speakers/${speakerId}/statistics/`);
  return response.data;
};
