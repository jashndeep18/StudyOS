// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getActivePlan, getStudySessions, getWeakAreas, getQuizHistory } from '../services/db';
import { StatCard, Card, Spinner, ProgressBar, ErrorBox } from '../components/ui';

export default function Dashboard() {
  const { profile } = useAuth();
  const navigate    = useNavigate();
  const [data, setData]       = useState({ plan: null, sessions: [], weakAreas: [], quizHistory: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  const fetchData = async () => {
    if (!profile?.id) return;
    setLoading(true); setError('');
    try {
      const [plan, sessions, weakAreas, quizHistory] = await Promise.all([
        getActivePlan(profile.id),
        getStudySessions(profile.id),
        getWeakAreas(profile.id),
        getQuizHistory(profile.id),
      ]);
      setData({ plan, sessions, weakAreas, quizHistory });
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [profile]);

  const totalHours = data.sessions.reduce((s, x) => s + parseFloat(x.hours || 0), 0);
  const quizAvg    = data.quizHistory.length
    ? Math.round(data.quizHistory.reduce((s, q) => s + q.score, 0) / data.quizHistory.length) : 0;

  const h = new Date().getHours();
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';

  const quickActions = [
    { icon: '🤖', label: 'AI Chatbot',       sub: 'Ask any academic question', path: '/chat' },
    { icon: '🎯', label: 'Take a Quiz',       sub: 'Test your knowledge',       path: '/quiz' },
    { icon: '📝', label: 'Generate Notes',    sub: 'Summarize any topic',       path: '/notes' },
    { icon: '📅', label: 'Plan My Week',      sub: 'AI study schedule',         path: '/planner' },
  ];

  if (loading) return <Spinner text="Loading dashboard…" />;

  return (
    <div className="space-y-6 page-enter">
      {error && <ErrorBox message={error} onRetry={fetchData} />}

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-syne font-extrabold text-3xl text-white">
            {greeting}, <span className="text-accent">{profile?.name?.split(' ')[0] || 'Student'}</span>! 👋
          </h1>
          <p className="text-muted text-sm mt-1">
            Roll No: <span className="font-mono text-accent4">#{profile?.roll_number}</span>
            {data.plan && (
              <> · <span className="text-accent3">{data.plan.progress_pct || 0}% of your plan completed</span></>
            )}
          </p>
        </div>
        <button onClick={() => navigate('/focus')}
          className="bg-accent hover:bg-accent/90 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all hover:-translate-y-px shadow-lg shadow-accent/20">
          ⏱️ Start Focus Session
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📖" value={`${totalHours.toFixed(1)}h`}       label="Total Study Hours" color="purple" />
        <StatCard icon="✅" value={data.sessions.length}               label="Study Sessions"    color="green" />
        <StatCard icon="🏆" value={quizAvg ? `${quizAvg}%` : '—'}     label="Quiz Average"      color="yellow" />
        <StatCard icon="🔥" value={`${data.quizHistory.length}`}       label="Quizzes Taken"     color="red" />
      </div>

      {/* Quick Actions */}
      <Card>
        <h2 className="font-syne font-bold text-lg text-white mb-4">⚡ Quick Actions</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map(a => (
            <button key={a.path} onClick={() => navigate(a.path)}
              className="flex items-center gap-3 p-4 bg-surface2 border border-border rounded-xl hover:border-accent/40 hover:-translate-y-1 transition-all text-left group">
              <span className="text-2xl flex-shrink-0">{a.icon}</span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white group-hover:text-accent transition-colors truncate">{a.label}</div>
                <div className="text-xs text-muted truncate">{a.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Plan + Weak Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="font-syne font-bold text-lg text-white mb-4">📅 Active Study Plan</h2>
          {data.plan ? (
            <div className="space-y-3">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted">Progress</span>
                <span className="text-accent font-mono font-bold">{data.plan.progress_pct || 0}%</span>
              </div>
              <ProgressBar value={data.plan.progress_pct || 0} height="h-2" />
              <div className="space-y-2 mt-3">
                {data.plan.schedule?.slice(0, 3).map((day, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-surface2 rounded-xl text-sm">
                    <span className="font-mono text-xs text-accent truncate">{day.day}</span>
                    <span className="text-muted text-xs flex-shrink-0 ml-2">{day.tasks?.length || 0} tasks</span>
                  </div>
                ))}
              </div>
              <button onClick={() => navigate('/planner')} className="text-xs text-accent hover:text-accent/80 transition-colors">
                View full plan →
              </button>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-4xl mb-3">📋</div>
              <p className="text-muted text-sm mb-3">No active plan yet</p>
              <button onClick={() => navigate('/planner')} className="text-accent text-sm font-semibold hover:underline">
                Create your first plan →
              </button>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="font-syne font-bold text-lg text-white mb-4">📉 Weak Areas</h2>
          {data.weakAreas.length > 0 ? (
            <div className="space-y-4">
              {data.weakAreas.slice(0, 4).map((w, i) => {
                const color = w.avg_score < 50 ? 'red' : w.avg_score < 75 ? 'yellow' : 'green';
                const textColor = { red: 'text-accent2', yellow: 'text-accent4', green: 'text-accent3' }[color];
                return (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-white font-medium truncate">{w.topic}</span>
                      <span className={`font-mono text-xs font-bold flex-shrink-0 ml-2 ${textColor}`}>{w.avg_score}%</span>
                    </div>
                    <ProgressBar value={w.avg_score} color={color} />
                  </div>
                );
              })}
              <button onClick={() => navigate('/performance')} className="text-xs text-accent hover:text-accent/80 transition-colors">
                View full analysis →
              </button>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-4xl mb-3">🎯</div>
              <p className="text-muted text-sm mb-3">Take quizzes to identify weak areas</p>
              <button onClick={() => navigate('/quiz')} className="text-accent text-sm font-semibold hover:underline">
                Start a quiz →
              </button>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Quiz Activity */}
      {data.quizHistory.length > 0 && (
        <Card>
          <h2 className="font-syne font-bold text-lg text-white mb-4">📝 Recent Quiz Activity</h2>
          <div className="space-y-2">
            {data.quizHistory.slice(0, 5).map((q, i) => {
              const color = q.score >= 80 ? 'text-accent3' : q.score >= 60 ? 'text-accent4' : 'text-accent2';
              return (
                <div key={i} className="flex items-center justify-between p-3 bg-surface2 rounded-xl">
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-white truncate block">{q.topic}</span>
                    <span className="text-xs text-muted">{new Date(q.taken_at).toLocaleDateString()}</span>
                  </div>
                  <span className={`font-mono font-bold text-sm flex-shrink-0 ml-3 ${color}`}>{q.score}%</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
