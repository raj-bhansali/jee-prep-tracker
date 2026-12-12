import { DEFAULT_SYLLABUS, SUBJECTS, STAGES } from '../data/jee-syllabus.js';

const STORAGE_KEY = 'jeeforge_state_v1';

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultState() {
  const targetDate = new Date();
  targetDate.setMonth(targetDate.getMonth() + 4);
  const isoTarget = targetDate.toISOString().slice(0, 10);

  return {
    version: 1,
    profile: {
      name: 'JEE Aspirant',
      targetExam: 'JEE Main + Advanced',
      targetDate: isoTarget,
      dailyQuestionGoal: 60
    },
    customTopics: [],
    progress: {}, // { [topicId]: { mastery, subtopics: number[], stages: string[], questionsSolved, questionsCorrect, targetQuestions, notes, updatedAt } }
    planner: [
      {
        id: 'plan-sample-1',
        title: 'Rotational Motion — Moment of Inertia & Rolling PYQs',
        topicId: 'phy-rotational',
        subject: 'physics',
        bucket: 'today',
        targetQuestions: 30,
        completedQuestions: 0,
        done: false,
        dueDate: getTodayISO()
      },
      {
        id: 'plan-sample-2',
        title: 'GOC & Isomerism — Acidic/Basic Strength Practice',
        topicId: 'chem-goc',
        subject: 'chemistry',
        bucket: 'today',
        targetQuestions: 40,
        completedQuestions: 0,
        done: false,
        dueDate: getTodayISO()
      },
      {
        id: 'plan-sample-3',
        title: 'Definite Integration — King Property Drills',
        topicId: 'math-integration',
        subject: 'maths',
        bucket: 'this-week',
        targetQuestions: 35,
        completedQuestions: 0,
        done: false,
        dueDate: getTodayISO()
      }
    ],
    practiceLogs: [] // { id, date, topicId, topicName, subject, attempted, correct, durationMins }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const def = createDefaultState();
    return {
      ...def,
      ...parsed,
      profile: { ...def.profile, ...(parsed.profile || {}) },
      customTopics: Array.isArray(parsed.customTopics) ? parsed.customTopics : [],
      progress: parsed.progress || {},
      planner: Array.isArray(parsed.planner) ? parsed.planner : def.planner,
      practiceLogs: Array.isArray(parsed.practiceLogs) ? parsed.practiceLogs : []
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save state:', err);
  }
}

export function getAllTopics(state) {
  return [...DEFAULT_SYLLABUS, ...(state.customTopics || [])];
}

export function getTopicProgress(state, topic) {
  const p = (state.progress && state.progress[topic.id]) || {};
  return {
    mastery: p.mastery || 'not-started',
    subtopics: Array.isArray(p.subtopics) ? p.subtopics : [],
    stages: Array.isArray(p.stages) ? p.stages : [],
    questionsSolved: Number(p.questionsSolved || 0),
    questionsCorrect: Number(p.questionsCorrect || 0),
    targetQuestions: Number(p.targetQuestions || topic.targetQuestions || 100),
    notes: p.notes || '',
    updatedAt: p.updatedAt || null
  };
}

export function computeTopicCoveragePct(topic, prog) {
  const totalSubs = Math.max(1, (topic.subtopics || []).length);
  const subsRatio = Math.min(1, prog.subtopics.length / totalSubs);
  const stagesRatio = Math.min(1, prog.stages.length / STAGES.length);
  const qTarget = Math.max(1, prog.targetQuestions || topic.targetQuestions || 100);
  const qRatio = Math.min(1, prog.questionsSolved / qTarget);

  // Weighted blend: 40% subtopics, 30% study stages, 30% question practice
  return Math.round((subsRatio * 0.4 + stagesRatio * 0.3 + qRatio * 0.3) * 100);
}

export function computeAnalytics(state) {
  const topics = getAllTopics(state);
  const bySubject = {};
  for (const s of SUBJECTS) {
    bySubject[s.id] = {
      id: s.id,
      name: s.name,
      color: s.color,
      totalChapters: 0,
      coveredChapters: 0, // practicing, needs-revision, or mastered
      masteredChapters: 0,
      totalSubtopics: 0,
      doneSubtopics: 0,
      pyqDoneChapters: 0,
      questionsSolved: 0,
      questionsCorrect: 0,
      targetQuestions: 0,
      coverageSum: 0,
      avgCoveragePct: 0
    };
  }

  let highTotal = 0;
  let highCovered = 0;

  for (const topic of topics) {
    const prog = getTopicProgress(state, topic);
    const bucket = bySubject[topic.subject];
    if (!bucket) continue;

    const cov = computeTopicCoveragePct(topic, prog);
    bucket.totalChapters += 1;
    bucket.coverageSum += cov;
    if (prog.mastery === 'mastered') bucket.masteredChapters += 1;
    if (['practicing', 'needs-revision', 'mastered'].includes(prog.mastery) || cov >= 50) {
      bucket.coveredChapters += 1;
    }
    bucket.totalSubtopics += (topic.subtopics || []).length;
    bucket.doneSubtopics += prog.subtopics.length;
    if (prog.stages.includes('pyq')) bucket.pyqDoneChapters += 1;
    bucket.questionsSolved += prog.questionsSolved;
    bucket.questionsCorrect += prog.questionsCorrect;
    bucket.targetQuestions += prog.targetQuestions;

    if (topic.weightage === 'High') {
      highTotal += 1;
      if (prog.mastery === 'mastered' || cov >= 65) highCovered += 1;
    }
  }

  let totalChapters = 0;
  let coveredChapters = 0;
  let masteredChapters = 0;
  let totalSubtopics = 0;
  let doneSubtopics = 0;
  let pyqDoneChapters = 0;
  let questionsSolved = 0;
  let questionsCorrect = 0;
  let targetQuestions = 0;
  let coverageSum = 0;

  for (const key of Object.keys(bySubject)) {
    const b = bySubject[key];
    b.avgCoveragePct = b.totalChapters ? Math.round(b.coverageSum / b.totalChapters) : 0;
    b.accuracyPct = b.questionsSolved ? Math.round((b.questionsCorrect / b.questionsSolved) * 100) : 0;
    totalChapters += b.totalChapters;
    coveredChapters += b.coveredChapters;
    masteredChapters += b.masteredChapters;
    totalSubtopics += b.totalSubtopics;
    doneSubtopics += b.doneSubtopics;
    pyqDoneChapters += b.pyqDoneChapters;
    questionsSolved += b.questionsSolved;
    questionsCorrect += b.questionsCorrect;
    targetQuestions += b.targetQuestions;
    coverageSum += b.coverageSum;
  }

  const overallCoveragePct = totalChapters ? Math.round(coverageSum / totalChapters) : 0;
  const accuracyPct = questionsSolved ? Math.round((questionsCorrect / questionsSolved) * 100) : 0;
  const highWeightagePct = highTotal ? Math.round((highCovered / highTotal) * 100) : 0;

  // Daily streak & today's count
  const today = getTodayISO();
  const dailyMap = {};
  for (const log of state.practiceLogs || []) {
    dailyMap[log.date] = (dailyMap[log.date] || 0) + Number(log.attempted || 0);
  }
  const todayQuestions = dailyMap[today] || 0;

  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if ((dailyMap[iso] || 0) > 0) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  // Last 14 days activity
  const last14Days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    last14Days.push({
      date: iso,
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      questions: dailyMap[iso] || 0
    });
  }

  return {
    bySubject,
    totalChapters,
    coveredChapters,
    masteredChapters,
    totalSubtopics,
    doneSubtopics,
    pyqDoneChapters,
    questionsSolved,
    questionsCorrect,
    targetQuestions,
    overallCoveragePct,
    accuracyPct,
    highTotal,
    highCovered,
    highWeightagePct,
    todayQuestions,
    streak,
    last14Days
  };
}
