// src/services/db.js — All Supabase database operations
import { supabase } from './supabaseClient';

// ── USERS ────────────────────────────────────
export const getUser = async (userId) => {
  const { data, error } = await supabase
    .from('users').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
};

export const createUserProfile = async ({ id, name, roll_number }) => {
  const { data, error } = await supabase
    .from('users').insert({ id, name, roll_number }).select().single();
  if (error) throw error;
  return data;
};

export const updateLastActive = async (userId) => {
  await supabase.from('users')
    .update({ last_active: new Date().toISOString() }).eq('id', userId);
};

// ── STUDY PLANS ──────────────────────────────
export const createStudyPlan = async ({ userId, subjects, examDate, dailyHours, schedule }) => {
  // Deactivate old plans
  await supabase.from('study_plans')
    .update({ is_active: false }).eq('user_id', userId);

  const { data, error } = await supabase.from('study_plans')
    .insert({
      user_id:     userId,
      subjects,
      exam_date:   examDate || null,
      daily_hours: dailyHours,
      schedule,
      is_active:   true,
    }).select().single();
  if (error) throw error;
  return data;
};

export const getActivePlan = async (userId) => {
  const { data, error } = await supabase.from('study_plans')
    .select('*').eq('user_id', userId).eq('is_active', true)
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data;
};

export const updatePlanSchedule = async (planId, schedule) => {
  // Calculate progress
  let total = 0, completed = 0;
  schedule.forEach(day => day.tasks?.forEach(t => {
    total++;
    if (t.completed) completed++;
  }));
  const progress_pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const { data, error } = await supabase.from('study_plans')
    .update({ schedule, total_tasks: total, completed_tasks: completed, progress_pct })
    .eq('id', planId).select().single();
  if (error) throw error;
  return data;
};

// ── NOTES ────────────────────────────────────
export const createNote = async ({ userId, topic, subject, type, content }) => {
  const { data, error } = await supabase.from('notes')
    .insert({ user_id: userId, topic, subject, type, content }).select().single();
  if (error) throw error;
  return data;
};

export const getNotes = async (userId) => {
  const { data, error } = await supabase.from('notes')
    .select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const deleteNote = async (noteId) => {
  const { error } = await supabase.from('notes').delete().eq('id', noteId);
  if (error) throw error;
};

export const toggleNoteFavorite = async (noteId, isFavorite) => {
  const { error } = await supabase.from('notes')
    .update({ is_favorite: isFavorite }).eq('id', noteId);
  if (error) throw error;
};

// ── QUIZZES ──────────────────────────────────
export const createQuiz = async ({ userId, topic, difficulty, questions }) => {
  const { data, error } = await supabase.from('quizzes')
    .insert({ user_id: userId, topic, difficulty, questions, total: questions.length })
    .select().single();
  if (error) throw error;
  return data;
};

export const submitQuiz = async (quizId, userId, answers, questions) => {
  let correct = 0;
  const updatedQs = questions.map((q, i) => {
    const userAnswer = answers[i] !== undefined ? parseInt(answers[i]) : null;
    const isCorrect  = userAnswer === q.answer;
    if (isCorrect) correct++;
    return { ...q, userAnswer, isCorrect };
  });
  const score = Math.round((correct / questions.length) * 100);

  const { data, error } = await supabase.from('quizzes')
    .update({ questions: updatedQs, score, correct, completed: true })
    .eq('id', quizId).select().single();
  if (error) throw error;

  // Save to quiz_history
  await supabase.from('quiz_history').insert({
    user_id: userId, quiz_id: quizId, topic: data.topic, score,
  });

  // Upsert weak area
  await supabase.rpc('upsert_weak_area', {
    p_user_id: userId, p_topic: data.topic, p_score: score,
  });

  return data;
};

export const getQuizHistory = async (userId) => {
  const { data, error } = await supabase.from('quiz_history')
    .select('*').eq('user_id', userId)
    .order('taken_at', { ascending: false }).limit(20);
  if (error) throw error;
  return data || [];
};

// ── CHAT HISTORY ─────────────────────────────
export const getChatHistory = async (userId, limit = 50) => {
  const { data, error } = await supabase.from('chat_history')
    .select('*').eq('user_id', userId)
    .order('created_at', { ascending: true }).limit(limit);
  if (error) throw error;
  return data || [];
};

export const saveChatMessage = async ({ userId, role, message }) => {
  const { data, error } = await supabase.from('chat_history')
    .insert({ user_id: userId, role, message }).select().single();
  if (error) throw error;
  return data;
};

export const clearChatHistory = async (userId) => {
  const { error } = await supabase.from('chat_history')
    .delete().eq('user_id', userId);
  if (error) throw error;
};

// ── PERFORMANCE ──────────────────────────────
export const logStudySession = async ({ userId, subject, hours }) => {
  const { data, error } = await supabase.from('study_sessions')
    .insert({ user_id: userId, subject, hours: parseFloat(hours) })
    .select().single();
  if (error) throw error;
  return data;
};

export const getStudySessions = async (userId) => {
  const { data, error } = await supabase.from('study_sessions')
    .select('*').eq('user_id', userId)
    .order('logged_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const getWeakAreas = async (userId) => {
  const { data, error } = await supabase.from('weak_areas')
    .select('*').eq('user_id', userId)
    .order('avg_score', { ascending: true });
  if (error) throw error;
  return data || [];
};

// ── CHEATING LOGS ─────────────────────────────
export const logCheatEvent = async ({ userId, quizId, eventType }) => {
  if (!userId || !quizId) return;
  try {
    const { error } = await supabase.from('cheating_logs').insert({
      user_id:    userId,
      quiz_id:    quizId,
      event_type: eventType,
    });
    if (error && !error.message?.includes('does not exist')) {
      console.warn('[AntiCheat] DB log error:', error.message);
    }
  } catch (err) {
    console.warn('[AntiCheat] DB log silent fail:', err.message);
  }
};
