import apiClient from '../api/client';

// Note: apiClient already handles authentication via interceptors
// No need to manually add auth headers

// ==================== SPEAKER PROFILE ====================

export const getSpeakerProfile = async () => {
  const response = await apiClient.get('/speaker/profile/');
  return response.data;
};

export const updateSpeakerProfile = async (data: any) => {
  const response = await apiClient.put('/speaker/profile/', data);
  return response.data;
};

export const getSpeakerPublicProfile = async (speakerId: number) => {
  const response = await apiClient.get(`/speakers/${speakerId}/public/`);
  return response.data;
};

// ==================== PORTFOLIO ITEMS ====================

export const getPortfolioItems = async () => {
  const response = await apiClient.get('/speaker/portfolio/');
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
  const response = await apiClient.post('/speaker/portfolio/', data);
  return response.data;
};

export const updatePortfolioItem = async (itemId: number, data: any) => {
  const response = await apiClient.put(`/speaker/portfolio/${itemId}/`, data);
  return response.data;
};

export const deletePortfolioItem = async (itemId: number) => {
  const response = await apiClient.delete(`/speaker/portfolio/${itemId}/`);
  return response.data;
};

// ==================== PRICING PACKAGES ====================

export const getPricingPackages = async () => {
  const response = await apiClient.get('/speaker/pricing-packages/');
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
  const response = await apiClient.post('/speaker/pricing-packages/', data);
  return response.data;
};

export const updatePricingPackage = async (packageId: number, data: any) => {
  const response = await apiClient.put(`/speaker/pricing-packages/${packageId}/`, data);
  return response.data;
};

export const deletePricingPackage = async (packageId: number) => {
  const response = await apiClient.delete(`/speaker/pricing-packages/${packageId}/`);
  return response.data;
};

// ==================== PROFILE STATUS ====================

export const publishProfile = async () => {
  const response = await apiClient.post('/speaker/profile/publish/', {});
  return response.data;
};

export const pauseProfile = async () => {
  const response = await apiClient.post('/speaker/profile/pause/', {});
  return response.data;
};

export const unpublishProfile = async () => {
  const response = await apiClient.post('/speaker/profile/unpublish/', {});
  return response.data;
};

// ==================== DASHBOARD ====================

export const getSpeakerDashboard = async () => {
  const response = await apiClient.get('/speaker/dashboard/');
  return response.data;
};

export const getSpeakerEvents = async () => {
  const response = await apiClient.get('/speaker/events/');
  return response.data;
};

// ==================== BOOKING REQUESTS (PHASE 2) ====================

export const getIncomingBookingRequests = async (status?: string) => {
  const params = status ? { status } : {};
  const response = await apiClient.get('/bookings/speaker/incoming/', { params });
  return response.data;
};

export const getBookingDetails = async (eventId: number) => {
  const response = await apiClient.get(`/bookings/${eventId}/`);
  return response.data;
};

export const acceptBookingRequest = async (eventId: number, acceptPrice?: number, responseNotes?: string) => {
  const response = await apiClient.post(
    `/bookings/${eventId}/accept/`,
    { accept_price: acceptPrice, response_notes: responseNotes }
  );
  return response.data;
};

export const declineBookingRequest = async (eventId: number, declinedReason: string) => {
  const response = await apiClient.post(
    `/bookings/${eventId}/decline/`,
    { declined_reason: declinedReason }
  );
  return response.data;
};

export const counterOfferBooking = async (eventId: number, quotedPrice: number, counterOfferNotes?: string) => {
  const response = await apiClient.post(
    `/bookings/${eventId}/counter-offer/`,
    { quoted_price: quotedPrice, counter_offer_notes: counterOfferNotes }
  );
  return response.data;
};

export const cancelBooking = async (eventId: number, cancellationReason?: string) => {
  const response = await apiClient.post(
    `/bookings/${eventId}/cancel/`,
    { cancellation_reason: cancellationReason }
  );
  return response.data;
};

// ==================== PHASE 3: POST-BOOKING MANAGEMENT ====================

export const markEventComplete = async (eventId: number, completionNotes?: string) => {
  const response = await apiClient.post(
    `/events/${eventId}/complete/`,
    { completion_notes: completionNotes }
  );
  return response.data;
};

export const getSpeakerStatistics = async (speakerId: number) => {
  const response = await apiClient.get(`/speakers/${speakerId}/statistics/`);
  return response.data;
};
