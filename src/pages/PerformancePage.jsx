// src/pages/PerformancePage.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { logStudySession, getStudySessions, getWeakAreas, getQuizHistory } from '../services/db';
import { getWeakAreaAdvice } from '../services/ai';
import { Card, Btn, StatCard, Spinner, ProgressBar, ErrorBox, PageHeader, Empty } from '../components/ui';
import toast from 'react-hot-toast';

export default function PerformancePage() {
  const { profile } = useAuth();
  const [sessions,    setSessions]    = useState([]);
  const [weakAreas,   setWeakAreas]   = useState([]);
  const [quizHistory, setQuizHistory] = useState([]);
  const [advice,      setAdvice]      = useState('');
  const [loading,     setLoading]     = useState(true);
  const [advLoading,  setAdvLoading]  = useState(false);
  const [modal,       setModal]       = useState(false);
  const [logForm,     setLogForm]     = useState({ subject: '', hours: '1' });
  const [saving,      setSaving]      = useState(false);
  const [error,       setError]       = useState('');

  const fetchAll = async () => {
    if (!profile?.id) return;
    setLoading(true); setError('');
    try {
      const [s, w, q] = await Promise.all([
        getStudySessions(profile.id),
        getWeakAreas(profile.id),
        getQuizHistory(profile.id),
      ]);
      setSessions(s); setWeakAreas(w); setQuizHistory(q);
    } catch (err) {
      setError(err.message || 'Failed to load performance data');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [profile]);

  const totalHours = sessions.reduce((s, x) => s + parseFloat(x.hours || 0), 0);
  const quizAvg    = quizHistory.length
    ? Math.round(quizHistory.reduce((s, q) => s + q.score, 0) / quizHistory.length) : 0;

  const handleLog = async () => {
    if (!logForm.subject.trim()) { toast.error('Enter subject name'); return; }
    if (!logForm.hours || parseFloat(logForm.hours) <= 0) { toast.error('Enter valid hours'); return; }
    setSaving(true);
    try {
      const s = await logStudySession({ userId: profile.id, subject: logForm.subject.trim(), hours: parseFloat(logForm.hours) });
      setSessions(prev => [s, ...prev]);
      setModal(false);
      setLogForm({ subject: '', hours: '1' });
      toast.success(`${logForm.hours}h of ${logForm.subject} logged! ✅`);
    } catch (err) { toast.error(err.message || 'Failed to log session'); }
    finally { setSaving(false); }
  };

  const fetchAdvice = async () => {
    if (!weakAreas.length) { toast.error('Take quizzes first to identify weak areas'); return; }
    setAdvLoading(true); setAdvice('');
    try {
      const a = await getWeakAreaAdvice(weakAreas);
      setAdvice(a);
    } catch (err) { toast.error(err.message || 'Failed to get AI advice'); }
    finally { setAdvLoading(false); }
  };

  if (loading) return <Spinner text="Loading performance data…" />;

  return (
    <div className="space-y-6 page-enter">
      <PageHeader
        title="Performance" accent="Tracker"
        subtitle="Track your progress and get AI-powered improvement advice"
        action={<Btn onClick={() => setModal(true)}>+ Log Study Session</Btn>}
      />

      {error && <ErrorBox message={error} onRetry={fetchAll} />}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="⏱️" value={`${totalHours.toFixed(1)}h`}     label="Total Study Hours"  color="purple" />
        <StatCard icon="📋" value={sessions.length}                  label="Study Sessions"     color="green" />
        <StatCard icon="🎯" value={quizAvg ? `${quizAvg}%` : '—'}   label="Avg Quiz Score"     color="yellow" />
        <StatCard icon="📝" value={quizHistory.length}               label="Quizzes Completed"  color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weak Areas */}
        <Card>
          <h2 className="font-syne font-bold text-lg text-white mb-4">📉 Weak Areas</h2>
          {weakAreas.length > 0 ? (
            <div className="space-y-5">
              {weakAreas.map((w, i) => {
                const color = w.avg_score < 50 ? 'red' : w.avg_score < 75 ? 'yellow' : 'green';
                const textColor = { red: 'text-accent2', yellow: 'text-accent4', green: 'text-accent3' }[color];
                return (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-white font-medium truncate">{w.topic}</span>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                        <span className="text-xs text-muted font-mono">{w.attempts} attempts</span>
                        <span className={`font-mono text-sm font-bold ${textColor}`}>{w.avg_score}%</span>
                      </div>
                    </div>
                    <ProgressBar value={w.avg_score} color={color} />
                  </div>
                );
              })}

              <div className="pt-2 border-t border-border">
                <Btn onClick={fetchAdvice} loading={advLoading} variant="ghost" fullWidth>
                  🤖 Get AI Improvement Tips
                </Btn>
                {(advice || advLoading) && (
                  <div className={`bg-surface2 border-l-4 border-accent4 border border-border rounded-2xl p-5 mt-4 text-sm ${advLoading ? 'animate-pulse' : ''}`}>
                    {advLoading
                      ? <div className="flex items-center gap-3 text-muted">
                          <div className="w-4 h-4 border-2 border-accent4 border-t-transparent rounded-full spin" />
                          <span className="font-mono">AI is analysing your performance…</span>
                        </div>
                      : <pre className="whitespace-pre-wrap font-dm text-sm leading-relaxed text-white">{advice}</pre>
                    }
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Empty icon="🎯" title="No weak areas yet"
              description="Take quizzes to automatically track which topics need more attention" />
          )}
        </Card>

        {/* Study Log */}
        <Card>
          <h2 className="font-syne font-bold text-lg text-white mb-4">📋 Study Log</h2>
          {sessions.length > 0 ? (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {sessions.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-surface2 rounded-xl">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{s.subject}</div>
                    <div className="text-xs text-muted">{new Date(s.logged_at).toLocaleDateString()}</div>
                  </div>
                  <span className="text-accent font-mono font-bold text-sm flex-shrink-0 ml-3">{s.hours}h</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty icon="📚" title="No sessions logged"
              description="Log your study sessions to track your total hours" />
          )}
        </Card>
      </div>

      {/* Subject Breakdown */}
      {sessions.length > 0 && (() => {
        const bySubject = {};
        sessions.forEach(s => {
          bySubject[s.subject] = (bySubject[s.subject] || 0) + parseFloat(s.hours);
        });
        const sorted = Object.entries(bySubject).sort((a, b) => b[1] - a[1]);
        const max = sorted[0]?.[1] || 1;
        return (
          <Card>
            <h2 className="font-syne font-bold text-lg text-white mb-4">📊 Hours by Subject</h2>
            <div className="space-y-4">
              {sorted.map(([subject, hours], i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-white font-medium">{subject}</span>
                    <span className="text-muted font-mono">{hours.toFixed(1)}h</span>
                  </div>
                  <ProgressBar value={(hours / max) * 100} color="purple" />
                </div>
              ))}
            </div>
          </Card>
        );
      })()}

      {/* Quiz History */}
      {quizHistory.length > 0 && (
        <Card>
          <h2 className="font-syne font-bold text-lg text-white mb-4">🎯 Quiz History</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {quizHistory.map((q, i) => {
              const color = q.score >= 80 ? 'text-accent3' : q.score >= 60 ? 'text-accent4' : 'text-accent2';
              return (
                <div key={i} className="flex items-center justify-between p-3 bg-surface2 rounded-xl">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{q.topic}</div>
                    <div className="text-xs text-muted">{new Date(q.taken_at).toLocaleDateString()}</div>
                  </div>
                  <span className={`font-mono font-bold text-sm flex-shrink-0 ml-3 ${color}`}>{q.score}%</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Log Session Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm">
            <h2 className="font-syne font-bold text-lg text-white mb-5">📚 Log Study Session</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">Subject</label>
                <input value={logForm.subject}
                  onChange={e => setLogForm(f => ({ ...f, subject: e.target.value }))}
                  placeholder="e.g. Mathematics" autoFocus
                  onKeyDown={e => e.key === 'Enter' && handleLog()}
                  className="w-full bg-surface2 border border-border rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">Hours Studied</label>
                <input type="number" value={logForm.hours}
                  onChange={e => setLogForm(f => ({ ...f, hours: e.target.value }))}
                  min="0.5" max="12" step="0.5"
                  className="w-full bg-surface2 border border-border rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
              </div>
              <div className="flex gap-3 pt-2">
                <Btn onClick={() => setModal(false)} variant="ghost" fullWidth>Cancel</Btn>
                <Btn onClick={handleLog} loading={saving} fullWidth>✅ Save Session</Btn>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
