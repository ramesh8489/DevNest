import { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Moon,
  Sun,
  User,
  UserPlus,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';

export default function AuthPage({
  mode = 'login',
  isSupabaseMode = false,
  isDark,
  onToggleTheme,
  onLogin,
  onRegister,
  showToast,
}) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setIdentifier('');
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
    setErrors({});
    setFormError('');
  }, [mode]);

  const clearErrors = (field) => {
    setFormError('');
    if (field && errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setErrors({});
    setSubmitting(true);

    try {
      if (isRegister) {
        const res = await onRegister({
          name,
          email,
          password,
          confirmPassword,
        });
        if (!res.ok) {
          setErrors(res.errors || {});
          setFormError(res.error || '');
          return;
        }
        if (res.needsEmailConfirmation) {
          showToast?.({
            type: 'info',
            title: 'Verify Your Email',
            message: 'Check your inbox for a confirmation link, then sign in.',
          });
          navigate('/login', { replace: true });
          return;
        }
        showToast?.({
          type: 'success',
          title: 'Account Created',
          message: `Welcome to DevNest, ${res.user.name}!`,
        });
        navigate('/', { replace: true });
      } else {
        const res = await onLogin({ identifier, password });
        if (!res.ok) {
          setErrors(res.errors || {});
          setFormError(res.error || '');
          return;
        }
        showToast?.({
          type: 'success',
          title: res.user.role === 'admin' ? 'Admin Signed In' : 'Signed In',
          message: `Welcome back, ${res.user.name}.`,
        });
        navigate('/', { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dn-auth-shell d-flex flex-column min-vh-100">
      <header className="d-flex align-items-center justify-content-between px-3 px-sm-4 py-3">
        <BrandLogo compact />
        <button
          type="button"
          className="btn dn-btn-surface p-2 d-inline-flex align-items-center justify-content-center"
          onClick={onToggleTheme}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      <main className="flex-grow-1 d-flex align-items-center justify-content-center px-3 py-4">
        <div className="dn-auth-card dn-card p-4 p-sm-5 w-100">
          {/* Mode Switch Tabs */}
          <div
            className="d-grid gap-2 p-1 rounded-3 mb-4"
            style={{
              gridTemplateColumns: '1fr 1fr',
              backgroundColor: 'var(--dn-surface-subtle)',
              border: '1px solid var(--dn-border)',
            }}
          >
            <Link
              to="/login"
              className={`btn btn-sm rounded-2 fw-semibold py-2 text-center text-decoration-none ${
                !isRegister ? 'dn-btn-gradient' : 'text-reset'
              }`}
              onClick={() => {
                setErrors({});
                setFormError('');
              }}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className={`btn btn-sm rounded-2 fw-semibold py-2 text-center text-decoration-none ${
                isRegister ? 'dn-btn-gradient' : 'text-reset'
              }`}
              onClick={() => {
                setErrors({});
                setFormError('');
              }}
            >
              Register
            </Link>
          </div>

          <div className="mb-4">
            <h1 className="h4 fw-bold dn-heading mb-1">
              {isRegister ? 'Create Your DevNest Account' : 'Sign in to DevNest'}
            </h1>
            <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
              {isRegister
                ? isSupabaseMode
                  ? 'Create a cloud-synced developer account (the first user becomes Admin).'
                  : 'Register a local developer account to access the workspace.'
                : isSupabaseMode
                  ? 'Sign in with your registered email and password.'
                  : 'Sign in with your registered account or the Admin account.'}
            </p>
          </div>

          {formError && (
            <div
              className="alert alert-danger py-2 px-3 small rounded-3 mb-3"
              role="alert"
            >
              {formError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            autoComplete="off"
            className="d-flex flex-column gap-3"
          >
            {isRegister ? (
              <>
                <div>
                  <label htmlFor="auth-name" className="form-label small fw-semibold">
                    Full Name
                  </label>
                  <div className="dn-search-box position-relative">
                    <User size={16} className="dn-search-icon" aria-hidden="true" />
                    <input
                      id="auth-name"
                      type="text"
                      className={`form-control dn-input ${
                        errors.name ? 'is-invalid' : ''
                      }`}
                      placeholder="e.g., Arjun Kumar"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearErrors('name');
                      }}
                      autoComplete="name"
                    />
                  </div>
                  {errors.name && (
                    <div className="invalid-feedback d-block">{errors.name}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="auth-email" className="form-label small fw-semibold">
                    Email Address
                  </label>
                  <div className="dn-search-box position-relative">
                    <Mail size={16} className="dn-search-icon" aria-hidden="true" />
                    <input
                      id="auth-email"
                      type="email"
                      className={`form-control dn-input ${
                        errors.email ? 'is-invalid' : ''
                      }`}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearErrors('email');
                      }}
                      autoComplete="email"
                    />
                  </div>
                  {errors.email && (
                    <div className="invalid-feedback d-block">{errors.email}</div>
                  )}
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="auth-identifier" className="form-label small fw-semibold">
                  {isSupabaseMode ? 'Email Address' : 'Email or Username'}
                </label>
                <div className="dn-search-box position-relative">
                  <Mail size={16} className="dn-search-icon" aria-hidden="true" />
                  <input
                    id="auth-identifier"
                    type={isSupabaseMode ? 'email' : 'text'}
                    className={`form-control dn-input ${
                      errors.identifier ? 'is-invalid' : ''
                    }`}
                    placeholder={
                      isSupabaseMode
                        ? 'you@example.com'
                        : 'Enter your email or username'
                    }
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      clearErrors('identifier');
                    }}
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete={isSupabaseMode ? 'email' : 'off'}
                  />
                </div>
                {errors.identifier && (
                  <div className="invalid-feedback d-block">
                    {errors.identifier}
                  </div>
                )}
              </div>
            )}

            <div>
              <label htmlFor="auth-password" className="form-label small fw-semibold">
                Password
              </label>
              <div className="dn-search-box position-relative">
                <Lock size={16} className="dn-search-icon" aria-hidden="true" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-control dn-input pe-5 ${
                    errors.password ? 'is-invalid' : ''
                  }`}
                  placeholder={isRegister ? 'Minimum 6 characters' : 'Enter password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearErrors('password');
                  }}
                  autoComplete={isRegister ? 'new-password' : 'off'}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-link position-absolute end-0 top-50 translate-middle-y text-reset me-1"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <div className="invalid-feedback d-block">{errors.password}</div>
              )}
            </div>

            {isRegister && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="form-label small fw-semibold"
                >
                  Confirm Password
                </label>
                <div className="dn-search-box position-relative">
                  <KeyRound size={16} className="dn-search-icon" aria-hidden="true" />
                  <input
                    id="auth-confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    className={`form-control dn-input pe-5 ${
                      errors.confirmPassword ? 'is-invalid' : ''
                    }`}
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearErrors('confirmPassword');
                    }}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-link position-absolute end-0 top-50 translate-middle-y text-reset me-1"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <div className="invalid-feedback d-block">
                    {errors.confirmPassword}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="btn dn-btn-gradient py-2 mt-1 d-inline-flex align-items-center justify-content-center gap-2"
              disabled={submitting}
            >
              {isRegister ? (
                <>
                  <UserPlus size={17} aria-hidden="true" />
                  <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
                </>
              ) : (
                <>
                  <LogIn size={17} aria-hidden="true" />
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                </>
              )}
            </button>
          </form>

          <p
            className="text-center mb-0 mt-4"
            style={{ fontSize: '0.74rem', color: 'var(--dn-text-faint)' }}
          >
            {isSupabaseMode
              ? 'Cloud-synced workspace authentication & storage powered by Supabase.'
              : 'Frontend-only workspace authentication with salted SHA-256 hashes stored locally in your browser.'}
          </p>
        </div>
      </main>
    </div>
  );
}
