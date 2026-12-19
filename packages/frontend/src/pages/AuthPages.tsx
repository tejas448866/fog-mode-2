import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Lock, Mail, ShieldCheck, User, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setBusy(true);
    try {
      await demoLogin();
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#FAF7F2]">
      <div className="w-full max-w-md glass-panel rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 text-[#2E1D13] font-display font-bold text-xl">
            <ShieldCheck className="w-6 h-6 text-[#6B8C52]" /> FOG MODE <span className="text-[#D5851F]">2.0</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-[#2E1D13]">Sign in to Command Center</h1>
          <p className="text-xs text-[#765B47]">Monitor multi-train connections &amp; real-time risk alerts</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FBEAEA] border border-[#B83B3B]/40 text-[#8E2626] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5A3E2B] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9A8270] absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="passenger@example.com"
                className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] pl-10 pr-3 py-2.5 text-sm text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A3E2B] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9A8270] absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] pl-10 pr-3 py-2.5 text-sm text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl warm-button-primary font-semibold text-sm disabled:opacity-50"
          >
            {busy ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#E5DDD0] space-y-3">
          <button
            onClick={handleDemo}
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-[#FBF0DD] border border-[#D5851F]/45 text-[#9B5A0E] text-xs font-semibold hover:bg-[#F5E3C2] transition flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" /> One-Click Demo Judge Sign-In
          </button>
          <div className="text-[11px] font-mono text-center text-[#765B47]">
            Demo Credentials: <span className="text-[#3B2619] font-semibold">demo@fogmode.ai</span> /{' '}
            <span className="text-[#3B2619] font-semibold">FogMode2026!</span>
          </div>
          <p className="text-center text-xs text-[#765B47]">
            New to Fog Mode?{' '}
            <Link to="/register" className="text-[#567540] hover:underline font-semibold">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', ok: /[a-z]/.test(password) },
    { label: 'One number', ok: /[0-9]/.test(password) },
  ];
  const allValid = checks.every((c) => c.ok);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allValid) {
      setError('Please meet all password requirements.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await register(name, email, password, phone || undefined);
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#FAF7F2]">
      <div className="w-full max-w-md glass-panel rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 text-[#2E1D13] font-display font-bold text-xl">
            <ShieldCheck className="w-6 h-6 text-[#6B8C52]" /> FOG MODE <span className="text-[#D5851F]">2.0</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-[#2E1D13]">Create Passenger Account</h1>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FBEAEA] border border-[#B83B3B]/40 text-[#8E2626] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5A3E2B] mb-1">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#9A8270] absolute left-3 top-3" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Blake"
                className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] pl-10 pr-3 py-2.5 text-sm text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A3E2B] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jordan@example.com"
              className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2.5 text-sm text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A3E2B] mb-1">Mobile (optional for SMS alerts)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 010 9988"
              className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2.5 text-sm text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A3E2B] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2.5 text-sm text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-1.5 mt-2">
              {checks.map((c) => (
                <div
                  key={c.label}
                  className={`text-[11px] flex items-center gap-1 ${
                    c.ok ? 'text-[#465F33] font-medium' : 'text-[#9A8270]'
                  }`}
                >
                  <Check className="w-3 h-3" /> {c.label}
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || !allValid}
            className="w-full py-3 rounded-xl warm-button-amber font-semibold text-sm disabled:opacity-50"
          >
            {busy ? 'Creating Account...' : 'Create Account & Start Monitoring'}
          </button>
        </form>

        <p className="text-center text-xs text-[#765B47]">
          Already registered?{' '}
          <Link to="/login" className="text-[#567540] hover:underline font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
