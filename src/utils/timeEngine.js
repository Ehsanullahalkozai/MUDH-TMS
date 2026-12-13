const DAY_MS = 1000 * 60 * 60 * 24;

export function splitDaysToYMD(totalDays) {
  const daysNum = Math.max(0, Math.floor(Number(totalDays) || 0));
  const years = Math.floor(daysNum / 365);
  const remAfterYears = daysNum % 365;
  const months = Math.floor(remAfterYears / 30);
  const days = remAfterYears % 30;
  return { years, months, days, totalDays: daysNum };
}

export function formatFullYMD(totalDays, lang = 'ps') {
  const { years, months, days } = splitDaysToYMD(totalDays);
  if (lang === 'dr') {
    return `${years} سال، ${months} ماه و ${days} روز`;
  }
  if (lang === 'en') {
    return `${years}y, ${months}m, ${days}d`;
  }
  return `${years} کاله، ${months} میاشتې او ${days} ورځې`;
}

export function formatDurationExact(totalDays, lang = 'ps') {
  const { years, months, days } = splitDaysToYMD(totalDays);

  const parts = [];
  if (years > 0) {
    parts.push(lang === 'ps' ? `${years} کاله` : lang === 'dr' ? `${years} سال` : `${years}y`);
  }
  if (months > 0) {
    parts.push(lang === 'ps' ? `${months} میاشتې` : lang === 'dr' ? `${months} ماه` : `${months}m`);
  }
  if (days > 0 || parts.length === 0) {
    parts.push(lang === 'ps' ? `${days} ورځې` : lang === 'dr' ? `${days} روز` : `${days}d`);
  }

  const sep = lang === 'en' ? ', ' : ' او ';
  if (parts.length <= 1) return parts[0] || '';
  const last = parts.pop();
  return `${parts.join('، ')}${sep}${last}`;
}

export function calculateAutoEstimatedDays({ complexity = 'medium', areaSqm = 0 }) {
  let base = complexity === 'high' ? 15 : complexity === 'low' ? 3 : 7;
  const area = Number(areaSqm) || 0;
  if (area > 50000) base += 15;
  else if (area > 10000) base += 7;
  return base;
}

const INTERNAL_ROUTING_TYPES = new Set([
  'CLOCK_PAUSE',
  'CLOCK_RESUME',
  'TRACKING_APPROVED',
  'MINISTER_FLAGGED',
  'MINISTER_RESOLVED',
]);

export function analyzeDocumentTime(doc, steps = [], lang = 'ps') {
  const startRaw = doc.sent_date || doc.decree_date || doc.arrival_date || doc.created_at;
  const startMs = startRaw ? new Date(startRaw).getTime() : Date.now();

  const execStatus = (doc.execution_status || '').toLowerCase();
  const baseStatus = (doc.status || '').toLowerCase();
  const combinedRaw = execStatus || baseStatus;

  const isCompleted =
    Boolean(doc.completion_date) ||
    ['completed_ontime', 'completed_delayed', 'completed', 'done', 'verified_approved'].includes(combinedRaw) ||
    ['completed_ontime', 'completed_delayed', 'completed', 'done'].includes(baseStatus);

  const isPaused = combinedRaw === 'revision_paused' || baseStatus === 'revision_paused';
  const isVerifiedApproved = execStatus === 'verified_approved';
  const isFlaggedForMinister = execStatus === 'flagged_for_minister';

  const endMs = doc.completion_date ? new Date(doc.completion_date).getTime() : Date.now();
  const sortedSteps = Array.isArray(steps)
    ? [...steps].sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime())
    : [];

  // Calculate exact paused milliseconds from CLOCK_PAUSE / CLOCK_RESUME events
  let pausedMs = 0;
  let activePauseStart = null;
  for (const s of sortedSteps) {
    const rType = (s.routing_type || '').trim();
    const sTime = s.created_at ? new Date(s.created_at).getTime() : endMs;
    if (rType === 'CLOCK_PAUSE' && activePauseStart === null) {
      activePauseStart = sTime;
    } else if (rType === 'CLOCK_RESUME' && activePauseStart !== null) {
      pausedMs += Math.max(0, sTime - activePauseStart);
      activePauseStart = null;
    }
  }
  if (activePauseStart !== null) {
    pausedMs += Math.max(0, endMs - activePauseStart);
  }

  const rawElapsedMs = Math.max(0, endMs - startMs);
  const activeElapsedMs = Math.max(0, rawElapsedMs - pausedMs);
  const elapsedDays = Math.floor(activeElapsedMs / DAY_MS);
  const pausedDays = Math.floor(pausedMs / DAY_MS);

  let plannedDays = Number(doc.estimated_days) || 0;
  if (!plannedDays && doc.due_date && startRaw) {
    plannedDays = Math.max(1, Math.floor((new Date(doc.due_date).getTime() - startMs) / DAY_MS));
  }
  if (!plannedDays) plannedDays = 10;

  let delayDays = 0;
  if (doc.due_date) {
    const dueMs = new Date(doc.due_date + 'T23:59:59').getTime() + pausedMs;
    if (endMs > dueMs) {
      delayDays = Math.max(1, Math.floor((endMs - dueMs) / DAY_MS));
    }
  } else if (elapsedDays > plannedDays) {
    delayDays = elapsedDays - plannedDays;
  }

  const remainingDays = doc.due_date
    ? Math.max(0, Math.ceil((new Date(doc.due_date + 'T23:59:59').getTime() + pausedMs - endMs) / DAY_MS))
    : Math.max(0, plannedDays - elapsedDays);

  let bottleneckLabel = doc.current_stage || doc.sender_receiver || '—';
  let maxStepDays = 0;

  const directorateSteps = sortedSteps.filter((s) => !INTERNAL_ROUTING_TYPES.has((s.routing_type || '').trim()));
  if (directorateSteps.length > 0) {
    for (let i = 0; i < directorateSteps.length; i++) {
      const sStart = new Date(directorateSteps[i].created_at).getTime();
      const sEnd = i + 1 < directorateSteps.length ? new Date(directorateSteps[i + 1].created_at).getTime() : endMs;
      const d = Math.max(0, Math.floor((sEnd - sStart) / DAY_MS));
      if (d >= maxStepDays) {
        maxStepDays = d;
        bottleneckLabel = `${directorateSteps[i].to_entity} — ${directorateSteps[i].routing_type} (${formatFullYMD(d, lang)})`;
      }
    }
  } else {
    bottleneckLabel = `${doc.sender_receiver || '—'} (${formatFullYMD(elapsedDays, lang)})`;
  }

  const latestPauseStep = [...sortedSteps].reverse().find((s) => (s.routing_type || '').trim() === 'CLOCK_PAUSE');
  const latestFlagStep = [...sortedSteps].reverse().find((s) => (s.routing_type || '').trim() === 'MINISTER_FLAGGED');
  const latestApprovalStep = [...sortedSteps].reverse().find((s) => (s.routing_type || '').trim() === 'TRACKING_APPROVED');

  return {
    isCompleted,
    isPaused,
    isVerifiedApproved,
    isFlaggedForMinister,
    elapsedDays,
    elapsedFormatted: formatDurationExact(elapsedDays, lang),
    elapsedFullYMD: formatFullYMD(elapsedDays, lang),
    pausedDays,
    pausedFormatted: formatDurationExact(pausedDays, lang),
    pausedFullYMD: formatFullYMD(pausedDays, lang),
    plannedDays,
    plannedFormatted: formatDurationExact(plannedDays, lang),
    plannedFullYMD: formatFullYMD(plannedDays, lang),
    remainingDays,
    remainingFullYMD: formatFullYMD(remainingDays, lang),
    isDelayed: delayDays > 0 || baseStatus === 'completed_delayed' || execStatus === 'completed_delayed',
    delayDays,
    delayFormatted: formatDurationExact(delayDays, lang),
    delayFullYMD: formatFullYMD(delayDays, lang),
    bottleneckLabel,
    pauseReason: latestPauseStep?.instruction_note || '',
    flagReason: doc.delay_reason || latestFlagStep?.delay_reason || latestFlagStep?.instruction_note || '',
    approvedBy: latestApprovalStep?.digital_signature || '',
    approvedAt: latestApprovalStep?.created_at || '',
  };
}
