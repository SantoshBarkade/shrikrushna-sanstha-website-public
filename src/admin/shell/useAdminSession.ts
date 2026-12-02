import { useState, useEffect, useRef } from 'react';
import { ApiClient, AdminProfile } from '../../api';

interface UseAdminSessionProps {
  lang: 'mr' | 'en';
}

export function useAdminSession({ lang }: UseAdminSessionProps) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isVerifyingSession, setIsVerifyingSession] = useState<boolean>(() => {
    return Boolean(ApiClient.getStoredToken());
  });
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(() => ApiClient.getStoredProfile());
  const [loginError, setLoginError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    // Listen for 401/403 authorization failures on any API request
    const unbind = ApiClient.onAuthFailure(() => {
      if (isMounted) {
        setIsAuthenticated(false);
        setAdminProfile(null);
        setLoginError(
          lang === 'mr'
            ? 'आपले सत्र समाप्त झाले आहे. कृपया पुन्हा लॉगिन करा.'
            : 'Your session has expired or was revoked. Please log in again.'
        );
      }
    });

    // Actively verify stored Bearer token with the PHP backend:
    // GET /backend-php-mysql/api/auth.php?action=verify
    const checkServerSession = async () => {
      const token = ApiClient.getStoredToken();
      if (!token) {
        if (isMounted) {
          setIsAuthenticated(false);
          setIsVerifyingSession(false);
        }
        return;
      }

      const result = await ApiClient.verifySession(token);
      if (isMounted) {
        if (result.isValid && result.admin) {
          setIsAuthenticated(true);
          setAdminProfile(result.admin);
        } else {
          setIsAuthenticated(false);
          setAdminProfile(null);
          if (result.error === 'TOKEN_EXPIRED_OR_REVOKED') {
            setLoginError(
              lang === 'mr'
                ? 'सत्र समाप्त झाले आहे. कृपया पुन्हा लॉगिन करा.'
                : 'Session expired or revoked. Please log in again.'
            );
          }
        }
        setIsVerifyingSession(false);
      }
    };

    checkServerSession();

    return () => {
      isMounted = false;
      unbind();
    };
  }, [lang]);

  const handleLogout = async () => {
    await ApiClient.logout();
    setIsAuthenticated(false);
    setAdminProfile(null);
  };

  return {
    isAuthenticated,
    setIsAuthenticated,
    isVerifyingSession,
    adminProfile,
    setAdminProfile,
    loginError,
    setLoginError,
    handleLogout,
  };
}
