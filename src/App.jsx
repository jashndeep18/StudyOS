// src/App.jsx — Root component with routing and auth guards
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import LoginPage       from './pages/LoginPage';
import SignupPage      from './pages/SignupPage';
import Dashboard       from './pages/Dashboard';
import ChatPage        from './pages/ChatPage';
import PlannerPage     from './pages/PlannerPage';
import NotesPage       from './pages/NotesPage';
import QuizPage        from './pages/QuizPage';
import PerformancePage from './pages/PerformancePage';
import FocusPage       from './pages/FocusPage';
import Layout          from './components/Layout';

// ── Protected Route: redirect to /login if not logged in ────
const Protected = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-2 border-accent border-t-transparent rounded-full spin" />
        <p className="text-muted text-sm font-mono">Loading StudyOS…</p>
      </div>
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
};

// ── Public Route: redirect to /dashboard if already logged in
const Public = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

// ── All app routes ───────────────────────────────────────────
const AppRoutes = () => (
  <Routes>
    {/* Public */}
    <Route path="/login"  element={<Public><LoginPage /></Public>} />
    <Route path="/signup" element={<Public><SignupPage /></Public>} />

    {/* Protected — all wrapped in Layout (sidebar + topbar) */}
    <Route path="/" element={<Protected><Layout /></Protected>}>
      <Route index              element={<Navigate to="/dashboard" replace />} />
      <Route path="dashboard"   element={<Dashboard />} />
      <Route path="chat"        element={<ChatPage />} />
      <Route path="planner"     element={<PlannerPage />} />
      <Route path="notes"       element={<NotesPage />} />
      <Route path="quiz"        element={<QuizPage />} />
      <Route path="performance" element={<PerformancePage />} />
      <Route path="focus"       element={<FocusPage />} />
    </Route>

    {/* Catch-all → dashboard */}
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#18181f',
              color:      '#e8e8f0',
              border:     '1px solid #2a2a3a',
              borderRadius: '12px',
              fontSize:   '14px',
              fontFamily: 'DM Sans, sans-serif',
            },
            success: { iconTheme: { primary: '#43e97b', secondary: '#18181f' }, duration: 3000 },
            error:   { iconTheme: { primary: '#ff6584', secondary: '#18181f' }, duration: 4000 },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}
