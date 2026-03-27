// src/pages/FocusPage.jsx — Pomodoro Timer
import { useState, useEffect, useRef } from 'react';
import { StatCard, Card } from '../components/ui';

const WORK_SECS  = 25 * 60;
const BREAK_SECS =  5 * 60;

export default function FocusPage() {
  const [seconds,   setSeconds]   = useState(WORK_SECS);
  const [running,   setRunning]   = useState(false);
  const [isBreak,   setIsBreak]   = useState(false);
  const [pomodoros, setPomodoros] = useState(0);
  const [task,      setTask]      = useState('');
  const intervalRef = useRef(null);
  const audioRef    = useRef(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds(s => {
          if (s <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            // Notification
            if (Notification.permission === 'granted') {
              new Notification('StudyOS ⏱️', {
                body: isBreak ? '💪 Break over! Back to focus.' : '✅ Focus session complete! Take a break.',
              });
            }
            if (!isBreak) setPomodoros(p => p + 1);
            const next = !isBreak;
            setIsBreak(next);
            return next ? BREAK_SECS : WORK_SECS;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, isBreak]);

  useEffect(() => {
    if (Notification.permission === 'default') Notification.requestPermission();
  }, []);

  // Update browser tab title
  useEffect(() => {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    document.title = running ? `${mm}:${ss} — StudyOS` : 'StudyOS';
    return () => { document.title = 'StudyOS'; };
  }, [seconds, running]);

  const toggle = () => setRunning(r => !r);
  const reset  = () => {
    setRunning(false);
    setIsBreak(false);
    setSeconds(WORK_SECS);
  };
  const skip = () => {
    setRunning(false);
    const next = !isBreak;
    setIsBreak(next);
    setSeconds(next ? BREAK_SECS : WORK_SECS);
  };

  const total      = isBreak ? BREAK_SECS : WORK_SECS;
  const pct        = ((total - seconds) / total) * 100;
  const mm         = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss         = String(seconds % 60).padStart(2, '0');
  const color      = isBreak ? '#43e97b' : '#6c63ff';
  const circumference = 2 * Math.PI * 110;
  const strokeDash = circumference - (pct / 100) * circumference;

  const tips = [
    'Put your phone face-down 📵',
    'Close unnecessary browser tabs',
    'Have water nearby 💧',
    'Work on ONE task per session',
    'After 4 pomodoros, take a 20-min break',
    'Write down your task before starting',
    'Silence notifications',
  ];

  return (
    <div className="space-y-8 page-enter">
      <div>
        <h1 className="font-syne font-extrabold text-3xl text-white">
          Focus <span className="text-accent">Mode</span>
        </h1>
        <p className="text-muted text-sm mt-1">25 min focus · 5 min break — Pomodoro technique</p>
      </div>

      {/* Task input */}
      <div className="max-w-md">
        <label className="block text-xs font-medium text-muted uppercase tracking-wide mb-1.5">
          What are you working on? (optional)
        </label>
        <input value={task} onChange={e => setTask(e.target.value)}
          placeholder="e.g. Chapter 3 – Quadratic Equations"
          className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white placeholder:text-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
      </div>

      {/* Timer */}
      <div className="flex flex-col items-center gap-8">
        {/* Circular timer */}
        <div className="relative flex items-center justify-center">
          <svg width="260" height="260" className="-rotate-90">
            {/* Track */}
            <circle cx="130" cy="130" r="110" fill="none" stroke="#2a2a3a" strokeWidth="10" />
            {/* Progress */}
            <circle cx="130" cy="130" r="110" fill="none"
              stroke={color} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDash}
              style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s ease' }}
            />
          </svg>

          {/* Center content */}
          <div className="absolute flex flex-col items-center gap-1">
            <span className="font-mono text-xs uppercase tracking-widest"
              style={{ color: isBreak ? '#43e97b' : '#7070a0' }}>
              {isBreak ? '☕ BREAK' : '🎯 FOCUS'}
            </span>
            <span className="font-mono font-bold text-white"
              style={{ fontSize: '52px', lineHeight: 1, letterSpacing: '-2px' }}>
              {mm}:{ss}
            </span>
            {task && (
              <span className="text-xs text-muted max-w-[140px] text-center truncate">{task}</span>
            )}
            <span className="text-xs text-muted font-mono mt-1">
              {isBreak ? '5:00 break' : '25:00 focus'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4">
          <button onClick={reset}
            className="w-12 h-12 rounded-xl bg-surface border border-border text-muted hover:text-white hover:bg-surface2 transition-all flex items-center justify-center text-xl"
            title="Reset">↩</button>

          <button onClick={toggle}
            className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold transition-all hover:-translate-y-1 active:scale-95"
            style={{
              background: isBreak ? '#43e97b' : '#6c63ff',
              color: isBreak ? '#0a0a0f' : '#fff',
              boxShadow: `0 8px 32px ${isBreak ? 'rgba(67,233,123,0.3)' : 'rgba(108,99,255,0.3)'}`,
            }}>
            {running ? '⏸' : '▶'}
          </button>

          <button onClick={skip}
            className="w-12 h-12 rounded-xl bg-surface border border-border text-muted hover:text-white hover:bg-surface2 transition-all flex items-center justify-center text-xl"
            title="Skip to next">⏭</button>
        </div>

        <p className="text-muted text-sm text-center max-w-sm">
          {running
            ? isBreak
              ? '☕ Relax and recharge. Step away from the screen.'
              : '🎯 Stay focused. No distractions. You can do this!'
            : 'Press ▶ to begin your focus session'}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
        <StatCard icon="🍅" value={pomodoros}  label="Pomodoros Today" color="red" />
        <StatCard icon="⏱️" value="25m"         label="Focus Duration"  color="purple" />
        <StatCard icon="☕" value="5m"           label="Break Duration"  color="green" />
      </div>

      {/* Progress bars for pomodoros */}
      {pomodoros > 0 && (
        <div className="max-w-md mx-auto">
          <p className="text-xs text-muted font-mono mb-2 text-center">
            {pomodoros}/4 pomodoros — {pomodoros >= 4 ? 'Take a long break! 🎉' : `${4 - pomodoros} more until long break`}
          </p>
          <div className="flex gap-2">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className={`flex-1 h-2 rounded-full transition-all duration-500 ${i < pomodoros ? 'bg-accent' : 'bg-surface2'}`} />
            ))}
          </div>
        </div>
      )}

      {/* Tips */}
      <Card className="max-w-md mx-auto">
        <h3 className="font-syne font-bold text-base text-white mb-4">💡 Focus Tips</h3>
        <ul className="space-y-2.5">
          {tips.map((tip, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-muted">
              <span className="w-5 h-5 rounded-full bg-accent/10 text-accent text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">
                {i + 1}
              </span>
              {tip}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
