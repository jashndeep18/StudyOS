// src/pages/QuizPage.jsx
import { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { createQuiz, submitQuiz } from '../services/db';
import { generateQuiz } from '../services/ai';
import { Card, Btn, Input, Select, Badge, ProgressBar, ErrorBox, PageHeader } from '../components/ui';
import AntiCheatSystem from '../components/AntiCheatSystem';
import toast from 'react-hot-toast';

const LETTERS = ['A', 'B', 'C', 'D'];
const DIFF_COLORS = { easy: 'green', medium: 'yellow', hard: 'red' };

export default function QuizPage() {
  const { profile } = useAuth();
  const [topic,      setTopic]     = useState('');
  const [difficulty, setDiff]      = useState('medium');
  const [count,      setCount]     = useState('5');
  const [quiz,       setQuiz]      = useState(null);
  const [answers,    setAnswers]   = useState({});
  const [currentQ,   setCurrentQ]  = useState(0);
  const [submitted,  setSubmitted] = useState(false);
  const [result,     setResult]    = useState(null);
  const [loading,    setLoading]   = useState(false);
  const [submitting, setSubmitting]= useState(false);
  const [error,      setError]     = useState('');

  const generate = async () => {
    if (!topic.trim()) { toast.error('Enter a topic!'); return; }
    setLoading(true); setError('');
    try {
      const aiResult = await generateQuiz({ topic: topic.trim(), difficulty, count: parseInt(count) });
      const saved    = await createQuiz({ userId: profile.id, topic: topic.trim(), difficulty, questions: aiResult.questions });
      setQuiz(saved);
      setAnswers({}); setCurrentQ(0); setSubmitted(false); setResult(null);
      toast.success(`${saved.questions.length}-question quiz ready! 🎯`);
    } catch (err) {
      setError(err.message || 'Failed to generate quiz');
    } finally { setLoading(false); }
  };

  // forced=true when called by anti-cheat auto-submit (skips answer count guard)
  const doSubmit = async (forced = false) => {
    if (!forced && Object.keys(answers).length < quiz.questions.length) {
      toast.error(`Answer all ${quiz.questions.length} questions first!`); return;
    }
    if (submitting) return; // prevent double-submit
    setSubmitting(true); setError('');
    try {
      const res = await submitQuiz(quiz.id, profile.id, answers, quiz.questions);
      setResult(res); setSubmitted(true);
      if (forced) {
        toast.error('Quiz auto-submitted due to cheating violations! 🚨', { duration: 5000 });
      } else {
        toast.success(`You scored ${res.score}%! 🎯`);
      }
    } catch (err) {
      setError(err.message || 'Submission failed');
    } finally { setSubmitting(false); }
  };

  // Callback for AntiCheatSystem to force-submit
  const handleAutoSubmit = () => doSubmit(true);

  const reset = () => {
    setQuiz(null); setAnswers({}); setCurrentQ(0);
    setSubmitted(false); setResult(null); setTopic(''); setError('');
  };

  /* ── SETUP SCREEN ─────────────────────────── */
  if (!quiz) return (
    <div className="space-y-6 page-enter max-w-2xl">
      <PageHeader title="Quiz" accent="Generator" subtitle="AI-generated MCQs with detailed explanations" />
      {error && <ErrorBox message={error} onRetry={() => setError('')} />}
      <Card>
        <h2 className="font-syne font-bold text-lg text-white mb-5">⚙️ Quiz Setup</h2>
        <div className="space-y-4">
          <Input label="Topic" value={topic} onChange={e => setTopic(e.target.value)}
            placeholder="e.g. Newton's Laws of Motion, Photosynthesis, French Revolution" />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Difficulty" value={difficulty} onChange={e => setDiff(e.target.value)}
              options={[
                { value: 'easy',   label: '🟢 Easy' },
                { value: 'medium', label: '🟡 Medium' },
                { value: 'hard',   label: '🔴 Hard' },
              ]} />
            <Select label="Number of Questions" value={count} onChange={e => setCount(e.target.value)}
              options={['3', '5', '10'].map(v => ({ value: v, label: `${v} Questions` }))} />
          </div>
          <Btn onClick={generate} loading={loading} fullWidth size="lg">
            {loading ? 'Generating Quiz…' : '🎯 Generate Quiz'}
          </Btn>
        </div>
      </Card>
    </div>
  );

  /* ── RESULTS SCREEN ───────────────────────── */
  if (submitted && result) return (
    <div className="space-y-6 page-enter max-w-3xl">
      <PageHeader title="Quiz" accent="Results" />
      <Card className="text-center">
        <div className="text-6xl mb-4">{result.score >= 80 ? '🏆' : result.score >= 60 ? '⭐' : '📚'}</div>
        <div className="font-syne font-extrabold text-6xl text-accent mb-2">{result.score}%</div>
        <p className="text-muted mb-2 font-mono">{result.correct}/{result.total} correct · {result.topic}</p>
        <div className="max-w-xs mx-auto my-5">
          <ProgressBar value={result.score}
            color={result.score >= 80 ? 'green' : result.score >= 60 ? 'yellow' : 'red'}
            height="h-3" />
        </div>
        <p className="text-white font-medium text-lg mb-6">
          {result.score >= 80 ? 'Excellent work! Keep it up! 🌟'
           : result.score >= 60 ? 'Good effort! Review the explanations below.'
           : 'Keep studying! Check explanations to learn from mistakes.'}
        </p>
        <Btn onClick={reset} size="lg">↩ Take Another Quiz</Btn>
      </Card>

      <div className="space-y-4">
        <h2 className="font-syne font-bold text-xl text-white">📋 Review All Answers</h2>
        {result.questions.map((q, qi) => (
          <Card key={qi}>
            <div className="flex items-start gap-3 mb-4">
              <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${q.isCorrect ? 'bg-accent3/20 text-accent3' : 'bg-accent2/20 text-accent2'}`}>
                {q.isCorrect ? '✓' : '✗'}
              </span>
              <p className="text-sm font-medium text-white leading-relaxed">{q.q}</p>
            </div>
            <div className="space-y-2 mb-4">
              {q.options.map((opt, oi) => {
                const isCorrect   = oi === q.answer;
                const isUserWrong = oi === q.userAnswer && !q.isCorrect;
                return (
                  <div key={oi} className={`flex items-center gap-3 p-3 rounded-xl text-sm ${isCorrect ? 'bg-accent3/10 border border-accent3/30 text-accent3' : isUserWrong ? 'bg-accent2/10 border border-accent2/30 text-accent2' : 'bg-surface2 text-white'}`}>
                    <span className="font-mono text-xs font-bold w-5 flex-shrink-0">{LETTERS[oi]}</span>
                    <span className="flex-1">{opt}</span>
                    {isCorrect   && <span className="flex-shrink-0 font-bold">✓</span>}
                    {isUserWrong && <span className="flex-shrink-0 font-bold">✗</span>}
                  </div>
                );
              })}
            </div>
            <div className="bg-accent/5 border border-accent/15 rounded-xl p-3 text-sm">
              <span className="text-muted">💡 </span>
              <strong className="text-white">Explanation: </strong>
              <span className="text-muted">{q.explanation}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  /* ── ACTIVE QUIZ ──────────────────────────── */
  const q = quiz.questions[currentQ];
  const answeredCount = Object.keys(answers).length;

  const isHardMode = quiz.difficulty === 'hard';

  return (
    <div className="page-enter max-w-3xl space-y-6" style={isHardMode ? { paddingTop: '52px' } : {}}>
      {/* Anti-Cheat proctoring — only activates on hard difficulty */}
      <AntiCheatSystem
        userId={profile?.id}
        quizId={quiz.id}
        onAutoSubmit={handleAutoSubmit}
        isHardMode={quiz.difficulty === 'hard'}
      />

      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-syne font-bold text-2xl text-white">{quiz.topic}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Badge color={DIFF_COLORS[quiz.difficulty]}>{quiz.difficulty}</Badge>
            <span className="text-xs text-muted font-mono">
              Question {currentQ + 1} of {quiz.questions.length}
            </span>
          </div>
        </div>
        <Btn onClick={reset} variant="ghost" size="sm">✕ Exit</Btn>
      </div>

      {error && <ErrorBox message={error} onRetry={() => setError('')} />}

      {/* Progress dots */}
      <div className="flex gap-2 items-center">
        {quiz.questions.map((_, i) => (
          <button key={i} onClick={() => setCurrentQ(i)}
            className={`rounded-full transition-all duration-200 ${i === currentQ ? 'bg-accent2 w-8 h-2.5' : answers[i] !== undefined ? 'bg-accent w-5 h-2' : 'bg-border w-5 h-2'}`} />
        ))}
        <span className="text-xs text-muted font-mono ml-auto">{answeredCount}/{quiz.questions.length} answered</span>
      </div>

      {/* Question Card */}
      <Card>
        <div className="text-xs font-mono text-muted mb-3">Q{currentQ + 1} of {quiz.questions.length}</div>
        <p className="text-base font-medium text-white mb-6 leading-relaxed">{q.q}</p>
        <div className="space-y-3">
          {q.options.map((opt, oi) => (
            <button key={oi} onClick={() => !submitted && setAnswers(a => ({ ...a, [currentQ]: oi }))}
              className={`w-full flex items-center gap-3 p-4 rounded-xl border text-sm text-left transition-all duration-150 ${answers[currentQ] === oi ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface2 text-white hover:border-accent/40 hover:bg-accent/3'}`}>
              <span className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-bold flex-shrink-0 transition-all ${answers[currentQ] === oi ? 'bg-accent text-white' : 'bg-surface text-muted'}`}>
                {LETTERS[oi]}
              </span>
              <span className="flex-1">{opt}</span>
            </button>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
          <Btn onClick={() => setCurrentQ(q => Math.max(0, q - 1))} variant="ghost" disabled={currentQ === 0}>
            ← Previous
          </Btn>
          {currentQ === quiz.questions.length - 1 ? (
            <Btn onClick={doSubmit} loading={submitting} variant="success"
              disabled={answeredCount < quiz.questions.length}>
              🏆 Submit Quiz
            </Btn>
          ) : (
            <Btn onClick={() => setCurrentQ(q => Math.min(quiz.questions.length - 1, q + 1))}>
              Next →
            </Btn>
          )}
        </div>
      </Card>
    </div>
  );
}
