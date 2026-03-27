// src/components/ui.jsx — Complete shared UI component library

export const Card = ({ children, className = '' }) => (
  <div className={`bg-surface border border-border rounded-2xl p-6 ${className}`}>{children}</div>
);

export const Btn = ({ children, onClick, variant = 'primary', size = 'md', loading = false, disabled = false, fullWidth = false, type = 'button', className = '' }) => {
  const variants = {
    primary: 'bg-accent hover:bg-accent/90 text-white shadow-lg shadow-accent/20',
    ghost:   'bg-transparent border border-border text-muted hover:bg-surface2 hover:text-white',
    success: 'bg-accent3/90 hover:bg-accent3 text-bg font-bold shadow-lg shadow-accent3/20',
    danger:  'bg-accent2/10 border border-accent2/20 text-accent2 hover:bg-accent2/20',
    warning: 'bg-accent4/10 border border-accent4/20 text-accent4 hover:bg-accent4/20',
  };
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-5 py-2.5 text-sm', lg: 'px-6 py-3 text-base' };
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 active:scale-[0.98] hover:-translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}>
      {loading && <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full spin" />}
      {children}
    </button>
  );
};

export const Input = ({ label, type = 'text', value, onChange, placeholder, error, hint, right, ...props }) => (
  <div className="flex flex-col gap-1.5">
    {label && <label className="text-xs font-medium text-muted uppercase tracking-wide">{label}</label>}
    <div className="relative">
      <input type={type} value={value} onChange={onChange} placeholder={placeholder}
        className={`w-full bg-surface2 border rounded-xl px-4 py-3 text-sm text-white placeholder:text-border outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/10 ${error ? 'border-accent2 ring-2 ring-accent2/10' : 'border-border'} ${right ? 'pr-12' : ''}`}
        {...props} />
      {right && <div className="absolute right-3 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
    {error && <p className="text-xs text-accent2 flex items-center gap-1">⚠ {error}</p>}
    {hint && !error && <p className="text-xs text-muted">{hint}</p>}
  </div>
);

export const Select = ({ label, value, onChange, options, error }) => (
  <div className="flex flex-col gap-1.5">
    {label && <label className="text-xs font-medium text-muted uppercase tracking-wide">{label}</label>}
    <select value={value} onChange={onChange}
      className={`w-full bg-surface2 border rounded-xl px-4 py-3 text-sm text-white outline-none transition-all cursor-pointer focus:border-accent focus:ring-2 focus:ring-accent/10 ${error ? 'border-accent2' : 'border-border'}`}>
      {options.map(o => <option key={o.value} value={o.value} style={{ background: '#18181f' }}>{o.label}</option>)}
    </select>
    {error && <p className="text-xs text-accent2">⚠ {error}</p>}
  </div>
);

export const Textarea = ({ label, value, onChange, placeholder, rows = 4, error }) => (
  <div className="flex flex-col gap-1.5">
    {label && <label className="text-xs font-medium text-muted uppercase tracking-wide">{label}</label>}
    <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows}
      className={`w-full bg-surface2 border rounded-xl px-4 py-3 text-sm text-white placeholder:text-border outline-none resize-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/10 ${error ? 'border-accent2' : 'border-border'}`} />
    {error && <p className="text-xs text-accent2">⚠ {error}</p>}
  </div>
);

export const Badge = ({ children, color = 'purple' }) => {
  const colors = { purple: 'bg-accent/10 text-accent', red: 'bg-accent2/10 text-accent2', green: 'bg-accent3/10 text-accent3', yellow: 'bg-accent4/10 text-accent4', muted: 'bg-surface2 text-muted border border-border' };
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono ${colors[color]}`}>{children}</span>;
};

export const StatCard = ({ icon, value, label, color = 'purple' }) => {
  const borders = { purple: 'border-accent/15 from-accent/8', red: 'border-accent2/15 from-accent2/8', green: 'border-accent3/15 from-accent3/8', yellow: 'border-accent4/15 from-accent4/8' };
  const texts   = { purple: 'text-accent', red: 'text-accent2', green: 'text-accent3', yellow: 'text-accent4' };
  return (
    <div className={`bg-gradient-to-br ${borders[color]} to-transparent border rounded-2xl p-5`}>
      <div className="text-2xl mb-2">{icon}</div>
      <div className={`font-syne font-extrabold text-3xl ${texts[color]}`}>{value}</div>
      <div className="text-xs text-muted mt-1">{label}</div>
    </div>
  );
};

export const ProgressBar = ({ value, color = 'purple', height = 'h-1.5' }) => {
  const fills = { purple: 'from-accent to-purple-400', green: 'from-accent3 to-emerald-400', red: 'from-accent2 to-pink-400', yellow: 'from-accent4 to-yellow-300' };
  return (
    <div className={`w-full bg-surface2 rounded-full overflow-hidden ${height}`}>
      <div className={`${height} rounded-full transition-all duration-700 bg-gradient-to-r ${fills[color]}`}
        style={{ width: `${Math.min(100, Math.max(0, value || 0))}%` }} />
    </div>
  );
};

export const TabBar = ({ tabs, active, onChange }) => (
  <div className="flex gap-1 bg-surface2 p-1 rounded-xl mb-4">
    {tabs.map(t => (
      <button key={t.value} onClick={() => onChange(t.value)}
        className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all duration-150 ${active === t.value ? 'bg-surface text-white shadow-sm' : 'text-muted hover:text-white'}`}>
        {t.label}
      </button>
    ))}
  </div>
);

export const AIBox = ({ content, loading, color = 'border-accent' }) => (
  <div className={`bg-surface2 border-l-4 ${color} border border-border rounded-2xl p-5 mt-4 min-h-[80px] text-sm`}>
    {loading
      ? <div className="flex items-center gap-3 text-muted">
          <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full spin" />
          <span className="font-mono text-sm">AI is generating…</span>
        </div>
      : <pre className="whitespace-pre-wrap font-dm text-sm leading-relaxed text-white">{content}</pre>}
  </div>
);

export const Spinner = ({ text = 'Loading…' }) => (
  <div className="flex flex-col items-center justify-center py-20 gap-4">
    <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full spin" />
    <p className="text-muted text-sm font-mono">{text}</p>
  </div>
);

export const Empty = ({ icon = '📭', title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
    <div className="text-5xl">{icon}</div>
    <div>
      <h3 className="font-syne font-bold text-lg text-white">{title}</h3>
      {description && <p className="text-muted text-sm mt-1 max-w-xs">{description}</p>}
    </div>
    {action}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="bg-accent2/10 border border-accent2/20 rounded-xl p-4 flex items-center justify-between gap-4">
    <div className="flex items-center gap-3">
      <span className="text-accent2 text-lg">⚠️</span>
      <p className="text-sm text-accent2">{message}</p>
    </div>
    {onRetry && (
      <button onClick={onRetry} className="text-xs text-accent2 border border-accent2/30 px-3 py-1.5 rounded-lg hover:bg-accent2/10 transition-all whitespace-nowrap">
        Try again
      </button>
    )}
  </div>
);

export const PageHeader = ({ title, accent, subtitle, action }) => (
  <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
    <div>
      <h1 className="font-syne font-extrabold text-3xl text-white">
        {title} {accent && <span className="text-accent">{accent}</span>}
      </h1>
      {subtitle && <p className="text-muted text-sm mt-1">{subtitle}</p>}
    </div>
    {action}
  </div>
);
