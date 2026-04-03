// src/components/AntiCheatSystem.jsx
// Real-time proctoring UI:
//  - Fixed pill HUD at top-center (never in document flow)
//  - Fixed webcam at BOTTOM-LEFT (so Next/Submit buttons at bottom-right are always accessible)
//  - Warning toast (top-center, below HUD)
//  - Auto-submit full-screen modal

import { useEffect, useRef, useState, useCallback } from 'react';
import useProctoring from '../hooks/useProctoring';
import { MAX_WARNINGS, formatEventLabel } from '../utils/cheatDetectionUtils';

export default function AntiCheatSystem({
  userId,
  quizId,
  onAutoSubmit,
  isHardMode = false,
}) {
  const videoRef = useRef(null);
  const [showWarning,   setShowWarning]   = useState(false);
  const [warningMsg,    setWarningMsg]    = useState('');
  const [autoSubmitted, setAutoSubmitted] = useState(false);

  // Stable wrapper — prevents onAutoSubmit identity changes from cascading
  const onAutoSubmitRef = useRef(onAutoSubmit);
  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit; }, [onAutoSubmit]);
  const stableOnAutoSubmit = useCallback(() => {
    setAutoSubmitted(true);
    onAutoSubmitRef.current?.();
  }, []);

  const {
    warningCount,
    lastEvent,
    isActive,
    webcamReady,
    faceDetReady,
    phoneDetReady,
    activateRef,
    deactivateRef,
  } = useProctoring({
    userId,
    quizId,
    onAutoSubmit: stableOnAutoSubmit,
  });

  // ── Start / stop proctoring ──────────────────────────────
  useEffect(() => {
    if (!isHardMode) return;

    // Give the video element time to be in the DOM
    const timer = setTimeout(() => {
      activateRef.current(videoRef.current);
    }, 800);

    return () => {
      clearTimeout(timer);
      deactivateRef.current();
    };
  // activateRef/deactivateRef are stable refs — intentionally omitted from deps
  // eslint-disable-next-line
  }, [isHardMode]);

  // ── Show warning toast on new event ─────────────────────
  useEffect(() => {
    if (!lastEvent) return;
    setWarningMsg(formatEventLabel(lastEvent.type));
    setShowWarning(true);
    const t = setTimeout(() => setShowWarning(false), 3500);
    return () => clearTimeout(t);
  }, [lastEvent]);

  if (!isHardMode) return null;

  const isFinal = warningCount >= MAX_WARNINGS;

  // HUD status: derive from webcamReady so we don't get stuck on "Initializing"
  const hudStatus = isFinal
    ? 'Auto-Submitted'
    : webcamReady
    ? faceDetReady
      ? 'Proctoring Active — Face Detection ON'
      : 'Proctoring Active — Loading AI…'
    : isActive
    ? 'Starting Camera…'
    : 'Initializing…';

  const hudIcon = isFinal ? '🚨' : webcamReady ? '🛡️' : '⏳';

  const hudColor = isFinal
    ? '#ff6584'
    : warningCount > 0
    ? '#ffcf56'
    : '#43e97b';

  return (
    <>
      {/* ── CSS ANIMATIONS ─── */}
      <style>{`
        @keyframes ac-slide-in {
          from { opacity: 0; transform: translateX(-50%) translateY(-16px) scale(0.94); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
        }
        @keyframes ac-hud-in {
          from { opacity: 0; transform: translateX(-50%) translateY(-8px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @keyframes ac-blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.2; }
        }
        @keyframes ac-cam-pulse {
          0%, 100% { box-shadow: 0 4px 16px rgba(0,0,0,0.6), 0 0 0 2px rgba(255,207,86,0.08); }
          50%       { box-shadow: 0 4px 16px rgba(0,0,0,0.6), 0 0 0 6px rgba(255,207,86,0.25); }
        }
        @keyframes ac-cam-slide-in {
          from { opacity: 0; transform: translateX(20px) scale(0.95); }
          to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes ac-subtle-glow {
          0%, 100% { filter: drop-shadow(0 0 4px rgba(67,233,123,0.3)); }
          50%       { filter: drop-shadow(0 0 8px rgba(67,233,123,0.5)); }
        }
      `}</style>

      {/* ── FIXED HUD PILL (top-center) ─── */}
      <div
        style={{
          position: 'fixed',
          top: '14px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1500,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: isFinal
            ? 'rgba(28,6,6,0.96)'
            : warningCount > 0
            ? 'rgba(26,20,4,0.96)'
            : 'rgba(6,18,12,0.94)',
          border: `1.5px solid ${
            isFinal
              ? 'rgba(255,101,132,0.55)'
              : warningCount > 0
              ? 'rgba(255,207,86,0.45)'
              : 'rgba(67,233,123,0.35)'
          }`,
          borderRadius: '40px',
          padding: '6px 14px 6px 10px',
          backdropFilter: 'blur(14px)',
          boxShadow: '0 4px 24px rgba(0,0,0,0.45)',
          animation: 'ac-hud-in 0.4s ease',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        <span style={{ fontSize: '14px', lineHeight: 1 }}>{hudIcon}</span>
        <span
          style={{
            fontFamily: 'DM Sans, sans-serif',
            fontWeight: 600,
            fontSize: '11px',
            color: hudColor,
            letterSpacing: '0.2px',
          }}
        >
          {hudStatus}
        </span>
        <span style={{ color: 'rgba(255,255,255,0.10)', fontSize: '12px' }}>|</span>

        {/* Warning pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '9px',
                fontWeight: 700,
                fontFamily: 'monospace',
                transition: 'all 0.3s ease',
                background:
                  warningCount >= n
                    ? n === 3 ? '#ff6584' : n === 2 ? '#ff9a56' : '#ffcf56'
                    : 'rgba(255,255,255,0.06)',
                color: warningCount >= n ? '#111' : '#3a3a3a',
                boxShadow:
                  warningCount >= n
                    ? `0 0 6px ${n === 3 ? '#ff658440' : n === 2 ? '#ff9a5640' : '#ffcf5640'}`
                    : 'none',
              }}
            >
              {n}
            </span>
          ))}
          <span style={{ fontSize: '10px', color: '#444', fontFamily: 'DM Sans, sans-serif', marginLeft: '2px' }}>
            /{MAX_WARNINGS}
          </span>
        </div>
      </div>

      {/* ── WARNING TOAST (top-center, below HUD pill) ─── */}
      {showWarning && (
        <div
          style={{
            position: 'fixed',
            top: '60px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9998,
            background: 'linear-gradient(135deg, #1c0808 0%, #2a0f0f 100%)',
            border: '1.5px solid rgba(255,101,132,0.55)',
            borderRadius: '14px',
            padding: '12px 20px',
            boxShadow: '0 8px 32px rgba(255,101,132,0.22)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            animation: 'ac-slide-in 0.3s cubic-bezier(0.34,1.56,0.64,1)',
            minWidth: '280px',
            maxWidth: '440px',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontSize: '18px' }}>🚨</div>
          <p style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, color: '#ff6584', fontSize: '12px', margin: 0 }}>
            SUSPICIOUS ACTIVITY DETECTED
          </p>
          <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '11px', color: '#ffb3c0', margin: 0 }}>
            {warningMsg}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
            <span
              style={{
                background: 'rgba(255,101,132,0.15)',
                border: '1px solid rgba(255,101,132,0.3)',
                color: '#ff6584',
                fontFamily: 'monospace',
                fontSize: '10px',
                fontWeight: 700,
                padding: '2px 10px',
                borderRadius: '20px',
              }}
            >
              Warning {warningCount} / {MAX_WARNINGS}
            </span>
            {warningCount < MAX_WARNINGS && (
              <span style={{ color: '#777', fontSize: '10px', fontFamily: 'DM Sans, sans-serif' }}>
                Focus on the quiz.
              </span>
            )}
          </div>
          {warningCount === MAX_WARNINGS - 1 && (
            <p style={{ fontSize: '10px', color: '#ff9a56', fontFamily: 'DM Sans, sans-serif', margin: 0, fontWeight: 600 }}>
              ⚠️ One more violation & your quiz auto-submits!
            </p>
          )}
        </div>
      )}

      {/* ── AUTO-SUBMIT MODAL ─── */}
      {autoSubmitted && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(0,0,0,0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(10px)',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #1a0a0a, #2a0f18)',
              border: '2px solid rgba(255,101,132,0.5)',
              borderRadius: '24px',
              padding: '40px 48px',
              textAlign: 'center',
              boxShadow: '0 24px 80px rgba(255,101,132,0.3)',
              maxWidth: '400px',
            }}
          >
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚨</div>
            <h2 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, color: '#ff6584', fontSize: '22px', margin: '0 0 10px' }}>
              Quiz Auto-Submitted
            </h2>
            <p style={{ fontFamily: 'DM Sans, sans-serif', color: '#aaa', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
              {MAX_WARNINGS} violations were detected during your quiz.
              <br />Your answers have been automatically submitted.
            </p>
          </div>
        </div>
      )}

      {/* ── WEBCAM PREVIEW — top-RIGHT with creative design ─── */}
      <div
        style={{
          position: 'fixed',
          top: '80px',
          right: '24px',   // ← TOP-RIGHT position
          zIndex: 1400,
          borderRadius: '20px',
          overflow: 'hidden',
          width: '160px',
          height: '120px',
          border: `3px solid ${
            isFinal
              ? '#ff6584'
              : warningCount > 0
              ? '#ffcf56'
              : 'rgba(67,233,123,0.6)'
          }`,
          boxShadow: `0 8px 32px rgba(${
            isFinal
              ? '255,101,132'
              : warningCount > 0
              ? '255,207,86'
              : '67,233,123'
          },0.25), inset 0 1px 0 rgba(255,255,255,0.1)`,
          background: 'linear-gradient(135deg, #0a0a12 0%, #080810 100%)',
          animation: warningCount > 0 && !isFinal ? 'ac-cam-pulse 1.5s infinite' : 'ac-cam-slide-in 0.5s cubic-bezier(0.34,1.56,0.64,1)',
          backdropFilter: 'blur(10px)',
          transition: 'all 0.3s ease',
          transform: warningCount === 0 ? 'scale(1)' : 'scale(1.02)',
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transform: 'scaleX(-1)',
            opacity: webcamReady ? 1 : 0,
          }}
        />

        {/* Placeholder when cam is off */}
        {!webcamReady && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              background: 'linear-gradient(135deg, #0a0a12 0%, #080810 100%)',
            }}
          >
            <span style={{ fontSize: '24px' }}>📷</span>
            <span style={{ fontFamily: 'monospace', fontSize: '9px', color: '#666', fontWeight: 600, letterSpacing: '0.5px' }}>initializing…</span>
          </div>
        )}

        {/* LIVE / OFF badge - moved to top-right */}
        <div
          style={{
            position: 'absolute',
            top: '6px',
            right: '6px',
            background: webcamReady 
              ? 'linear-gradient(135deg, #cc2222 0%, #bb1111 100%)'
              : 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)',
            color: '#fff',
            fontSize: '8px',
            fontFamily: 'monospace',
            fontWeight: 700,
            padding: '3px 6px',
            borderRadius: '4px',
            letterSpacing: '0.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            boxShadow: webcamReady ? '0 0 8px rgba(204,34,34,0.4)' : 'none',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          {webcamReady && (
            <span
              style={{
                width: '5px',
                height: '5px',
                borderRadius: '50%',
                background: '#fff',
                display: 'inline-block',
                animation: 'ac-blink 1s infinite',
              }}
            />
          )}
          {webcamReady ? 'LIVE' : 'OFF'}
        </div>

        {/* Face + Phone detection status badge */}
        {webcamReady && (
          <div
            style={{
              position: 'absolute',
              bottom: '5px',
              left: '5px',
              right: '5px',
              display: 'flex',
              gap: '4px',
            }}
          >
            <div
              style={{
                flex: 1,
                background: faceDetReady 
                  ? 'linear-gradient(135deg, rgba(67,233,123,0.25) 0%, rgba(67,233,123,0.1) 100%)'
                  : 'linear-gradient(135deg, rgba(255,207,86,0.15) 0%, rgba(255,207,86,0.05) 100%)',
                border: `1.5px solid ${faceDetReady ? 'rgba(67,233,123,0.4)' : 'rgba(255,207,86,0.3)'}`,
                borderRadius: '5px',
                padding: '2px 4px',
                textAlign: 'center',
                fontSize: '7px',
                fontFamily: 'monospace',
                fontWeight: 700,
                color: faceDetReady ? '#43e97b' : '#ffcf56',
                boxShadow: faceDetReady ? '0 0 4px rgba(67,233,123,0.2)' : 'none',
                transition: 'all 0.3s ease',
              }}
            >
              {faceDetReady ? '👁 FACE' : '⏳ FACE'}
            </div>
            <div
              style={{
                flex: 1,
                background: phoneDetReady 
                  ? 'linear-gradient(135deg, rgba(67,233,123,0.25) 0%, rgba(67,233,123,0.1) 100%)'
                  : 'linear-gradient(135deg, rgba(255,207,86,0.15) 0%, rgba(255,207,86,0.05) 100%)',
                border: `1.5px solid ${phoneDetReady ? 'rgba(67,233,123,0.4)' : 'rgba(255,207,86,0.3)'}`,
                borderRadius: '5px',
                padding: '2px 4px',
                textAlign: 'center',
                fontSize: '7px',
                fontFamily: 'monospace',
                fontWeight: 700,
                color: phoneDetReady ? '#43e97b' : '#ffcf56',
                boxShadow: phoneDetReady ? '0 0 4px rgba(67,233,123,0.2)' : 'none',
                transition: 'all 0.3s ease',
              }}
            >
              {phoneDetReady ? '📱 PHONE' : '⏳ PHONE'}
            </div>
          </div>
        )}

        {/* Warning count badge */}
        {warningCount > 0 && (
          <div
            style={{
              position: 'absolute',
              bottom: '6px',
              right: '6px',
              background: isFinal 
                ? 'linear-gradient(135deg, #ff6584 0%, #ff4462 100%)'
                : 'linear-gradient(135deg, #ffcf56 0%, #ffb946 100%)',
              color: '#111',
              fontFamily: 'monospace',
              fontWeight: 700,
              fontSize: '10px',
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 0 12px ${isFinal ? 'rgba(255,101,132,0.4)' : 'rgba(255,207,86,0.3)'}`,
              border: '1.5px solid rgba(255,255,255,0.2)',
              animation: isFinal ? 'ac-blink 0.6s infinite' : 'none',
            }}
          >
            {warningCount}
          </div>
        )}
      </div>
    </>
  );
}
