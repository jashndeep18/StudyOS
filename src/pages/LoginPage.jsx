// src/pages/LoginPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const BG = {
  backgroundImage: 'linear-gradient(rgba(108,99,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(108,99,255,0.03) 1px,transparent 1px)',
  backgroundSize: '48px 48px',
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]       = useState({ rollNumber: '', password: '' });
  const [errors, setErrors]   = useState({});
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);

  const set = f => e => setForm(p => ({ ...p, [f]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.rollNumber.trim())
      errs.rollNumber = 'Roll number is required';
    else if (!/^\d{4,10}$/.test(form.rollNumber.trim()))
      errs.rollNumber = 'Must be 4–10 digits';
    if (!form.password)
      errs.password = 'Password is required';
    else if (form.password.length < 6)
      errs.password = 'Minimum 6 characters';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await login(form.rollNumber.trim(), form.password);
      toast.success('Welcome back! 👋');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.message || 'Login failed. Please try again.';
      toast.error(msg);
      if (msg.toLowerCase().includes('password') || msg.toLowerCase().includes('incorrect'))
        setErrors({ password: msg });
      else
        setErrors({ rollNumber: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4" style={BG}>
      <div className="fixed top-0 left-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-64 h-64 bg-accent2/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md page-enter">
        <div className="bg-surface border border-border rounded-2xl p-8 shadow-2xl">
          {/* Brand */}
          <div className="flex items-center gap-3 mb-8 pb-6 border-b border-border">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent2 flex items-center justify-center text-xl flex-shrink-0">📚</div>
            <div>
              <div className="font-syne font-extrabold text-xl text-white">Study<span className="text-accent">OS</span></div>
              <div className="text-xs text-muted">Student Support System</div>
            </div>
          </div>

          <h1 className="font-syne font-bold text-2xl text-white mb-1">Welcome back</h1>
          <p className="text-muted text-sm mb-6">Sign in with your roll number to continue</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Roll Number */}
            <div>
              <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">🪪 Roll Number</label>
              <input
                value={form.rollNumber} onChange={set('rollNumber')}
                placeholder="e.g. 20001" maxLength={10} autoFocus
                className={`w-full bg-surface2 border rounded-xl px-4 py-3 text-sm text-white placeholder:text-border outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/10 ${errors.rollNumber ? 'border-accent2 ring-2 ring-accent2/10' : 'border-border'}`}
              />
              {errors.rollNumber && <p className="text-xs text-accent2 mt-1.5">⚠ {errors.rollNumber}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">🔒 Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password} onChange={set('password')}
                  placeholder="Enter your password"
                  className={`w-full bg-surface2 border rounded-xl px-4 py-3 pr-12 text-sm text-white placeholder:text-border outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/10 ${errors.password ? 'border-accent2 ring-2 ring-accent2/10' : 'border-border'}`}
                />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent transition-colors text-base">
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <p className="text-xs text-accent2 mt-1.5">⚠ {errors.password}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full bg-accent hover:bg-accent/90 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all hover:-translate-y-px active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2 shadow-lg shadow-accent/20">
              {loading
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full spin" />Signing in…</>
                : '→ Sign In to Dashboard'
              }
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            New student?{' '}
            <Link to="/signup" className="text-accent hover:text-accent/80 font-semibold transition-colors">
              Create account →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
