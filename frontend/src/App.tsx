import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import HostLogin from './pages/HostLogin';
import HostSignup from './pages/HostSignup';
import SpeakerLogin from './pages/SpeakerLogin';
import SpeakerSignup from './pages/SpeakerSignup';
import Welcome from './pages/Welcome';
import ForgotPassword from './pages/ForgotPassword';
import ResetPasswordOtp from './pages/ResetPasswordOtp';
import ResetPasswordNew from './pages/ResetPasswordNew';
import FindSpeaker from './pages/FindSpeaker';
import EventDetails from './pages/EventDetails';
import OrganizerInfo from './pages/OrganizerInfo';
import SpeakerRequirements from './pages/SpeakerRequirements';
import Compensation from './pages/Compensation';
import AboutUs from './pages/AboutUs';
import Contact from './pages/Contact';
import SpeakerProfile from './pages/SpeakerProfile';
import SpeakerDashboard from './pages/SpeakerDashboard';
import SpeakerProfileSetup from './pages/SpeakerProfileSetup';
import BookingSpeakerForm from './pages/BookingSpeakerForm';
import HostBookingRequests from './pages/HostBookingRequests';
import SpeakerBookingRequests from './pages/SpeakerBookingRequests';
import BookingDetails from './pages/BookingDetails';
import Landing from './pages/Landing';
import HostDashboard from './pages/HostDashboard';
import HostProfileEdit from './pages/HostProfileEdit';
import HostRequests from './pages/HostRequests';
import HostAvailability from './pages/HostAvailability';
import SpeakerCalendar from './pages/SpeakerCalendar';
import PaymentFlow from './pages/PaymentFlow';
import HostMessaging from './pages/HostMessagingSimple';
import SpeakerMessaging from './pages/SpeakerMessaging';
import SendSpeakerRequest from './pages/SendSpeakerRequest';
import PendingApproval from './pages/PendingApproval';
import AccountRejected from './pages/AccountRejected';
import AccountApproved from './pages/AccountApproved';
import ViewSpeakerCalendar from './pages/ViewSpeakerCalendar';

// Simple Protected component for testing
const Protected = () => {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-black mb-4">Welcome!</h1>
        <p className="text-gray-600">You have successfully signed up!</p>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/home" element={<Home />} />

        {/* Role-based auth routes */}
        <Route path="/host-login" element={<HostLogin />} />
        <Route path="/host-signup" element={<HostSignup />} />
        <Route path="/speaker-login" element={<SpeakerLogin />} />
        <Route path="/speaker-signup" element={<SpeakerSignup />} />

        {/* Approval status routes */}
        <Route path="/pending-approval" element={<PendingApproval />} />
        <Route path="/account-rejected" element={<AccountRejected />} />
        <Route path="/account-approved" element={<AccountApproved />} />

        <Route path="/welcome" element={<Welcome />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password-otp" element={<ResetPasswordOtp />} />
        <Route path="/reset-password-new" element={<ResetPasswordNew />} />
        <Route path="/find-speaker" element={<FindSpeaker />} />
        <Route path="/event-details/:speakerId" element={<EventDetails />} />
        <Route path="/organizer-info/:speakerId" element={<OrganizerInfo />} />
        <Route path="/speaker-requirements/:speakerId" element={<SpeakerRequirements />} />
        <Route path="/compensation/:speakerId" element={<Compensation />} />
        <Route path="/about" element={<AboutUs />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/protected" element={<Protected />} />

        {/* Host Dashboard and Management Routes - Protected */}
        <Route path="/host/dashboard" element={<ProtectedRoute requiredRole="host"><HostDashboard /></ProtectedRoute>} />
        <Route path="/host/profile/edit" element={<ProtectedRoute requiredRole="host"><HostProfileEdit /></ProtectedRoute>} />
        <Route path="/host/requests" element={<ProtectedRoute requiredRole="host"><HostRequests /></ProtectedRoute>} />
        <Route path="/host/availability" element={<ProtectedRoute requiredRole="host"><HostAvailability /></ProtectedRoute>} />
        <Route path="/host/messages" element={<ProtectedRoute requiredRole="host"><HostMessaging /></ProtectedRoute>} />
        <Route path="/host/messages/:conversationId" element={<ProtectedRoute requiredRole="host"><HostMessaging /></ProtectedRoute>} />

        {/* Host Booking Routes (Phase 2) - Protected */}
        <Route path="/host/book-speaker/:speakerId" element={<ProtectedRoute requiredRole="host"><BookingSpeakerForm /></ProtectedRoute>} />
        <Route path="/host/booking-requests" element={<ProtectedRoute requiredRole="host"><HostBookingRequests /></ProtectedRoute>} />
        <Route path="/host/booking/:bookingId" element={<ProtectedRoute requiredRole="host"><BookingDetails /></ProtectedRoute>} />
        <Route path="/host/view-speaker-calendar/:speakerId" element={<ProtectedRoute requiredRole="host"><ViewSpeakerCalendar /></ProtectedRoute>} />

        {/* Speaker Dashboard and Management Routes - Protected */}
        <Route path="/speaker/dashboard" element={<ProtectedRoute requiredRole="speaker"><SpeakerDashboard /></ProtectedRoute>} />
        <Route path="/speaker/profile-setup" element={<ProtectedRoute requiredRole="speaker"><SpeakerProfileSetup /></ProtectedRoute>} />
        <Route path="/speaker/settings" element={<ProtectedRoute requiredRole="speaker"><SpeakerProfileSetup /></ProtectedRoute>} />
        <Route path="/speaker/calendar/:speakerId" element={<ProtectedRoute requiredRole="speaker"><SpeakerCalendar /></ProtectedRoute>} />
        <Route path="/speaker/messages" element={<ProtectedRoute requiredRole="speaker"><SpeakerMessaging /></ProtectedRoute>} />
        <Route path="/send-request/:speakerId" element={<SendSpeakerRequest />} />
        <Route path="/payment/:eventId" element={<ProtectedRoute requiredRole="host"><PaymentFlow /></ProtectedRoute>} />

        {/* Speaker Booking Routes (Phase 2) - Protected */}
        <Route path="/speaker/booking-requests" element={<ProtectedRoute requiredRole="speaker"><SpeakerBookingRequests /></ProtectedRoute>} />
        <Route path="/speaker/booking/:bookingId" element={<ProtectedRoute requiredRole="speaker"><BookingDetails /></ProtectedRoute>} />

        {/* Speaker Profile by ID - MUST be last to avoid catching other /speaker/* routes */}
        <Route path="/speaker/:speakerId" element={<SpeakerProfile />} />
      </Routes>
    </BrowserRouter>
  );
}
