import React, { useState } from 'react';
import { Lock, Eye, EyeOff, UserPlus } from 'lucide-react';
import ComponentHubLogo from '../assets/ComponentHubLogo.png';
import { loginUser } from '../services/api';
import { isValidEmail } from '../utils/validation';

export default function Login({ onAuthSuccess, onSwitchToSignUp }) {
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');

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

      <h1 className="text-3xl font-bold text-white tracking-tight">
        Welcome back
      </h1>
      <p className="text-sm text-neutral-400 mt-2 mb-6">
        Sign in to access your borrowing and inventory portal.
      </p>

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
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Password
          </label>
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
    </div>
  );
}