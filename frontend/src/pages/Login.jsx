import React, { useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import ComponentHubLogo from '../assets/ComponentHubLogo.png';
import {
  loginUser,
  verifyStudentPasswordReset,
  resetStudentPassword,
} from '../services/api';
import { isValidEmail } from '../utils/validation';

export default function Login({ onAuthSuccess, onSwitchToSignUp }) {
  const [mode, setMode] = useState('login'); // 'login' | 'verify-reset' | 'set-password'
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [resetVerifyForm, setResetVerifyForm] = useState({
    email: '',
    full_name: '',
  });
  const [resetPasswordForm, setResetPasswordForm] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [resetToken, setResetToken] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const openForgotPassword = () => {
    setErrorMsg('');
    setSuccessMsg('');
    setResetVerifyForm({
      email: loginForm.email.trim(),
      full_name: '',
    });
    setResetToken('');
    setVerifiedEmail('');
    setMode('verify-reset');
  };

  const backToLogin = () => {
    setErrorMsg('');
    setResetToken('');
    setResetPasswordForm({ newPassword: '', confirmPassword: '' });
    setMode('login');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedEmail = loginForm.email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginUser({
        ...loginForm,
        email: trimmedEmail,
      });
      onAuthSuccess?.(res.data);
      setLoginForm({ email: '', password: '' });
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyStudent = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedEmail = resetVerifyForm.email.trim();
    const trimmedName = resetVerifyForm.full_name.trim();

    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg('Please enter a valid student email address.');
      return;
    }

    if (!trimmedName) {
      setErrorMsg('Please enter your registered full name.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyStudentPasswordReset({
        email: trimmedEmail,
        full_name: trimmedName,
      });
      setResetToken(res.data.resetToken);
      setVerifiedEmail(res.data.email || trimmedEmail);
      setResetPasswordForm({ newPassword: '', confirmPassword: '' });
      setMode('set-password');
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error ||
          'Could not verify student account. Check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const { newPassword, confirmPassword } = resetPasswordForm;

    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetStudentPassword({
        resetToken,
        new_password: newPassword,
      });
      const updatedEmail = res.data?.email || verifiedEmail;
      setLoginForm({ email: updatedEmail, password: '' });
      setResetToken('');
      setResetPasswordForm({ newPassword: '', confirmPassword: '' });
      setSuccessMsg(
        res.data?.message ||
          'Password updated! Sign in below with your new password.'
      );
      setMode('login');
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error ||
          'Failed to update password. Please verify again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shadow-inner shrink-0">
          <img
            src={ComponentHubLogo}
            alt="ComponentHub Logo"
            className="w-6 h-6 object-contain"
          />
        </div>
        <div className="leading-none">
          <span className="font-brand text-xl font-bold tracking-tight text-white">
            Component<span className="text-emerald-400">Hub</span>
          </span>
          <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500 mt-1">
            Lab Inventory Portal
          </p>
        </div>
      </div>

      {mode === 'login' && (
        <>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Welcome back
          </h1>
          <p className="text-sm text-neutral-400 mt-2 mb-6">
            Sign in to access your borrowing and inventory portal.
          </p>

          {successMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-emerald-950/60 border border-emerald-700/70 text-emerald-300 text-sm flex items-start gap-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-950/60 border border-red-800/70 text-red-300 text-sm">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} noValidate className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                value={loginForm.email}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, email: e.target.value })
                }
                placeholder="student@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#252525]/90 border border-neutral-700/80 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-neutral-400">
                  Password
                </label>
                <button
                  type="button"
                  onClick={openForgotPassword}
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={loginForm.password}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, password: e.target.value })
                  }
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[#252525]/90 border border-neutral-700/80 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-200 transition"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white py-2.5 rounded-lg hover:from-emerald-500 hover:to-emerald-400 font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition shadow-lg shadow-emerald-950/40"
            >
              <Lock size={16} />
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="relative my-7">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-800" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#1b1c1c] px-3 text-neutral-500">
                New to ComponentHub?
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchToSignUp}
            className="w-full py-2.5 px-4 border border-neutral-700/80 bg-[#222222]/90 rounded-lg hover:bg-neutral-800 hover:border-emerald-500/50 text-xs font-semibold text-neutral-200 flex items-center justify-center gap-2 transition"
          >
            <UserPlus size={15} className="text-emerald-400" />
            Create a student account
          </button>
        </>
      )}

      {mode === 'verify-reset' && (
        <>
          <button
            type="button"
            onClick={backToLogin}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-emerald-400 mb-4 transition"
          >
            <ArrowLeft size={14} />
            Back to Sign In
          </button>

          <h1 className="text-2xl font-bold text-white tracking-tight">
            Reset Student Password
          </h1>
          <p className="text-sm text-neutral-400 mt-1.5 mb-6">
            Verify your registered student email and full name to set a new
            password.
          </p>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-950/60 border border-red-800/70 text-red-300 text-sm">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleVerifyStudent} noValidate className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Registered Student Email
              </label>
              <input
                type="email"
                required
                value={resetVerifyForm.email}
                onChange={(e) =>
                  setResetVerifyForm({
                    ...resetVerifyForm,
                    email: e.target.value,
                  })
                }
                placeholder="student@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#252525]/90 border border-neutral-700/80 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Registered Full Name
              </label>
              <input
                type="text"
                required
                value={resetVerifyForm.full_name}
                onChange={(e) =>
                  setResetVerifyForm({
                    ...resetVerifyForm,
                    full_name: e.target.value,
                  })
                }
                placeholder="Juan Dela Cruz"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#252525]/90 border border-neutral-700/80 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white py-2.5 rounded-lg hover:from-emerald-500 hover:to-emerald-400 font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition shadow-lg shadow-emerald-950/40"
            >
              <KeyRound size={16} />
              {submitting ? 'Verifying account...' : 'Verify Student Account'}
            </button>
          </form>
        </>
      )}

      {mode === 'set-password' && (
        <>
          <button
            type="button"
            onClick={backToLogin}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-emerald-400 mb-4 transition"
          >
            <ArrowLeft size={14} />
            Cancel Reset
          </button>

          <h1 className="text-2xl font-bold text-white tracking-tight">
            Create New Password
          </h1>
          <p className="text-sm text-neutral-400 mt-1.5 mb-6">
            Verified account:{' '}
            <span className="text-emerald-400 font-medium">{verifiedEmail}</span>
          </p>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-950/60 border border-red-800/70 text-red-300 text-sm">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleResetPassword} noValidate className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                New Password (min. 6 characters)
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={resetPasswordForm.newPassword}
                  onChange={(e) =>
                    setResetPasswordForm({
                      ...resetPasswordForm,
                      newPassword: e.target.value,
                    })
                  }
                  placeholder="Enter new password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[#252525]/90 border border-neutral-700/80 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={
                    showNewPassword ? 'Hide password' : 'Show password'
                  }
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-200 transition"
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                Confirm New Password
              </label>
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                value={resetPasswordForm.confirmPassword}
                onChange={(e) =>
                  setResetPasswordForm({
                    ...resetPasswordForm,
                    confirmPassword: e.target.value,
                  })
                }
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#252525]/90 border border-neutral-700/80 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white py-2.5 rounded-lg hover:from-emerald-500 hover:to-emerald-400 font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition shadow-lg shadow-emerald-950/40"
            >
              <Lock size={16} />
              {submitting ? 'Updating password...' : 'Update Password'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}