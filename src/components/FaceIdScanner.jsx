import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, RefreshCw, ScanFace, AlertTriangle, X } from 'lucide-react';
import {
  analyzeVideoFrame,
  averageDescriptors,
  compareFaceDescriptors,
  computeMotionDelta,
  isCameraSupported,
} from '../utils/faceIdEngine.js';

export default function FaceIdScanner({
  mode = 'verify', // 'enroll' | 'verify'
  storedDescriptor = null,
  lang = 'ps',
  dark = true,
  disabled = false,
  onEnrolled,
  onVerified,
  onFailed,
  onCancel,
}) {
  const isPs = lang === 'ps';
  const isEn = lang === 'en';

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const activeRef = useRef(true);

  const [phase, setPhase] = useState('starting'); // 'starting' | 'scanning' | 'matched' | 'error'
  const [progress, setProgress] = useState(0);
  const [guidance, setGuidance] = useState('');
  const [errorText, setErrorText] = useState('');
  const [runId, setRunId] = useState(0);

  const stopCamera = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    activeRef.current = true;
    if (disabled) {
      stopCamera();
      return () => {
        activeRef.current = false;
        stopCamera();
      };
    }

    if (!isCameraSupported()) {
      setPhase('error');
      setErrorText(
        isPs
          ? 'په دې براوزر یا وسیله کې د کمپیوتر کامرې ملاتړ نشته.'
          : isEn
          ? 'Camera access is not supported in this browser.'
          : 'دسترسی به دوربین در این مرورگر پشتیبانی نمی‌شود.'
      );
      return () => {
        activeRef.current = false;
        stopCamera();
      };
    }

    let cancelled = false;

    const startScanner = async () => {
      stopCamera();
      setPhase('starting');
      setProgress(0);
      setErrorText('');
      setGuidance(
        isPs
          ? 'د کمپیوتر کامره فعالیږي...'
          : isEn
          ? 'Starting computer camera...'
          : 'در حال فعال‌سازی دوربین کمپیوتر...'
      );

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });

        if (cancelled || !activeRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
          } catch {}
        }

        setPhase('scanning');
        setGuidance(
          mode === 'enroll'
            ? isPs
              ? 'مخ مو په دایره کې سم برابر کړئ...'
              : isEn
              ? 'Center your face inside the circle...'
              : 'چهره خود را در مرکز دایره قرار دهید...'
            : isPs
            ? 'کامرې ته وګورئ — د مخ پېژندنه روانه ده...'
            : isEn
            ? 'Look at the camera — verifying Face ID...'
            : 'به دوربین نگاه کنید — در حال تشخیص چهره...'
        );

        const capturedDescriptors = [];
        let prevMotionFrame = null;
        let livenessPassed = false;
        let consecutiveMatches = 0;
        const startedAt = Date.now();

        timerRef.current = setInterval(async () => {
          if (cancelled || !activeRef.current || !videoRef.current) return;

          // Timeout after 12 seconds in verify mode so camera isn't stuck indefinitely
          if (mode === 'verify' && Date.now() - startedAt > 12000) {
            stopCamera();
            setPhase('error');
            const msg = isPs
              ? 'مخ سم ونه پېژندل شو. رڼا وګورئ او بیا هڅه وکړئ.'
              : isEn
              ? 'Face ID did not match in time. Check lighting and retry.'
              : 'چهره به‌موقع شناسایی نشد. نور را بررسی کرده و دوباره تلاش کنید.';
            setErrorText(msg);
            if (onFailed) onFailed(msg);
            return;
          }

          const res = await analyzeVideoFrame(videoRef.current);
          if (!res.ok) {
            if (res.reason === 'too_dark') {
              setGuidance(
                isPs
                  ? 'رڼا ډېره کمه ده — مهرباني وکړئ رڼا زیاته کړئ'
                  : isEn
                  ? 'Too dark — please increase lighting'
                  : 'نور بسیار کم است — لطفاً روشنایی را بیشتر کنید'
              );
            } else if (res.reason === 'too_bright') {
              setGuidance(
                isPs
                  ? 'رڼا ډېره تېزه ده — مستقیمه رڼا کمه کړئ'
                  : isEn
                  ? 'Too bright — reduce direct glare'
                  : 'نور بیش از حد زیاد است'
              );
            } else if (res.reason === 'no_face' || res.reason === 'no_detail') {
              setGuidance(
                isPs
                  ? 'مهرباني وکړئ خپل مخ په بشپړ ډول په دایره کې راولئ'
                  : isEn
                  ? 'Position your face clearly inside the oval'
                  : 'لطفاً چهره خود را کاملاً در داخل دایره قرار دهید'
              );
            }
            return;
          }

          if (prevMotionFrame) {
            const delta = computeMotionDelta(prevMotionFrame, res.motionFrame);
            if (delta >= 0.12) {
              livenessPassed = true;
            }
          }
          prevMotionFrame = res.motionFrame;

          if (mode === 'enroll') {
            capturedDescriptors.push(res.descriptor);
            const pct = Math.min(95, Math.round((capturedDescriptors.length / 4) * 100));
            setProgress(pct);
            setGuidance(
              isPs
                ? `د مخ سکین روان دی (${capturedDescriptors.length}/۴)... لږ صبر وکړئ`
                : isEn
                ? `Scanning face (${capturedDescriptors.length}/4)... Hold steady`
                : `اسکن چهره (${capturedDescriptors.length}/۴)... ثابت بمانید`
            );

            if (capturedDescriptors.length >= 4 && livenessPassed) {
              const template = averageDescriptors(capturedDescriptors);
              stopCamera();
              setProgress(100);
              setPhase('matched');
              setGuidance(
                isPs
                  ? '✓ ستاسو د کمپیوتر Face ID په بریالیتوب سره ثبت شو!'
                  : isEn
                  ? '✓ Computer Face ID enrolled successfully!'
                  : '✓ تشخیص چهره کمپیوتر با موفقیت ثبت شد!'
              );
              setTimeout(() => {
                if (activeRef.current && onEnrolled) {
                  onEnrolled(JSON.stringify(template));
                }
              }, 450);
            }
          } else {
            // Verify mode
            const similarity = compareFaceDescriptors(storedDescriptor, res.descriptor);
            const pct = Math.max(15, Math.min(99, Math.round(((similarity - 0.55) / 0.35) * 100)));
            setProgress(pct);

            if (similarity >= 0.85 && (livenessPassed || similarity >= 0.88)) {
              consecutiveMatches += 1;
              setGuidance(
                isPs
                  ? '✓ مخ وپېژندل شو — سیسټم خلاصیږي...'
                  : isEn
                  ? '✓ Face recognized — unlocking...'
                  : '✓ چهره تأیید شد — در حال باز شدن...'
              );

              if (consecutiveMatches >= 2 || similarity >= 0.9) {
                stopCamera();
                setProgress(100);
                setPhase('matched');
                setTimeout(() => {
                  if (activeRef.current && onVerified) {
                    onVerified(similarity);
                  }
                }, 350);
              }
            } else {
              consecutiveMatches = 0;
              setGuidance(
                isPs
                  ? 'مخ په دایره کې سم برابر کړئ او کامرې ته وګورئ...'
                  : isEn
                  ? 'Align your face in the circle and look at camera...'
                  : 'چهره خود را در مرکز دایره تنظیم کنید...'
              );
            }
          }
        }, 380);
      } catch (err) {
        if (cancelled) return;
        stopCamera();
        setPhase('error');
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorText(
            isPs
              ? 'د براوزر لخوا د کامرې اجازه رد شوه. مهرباني وکړئ د پته بار (Address Bar) څخه کامرې ته اجازه ورکړئ.'
              : isEn
              ? 'Camera permission denied. Please allow camera access in your browser.'
              : 'اجازه دسترسی به دوربین داده نشد. لطفاً در مرورگر اجازه دوربین را فعال کنید.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorText(
            isPs
              ? 'ستاسو په کمپیوتر کې فعاله کامره (Webcam) ونه موندل شوه.'
              : isEn
              ? 'No webcam detected on this computer.'
              : 'دوربین فعال (Webcam) در این کمپیوتر یافت نشد.'
          );
        } else {
          setErrorText(
            err?.message ||
              (isPs ? 'د کامرې په فعالولو کې ستونزه راغله.' : 'Could not open camera.')
          );
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      activeRef.current = false;
      stopCamera();
    };
  }, [mode, disabled, runId]);

  const ringColor =
    phase === 'matched'
      ? '#10B981'
      : phase === 'error'
      ? '#EF4444'
      : '#E5C158';

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center">
      {/* Circular Face ID Viewfinder */}
      <div className="relative flex h-56 w-56 items-center justify-center">
        <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 224 224">
          <circle
            cx="112"
            cy="112"
            r={radius}
            fill="none"
            stroke={dark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)'}
            strokeWidth="6"
          />
          <circle
            cx="112"
            cy="112"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-300"
          />
        </svg>

        <div className="relative h-48 w-48 overflow-hidden rounded-full border-2 border-[#C8A24A]/50 bg-[#061428] shadow-inner">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full -scale-x-100 object-cover transition-opacity duration-300 ${
              phase === 'scanning' || phase === 'matched' ? 'opacity-100' : 'opacity-25'
            }`}
          />

          {/* Face oval guide frame */}
          {phase === 'scanning' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-32 w-24 rounded-full border-2 border-dashed border-[#E5C158]/80 shadow-[0_0_20px_rgba(229,193,88,0.2)]" />
            </div>
          )}

          {phase === 'starting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#061428]/80 text-[#E5C158]">
              <Camera size={32} className="animate-pulse" />
            </div>
          )}

          {phase === 'matched' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-emerald-950/75 text-emerald-300">
              <CheckCircle2 size={54} />
            </div>
          )}

          {phase === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-950/75 p-4 text-red-200">
              <AlertTriangle size={40} />
            </div>
          )}
        </div>
      </div>

      {/* Guidance / Status Text */}
      <div className="mt-3 max-w-sm space-y-2">
        {phase === 'error' ? (
          <p className={`text-xs font-bold ${dark ? 'text-red-300' : 'text-red-700'}`}>{errorText}</p>
        ) : (
          <div className="flex items-center justify-center gap-1.5">
            <ScanFace size={15} className={phase === 'matched' ? 'text-emerald-400' : 'text-[#E5C158]'} />
            <p className={`text-xs font-extrabold ${dark ? 'text-sky-100' : 'text-slate-800'}`}>{guidance}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {phase === 'error' && !disabled && (
            <button
              type="button"
              onClick={() => setRunId((r) => r + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5C158] px-4 py-2 text-xs font-extrabold text-[#082C56] shadow hover:brightness-105"
            >
              <RefreshCw size={14} />
              <span>{isPs ? 'کامره بیا پیلول' : isEn ? 'Retry Face ID' : 'تلاش مجدد دوربین'}</span>
            </button>
          )}

          {onCancel && (
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onCancel();
              }}
              className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                dark
                  ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <X size={14} />
              <span>{isPs ? 'لغوه کول' : isEn ? 'Cancel' : 'لغو'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
