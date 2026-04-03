// src/utils/cheatDetectionUtils.js
// Utility constants and helpers for the anti-cheat proctoring system

import { supabase } from '../services/supabaseClient';

// ── CONSTANTS ────────────────────────────────────────────────
export const MAX_WARNINGS = 3;
export const FACE_GONE_TIMEOUT_MS = 5000; // 5 seconds before flagging
export const DEVTOOLS_WIDTH_THRESHOLD = 160; // px difference heuristic

// ── EVENT TYPE LABELS ────────────────────────────────────────
export const EVENT_TYPES = {
  TAB_SWITCH:      'tab_switch',
  WINDOW_BLUR:     'window_blur',
  COPY_ATTEMPT:    'copy_attempt',
  PASTE_ATTEMPT:   'paste_attempt',
  CONTEXT_MENU:    'context_menu',
  HOTKEY_BLOCK:    'hotkey_block',
  DEVTOOLS_OPEN:   'devtools_open',
  FACE_GONE:       'face_gone',
  MULTIPLE_FACES:  'multiple_faces',
  HEAD_TURNED:     'head_turned',
  PHONE_DETECTED:  'phone_detected',
};

export const EVENT_LABELS = {
  [EVENT_TYPES.TAB_SWITCH]:     '🔄 Tab Switch Detected',
  [EVENT_TYPES.WINDOW_BLUR]:    '🪟 Window Focus Lost',
  [EVENT_TYPES.COPY_ATTEMPT]:   '📋 Copy Attempt Blocked',
  [EVENT_TYPES.PASTE_ATTEMPT]:  '📋 Paste Attempt Blocked',
  [EVENT_TYPES.CONTEXT_MENU]:   '🖱️ Right-Click Blocked',
  [EVENT_TYPES.HOTKEY_BLOCK]:   '⌨️ Keyboard Shortcut Blocked',
  [EVENT_TYPES.DEVTOOLS_OPEN]:  '🔧 Developer Tools Detected',
  [EVENT_TYPES.FACE_GONE]:      '👤 Face Not Visible',
  [EVENT_TYPES.MULTIPLE_FACES]: '👥 Multiple Faces Detected',
  [EVENT_TYPES.HEAD_TURNED]:    '🔄 Head Turned Away',
  [EVENT_TYPES.PHONE_DETECTED]: '📱 Mobile Phone Detected in Frame',
};

export const formatEventLabel = (eventType) =>
  EVENT_LABELS[eventType] || '⚠️ Suspicious Activity';

// ── SUPABASE LOGGING ─────────────────────────────────────────
/**
 * Log a cheating event to Supabase.
 * Silently fails if the table doesn't exist yet.
 */
export const logCheatEvent = async ({ userId, quizId, eventType }) => {
  if (!userId || !quizId) return;
  try {
    const { error } = await supabase.from('cheating_logs').insert({
      user_id:    userId,
      quiz_id:    quizId,
      event_type: eventType,
    });
    if (error && !error.message?.includes('does not exist')) {
      console.warn('[AntiCheat] Log error:', error.message);
    }
  } catch (err) {
    // Non-fatal — don't break the quiz
    console.warn('[AntiCheat] Log failed silently:', err.message);
  }
};
