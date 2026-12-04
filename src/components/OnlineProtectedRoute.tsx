import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import type { OnlineRole } from '../lib/course.types';

const OnlineProtectedRoute: React.FC<{
  children: React.ReactNode;
  requiredRole: OnlineRole;
}> = ({ children, requiredRole }) => {
  const { loading, session, role, sessionRevokedReason } = useOnlineAuth();
  const location = useLocation();

  if (loading) {
    const isLight = requiredRole === 'online_student';
    return (
      <div
        className={`min-h-screen flex items-center justify-center text-[14px] ${
          isLight ? 'bg-[#FFFFFF] text-[#687080]' : 'text-[#94A3B8]'
        }`}
      >
        Loading workspace…
      </div>
    );
  }

  if (!session) {
    if (requiredRole === 'affiliate') {
      return <Navigate to="/earn" replace state={{ from: location.pathname }} />;
    }
    const reasonParam = sessionRevokedReason
      ? `?reason=${encodeURIComponent(sessionRevokedReason)}`
      : '';
    return (
      <Navigate
        to={`/student/auth${reasonParam}`}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (role !== requiredRole) {
    if (role === 'affiliate') return <Navigate to="/affiliate/dashboard" replace />;
    if (role === 'online_student') return <Navigate to="/student/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default OnlineProtectedRoute;
