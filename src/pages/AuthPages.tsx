import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, Mail, Sparkles, TrainFront, User } from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import { isDemoMode } from '../lib/demoMode';

export function LoginPage() {
  const { login, demoLogin } = useFogMode();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    try {
      await demoLogin();
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#EEF2F7]">
      <div className="w-full max-w-md glass-panel rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[#0E2238] font-display font-bold text-xl"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0E2238] flex items-center justify-center">
              <TrainFront className="w-4 h-4 text-[#F59E0B]" />
            </span>
            FOG MODE{' '}
            <span className="bg-[#0D9488] text-[#F8FAFC] px-1.5 py-0.5 rounded text-xs font-extrabold">2.0</span>
          </Link>
          <h1 className="font-display text-2xl font-extrabold text-[#0E2238]">
            Sign in to Command Center
          </h1>
          <p className="text-xs text-[#0E2238]/65">
            Monitor multi-train connections & real-time risk alerts
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0E2238]/80 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#0E2238]/45 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="passenger@example.com"
                className="w-full rounded-xl bg-white border border-[#0E2238]/15 pl-10 pr-3 py-2.5 text-sm text-[#0E2238] focus:border-[#0E2238] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0E2238]/80 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#0E2238]/45 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-white border border-[#0E2238]/15 pl-10 pr-3 py-2.5 text-sm text-[#0E2238] focus:border-[#0E2238] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#D97706] border border-[#B45309] text-[#F8FAFC] font-extrabold text-sm hover:bg-[#B45309] transition disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#0E2238]/10 space-y-3">
          {isDemoMode() && (
          <>
          <button
            onClick={handleDemo}
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#0E2238] text-[#F59E0B] text-xs font-bold hover:bg-[#1B3A5C] transition flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" /> One-Click Demo Judge Sign-In
          </button>
          <div className="text-[11px] font-mono text-center text-[#0E2238]/65">
            Demo Credentials: <span className="font-bold text-[#0E2238]">demo@fogmode.ai</span> /{' '}
            <span className="font-bold text-[#0E2238]">FogMode2026!</span>
          </div>
          </>
          )}
          <p className="text-center text-xs text-[#0E2238]/65">
            New to Fog Mode?{' '}
            <Link to="/register" className="text-[#0E2238] font-bold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useFogMode();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', ok: /[a-z]/.test(password) },
    { label: 'One number', ok: /[0-9]/.test(password) }
  ];
  const valid = checks.every((c) => c.ok);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setLoading(true);
    try {
      await register(name, email, password, phone || undefined);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#EEF2F7]">
      <div className="w-full max-w-md glass-panel rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[#0E2238] font-display font-bold text-xl"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0E2238] flex items-center justify-center">
              <TrainFront className="w-4 h-4 text-[#F59E0B]" />
            </span>
            FOG MODE{' '}
            <span className="bg-[#0D9488] text-[#F8FAFC] px-1.5 py-0.5 rounded text-xs font-extrabold">2.0</span>
          </Link>
          <h1 className="font-display text-2xl font-extrabold text-[#0E2238]">
            Create Passenger Account
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0E2238]/80 mb-1">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#0E2238]/45 absolute left-3 top-3" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Blake"
                className="w-full rounded-xl bg-white border border-[#0E2238]/15 pl-10 pr-3 py-2.5 text-sm text-[#0E2238] focus:border-[#0E2238] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0E2238]/80 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jordan@example.com"
              className="w-full rounded-xl bg-white border border-[#0E2238]/15 px-3 py-2.5 text-sm text-[#0E2238] focus:border-[#0E2238] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0E2238]/80 mb-1">
              Mobile (optional for SMS alerts)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 010 9988"
              className="w-full rounded-xl bg-white border border-[#0E2238]/15 px-3 py-2.5 text-sm text-[#0E2238] focus:border-[#0E2238] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0E2238]/80 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-white border border-[#0E2238]/15 px-3 py-2.5 text-sm text-[#0E2238] focus:border-[#0E2238] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-1.5 mt-2">
              {checks.map((c) => (
                <div
                  key={c.label}
                  className={`text-[11px] flex items-center gap-1 ${
                    c.ok ? 'text-[#0F766E] font-semibold' : 'text-[#0E2238]/45'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" /> {c.label}
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !valid}
            className="w-full py-3 rounded-xl bg-[#D97706] border border-[#B45309] text-[#F8FAFC] font-extrabold text-sm hover:bg-[#B45309] transition disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account & Start Monitoring'}
          </button>
        </form>

        <p className="text-center text-xs text-[#0E2238]/65">
          Already registered?{' '}
          <Link to="/login" className="text-[#0E2238] font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
