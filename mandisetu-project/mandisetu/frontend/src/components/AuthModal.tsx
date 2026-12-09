import React, { useState } from 'react';
import { X, Sprout, Building2, Users, Shield } from 'lucide-react';
import { apiRequest, setStoredToken } from '../api/client';
import type { User, UserRole } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState<'demo' | 'login' | 'register'>('demo');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('farmer');
  const [district, setDistrict] = useState('Nashik');
  const [state, setState] = useState('Maharashtra');
  const [businessName, setBusinessName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleDemoLogin = async (demoRole: 'farmer' | 'buyer' | 'fpo_leader') => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role: demoRole }),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { email, password, fullName, phone, role, district, state, businessName };
      const res = await apiRequest<{ token: string; user: User }>(path, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-emerald-100 overflow-hidden animate-fade-up">
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-emerald-700 to-green-600 text-white">
          <div className="flex items-center gap-2.5">
            <Sprout className="w-6 h-6" />
            <div>
              <h2 className="font-bold text-lg leading-tight">MANDISETU Account Access</h2>
              <p className="text-xs text-emerald-100">Instant Demo Mode or Secure Registration</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-4 text-sm font-semibold">
          {(['demo', 'login', 'register'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setMode(tab);
                setError('');
              }}
              className={`pb-2.5 border-b-2 transition capitalize ${
                mode === tab
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab === 'demo' ? '1-Click Demo Mode' : tab === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          ))}
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {mode === 'demo' ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 mb-3">
                Explore MANDISETU immediately using pre-populated demonstration profiles (no setup needed):
              </p>

              <button
                disabled={loading}
                onClick={() => handleDemoLogin('farmer')}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 transition text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <Sprout className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Ramesh Patil (Demo Farmer)</div>
                    <div className="text-xs text-slate-600">Niphad, Nashik • Onion, Tomato, Wheat listings</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-white px-3 py-1 rounded-full border border-emerald-200">
                  Enter
                </span>
              </button>

              <button
                disabled={loading}
                onClick={() => handleDemoLogin('fpo_leader')}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-teal-200 bg-teal-50/60 hover:bg-teal-100/70 transition text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Nashik Krishi Vikas FPO (Demo FPO Leader)</div>
                    <div className="text-xs text-slate-600">Collective bulk pooling & FPO sales</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-teal-700 bg-white px-3 py-1 rounded-full border border-teal-200">
                  Enter
                </span>
              </button>

              <button
                disabled={loading}
                onClick={() => handleDemoLogin('buyer')}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-sky-200 bg-sky-50/60 hover:bg-sky-100/70 transition text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Sahyadri Agro Exports (Demo Buyer)</div>
                    <div className="text-xs text-slate-600">Review farmer/FPO requests & negotiate prices</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-sky-700 bg-white px-3 py-1 rounded-full border border-sky-200">
                  Enter
                </span>
              </button>

              <div className="pt-2 flex items-center gap-2 text-xs text-slate-500">
                <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>All demo accounts are clearly labeled and use simulated demonstration records.</span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                      <input
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Suresh Kulkarni"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Account Role</label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="farmer">Farmer</option>
                        <option value="fpo_leader">FPO Coordinator</option>
                        <option value="buyer">Buyer / Trader</option>
                      </select>
                    </div>
                  </div>
                  {role === 'buyer' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
                      <input
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="e.g. Maharashtra Agro Mills"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
                      <input
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                      <input
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@example.com"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <button
                disabled={loading}
                type="submit"
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 text-sm transition disabled:opacity-60"
              >
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
