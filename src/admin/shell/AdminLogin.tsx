import React, { useState, useRef, useEffect } from 'react';
import { ApiClient, AdminProfile } from '../../api';
import { PageRoute } from '../../types';
import { ArrowLeft, Lock, AlertCircle } from 'lucide-react';

export interface AdminLoginProps {
  lang: 'mr' | 'en';
  setLang: (lang: 'mr' | 'en') => void;
  setCurrentRoute: (route: PageRoute) => void;
  onLoginSuccess: (profile: AdminProfile | null) => void;
  loginError: string | null;
  setLoginError: (err: string | null) => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  lang,
  setLang,
  setCurrentRoute,
  onLoginSuccess,
  loginError,
  setLoginError,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const isLoggingInRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoggingInRef.current) return;
    isLoggingInRef.current = true;
    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const result = await ApiClient.login(username.trim(), password);

      if (!isMountedRef.current) return;

      if (result.success && result.token) {
        onLoginSuccess(result.admin || null);
        setPassword('');
        setLoginError(null);
      } else {
        if (result.statusCode === 429) {
          setLoginError(
            lang === 'mr'
              ? 'खूप चुकीचे प्रयत्न झाले आहेत. कृपया १५ मिनिटे प्रतीक्षा करा.'
              : 'Too many failed login attempts. Please wait 15 minutes before trying again.'
          );
        } else {
          const rawErr = result.error || '';
          let mrMsg = 'अवैध प्रशासकीय ओळखपत्र किंवा संकेतशब्द.';
          if (rawErr.toLowerCase().includes('missing')) {
            mrMsg = 'युजरनेम आणि पासवर्ड भरणे आवश्यक आहे.';
          } else if (rawErr.toLowerCase().includes('inactive')) {
            mrMsg = 'हे प्रशासकीय खाते निष्क्रिय आहे.';
          } else if (rawErr.toLowerCase().includes('too many') || rawErr.toLowerCase().includes('rate')) {
            mrMsg = 'खूप चुकीचे प्रयत्न झाले आहेत. कृपया १५ मिनिटे प्रतीक्षा करा.';
          }
          setLoginError(lang === 'mr' ? mrMsg : result.error || 'Invalid username or password.');
        }
      }
    } catch {
      if (!isMountedRef.current) return;
      // SECURE: Strictly NO fallback to hardcoded passwords!
      setLoginError(
        lang === 'mr'
          ? 'प्रमाणीकरण सर्व्हरशी संपर्क होऊ शकला नाही. कृपया सर्व्हर सुरू असल्याची खात्री करा.'
          : 'Could not connect to authentication server. Please verify the backend is running.'
      );
    } finally {
      isLoggingInRef.current = false;
      if (isMountedRef.current) {
        setIsLoggingIn(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F2E8] flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <button
          onClick={() => setCurrentRoute('home')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#244A3A] hover:text-[#B58A4A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'mr' ? 'वेबसाइटवर परत जा' : 'Back to Website'}</span>
        </button>

        <div className="inline-flex items-center bg-white border border-[#D8CEBE] rounded-lg px-1 py-0.5 text-xs">
          <button
            onClick={() => setLang('mr')}
            className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
              lang === 'mr' ? 'bg-[#244A3A] text-white' : 'text-[#272B28]'
            }`}
          >
            मराठी
          </button>
          <button
            onClick={() => setLang('en')}
            className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
              lang === 'en' ? 'bg-[#244A3A] text-white' : 'text-[#272B28]'
            }`}
          >
            English
          </button>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto bg-white rounded-2xl border border-[#DFD5C3] shadow-lg p-6 sm:p-8 space-y-6 my-auto">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#244A3A] text-[#B58A4A] flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#244A3A]">
            {lang === 'mr' ? 'प्रशासकीय लॉगिन (Admin Login)' : 'Admin Login'}
          </h1>
          <p className="text-xs sm:text-sm text-[#55635B]">
            {lang === 'mr'
              ? 'वेबसाइटवरील माहिती व्यवस्थापित करण्यासाठी लॉगिन करा.'
              : 'Sign in to manage website content.'}
          </p>
        </div>

        {loginError && (
          <div className="p-3.5 bg-[#FBECE9] border border-[#ECCAC3] rounded-xl text-xs text-[#8F3426] font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loginError}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="admin-login-username" className="block text-xs font-bold text-[#244A3A] mb-1.5">
              {lang === 'mr' ? 'युजरनेम (Username)' : 'Username'}
            </label>
            <input
              id="admin-login-username"
              name="username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:border-[#244A3A]"
            />
          </div>

          <div>
            <label htmlFor="admin-login-password" className="block text-xs font-bold text-[#244A3A] mb-1.5">
              {lang === 'mr' ? 'पासवर्ड (Password)' : 'Password'}
            </label>
            <input
              id="admin-login-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:border-[#244A3A]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full py-3 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-sm transition-colors shadow-sm cursor-pointer disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B58A4A]"
          >
            {isLoggingIn
              ? lang === 'mr'
                ? 'पडताळणी सुरू आहे…'
                : 'Signing in…'
              : lang === 'mr'
              ? 'लॉगिन करा'
              : 'Sign In'}
          </button>
        </form>
      </div>

      <div className="text-center text-xs text-[#55635B] py-2">
        श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था
      </div>
    </div>
  );
};
