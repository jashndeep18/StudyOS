// src/hooks/useProctoring.js
// Custom hook: cheat-detection listeners + BlazeFace (faces) + COCO-SSD (phone detection)

import { useState, useRef, useCallback, useEffect } from 'react';
import {
  MAX_WARNINGS,
  FACE_GONE_TIMEOUT_MS,
  DEVTOOLS_WIDTH_THRESHOLD,
  EVENT_TYPES,
  logCheatEvent,
} from '../utils/cheatDetectionUtils';

const FACE_WARNING_COOLDOWN  = 8000;  // ms between repeated face warnings
const PHONE_WARNING_COOLDOWN = 10000; // ms between repeated phone warnings

export default function useProctoring({ userId, quizId, onAutoSubmit }) {
  const [warningCount, setWarningCount] = useState(0);
  const [lastEvent,    setLastEvent]    = useState(null);
  const [isActive,     setIsActive]     = useState(false);
  const [webcamReady,  setWebcamReady]  = useState(false);
  const [faceDetReady, setFaceDetReady] = useState(false); // blazeface loaded
  const [phoneDetReady,setPhoneDetReady]= useState(false); // coco-ssd loaded

  const warningRef        = useRef(0);
  const faceGoneTimer     = useRef(null);
  const detectionLoop     = useRef(null);   // BlazeFace rAF loop
  const phoneLoop         = useRef(null);   // COCO-SSD rAF loop
  const faceModelRef      = useRef(null);
  const phoneModelRef     = useRef(null);
  const streamRef         = useRef(null);
  const lastDevWidth      = useRef(window.outerWidth - window.innerWidth);
  const isActiveRef       = useRef(false);
  const lastFaceWarnTime  = useRef(0);
  const lastPhoneWarnTime = useRef(0);
  const faceGoneFiredRef  = useRef(false);

  // Keep onAutoSubmit fresh via ref (prevents stale closure)
  const onAutoSubmitRef = useRef(onAutoSubmit);
  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit; }, [onAutoSubmit]);

  // ── TRIGGER WARNING ─────────────────────────────────────
  const triggerWarning = useCallback(async (eventType) => {
    if (!isActiveRef.current) return;

    const newCount = warningRef.current + 1;
    warningRef.current = newCount;
    setWarningCount(newCount);
    setLastEvent({ type: eventType, timestamp: Date.now() });
    logCheatEvent({ userId, quizId, eventType });

    if (newCount >= MAX_WARNINGS) {
      isActiveRef.current = false;
      setIsActive(false);
      stopWebcam();
      setTimeout(() => onAutoSubmitRef.current?.(), 1500);
    }
  }, [userId, quizId]);

  // ── BROWSER EVENT HANDLERS ───────────────────────────────
  const handleVisibilityChange = useCallback(() => {
    if (document.visibilityState === 'hidden') triggerWarning(EVENT_TYPES.TAB_SWITCH);
  }, [triggerWarning]);

  const handleWindowBlur = useCallback(() => {
    triggerWarning(EVENT_TYPES.WINDOW_BLUR);
  }, [triggerWarning]);

  const handleCopy = useCallback((e) => {
    e.preventDefault();
    triggerWarning(EVENT_TYPES.COPY_ATTEMPT);
  }, [triggerWarning]);

  const handlePaste = useCallback((e) => {
    e.preventDefault();
    triggerWarning(EVENT_TYPES.PASTE_ATTEMPT);
  }, [triggerWarning]);

  const handleContextMenu = useCallback((e) => {
    e.preventDefault();
    triggerWarning(EVENT_TYPES.CONTEXT_MENU);
  }, [triggerWarning]);

  const handleKeyDown = useCallback((e) => {
    const blocked =
      (e.ctrlKey && ['c', 'v', 'u', 'a', 's'].includes(e.key.toLowerCase())) ||
      (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(e.key.toLowerCase())) ||
      e.key === 'F12';
    if (blocked) {
      e.preventDefault();
      triggerWarning(EVENT_TYPES.HOTKEY_BLOCK);
    }
  }, [triggerWarning]);

  const handleResize = useCallback(() => {
    const diff = window.outerWidth - window.innerWidth;
    if (diff > DEVTOOLS_WIDTH_THRESHOLD && lastDevWidth.current <= DEVTOOLS_WIDTH_THRESHOLD) {
      triggerWarning(EVENT_TYPES.DEVTOOLS_OPEN);
    }
    lastDevWidth.current = diff;
  }, [triggerWarning]);

  // ── WEBCAM ─────────────────────────────────────────────────
  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (detectionLoop.current) {
      cancelAnimationFrame(detectionLoop.current);
      detectionLoop.current = null;
    }
    if (phoneLoop.current) {
      cancelAnimationFrame(phoneLoop.current);
      phoneLoop.current = null;
    }
    if (faceGoneTimer.current) {
      clearTimeout(faceGoneTimer.current);
      faceGoneTimer.current = null;
    }
    faceModelRef.current  = null;
    phoneModelRef.current = null;
  };

  const startWebcam = async (videoEl) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoEl) {
        videoEl.srcObject = stream;
        await new Promise((resolve) => {
          videoEl.onloadedmetadata = resolve;
          setTimeout(resolve, 4000);
        });
        await videoEl.play().catch(() => {});
        setWebcamReady(true);
        return true;
      }
    } catch (err) {
      console.warn('[AntiCheat] Webcam error:', err.message);
      setWebcamReady(false);
    }
    return false;
  };

  // ── BLAZEFACE: FACE DETECTION (~2 fps) ────────────────────
  /**
   * Detects:
   *  - count === 0  → FACE_GONE after grace period
   *  - count  >  1  → MULTIPLE_FACES (another person / phone showing face)
   */
  const startFaceDetection = useCallback(async (videoEl) => {
    let model;
    try {
      await import('@tensorflow/tfjs');
      const blazeface = await import('@tensorflow-models/blazeface');
      if (!isActiveRef.current) return;

      model = await blazeface.load();
      faceModelRef.current = model;
      if (isActiveRef.current) {
        setFaceDetReady(true);
        console.log('[AntiCheat] BlazeFace ready ✓');
      }
    } catch (err) {
      console.warn('[AntiCheat] BlazeFace init failed:', err.message);
      return;
    }

    if (!isActiveRef.current) return;

    let lastRun = 0;
    const loop = async (ts) => {
      if (!isActiveRef.current) return;

      if (ts - lastRun > 500) {
        lastRun = ts;
        try {
          if (videoEl.readyState >= 2 && !videoEl.paused) {
            const preds = await model.estimateFaces(videoEl, false);
            const count = preds.length;
            const now = Date.now();

            if (count === 0) {
              if (!faceGoneFiredRef.current && !faceGoneTimer.current) {
                faceGoneTimer.current = setTimeout(() => {
                  if (!isActiveRef.current) return;
                  faceGoneFiredRef.current = true;
                  lastFaceWarnTime.current = Date.now();
                  triggerWarning(EVENT_TYPES.FACE_GONE);
                  faceGoneTimer.current = null;
                }, FACE_GONE_TIMEOUT_MS);
              }
            } else {
              if (faceGoneTimer.current) {
                clearTimeout(faceGoneTimer.current);
                faceGoneTimer.current = null;
              }
              faceGoneFiredRef.current = false;

              if (count > 1 && now - lastFaceWarnTime.current > FACE_WARNING_COOLDOWN) {
                lastFaceWarnTime.current = now;
                triggerWarning(EVENT_TYPES.MULTIPLE_FACES);
              }
            }
          }
        } catch (_) {}
      }

      detectionLoop.current = requestAnimationFrame(loop);
    };

    detectionLoop.current = requestAnimationFrame(loop);
  }, [triggerWarning]);

  // ── COCO-SSD: PHONE DETECTION (~1 fps) ────────────────────
  /**
   * Uses COCO-SSD object detection to identify 'cell phone' in the video frame.
   * Triggers PHONE_DETECTED warning when a phone is visible.
   *
   * Also catches additional 'person' instances as MULTIPLE_FACES backup.
   * Runs at 1fps (heavier model) to keep CPU usage low.
   */
  const startPhoneDetection = useCallback(async (videoEl) => {
    let model;
    try {
      // lite_mobilenet_v2 base = smaller (~3MB), faster load, still detects phones well
      const cocoSsd = await import('@tensorflow-models/coco-ssd');
      if (!isActiveRef.current) return;

      model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
      phoneModelRef.current = model;
      if (isActiveRef.current) {
        setPhoneDetReady(true);
        console.log('[AntiCheat] COCO-SSD (phone detector) ready ✓');
      }
    } catch (err) {
      console.warn('[AntiCheat] COCO-SSD init failed:', err.message);
      return;
    }

    if (!isActiveRef.current) return;

    let lastRun = 0;
    const loop = async (ts) => {
      if (!isActiveRef.current) return;

      // Run at ~1 fps (1000ms interval) — COCO-SSD is heavier than BlazeFace
      if (ts - lastRun > 1000) {
        lastRun = ts;
        try {
          if (videoEl.readyState >= 2 && !videoEl.paused) {
            // Detect objects — only interested in 'cell phone' and 'person'
            const predictions = await model.detect(videoEl);
            const now = Date.now();

            // ── Phone detection ──
            const phones = predictions.filter(
              p => p.class === 'cell phone' && p.score > 0.5
            );
            if (phones.length > 0) {
              if (now - lastPhoneWarnTime.current > PHONE_WARNING_COOLDOWN) {
                lastPhoneWarnTime.current = now;
                triggerWarning(EVENT_TYPES.PHONE_DETECTED);
              }
            }

            // ── Multiple persons (backup path when BlazeFace misses at angle) ──
            const persons = predictions.filter(
              p => p.class === 'person' && p.score > 0.6
            );
            if (persons.length > 1) {
              if (now - lastFaceWarnTime.current > FACE_WARNING_COOLDOWN) {
                lastFaceWarnTime.current = now;
                triggerWarning(EVENT_TYPES.MULTIPLE_FACES);
              }
            }
          }
        } catch (_) {}
      }

      phoneLoop.current = requestAnimationFrame(loop);
    };

    phoneLoop.current = requestAnimationFrame(loop);
  }, [triggerWarning]);

  // ── ACTIVATE / DEACTIVATE ─────────────────────────────────
  const activate = useCallback(async (videoEl) => {
    if (isActiveRef.current) return;
    isActiveRef.current = true;
    setIsActive(true);
    warningRef.current = 0;
    setWarningCount(0);
    faceGoneFiredRef.current = false;
    lastFaceWarnTime.current  = 0;
    lastPhoneWarnTime.current = 0;

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur',               handleWindowBlur);
    document.addEventListener('copy',             handleCopy);
    document.addEventListener('paste',            handlePaste);
    document.addEventListener('contextmenu',      handleContextMenu);
    document.addEventListener('keydown',          handleKeyDown);
    window.addEventListener('resize',             handleResize);

    const ok = await startWebcam(videoEl);
    if (ok && videoEl && isActiveRef.current) {
      // Both models load in parallel, non-blocking
      startFaceDetection(videoEl);
      startPhoneDetection(videoEl);
    }
  }, [handleVisibilityChange, handleWindowBlur, handleCopy, handlePaste,
      handleContextMenu, handleKeyDown, handleResize,
      startFaceDetection, startPhoneDetection]);

  const deactivate = useCallback(() => {
    isActiveRef.current = false;
    setIsActive(false);
    setFaceDetReady(false);
    setPhoneDetReady(false);

    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('blur',               handleWindowBlur);
    document.removeEventListener('copy',             handleCopy);
    document.removeEventListener('paste',            handlePaste);
    document.removeEventListener('contextmenu',      handleContextMenu);
    document.removeEventListener('keydown',          handleKeyDown);
    window.removeEventListener('resize',             handleResize);

    stopWebcam();
  }, [handleVisibilityChange, handleWindowBlur, handleCopy, handlePaste,
      handleContextMenu, handleKeyDown, handleResize]);

  // Stable refs for AntiCheatSystem's useEffect (no stale closures)
  const activateRef   = useRef(activate);
  const deactivateRef = useRef(deactivate);
  useEffect(() => { activateRef.current  = activate;  }, [activate]);
  useEffect(() => { deactivateRef.current = deactivate; }, [deactivate]);

  // Auto-cleanup on unmount
  useEffect(() => {
    return () => { deactivateRef.current(); };
  }, []);

  return {
    warningCount,
    lastEvent,
    isActive,
    webcamReady,
    faceDetReady,
    phoneDetReady,
    activate,
    deactivate,
    activateRef,
    deactivateRef,
  };
}
