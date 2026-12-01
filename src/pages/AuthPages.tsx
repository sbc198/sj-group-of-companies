import { useState } from 'react';
import { CheckCircle2, KeyRound, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AuthPages({ mode }: { mode: 'login' | 'register' }) {
  const { setRoute, signInWithGoogle, setServerSession, showToast } = useApp();

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Forgot / reset password state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetSandboxHint, setResetSandboxHint] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Registration state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');

  const [availabilityStatus, setAvailabilityStatus] = useState<{
    checked: boolean;
    emailFormatValid: boolean;
    mobileFormatValid: boolean;
    emailAvailable: boolean;
    mobileAvailable: boolean;
  } | null>(null);

  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailSandboxHint, setEmailSandboxHint] = useState('');
  const [emailVerifiedToken, setEmailVerifiedToken] = useState('');

  const [mobileOtpSent, setMobileOtpSent] = useState(false);
  const [mobileOtpCode, setMobileOtpCode] = useState('');
  const [mobileSandboxHint, setMobileSandboxHint] = useState('');
  const [mobileVerifiedToken, setMobileVerifiedToken] = useState('');

  const checkAvailability = async () => {
    try {
      const res = await fetch('/api/auth/check-availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, mobile }),
      });
      const data = await res.json();
      setAvailabilityStatus({
        checked: true,
        emailFormatValid: Boolean(data.emailFormatValid),
        mobileFormatValid: Boolean(data.mobileFormatValid),
        emailAvailable: Boolean(data.emailAvailable),
        mobileAvailable: Boolean(data.mobileAvailable),
      });
    } catch {
      showToast('error', 'Could not verify email or mobile availability.');
    }
  };

  const sendOtp = async (channel: 'email' | 'mobile', purpose: 'register' | 'reset') => {
    const target = purpose === 'reset' ? resetEmail : channel === 'email' ? email : mobile;
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, target, purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Failed to send verification code.');
        return;
      }
      if (purpose === 'reset') {
        setResetOtpSent(true);
        setResetSandboxHint(data.sandboxVerificationCode || '');
      } else if (channel === 'email') {
        setEmailOtpSent(true);
        setEmailSandboxHint(data.sandboxVerificationCode || '');
      } else {
        setMobileOtpSent(true);
        setMobileSandboxHint(data.sandboxVerificationCode || '');
      }
      showToast('info', `Verification code sent to ${data.maskedTarget}.`);
    } catch {
      showToast('error', 'Failed to dispatch OTP.');
    }
  };

  const verifyOtp = async (channel: 'email' | 'mobile', purpose: 'register' | 'reset') => {
    const target = purpose === 'reset' ? resetEmail : channel === 'email' ? email : mobile;
    const code = purpose === 'reset' ? resetOtp : channel === 'email' ? emailOtpCode : mobileOtpCode;
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, target, purpose, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'OTP verification failed.');
        return;
      }
      if (purpose === 'reset') {
        setResetToken(data.verificationToken);
      } else if (channel === 'email') {
        setEmailVerifiedToken(data.verificationToken);
      } else {
        setMobileVerifiedToken(data.verificationToken);
      }
      showToast('success', `${channel === 'email' ? 'Email' : 'Mobile'} ownership verified.`);
    } catch {
      showToast('error', 'Verification request failed.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      showToast('error', 'Password and Confirm Password must match.');
      return;
    }
    if (!emailVerifiedToken || !mobileVerifiedToken) {
      showToast('error', 'Complete both Email OTP and Mobile OTP verification first.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          mobile,
          password,
          confirmPassword,
          dob,
          address,
          emailVerificationToken: emailVerifiedToken,
          mobileVerificationToken: mobileVerifiedToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Registration failed.');
      } else {
        setServerSession(data.token, {
          ...data.user,
          twoFactorEnabled: false,
          status: 'active',
          authProvider: 'server_otp',
        });
        showToast('success', 'Customer account created and signed in.');
      }
    } catch {
      showToast('error', 'Unable to complete registration.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Invalid credentials.');
      } else {
        setServerSession(data.token, {
          ...data.user,
          twoFactorEnabled: false,
          status: 'active',
          authProvider: 'server_otp',
        });
        showToast('success', `Welcome back, ${data.user.fullName}.`);
      }
    } catch {
      showToast('error', 'Login request failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail,
          verificationToken: resetToken,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Could not reset password.');
      } else {
        showToast('success', 'Password updated. You can now sign in.');
        setForgotMode(false);
        setResetOtpSent(false);
        setResetToken('');
      }
    } catch {
      showToast('error', 'Password reset failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left info column */}
        <div className="lg:col-span-5 bg-[#0B1D3A] text-white rounded-xl p-8 border border-[#C9A227]/30">
          <p className="text-xs font-medium text-[#FFD700]">SJ GROUP CLIENT ACCESS</p>
          <h1 className="font-display text-2xl font-bold mt-2 [text-wrap:balance]">
            {mode === 'login' ? 'Sign In to Your Enterprise Portal' : 'Create Your Verified Customer Account'}
          </h1>
          <p className="text-sm text-slate-300 mt-3 leading-relaxed">
            Access order tracking, sandbox digital payments, downloadable GST/transaction receipts, and real-time support tickets across all SJ Group divisions.
          </p>

          <div className="mt-6 pt-6 border-t border-white/15 space-y-4">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full py-3 px-4 rounded-lg bg-white text-[#0B1D3A] font-semibold text-sm hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-[#000080]" />
              <span>Continue with Google (Cloud Sync)</span>
            </button>
            <p className="text-xs text-slate-300 leading-relaxed">
              Google Sign-In connects directly to persistent Cloud Firestore storage with role-based permissions.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 text-xs text-slate-300 space-y-2">
            <p className="font-semibold text-white">Security & Compliance Safeguards</p>
            <p>Scrypt password hashing · Dual Email & Mobile OTP ownership checks · Zero plaintext card CVV or UPI PIN storage.</p>
          </div>
        </div>

        {/* Right form column */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mb-6 w-fit">
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setRoute('login');
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-[#000080] dark:text-[#FFD700] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Customer Login
            </button>
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setRoute('register');
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-[#000080] dark:text-[#FFD700] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Customer Registration
            </button>
          </div>

          {mode === 'login' && !forgotMode && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setForgotMode(true)}
                  className="text-xs font-medium text-[#000080] dark:text-[#FFD700] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] font-semibold text-sm hover:bg-[#0B1D3A] dark:hover:bg-[#FFD700] transition-colors disabled:opacity-50"
              >
                {authLoading ? 'Signing In...' : 'Sign In with Email'}
              </button>
            </form>
          )}

          {mode === 'login' && forgotMode && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Reset Password</h2>
                <button
                  type="button"
                  onClick={() => setForgotMode(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                >
                  Back to Login
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Registered email address"
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <button
                  type="button"
                  onClick={() => void sendOtp('email', 'reset')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Send OTP
                </button>
              </div>
              {resetOtpSent && !resetToken && (
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  {resetSandboxHint && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Sandbox OTP Code: <span className="font-mono font-semibold text-[#000080] dark:text-[#FFD700]">{resetSandboxHint}</span>
                    </p>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      placeholder="6-digit OTP"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => void verifyOtp('email', 'reset')}
                      className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold"
                    >
                      Verify OTP
                    </button>
                  </div>
                </div>
              )}
              {resetToken && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      New Password (8+ chars, uppercase & digit)
                    </label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 rounded-lg bg-[#000080] text-white font-semibold text-sm"
                  >
                    Save New Password
                  </button>
                </>
              )}
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Siddharth Joshi"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Email Address & OTP Verification
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setEmailVerifiedToken('');
                        setEmailOtpSent(false);
                      }}
                      onBlur={() => void checkAvailability()}
                      placeholder="name@enterprise.in"
                      className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => void sendOtp('email', 'register')}
                      disabled={Boolean(emailVerifiedToken)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{emailVerifiedToken ? 'Email Verified' : 'Send Email OTP'}</span>
                    </button>
                  </div>
                  {availabilityStatus?.checked && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {!availabilityStatus.emailFormatValid
                        ? 'Invalid email syntax.'
                        : !availabilityStatus.emailAvailable
                          ? 'Email is already registered in directory.'
                          : 'Format valid & available — verify ownership via OTP below.'}
                    </p>
                  )}
                  {emailOtpSent && !emailVerifiedToken && (
                    <div className="mt-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                      {emailSandboxHint && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Sandbox Email OTP: <span className="font-mono font-semibold text-[#000080] dark:text-[#FFD700]">{emailSandboxHint}</span>
                        </p>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={emailOtpCode}
                          onChange={(e) => setEmailOtpCode(e.target.value)}
                          placeholder="6-digit Email OTP"
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => void verifyOtp('email', 'register')}
                          className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold whitespace-nowrap"
                        >
                          Verify Email
                        </button>
                      </div>
                    </div>
                  )}
                  {emailVerifiedToken && (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Email ownership verified via OTP</span>
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Mobile Number & SMS OTP Verification
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value);
                        setMobileVerifiedToken('');
                        setMobileOtpSent(false);
                      }}
                      onBlur={() => void checkAvailability()}
                      placeholder="+919876543210"
                      className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => void sendOtp('mobile', 'register')}
                      disabled={Boolean(mobileVerifiedToken)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{mobileVerifiedToken ? 'Mobile Verified' : 'Send SMS OTP'}</span>
                    </button>
                  </div>
                  {mobileOtpSent && !mobileVerifiedToken && (
                    <div className="mt-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                      {mobileSandboxHint && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Sandbox SMS OTP: <span className="font-mono font-semibold text-[#000080] dark:text-[#FFD700]">{mobileSandboxHint}</span>
                        </p>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={mobileOtpCode}
                          onChange={(e) => setMobileOtpCode(e.target.value)}
                          placeholder="6-digit SMS OTP"
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => void verifyOtp('mobile', 'register')}
                          className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold whitespace-nowrap"
                        >
                          Verify Mobile
                        </button>
                      </div>
                    </div>
                  )}
                  {mobileVerifiedToken && (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mobile ownership verified via SMS OTP</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="8+ chars, 1 uppercase, 1 digit"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Date of Birth (Optional)
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Address (Optional)
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="City, State, PIN"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] font-semibold text-sm hover:bg-[#0B1D3A] dark:hover:bg-[#FFD700] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4" />
                <span>{authLoading ? 'Creating Account...' : 'Complete Verified Registration'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
