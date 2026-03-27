// src/pages/PlannerPage.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { createStudyPlan, getActivePlan, updatePlanSchedule } from '../services/db';
import { generateStudyPlan } from '../services/ai';
import { Card, Btn, Select, Badge, Spinner, ProgressBar, Empty, ErrorBox, PageHeader } from '../components/ui';
import toast from 'react-hot-toast';

export default function PlannerPage() {
  const { profile } = useAuth();
  const [subjects,   setSubjects]   = useState([]);
  const [subInput,   setSubInput]   = useState('');
  const [examDate,   setExamDate]   = useState('');
  const [dailyHours, setDailyHours] = useState('3');
  const [difficulty, setDifficulty] = useState('medium');
  const [plan,       setPlan]       = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [fetching,   setFetching]   = useState(true);
  const [error,      setError]      = useState('');

  useEffect(() => {
    if (!profile?.id) return;
    getActivePlan(profile.id)
      .then(setPlan)
      .catch(err => setError(err.message))
      .finally(() => setFetching(false));
  }, [profile]);

  const addSubject = () => {
    const v = subInput.trim();
    if (!v) return;
    if (subjects.find(s => s.name.toLowerCase() === v.toLowerCase())) {
      toast.error('Subject already added'); return;
    }
    setSubjects(s => [...s, { name: v, difficulty }]);
    setSubInput('');
  };

  const generate = async () => {
    if (!subjects.length) { toast.error('Add at least one subject'); return; }
    setLoading(true); setError('');
    try {
      const aiResult = await generateStudyPlan({ subjects, examDate: examDate || null, dailyHours: parseInt(dailyHours), difficulty });
      const saved = await createStudyPlan({ userId: profile.id, subjects, examDate: examDate || null, dailyHours: parseInt(dailyHours), schedule: aiResult.plan });
      setPlan(saved);
      toast.success('Study plan created! 📅');
    } catch (err) {
      setError(err.message || 'Failed to generate plan. Check your AI key.');
    } finally { setLoading(false); }
  };

  const toggleTask = async (dayIndex, taskIndex) => {
    if (!plan) return;
    const updated = plan.schedule.map((day, di) =>
      di === dayIndex
        ? { ...day, tasks: day.tasks.map((t, ti) => ti === taskIndex ? { ...t, completed: !t.completed } : t) }
        : day
    );
    try {
      const saved = await updatePlanSchedule(plan.id, updated);
      setPlan(saved);
    } catch (err) { toast.error('Failed to update task'); }
  };

  if (fetching) return <Spinner text="Loading planner…" />;

  return (
    <div className="space-y-6 page-enter">
      <PageHeader title="Study" accent="Planner" subtitle="AI generates your personalized daily study schedule" />
      {error && <ErrorBox message={error} onRetry={() => setError('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="font-syne font-bold text-lg text-white mb-5">📋 Plan Setup</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">Subjects</label>
              <div className="flex gap-2">
                <input value={subInput} onChange={e => setSubInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addSubject()}
                  placeholder="e.g. Mathematics" 
                  className="flex-1 bg-surface2 border border-border rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-border outline-none focus:border-accent" />
                <Btn onClick={addSubject} variant="ghost" size="sm">+ Add</Btn>
              </div>
              {subjects.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {subjects.map(s => (
                    <span key={s.name} className="flex items-center gap-1.5 px-3 py-1 bg-accent/10 text-accent border border-accent/20 rounded-full text-xs">
                      {s.name}
                      <button onClick={() => setSubjects(x => x.filter(x => x.name !== s.name))}
                        className="text-accent/60 hover:text-accent2 transition-colors font-bold">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">Exam Date</label>
              <input type="date" value={examDate} onChange={e => setExamDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full bg-surface2 border border-border rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-accent transition-all" />
            </div>

            <Select label="Daily Available Hours" value={dailyHours} onChange={e => setDailyHours(e.target.value)}
              options={['1','2','3','4','5','6'].map(v => ({ value: v, label: `${v} hour${v !== '1' ? 's' : ''}` }))} />

            <Select label="Overall Difficulty" value={difficulty} onChange={e => setDifficulty(e.target.value)}
              options={[
                { value: 'easy',   label: '🟢 Easy – light review' },
                { value: 'medium', label: '🟡 Medium – thorough study' },
                { value: 'hard',   label: '🔴 Hard – intensive prep' },
              ]} />

            <Btn onClick={generate} loading={loading} fullWidth size="lg">
              {loading ? 'Generating your plan…' : '🗓️ Generate AI Study Plan'}
            </Btn>
          </div>
        </Card>

        <Card className="overflow-hidden flex flex-col">
          <div className="flex items-center justify-between mb-4 flex-shrink-0">
            <h2 className="font-syne font-bold text-lg text-white">📅 Your Plan</h2>
            {plan && (
              <div className="text-right">
                <span className="text-accent font-mono font-bold">{plan.progress_pct || 0}%</span>
                <div className="text-xs text-muted">complete</div>
              </div>
            )}
          </div>

          {plan ? (
            <div className="overflow-y-auto flex-1">
              <ProgressBar value={plan.progress_pct || 0} height="h-2" />
              <div className="space-y-3 mt-4">
                {plan.schedule?.map((day, di) => (
                  <div key={di} className="border border-border rounded-xl overflow-hidden">
                    <div className="bg-surface2 px-4 py-2.5 flex justify-between items-center">
                      <span className="font-mono text-xs text-accent font-bold">{day.day}</span>
                      <span className="text-xs text-muted">
                        {day.tasks?.filter(t => t.completed).length}/{day.tasks?.length} done
                      </span>
                    </div>
                    {day.tasks?.map((task, ti) => (
                      <div key={ti} onClick={() => toggleTask(di, ti)}
                        className={`flex items-center gap-3 px-4 py-3 border-t border-border cursor-pointer hover:bg-accent/3 transition-all ${task.completed ? 'opacity-50' : ''}`}>
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${task.completed ? 'bg-accent border-accent' : 'border-border'}`}>
                          {task.completed && <span className="text-white text-xs font-bold">✓</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className={`text-sm font-medium ${task.completed ? 'line-through text-muted' : 'text-white'}`}>
                            <span className="text-accent">{task.subject}</span> — {task.topic}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge color={task.type === 'revision' ? 'yellow' : task.type === 'practice' ? 'green' : 'purple'}>{task.type}</Badge>
                          <span className="text-xs text-muted font-mono">{task.duration}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Empty icon="🗓️" title="No plan yet" description="Fill the form and generate your first AI study plan" />
          )}
        </Card>
      </div>
    </div>
  );
}
