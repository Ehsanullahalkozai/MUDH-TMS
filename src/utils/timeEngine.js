export function calculateAutoEstimatedDays({ complexity = 'medium', areaSqm = 0, docType = 'مکتوب رسمي' }) {
  const area = Number(areaSqm) || 0;
  let baseDays = 10;
  if (docType.includes('استعلام') || docType.includes('درخواستی')) baseDays = 5;
  else if (docType.includes('حکم') || docType.includes('مصوبه')) baseDays = 12;

  const mult = complexity === 'high' ? 2.2 : complexity === 'low' ? 1 : 1.5;
  let areaExtra = 0;
  if (area > 0 && area <= 5000) areaExtra = 5;
  else if (area > 5000 && area <= 50000) areaExtra = 15;
  else if (area > 50000) areaExtra = 30;

  return Math.max(3, Math.round(baseDays * mult + areaExtra));
}

export function analyzeDocumentTime(doc, routingSteps = []) {
  const startStr = doc.sent_date || doc.decree_date || doc.arrival_date || doc.created_at?.split('T')[0];
  const startDate = startStr ? new Date(startStr) : new Date();

  const isCompleted =
    Boolean(doc.completion_date) ||
    ['completed_ontime', 'completed_delayed', 'completed', 'done'].includes(
      (doc.execution_status || doc.status || '').toLowerCase()
    );

  // Freeze clock at completion_date if completed; otherwise count up to today
  const endDate =
    isCompleted && doc.completion_date ? new Date(doc.completion_date) : new Date();

  const elapsedDays = Math.max(
    0,
    Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  );

  // Representative Nomination Delay Check (e.g., 31 days instead of 2 days = 29 days delay)
  let repTakenDays = null;
  let repDelayDays = 0;
  const repAllowed = Number(doc.rep_sla_days) || 2;
  if (doc.sent_date && doc.rep_nominated_date) {
    repTakenDays = Math.max(
      0,
      Math.floor((new Date(doc.rep_nominated_date) - new Date(doc.sent_date)) / (1000 * 60 * 60 * 24))
    );
    if (repTakenDays > repAllowed) repDelayDays = repTakenDays - repAllowed;
  }

  const plannedDays = Number(doc.estimated_days) || 15;
  const isDelayed = elapsedDays > plannedDays || repDelayDays > 0;
  const delayDays = Math.max(0, elapsedDays - plannedDays);

  // Find which directorate/step held the directive longest
  let bottleneckLabel = doc.sender_receiver || '—';
  let maxStepDays = elapsedDays;

  if (repDelayDays > 0) {
    bottleneckLabel = `${doc.sender_receiver || 'ریاست'} (معرفی نماینده: ${repTakenDays} روز)`;
    maxStepDays = repTakenDays;
  }

  if (routingSteps && routingSteps.length > 0) {
    routingSteps.forEach((step, idx) => {
      const sStart = new Date(step.created_at);
      const sEnd = step.completed_at
        ? new Date(step.completed_at)
        : idx + 1 < routingSteps.length
        ? new Date(routingSteps[idx + 1].created_at)
        : endDate;
      const d = Math.max(0, Math.floor((sEnd - sStart) / (1000 * 60 * 60 * 24)));
      if (d >= maxStepDays) {
        maxStepDays = d;
        bottleneckLabel = `${step.to_entity || 'ریاست'} (${d} روز)`;
      }
    });
  }

  return {
    isCompleted,
    elapsedDays,
    plannedDays,
    isDelayed,
    delayDays,
    repTakenDays,
    repDelayDays,
    bottleneckLabel,
    maxStepDays,
  };
}
