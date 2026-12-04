import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { PortalRole } from '../lib/database.types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole: PortalRole;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole,
}) => {
  const { loading, session, portalRole, error } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        Loading...
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!portalRole) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center bg-[#F5F7FB] px-6 text-center text-sm text-[#64748B]">
        {error ?? 'This account does not have portal access.'}
      </div>
    );
  }

  if (portalRole !== requiredRole) {
    const redirect = portalRole === 'student' ? '/student' : '/school';
    return <Navigate to={redirect} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
