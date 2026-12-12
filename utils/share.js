import { computeAnalytics, getAllTopics, getTopicProgress } from './store.js';

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressString(str) {
  const input = new TextEncoder().encode(str);
  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(input);
    writer.close();
    const compressed = await new Response(cs.readable).arrayBuffer();
    return 'z.' + toBase64Url(new Uint8Array(compressed));
  }
  return 'r.' + toBase64Url(input);
}

async function decompressString(token) {
  if (token.startsWith('z.') && typeof DecompressionStream !== 'undefined') {
    const bytes = fromBase64Url(token.slice(2));
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new TextDecoder().decode(out);
  }
  const raw = token.startsWith('r.') ? token.slice(2) : token;
  return new TextDecoder().decode(fromBase64Url(raw));
}

export function buildCompactSnapshot(state) {
  // Strip empty defaults to keep share URLs short
  const compactProgress = {};
  for (const [id, p] of Object.entries(state.progress || {})) {
    if (
      p.mastery !== 'not-started' ||
      (p.subtopics && p.subtopics.length > 0) ||
      (p.stages && p.stages.length > 0) ||
      Number(p.questionsSolved || 0) > 0
    ) {
      compactProgress[id] = {
        m: p.mastery || 'not-started',
        sub: p.subtopics || [],
        st: p.stages || [],
        qs: Number(p.questionsSolved || 0),
        qc: Number(p.questionsCorrect || 0),
        tq: p.targetQuestions
      };
    }
  }

  return {
    v: 1,
    p: state.profile,
    ct: state.customTopics || [],
    pr: compactProgress,
    pl: (state.planner || []).slice(0, 25),
    sAt: new Date().toISOString()
  };
}

export function expandSnapshot(snap) {
  if (!snap || snap.v !== 1) throw new Error('Unsupported share snapshot format');
  const progress = {};
  for (const [id, c] of Object.entries(snap.pr || {})) {
    progress[id] = {
      mastery: c.m || 'not-started',
      subtopics: Array.isArray(c.sub) ? c.sub : [],
      stages: Array.isArray(c.st) ? c.st : [],
      questionsSolved: Number(c.qs || 0),
      questionsCorrect: Number(c.qc || 0),
      targetQuestions: c.tq ? Number(c.tq) : undefined,
      notes: ''
    };
  }
  return {
    version: 1,
    profile: snap.p || { name: 'Friend', targetExam: 'JEE Main + Advanced', targetDate: '', dailyQuestionGoal: 60 },
    customTopics: Array.isArray(snap.ct) ? snap.ct : [],
    progress,
    planner: Array.isArray(snap.pl) ? snap.pl : [],
    practiceLogs: [],
    sharedAt: snap.sAt
  };
}

export async function encodeShareToken(state) {
  const snap = buildCompactSnapshot(state);
  return compressString(JSON.stringify(snap));
}

export async function decodeShareToken(tokenOrUrl) {
  let token = tokenOrUrl.trim();
  const hashIdx = token.indexOf('#share=');
  if (hashIdx !== -1) {
    token = token.slice(hashIdx + 7);
  } else if (token.startsWith('share=')) {
    token = token.slice(6);
  }
  const json = await decompressString(token);
  return expandSnapshot(JSON.parse(json));
}

export function buildShareSummaryText(state) {
  const a = computeAnalytics(state);
  const { physics, chemistry, maths } = a.bySubject;
  const daysLeft = state.profile.targetDate
    ? Math.max(0, Math.ceil((new Date(state.profile.targetDate) - new Date()) / 86400000))
    : null;

  return [
    `JEE Prep Progress — ${state.profile.name} (${state.profile.targetExam})`,
    daysLeft !== null ? `Target Countdown: ${daysLeft} days left` : null,
    `Overall Syllabus Readiness: ${a.overallCoveragePct}% (${a.masteredChapters}/${a.totalChapters} chapters mastered, ${a.coveredChapters}/${a.totalChapters} covered)`,
    `Questions Practiced: ${a.questionsSolved} solved (${a.accuracyPct}% accuracy) | PYQs: ${a.pyqDoneChapters}/${a.totalChapters} chapters`,
    `• Physics: ${physics.avgCoveragePct}% | ${physics.questionsSolved} Qs | ${physics.masteredChapters}/${physics.totalChapters} mastered`,
    `• Chemistry: ${chemistry.avgCoveragePct}% | ${chemistry.questionsSolved} Qs | ${chemistry.masteredChapters}/${chemistry.totalChapters} mastered`,
    `• Mathematics: ${maths.avgCoveragePct}% | ${maths.questionsSolved} Qs | ${maths.masteredChapters}/${maths.totalChapters} mastered`,
    `High-Weightage Coverage: ${a.highCovered}/${a.highTotal} chapters (${a.highWeightagePct}%)`
  ]
    .filter(Boolean)
    .join('\n');
}

export function renderProgressCardDataUrl(state) {
  const a = computeAnalytics(state);
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 1200, 675);
  grad.addColorStop(0, '#0b1020');
  grad.addColorStop(0.55, '#121933');
  grad.addColorStop(1, '#1a1438');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 675);

  // Subtle glow accents
  const glow1 = ctx.createRadialGradient(220, 140, 10, 220, 140, 340);
  glow1.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  glow1.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 1200, 675);

  const glow2 = ctx.createRadialGradient(980, 520, 10, 980, 520, 360);
  glow2.addColorStop(0, 'rgba(167, 139, 250, 0.18)');
  glow2.addColorStop(1, 'rgba(167, 139, 250, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 1200, 675);

  // Outer card frame
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  roundRect(ctx, 36, 36, 1128, 603, 24);
  ctx.stroke();

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px Inter, Segoe UI, sans-serif';
  ctx.fillText('JEEFORGE • PREP & PRACTICE REPORT', 76, 92);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 42px Inter, Segoe UI, sans-serif';
  ctx.fillText(state.profile.name || 'JEE Aspirant', 76, 144);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 20px Inter, Segoe UI, sans-serif';
  const daysLeft = state.profile.targetDate
    ? Math.max(0, Math.ceil((new Date(state.profile.targetDate) - new Date()) / 86400000))
    : null;
  const subLine = `${state.profile.targetExam}${daysLeft !== null ? `  •  ${daysLeft} days to target` : ''}`;
  ctx.fillText(subLine, 76, 178);

  // Overall progress pill on top right
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(ctx, 845, 76, 275, 116, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56,189,248,0.35)';
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 15px Inter, Segoe UI, sans-serif';
  ctx.fillText('OVERALL READINESS', 872, 110);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 48px Inter, Segoe UI, sans-serif';
  ctx.fillText(`${a.overallCoveragePct}%`, 872, 166);

  // KPI Tiles
  const kpis = [
    { label: 'Chapters Mastered', val: `${a.masteredChapters}/${a.totalChapters}`, sub: `${a.coveredChapters} covered` },
    { label: 'Subtopics Done', val: `${a.doneSubtopics}/${a.totalSubtopics}`, sub: `${Math.round((a.doneSubtopics / Math.max(1, a.totalSubtopics)) * 100)}% syllabus` },
    { label: 'Questions Practiced', val: `${a.questionsSolved}`, sub: `${a.accuracyPct}% accuracy` },
    { label: 'PYQ Chapters', val: `${a.pyqDoneChapters}/${a.totalChapters}`, sub: `${a.highWeightagePct}% high-yield` }
  ];

  kpis.forEach((k, i) => {
    const x = 76 + i * 268;
    const y = 224;
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    roundRect(ctx, x, y, 248, 124, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 15px Inter, Segoe UI, sans-serif';
    ctx.fillText(k.label, x + 20, y + 34);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 34px Inter, Segoe UI, sans-serif';
    ctx.fillText(k.val, x + 20, y + 80);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '500 14px Inter, Segoe UI, sans-serif';
    ctx.fillText(k.sub, x + 20, y + 106);
  });

  // Subject breakdown bars
  const subjects = [a.bySubject.physics, a.bySubject.chemistry, a.bySubject.maths];
  subjects.forEach((s, i) => {
    const y = 392 + i * 74;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 20px Inter, Segoe UI, sans-serif';
    ctx.fillText(s.name, 76, y + 18);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 16px Inter, Segoe UI, sans-serif';
    ctx.fillText(`${s.masteredChapters}/${s.totalChapters} mastered  •  ${s.questionsSolved} Qs solved`, 240, y + 18);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 20px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${s.avgCoveragePct}%`, 1120, y + 18);
    ctx.textAlign = 'left';

    // Track
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, 76, y + 32, 1044, 16, 8);
    ctx.fill();

    // Fill
    const fillW = Math.max(12, Math.round((1044 * s.avgCoveragePct) / 100));
    ctx.fillStyle = s.color;
    roundRect(ctx, 76, y + 32, fillW, 16, 8);
    ctx.fill();
  });

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '500 14px Inter, Segoe UI, sans-serif';
  ctx.fillText(`Generated on ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`, 76, 616);

  return canvas.toDataURL('image/png');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function getMasteredTopicsList(state, limit = 8) {
  return getAllTopics(state)
    .filter((t) => getTopicProgress(state, t).mastery === 'mastered')
    .slice(0, limit);
}
