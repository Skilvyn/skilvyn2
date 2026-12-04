import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';

/**
 * Legacy private-link route.
 * Never performs unauthenticated database lookups by private_token and never grants
 * automatic dashboard access from a URL token. Redirects cleanly to login or dashboard.
 */
const StudentAccessPage: React.FC = () => {
  const { session, role, loading } = useOnlineAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (session && role === 'online_student') {
      navigate('/student/dashboard', { replace: true });
      return;
    }
    navigate('/student/auth', {
      replace: true,
      state: { from: '/student/dashboard' },
    });
  }, [session, role, loading, navigate]);

  return (
    <div className="min-h-[50vh] pt-28 px-4 text-center">
      <p className="text-[#94A3B8]">Redirecting to secure student sign-in…</p>
    </div>
  );
};

export default StudentAccessPage;
