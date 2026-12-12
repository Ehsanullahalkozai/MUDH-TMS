export function formatDurationExact(totalDays, lang = 'ps') {
  const daysNum = Math.max(0, Math.floor(Number(totalDays) || 0));
  const years = Math.floor(daysNum / 365);
  const remAfterYears = daysNum % 365;
  const months = Math.floor(remAfterYears / 30);
  const days = remAfterYears % 30;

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

export function analyzeDocumentTime(doc, steps = [], lang = 'ps') {
  const startRaw = doc.sent_date || doc.decree_date || doc.arrival_date || doc.created_at;
  const startMs = startRaw ? new Date(startRaw).getTime() : Date.now();
  const isCompleted =
    Boolean(doc.completion_date) ||
    ['completed_ontime', 'completed_delayed', 'completed', 'done'].includes(
      (doc.execution_status || doc.status || '').toLowerCase()
    );

  const endMs = doc.completion_date ? new Date(doc.completion_date).getTime() : Date.now();
  const elapsedDays = Math.max(0, Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24)));

  let plannedDays = Number(doc.estimated_days) || 0;
  if (!plannedDays && doc.due_date && startRaw) {
    plannedDays = Math.max(1, Math.floor((new Date(doc.due_date).getTime() - startMs) / (1000 * 60 * 60 * 24)));
  }
  if (!plannedDays) plannedDays = 10;

  let delayDays = 0;
  if (doc.due_date) {
    const dueMs = new Date(doc.due_date + 'T23:59:59').getTime();
    if (endMs > dueMs) {
      delayDays = Math.max(1, Math.floor((endMs - dueMs) / (1000 * 60 * 60 * 24)));
    }
  } else if (elapsedDays > plannedDays) {
    delayDays = elapsedDays - plannedDays;
  }

  let bottleneckLabel = doc.current_stage || doc.sender_receiver || '—';
  let maxStepDays = 0;

  if (Array.isArray(steps) && steps.length > 0) {
    for (let i = 0; i < steps.length; i++) {
      const sStart = new Date(steps[i].created_at).getTime();
      const sEnd = i + 1 < steps.length ? new Date(steps[i + 1].created_at).getTime() : endMs;
      const d = Math.max(0, Math.floor((sEnd - sStart) / (1000 * 60 * 60 * 24)));
      if (d >= maxStepDays) {
        maxStepDays = d;
        bottleneckLabel = `${steps[i].to_entity} — ${steps[i].routing_type} (${formatDurationExact(d, lang)})`;
      }
    }
  } else {
    bottleneckLabel = `${doc.sender_receiver || '—'} (${formatDurationExact(elapsedDays, lang)})`;
  }

  return {
    isCompleted,
    elapsedDays,
    elapsedFormatted: formatDurationExact(elapsedDays, lang),
    plannedDays,
    plannedFormatted: formatDurationExact(plannedDays, lang),
    isDelayed: delayDays > 0,
    delayDays,
    delayFormatted: formatDurationExact(delayDays, lang),
    bottleneckLabel,
  };
}
