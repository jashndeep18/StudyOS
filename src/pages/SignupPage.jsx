// src/pages/SignupPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const BG = {
  backgroundImage: 'linear-gradient(rgba(108,99,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(108,99,255,0.03) 1px,transparent 1px)',
  backgroundSize: '48px 48px',
};

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate   = useNavigate();
  const [form, setForm]       = useState({ name: '', rollNumber: '', password: '', confirm: '' });
  const [errors, setErrors]   = useState({});
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);

  const set = f => e => setForm(p => ({ ...p, [f]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 2)
      errs.name = 'Name must be at least 2 characters';
    if (!form.rollNumber.trim())
      errs.rollNumber = 'Roll number is required';
    else if (!/^\d{4,10}$/.test(form.rollNumber.trim()))
      errs.rollNumber = 'Must be 4–10 digits';
    if (!form.password || form.password.length < 6)
      errs.password = 'Minimum 6 characters';
    if (form.password !== form.confirm)
      errs.confirm = 'Passwords do not match';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await signup(form.name.trim(), form.rollNumber.trim(), form.password);
      toast.success('Account created! Welcome to StudyOS 🎉');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.message || 'Signup failed. Please try again.';
      toast.error(msg);
      if (msg.toLowerCase().includes('roll'))
        setErrors({ rollNumber: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4" style={BG}>
      <div className="fixed top-0 right-0 w-80 h-80 bg-accent3/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md page-enter">
        <div className="bg-surface border border-border rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-8 pb-6 border-b border-border">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent2 flex items-center justify-center text-xl flex-shrink-0">📚</div>
            <div>
              <div className="font-syne font-extrabold text-xl text-white">Study<span className="text-accent">OS</span></div>
              <div className="text-xs text-muted">Student Support System</div>
            </div>
          </div>

          <h1 className="font-syne font-bold text-2xl text-white mb-1">Create account</h1>
          <p className="text-muted text-sm mb-6">Join StudyOS and start your smart learning journey</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { key: 'name',       label: '👤 Full Name',   placeholder: 'e.g. Arjun Sharma' },
              { key: 'rollNumber', label: '🪪 Roll Number',  placeholder: 'e.g. 20001', maxLength: 10 },
            ].map(({ key, label, placeholder, maxLength }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">{label}</label>
                <input value={form[key]} onChange={set(key)} placeholder={placeholder} maxLength={maxLength}
                  className={`w-full bg-surface2 border rounded-xl px-4 py-3 text-sm text-white placeholder:text-border outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/10 ${errors[key] ? 'border-accent2 ring-2 ring-accent2/10' : 'border-border'}`} />
                {errors[key] && <p className="text-xs text-accent2 mt-1.5">⚠ {errors[key]}</p>}
              </div>
            ))}

            <div>
              <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">🔒 Password</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={form.password} onChange={set('password')} placeholder="Minimum 6 characters"
                  className={`w-full bg-surface2 border rounded-xl px-4 py-3 pr-12 text-sm text-white placeholder:text-border outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/10 ${errors.password ? 'border-accent2 ring-2 ring-accent2/10' : 'border-border'}`} />
                <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent transition-colors text-base">
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <p className="text-xs text-accent2 mt-1.5">⚠ {errors.password}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">🔒 Confirm Password</label>
              <input type="password" value={form.confirm} onChange={set('confirm')} placeholder="Re-enter your password"
                className={`w-full bg-surface2 border rounded-xl px-4 py-3 text-sm text-white placeholder:text-border outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/10 ${errors.confirm ? 'border-accent2 ring-2 ring-accent2/10' : 'border-border'}`} />
              {errors.confirm && <p className="text-xs text-accent2 mt-1.5">⚠ {errors.confirm}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full bg-accent3/90 hover:bg-accent3 text-bg font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all hover:-translate-y-px active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2 shadow-lg shadow-accent3/20">
              {loading
                ? <><div className="w-4 h-4 border-2 border-bg/30 border-t-bg rounded-full spin" />Creating account…</>
                : '🚀 Create Account'
              }
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            Already registered?{' '}
            <Link to="/login" className="text-accent hover:text-accent/80 font-semibold transition-colors">Sign in →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
