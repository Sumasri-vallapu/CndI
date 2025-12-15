import { Navigate } from 'react-router-dom';
import { ReactNode } from 'react';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole: 'speaker' | 'host';
}

export default function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const token = localStorage.getItem('access_token');
  const userType = localStorage.getItem('userType') || localStorage.getItem('userRole');

  // Not logged in - redirect to appropriate login page
  if (!token) {
    return requiredRole === 'speaker'
      ? <Navigate to="/speaker-login" replace />
      : <Navigate to="/host-login" replace />;
  }

  // Check if user has the required role
  const hasRequiredRole =
    userType === requiredRole || // Exact match
    userType === 'both'; // User has both roles

  if (!hasRequiredRole) {
    // Wrong user type - redirect to their dashboard
    if (userType === 'host' && requiredRole === 'speaker') {
      return <Navigate to="/host/dashboard" replace />;
    }
    if (userType === 'speaker' && requiredRole === 'host') {
      return <Navigate to="/speaker/dashboard" replace />;
    }
    // Fallback - redirect to login if no match
    return requiredRole === 'speaker'
      ? <Navigate to="/speaker-login" replace />
      : <Navigate to="/host-login" replace />;
  }

  // Correct role - render the component
  return <>{children}</>;
}
