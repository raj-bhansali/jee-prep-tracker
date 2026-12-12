import { SUBJECTS, STAGES, MASTERY_LEVELS } from './data/jee-syllabus.js';
import {
  loadState,
  saveState,
  createDefaultState,
  getAllTopics,
  getTopicProgress,
  computeTopicCoveragePct,
  computeAnalytics,
  getTodayISO
} from './utils/store.js';
import {
  encodeShareToken,
  decodeShareToken,
  buildShareSummaryText,
  renderProgressCardDataUrl,
  getMasteredTopicsList
} from './utils/share.js';

let myState = loadState();
let sharedState = null; // non-null when viewing #share=...
let compareFriendState = null; // used in Share & Friends comparison

let ui = {
  activeTab: 'overview',
  expandedTopicIds: new Set(),
  filters: {
    search: '',
    subject: 'all',
    cls: 'all',
    weightage: 'all',
    mastery: 'all'
  },
  timer: {
    topicId: 'phy-rotational',
    durationMins: 45,
    remainingSecs: 45 * 60,
    running: false,
    intervalId: null
  },
  lastShareUrl: ''
};

// ---------- Helpers ----------
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function activeState() {
  return sharedState || myState;
}

function isReadOnly() {
  return Boolean(sharedState);
}

function subjectMeta(subjectId) {
  return SUBJECTS.find((s) => s.id === subjectId) || SUBJECTS[0];
}

function masteryBadgeClass(mastery) {
  if (mastery === 'mastered') return 'badge-mastered';
  if (mastery === 'practicing') return 'badge-practicing';
  if (mastery === 'needs-revision') return 'badge-revision';
  if (mastery === 'learning') return 'badge-learning';
  return '';
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3200);
}

function persistAndRender() {
  if (!isReadOnly()) {
    saveState(myState);
  }
  renderApp();
}

function formatClock(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function daysUntilTarget(isoDate) {
  if (!isoDate) return null;
  const diff = new Date(isoDate + 'T00:00:00') - new Date();
  return Math.max(0, Math.ceil(diff / 86400000));
}

// ---------- Mutators (My State) ----------
function ensureTopicProgress(topic) {
  if (!myState.progress[topic.id]) {
    myState.progress[topic.id] = {
      mastery: 'not-started',
      subtopics: [],
      stages: [],
      questionsSolved: 0,
      questionsCorrect: 0,
      targetQuestions: topic.targetQuestions || 100,
      notes: '',
      updatedAt: new Date().toISOString()
    };
  }
  return myState.progress[topic.id];
}

function toggleSubtopic(topicId, idx) {
  if (isReadOnly()) return;
  const topic = getAllTopics(myState).find((t) => t.id === topicId);
  if (!topic) return;
  const prog = ensureTopicProgress(topic);
  const exists = prog.subtopics.includes(idx);
  prog.subtopics = exists ? prog.subtopics.filter((i) => i !== idx) : [...prog.subtopics, idx];
  if (prog.mastery === 'not-started' && prog.subtopics.length > 0) {
    prog.mastery = 'learning';
  }
  prog.updatedAt = new Date().toISOString();
  persistAndRender();
}

function toggleStage(topicId, stageId) {
  if (isReadOnly()) return;
  const topic = getAllTopics(myState).find((t) => t.id === topicId);
  if (!topic) return;
  const prog = ensureTopicProgress(topic);
  const exists = prog.stages.includes(stageId);
  prog.stages = exists ? prog.stages.filter((s) => s !== stageId) : [...prog.stages, stageId];
  if (prog.mastery === 'not-started' && prog.stages.length > 0) {
    prog.mastery = 'learning';
  }
  prog.updatedAt = new Date().toISOString();
  persistAndRender();
}

function setMastery(topicId, mastery) {
  if (isReadOnly()) return;
  const topic = getAllTopics(myState).find((t) => t.id === topicId);
  if (!topic) return;
  const prog = ensureTopicProgress(topic);
  prog.mastery = mastery;
  prog.updatedAt = new Date().toISOString();
  persistAndRender();
}

function logQuestionsForTopic(topicId, attempted, correct, durationMins = 0, planItemId = null) {
  if (isReadOnly()) return;
  const topic = getAllTopics(myState).find((t) => t.id === topicId);
  if (!topic) return;
  const att = Math.max(0, Math.round(Number(attempted) || 0));
  const cor = Math.max(0, Math.min(att, Math.round(Number(correct) || 0)));
  if (att === 0) return;

  const prog = ensureTopicProgress(topic);
  prog.questionsSolved += att;
  prog.questionsCorrect += cor;
  if (prog.mastery === 'not-started' || prog.mastery === 'learning') {
    prog.mastery = 'practicing';
  }
  prog.updatedAt = new Date().toISOString();

  myState.practiceLogs.unshift({
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    date: getTodayISO(),
    topicId: topic.id,
    topicName: topic.name,
    subject: topic.subject,
    attempted: att,
    correct: cor,
    durationMins: Math.max(0, Math.round(Number(durationMins) || 0))
  });
  myState.practiceLogs = myState.practiceLogs.slice(0, 250);

  if (planItemId) {
    const item = myState.planner.find((p) => p.id === planItemId);
    if (item) {
      item.completedQuestions = (item.completedQuestions || 0) + att;
      if (item.targetQuestions && item.completedQuestions >= item.targetQuestions) {
        item.done = true;
      }
    }
  }

  persistAndRender();
  showToast(`Logged ${att} Qs (${cor} correct) for ${topic.name}`);
}

function addPlanTask({ title, topicId, bucket, targetQuestions }) {
  if (isReadOnly()) return;
  const topic = getAllTopics(myState).find((t) => t.id === topicId);
  myState.planner.unshift({
    id: 'plan-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    title: title.trim() || (topic ? `${topic.name} Practice` : 'Study Task'),
    topicId: topic ? topic.id : '',
    subject: topic ? topic.subject : 'physics',
    bucket: bucket || 'today',
    targetQuestions: Math.max(0, Number(targetQuestions) || 0),
    completedQuestions: 0,
    done: false,
    dueDate: getTodayISO()
  });
  persistAndRender();
  showToast('Added to study plan');
}

function autoPlanBalancedSprint() {
  if (isReadOnly()) return;
  const topics = getAllTopics(myState);
  const existingTopicIds = new Set(myState.planner.filter((p) => !p.done).map((p) => p.topicId));
  let added = 0;

  for (const subj of SUBJECTS) {
    const candidates = topics
      .filter((t) => t.subject === subj.id && !existingTopicIds.has(t.id))
      .map((t) => ({ topic: t, prog: getTopicProgress(myState, t) }))
      .filter(({ prog }) => prog.mastery !== 'mastered')
      .sort((a, b) => {
        const wScore = (w) => (w === 'High' ? 3 : w === 'Medium' ? 2 : 1);
        return wScore(b.topic.weightage) - wScore(a.topic.weightage) ||
          computeTopicCoveragePct(a.topic, a.prog) - computeTopicCoveragePct(b.topic, b.prog);
      });

    if (candidates.length > 0) {
      const pick = candidates[0].topic;
      myState.planner.unshift({
        id: 'plan-' + Date.now() + '-' + subj.id,
        title: `${pick.name} — High-Yield Concepts & PYQs`,
        topicId: pick.id,
        subject: pick.subject,
        bucket: added < 2 ? 'today' : 'this-week',
        targetQuestions: 30,
        completedQuestions: 0,
        done: false,
        dueDate: getTodayISO()
      });
      added += 1;
    }
  }

  if (added > 0) {
    persistAndRender();
    showToast(`Auto-planned ${added} high-yield chapters across PCM`);
  } else {
    showToast('All priority chapters are already mastered or planned!');
  }
}

// ---------- Modals ----------
function openModal(html) {
  const backdrop = document.getElementById('modal-backdrop');
  const card = document.getElementById('modal-card');
  card.innerHTML = html;
  backdrop.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

function openLogPracticeModal(prefillTopicId = '', prefillMins = 0, planItemId = '') {
  if (isReadOnly()) {
    showToast('Exit Shared View to log practice into your own tracker');
    return;
  }
  const topics = getAllTopics(myState);
  const selectedId = prefillTopicId || (topics[0] && topics[0].id) || '';
  const options = SUBJECTS.map((s) => {
    const groupTopics = topics.filter((t) => t.subject === s.id);
    return `<optgroup label="${escapeHtml(s.name)}">
      ${groupTopics
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}" ${t.id === selectedId ? 'selected' : ''}>${escapeHtml(t.name)}</option>`
        )
        .join('')}
    </optgroup>`;
  }).join('');

  openModal(`
    <h3 class="card-title" style="margin-bottom:12px;">Log Question Practice</h3>
    <form id="form-log-practice">
      <input type="hidden" name="planItemId" value="${escapeHtml(planItemId)}" />
      <div class="form-group">
        <label class="form-label">Chapter / Topic</label>
        <select class="select" name="topicId" required>${options}</select>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Questions Attempted</label>
          <input class="input" type="number" name="attempted" min="1" max="1000" value="25" required />
        </div>
        <div class="form-group">
          <label class="form-label">Correct Answers</label>
          <input class="input" type="number" name="correct" min="0" max="1000" value="20" required />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Duration (minutes, optional)</label>
        <input class="input" type="number" name="durationMins" min="0" max="600" value="${Number(prefillMins) || 35}" />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" id="btn-modal-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Save Practice Log</button>
      </div>
    </form>
  `);

  document.getElementById('btn-modal-cancel').onclick = closeModal;
  document.getElementById('form-log-practice').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    logQuestionsForTopic(
      fd.get('topicId'),
      fd.get('attempted'),
      fd.get('correct'),
      fd.get('durationMins'),
      fd.get('planItemId') || null
    );
    closeModal();
  };
}

function openSettingsModal() {
  if (isReadOnly()) {
    showToast('Settings are locked in Shared View');
    return;
  }
  const p = myState.profile;
  openModal(`
    <h3 class="card-title" style="margin-bottom:12px;">Profile &amp; JEE Target Settings</h3>
    <form id="form-settings">
      <div class="form-group">
        <label class="form-label">Your Name (shown on shared cards)</label>
        <input class="input" type="text" name="name" maxlength="40" value="${escapeHtml(p.name)}" required />
      </div>
      <div class="form-group">
        <label class="form-label">Target Exam</label>
        <select class="select" name="targetExam">
          ${['JEE Main', 'JEE Main + Advanced', 'JEE Advanced', 'BITSAT + JEE Main']
            .map((opt) => `<option value="${opt}" ${p.targetExam === opt ? 'selected' : ''}>${opt}</option>`)
            .join('')}
        </select>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Target Exam Date</label>
          <input class="input" type="date" name="targetDate" value="${escapeHtml(p.targetDate || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">Daily Question Goal</label>
          <input class="input" type="number" name="dailyQuestionGoal" min="5" max="500" value="${Number(p.dailyQuestionGoal || 60)}" />
        </div>
      </div>
      <div style="margin-top:12px; padding-top:12px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
        <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">Reset All Data</button>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-ghost" id="btn-modal-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Settings</button>
        </div>
      </div>
    </form>
  `);

  document.getElementById('btn-modal-cancel').onclick = closeModal;
  document.getElementById('btn-reset-all').onclick = () => {
    if (confirm('Reset all syllabus progress, question logs, and planner tasks?')) {
      myState = createDefaultState();
      closeModal();
      persistAndRender();
      showToast('Tracker reset to fresh state');
    }
  };
  document.getElementById('form-settings').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    myState.profile = {
      name: String(fd.get('name')).trim() || 'JEE Aspirant',
      targetExam: String(fd.get('targetExam')),
      targetDate: String(fd.get('targetDate')),
      dailyQuestionGoal: Math.max(5, Number(fd.get('dailyQuestionGoal')) || 60)
    };
    closeModal();
    persistAndRender();
    showToast('Profile settings saved');
  };
}

function openAddTopicModal() {
  if (isReadOnly()) return;
  openModal(`
    <h3 class="card-title" style="margin-bottom:12px;">Add Custom Syllabus Topic</h3>
    <form id="form-add-topic">
      <div class="form-group">
        <label class="form-label">Topic / Chapter Name</label>
        <input class="input" type="text" name="name" placeholder="e.g., Fluid Mechanics — Surface Tension" required />
      </div>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">Subject</label>
          <select class="select" name="subject">
            ${SUBJECTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Class</label>
          <select class="select" name="cls">
            <option value="11">Class 11</option>
            <option value="12">Class 12</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Weightage</label>
          <select class="select" name="weightage">
            <option value="High">High</option>
            <option value="Medium" selected>Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Branch / Unit</label>
          <input class="input" type="text" name="branch" placeholder="e.g., Mechanics" value="Custom Unit" />
        </div>
        <div class="form-group">
          <label class="form-label">Question Practice Target</label>
          <input class="input" type="number" name="targetQuestions" min="10" max="1000" value="100" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Subtopics (comma-separated)</label>
        <input class="input" type="text" name="subtopics" placeholder="Concept 1, Concept 2, PYQ Patterns" required />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" id="btn-modal-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Add Topic</button>
      </div>
    </form>
  `);

  document.getElementById('btn-modal-cancel').onclick = closeModal;
  document.getElementById('form-add-topic').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const subtopics = String(fd.get('subtopics'))
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    myState.customTopics.push({
      id: 'custom-' + Date.now(),
      subject: String(fd.get('subject')),
      branch: String(fd.get('branch')).trim() || 'Custom',
      name: String(fd.get('name')).trim(),
      cls: String(fd.get('cls')),
      weightage: String(fd.get('weightage')),
      targetQuestions: Math.max(10, Number(fd.get('targetQuestions')) || 100),
      subtopics: subtopics.length ? subtopics : ['Core Theory', 'Problem Solving', 'PYQs']
    });
    closeModal();
    persistAndRender();
    showToast('Custom topic added to syllabus');
  };
}

// ---------- Share URL Helper ----------
async function generateAndCopyShareUrl(copy = true) {
  const token = await encodeShareToken(activeState());
  const baseUrl = window.location.href.split('#')[0];
  const url = `${baseUrl}#share=${token}`;
  ui.lastShareUrl = url;
  if (copy) {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable progress link copied to clipboard!');
    } catch {
      showToast('Share link generated — copy it from the Share & Friends tab.');
      ui.activeTab = 'share';
      renderApp();
    }
  }
  return url;
}

// ---------- Views ----------
function renderOverview(state) {
  const a = computeAnalytics(state);
  const topics = getAllTopics(state);
  const daysLeft = daysUntilTarget(state.profile.targetDate);
  const goalPct = Math.min(100, Math.round((a.todayQuestions / Math.max(1, state.profile.dailyQuestionGoal || 60)) * 100));

  // Top priority uncovered high-yield chapters
  const recommended = topics
    .map((t) => ({ topic: t, prog: getTopicProgress(state, t) }))
    .filter(({ topic, prog }) => topic.weightage === 'High' && prog.mastery !== 'mastered')
    .sort((x, y) => computeTopicCoveragePct(x.topic, x.prog) - computeTopicCoveragePct(y.topic, y.prog))
    .slice(0, 5);

  const maxDailyQ = Math.max(10, ...a.last14Days.map((d) => d.questions));

  return `
    <section class="grid-4">
      <div class="kpi-card">
        <div class="kpi-label">Overall Readiness</div>
        <div class="kpi-value">${a.overallCoveragePct}%</div>
        <div class="progress-track"><div class="progress-fill" style="width:${a.overallCoveragePct}%; background:var(--primary);"></div></div>
        <div class="kpi-foot">${a.coveredChapters}/${a.totalChapters} chapters covered • ${a.masteredChapters} mastered</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">Topics &amp; Subtopics</div>
        <div class="kpi-value">${a.doneSubtopics}<span style="font-size:16px; color:var(--text-muted)">/${a.totalSubtopics}</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${Math.round((a.doneSubtopics / Math.max(1, a.totalSubtopics)) * 100)}%; background:var(--chemistry);"></div></div>
        <div class="kpi-foot">${Math.round((a.doneSubtopics / Math.max(1, a.totalSubtopics)) * 100)}% of granular subtopics checked</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">Question Practice</div>
        <div class="kpi-value">${a.questionsSolved.toLocaleString()}</div>
        <div class="progress-track"><div class="progress-fill" style="width:${goalPct}%; background:var(--maths);"></div></div>
        <div class="kpi-foot">${a.accuracyPct}% accuracy • Today: ${a.todayQuestions}/${state.profile.dailyQuestionGoal} Qs</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">PYQs &amp; High-Yield</div>
        <div class="kpi-value">${a.pyqDoneChapters}<span style="font-size:16px; color:var(--text-muted)">/${a.totalChapters}</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${a.highWeightagePct}%; background:var(--warn);"></div></div>
        <div class="kpi-foot">High-yield coverage: ${a.highCovered}/${a.highTotal} (${a.highWeightagePct}%)${daysLeft !== null ? ` • ${daysLeft}d left` : ''}</div>
      </div>
    </section>

    <section class="grid-3">
      ${SUBJECTS.map((s) => {
        const sb = a.bySubject[s.id];
        return `
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title" style="display:flex; align-items:center; gap:8px;">
                  <span class="subject-dot" style="background:${s.color};"></span>
                  ${s.name}
                </h3>
                <div class="card-sub">${sb.coveredChapters}/${sb.totalChapters} chapters covered • ${sb.masteredChapters} mastered</div>
              </div>
              <strong style="font-size:20px;">${sb.avgCoveragePct}%</strong>
            </div>
            <div class="progress-track" style="margin-bottom:12px;">
              <div class="progress-fill" style="width:${sb.avgCoveragePct}%; background:${s.color};"></div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; font-size:12.5px;">
              <div><div class="muted">Subtopics</div><strong>${sb.doneSubtopics}/${sb.totalSubtopics}</strong></div>
              <div><div class="muted">Questions</div><strong>${sb.questionsSolved}</strong></div>
              <div><div class="muted">PYQ Chaps</div><strong>${sb.pyqDoneChapters}/${sb.totalChapters}</strong></div>
            </div>
            <div style="margin-top:12px;">
              <button class="btn btn-ghost btn-xs" data-jump-subject="${s.id}">Open ${s.name} Topics →</button>
            </div>
          </div>
        `;
      }).join('')}
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">14-Day Practice Volume</h3>
            <div class="card-sub">Current streak: ${a.streak} day${a.streak === 1 ? '' : 's'}</div>
          </div>
          ${!isReadOnly() ? `<button class="btn btn-secondary btn-xs" id="btn-ov-log">+ Log Today's Qs</button>` : ''}
        </div>
        <div class="activity-bars">
          ${a.last14Days
            .map((d) => {
              const h = d.questions ? Math.max(8, Math.round((d.questions / maxDailyQ) * 100)) : 4;
              return `
                <div class="activity-col" title="${d.label}: ${d.questions} questions">
                  <div class="activity-bar ${d.questions === 0 ? 'zero' : ''}" style="height:${h}%;"></div>
                  <div class="activity-date">${d.label.split(' ')[0]}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">High-Yield Priority Queue</h3>
            <div class="card-sub">Uncovered high-weightage JEE chapters to tackle next</div>
          </div>
          <button class="btn btn-ghost btn-xs" id="btn-go-planner">Open Planner →</button>
        </div>
        ${
          recommended.length === 0
            ? `<div class="muted" style="font-size:13.5px;">All High-Weightage chapters are mastered! Focus on mock tests &amp; revision.</div>`
            : `<div style="display:flex; flex-direction:column; gap:8px;">
                ${recommended
                  .map(({ topic, prog }) => {
                    const cov = computeTopicCoveragePct(topic, prog);
                    const subj = subjectMeta(topic.subject);
                    return `
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 10px; border:1px solid var(--border); border-radius:10px; background:var(--bg-elev);">
                        <div style="min-width:0;">
                          <div style="font-weight:600; font-size:13.5px; display:flex; align-items:center; gap:6px;">
                            <span class="subject-dot" style="background:${subj.color};"></span>
                            <span>${escapeHtml(topic.name)}</span>
                          </div>
                          <div class="muted" style="font-size:12px;">${cov}% covered • ${prog.questionsSolved}/${prog.targetQuestions} Qs</div>
                        </div>
                        ${
                          !isReadOnly()
                            ? `<button class="btn btn-secondary btn-xs" data-plan-topic="${escapeHtml(topic.id)}">+ Today</button>`
                            : ''
                        }
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    </section>
  `;
}

function renderSyllabus(state) {
  const allTopics = getAllTopics(state);
  const f = ui.filters;
  const searchLower = f.search.trim().toLowerCase();

  const filtered = allTopics.filter((t) => {
    const prog = getTopicProgress(state, t);
    if (f.subject !== 'all' && t.subject !== f.subject) return false;
    if (f.cls !== 'all' && t.cls !== f.cls) return false;
    if (f.weightage !== 'all' && t.weightage !== f.weightage) return false;
    if (f.mastery !== 'all' && prog.mastery !== f.mastery) return false;
    if (searchLower) {
      const hay = `${t.name} ${t.branch} ${t.subtopics.join(' ')}`.toLowerCase();
      if (!hay.includes(searchLower)) return false;
    }
    return true;
  });

  const filteredSubsDone = filtered.reduce((acc, t) => acc + getTopicProgress(state, t).subtopics.length, 0);
  const filteredSubsTotal = filtered.reduce((acc, t) => acc + t.subtopics.length, 0);
  const filteredQs = filtered.reduce((acc, t) => acc + getTopicProgress(state, t).questionsSolved, 0);

  return `
    <div class="card">
      <div class="card-header" style="margin-bottom:10px;">
        <div>
          <h2 class="card-title">JEE Syllabus &amp; Question Practice Tracker</h2>
          <div class="card-sub">Showing ${filtered.length} chapters • ${filteredSubsDone}/${filteredSubsTotal} subtopics done • ${filteredQs} questions practiced</div>
        </div>
        ${!isReadOnly() ? `<button class="btn btn-secondary btn-sm" id="btn-add-topic">+ Custom Topic</button>` : ''}
      </div>

      <div class="filters-bar">
        <input id="filter-search" class="input" type="search" placeholder="Search chapters, subtopics (e.g. Gauss, Aldol, Conics)..." value="${escapeHtml(f.search)}" />
        <select id="filter-subject" class="select">
          <option value="all" ${f.subject === 'all' ? 'selected' : ''}>All Subjects</option>
          ${SUBJECTS.map((s) => `<option value="${s.id}" ${f.subject === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}
        </select>
        <select id="filter-cls" class="select">
          <option value="all" ${f.cls === 'all' ? 'selected' : ''}>Class 11 &amp; 12</option>
          <option value="11" ${f.cls === '11' ? 'selected' : ''}>Class 11</option>
          <option value="12" ${f.cls === '12' ? 'selected' : ''}>Class 12</option>
        </select>
        <select id="filter-weightage" class="select">
          <option value="all" ${f.weightage === 'all' ? 'selected' : ''}>All Weightage</option>
          <option value="High" ${f.weightage === 'High' ? 'selected' : ''}>High Weightage</option>
          <option value="Medium" ${f.weightage === 'Medium' ? 'selected' : ''}>Medium Weightage</option>
          <option value="Low" ${f.weightage === 'Low' ? 'selected' : ''}>Low Weightage</option>
        </select>
        <select id="filter-mastery" class="select">
          <option value="all" ${f.mastery === 'all' ? 'selected' : ''}>All Statuses</option>
          ${MASTERY_LEVELS.map((m) => `<option value="${m.id}" ${f.mastery === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}
        </select>
        <button id="btn-reset-filters" class="btn btn-ghost btn-sm">Clear</button>
      </div>
    </div>

    <div class="topic-list">
      ${
        filtered.length === 0
          ? `<div class="card muted">No chapters match your current filters.</div>`
          : filtered
              .map((t) => {
                const prog = getTopicProgress(state, t);
                const cov = computeTopicCoveragePct(t, prog);
                const subj = subjectMeta(t.subject);
                const expanded = ui.expandedTopicIds.has(t.id);
                const acc = prog.questionsSolved ? Math.round((prog.questionsCorrect / prog.questionsSolved) * 100) : 0;

                return `
                  <div class="topic-card" data-topic-id="${escapeHtml(t.id)}">
                    <div class="topic-row">
                      <div class="topic-title-wrap">
                        <div class="topic-name">
                          <span class="subject-dot" style="background:${subj.color};"></span>
                          <span>${escapeHtml(t.name)}</span>
                          ${t.weightage === 'High' ? `<span class="badge badge-high">High Yield</span>` : ''}
                          <span class="badge">Class ${escapeHtml(t.cls)}</span>
                        </div>
                        <div class="topic-meta">
                          <span>${escapeHtml(subj.name)} • ${escapeHtml(t.branch)}</span>
                          <span>• ${prog.subtopics.length}/${t.subtopics.length} subtopics</span>
                          <span>• ${prog.stages.length}/${STAGES.length} stages</span>
                        </div>
                      </div>

                      <div>
                        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                          <span class="muted">Coverage</span>
                          <strong>${cov}%</strong>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill" style="width:${cov}%; background:${subj.color};"></div>
                        </div>
                      </div>

                      <div>
                        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                          <span><strong>${prog.questionsSolved}</strong> / ${prog.targetQuestions} Qs</span>
                          <span class="muted">${prog.questionsSolved ? `${acc}% acc` : 'No Qs yet'}</span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill" style="width:${Math.min(100, Math.round((prog.questionsSolved / Math.max(1, prog.targetQuestions)) * 100))}%; background:var(--maths);"></div>
                        </div>
                      </div>

                      <div class="topic-actions">
                        ${
                          isReadOnly()
                            ? `<span class="badge ${masteryBadgeClass(prog.mastery)}">${MASTERY_LEVELS.find((m) => m.id === prog.mastery)?.label || 'Not Started'}</span>`
                            : `
                              <select class="select" style="width:auto; padding:5px 8px; font-size:12px;" data-mastery-select="${escapeHtml(t.id)}">
                                ${MASTERY_LEVELS.map(
                                  (m) => `<option value="${m.id}" ${prog.mastery === m.id ? 'selected' : ''}>${m.label}</option>`
                                ).join('')}
                              </select>
                              <button class="btn btn-secondary btn-xs" data-quick-ten="${escapeHtml(t.id)}" title="Quick-add 10 solved questions">+10 Qs</button>
                              <button class="btn btn-primary btn-xs" data-open-log="${escapeHtml(t.id)}">Log Qs</button>
                            `
                        }
                        <button class="btn btn-ghost btn-xs" data-toggle-expand="${escapeHtml(t.id)}">${expanded ? 'Hide ▲' : 'Details ▼'}</button>
                      </div>
                    </div>

                    ${
                      expanded
                        ? `
                          <div class="topic-expand">
                            <div>
                              <div class="form-label">Subtopics Covered (${prog.subtopics.length}/${t.subtopics.length})</div>
                              <div class="subtopic-grid">
                                ${t.subtopics
                                  .map((sub, idx) => {
                                    const checked = prog.subtopics.includes(idx);
                                    return `
                                      <label class="check-pill ${checked ? 'checked' : ''}">
                                        <input type="checkbox" data-subtopic="${escapeHtml(t.id)}" data-idx="${idx}" ${checked ? 'checked' : ''} ${isReadOnly() ? 'disabled' : ''} />
                                        <span>${escapeHtml(sub)}</span>
                                      </label>
                                    `;
                                  })
                                  .join('')}
                              </div>

                              <div class="form-label" style="margin-top:14px;">Study &amp; Practice Checkpoints</div>
                              <div class="stage-pills">
                                ${STAGES.map((st) => {
                                  const active = prog.stages.includes(st.id);
                                  return `<button type="button" class="stage-pill ${active ? 'active' : ''}" data-stage="${escapeHtml(t.id)}" data-stage-id="${st.id}" ${isReadOnly() ? 'disabled' : ''}>${active ? '✓ ' : ''}${st.label}</button>`;
                                }).join('')}
                              </div>
                            </div>

                            <div>
                              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
                                <div class="form-group" style="margin-bottom:0;">
                                  <label class="form-label">Target Questions</label>
                                  <input class="input" type="number" min="10" max="2000" value="${prog.targetQuestions}" data-target-q="${escapeHtml(t.id)}" ${isReadOnly() ? 'disabled' : ''} />
                                </div>
                                <div class="form-group" style="margin-bottom:0;">
                                  <label class="form-label">Accuracy</label>
                                  <div class="input" style="display:flex; align-items:center;">${prog.questionsCorrect} / ${prog.questionsSolved} (${acc}%)</div>
                                </div>
                              </div>
                              <div class="form-group">
                                <label class="form-label">Topic Notes / Mistake Book</label>
                                <textarea class="textarea" rows="3" placeholder="Key formulas, weak areas, PYQ traps..." data-topic-notes="${escapeHtml(t.id)}" ${isReadOnly() ? 'disabled' : ''}>${escapeHtml(prog.notes)}</textarea>
                              </div>
                              ${
                                !isReadOnly()
                                  ? `<div style="display:flex; gap:8px; justify-content:flex-end;">
                                      <button class="btn btn-secondary btn-xs" data-plan-topic="${escapeHtml(t.id)}">+ Add to Today's Plan</button>
                                    </div>`
                                  : ''
                              }
                            </div>
                          </div>
                        `
                        : ''
                    }
                  </div>
                `;
              })
              .join('')
      }
    </div>
  `;
}

function renderPlanner(state) {
  const topics = getAllTopics(state);
  const buckets = [
    { id: 'today', title: "Today's Focus" },
    { id: 'this-week', title: 'This Week' },
    { id: 'backlog', title: 'Backlog & Revision' }
  ];

  const topicOptions = SUBJECTS.map((s) => {
    const group = topics.filter((t) => t.subject === s.id);
    return `<optgroup label="${s.name}">${group
      .map((t) => `<option value="${escapeHtml(t.id)}" ${t.id === ui.timer.topicId ? 'selected' : ''}>${escapeHtml(t.name)}</option>`)
      .join('')}</optgroup>`;
  }).join('');

  return `
    ${
      !isReadOnly()
        ? `
          <div class="card">
            <div class="timer-box">
              <div>
                <div class="kpi-label">Practice Sprint Timer</div>
                <div style="display:flex; align-items:center; gap:14px; margin-top:4px; flex-wrap:wrap;">
                  <div class="timer-clock" id="timer-display">${formatClock(ui.timer.remainingSecs)}</div>
                  <select class="select" style="width:auto; min-width:220px;" id="timer-topic-select">${topicOptions}</select>
                  <select class="select" style="width:auto;" id="timer-duration-select">
                    ${[25, 45, 60, 90].map((m) => `<option value="${m}" ${ui.timer.durationMins === m ? 'selected' : ''}>${m} min</option>`).join('')}
                  </select>
                </div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm" id="btn-timer-toggle">${ui.timer.running ? 'Pause' : 'Start Sprint'}</button>
                <button class="btn btn-ghost btn-sm" id="btn-timer-reset">Reset</button>
                <button class="btn btn-secondary btn-sm" id="btn-timer-finish">Finish &amp; Log Qs</button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Add Study Plan Task</h3>
                <div class="card-sub">Schedule chapters &amp; question targets, or auto-generate a balanced sprint</div>
              </div>
              <button class="btn btn-secondary btn-sm" id="btn-auto-plan">Auto-Plan High-Yield Week</button>
            </div>
            <form id="form-add-plan" style="display:grid; grid-template-columns:2fr 1.5fr 1fr 0.8fr auto; gap:10px; align-items:end;">
              <div>
                <label class="form-label">Task Goal</label>
                <input class="input" type="text" name="title" placeholder="e.g., Solve 35 Electrostatics PYQs" required />
              </div>
              <div>
                <label class="form-label">Linked Chapter</label>
                <select class="select" name="topicId">${topicOptions}</select>
              </div>
              <div>
                <label class="form-label">Column</label>
                <select class="select" name="bucket">
                  <option value="today">Today's Focus</option>
                  <option value="this-week">This Week</option>
                  <option value="backlog">Backlog / Revision</option>
                </select>
              </div>
              <div>
                <label class="form-label">Target Qs</label>
                <input class="input" type="number" name="targetQuestions" min="0" max="500" value="30" />
              </div>
              <button class="btn btn-primary" type="submit">Add</button>
            </form>
          </div>
        `
        : ''
    }

    <div class="planner-columns">
      ${buckets
        .map((b) => {
          const items = (state.planner || []).filter((p) => p.bucket === b.id);
          return `
            <div class="planner-col">
              <div class="planner-col-head">
                <span>${b.title}</span>
                <span class="badge">${items.filter((i) => !i.done).length} open</span>
              </div>
              ${
                items.length === 0
                  ? `<div class="muted" style="font-size:13px; padding:12px 0;">No tasks here yet.</div>`
                  : items
                      .map((item) => {
                        const subj = subjectMeta(item.subject);
                        return `
                          <div class="plan-item ${item.done ? 'done' : ''}">
                            <div class="plan-item-top">
                              <label style="display:flex; gap:8px; align-items:flex-start; cursor:pointer;">
                                <input type="checkbox" data-plan-done="${escapeHtml(item.id)}" ${item.done ? 'checked' : ''} ${isReadOnly() ? 'disabled' : ''} />
                                <span class="plan-item-title">${escapeHtml(item.title)}</span>
                              </label>
                              ${!isReadOnly() ? `<button class="btn btn-ghost btn-xs" data-plan-delete="${escapeHtml(item.id)}" title="Remove">✕</button>` : ''}
                            </div>
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; font-size:12px;">
                              <span style="display:inline-flex; align-items:center; gap:5px;" class="muted">
                                <span class="subject-dot" style="background:${subj.color};"></span>
                                ${subj.name}${item.targetQuestions ? ` • ${item.completedQuestions || 0}/${item.targetQuestions} Qs` : ''}
                              </span>
                              ${
                                !isReadOnly()
                                  ? `<div style="display:flex; gap:4px;">
                                      ${item.topicId ? `<button class="btn btn-secondary btn-xs" data-plan-log="${escapeHtml(item.id)}">+ Qs</button>` : ''}
                                      <select class="select" style="width:auto; padding:2px 6px; font-size:11.5px;" data-plan-move="${escapeHtml(item.id)}">
                                        ${buckets.map((bk) => `<option value="${bk.id}" ${item.bucket === bk.id ? 'selected' : ''}>${bk.title}</option>`).join('')}
                                      </select>
                                    </div>`
                                  : ''
                              }
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderComparisonBlock(mine, friend) {
  const myA = computeAnalytics(mine);
  const frA = computeAnalytics(friend);
  const rows = [
    { label: 'Overall Readiness', m: `${myA.overallCoveragePct}%`, f: `${frA.overallCoveragePct}%` },
    { label: 'Chapters Mastered', m: `${myA.masteredChapters}/${myA.totalChapters}`, f: `${frA.masteredChapters}/${frA.totalChapters}` },
    { label: 'Chapters Covered', m: `${myA.coveredChapters}/${myA.totalChapters}`, f: `${frA.coveredChapters}/${frA.totalChapters}` },
    { label: 'Subtopics Done', m: `${myA.doneSubtopics}/${myA.totalSubtopics}`, f: `${frA.doneSubtopics}/${frA.totalSubtopics}` },
    { label: 'Questions Practiced', m: `${myA.questionsSolved}`, f: `${frA.questionsSolved}` },
    { label: 'Question Accuracy', m: `${myA.accuracyPct}%`, f: `${frA.accuracyPct}%` },
    { label: 'PYQ Chapters Done', m: `${myA.pyqDoneChapters}/${myA.totalChapters}`, f: `${frA.pyqDoneChapters}/${frA.totalChapters}` },
    { label: 'Physics Coverage', m: `${myA.bySubject.physics.avgCoveragePct}% (${myA.bySubject.physics.questionsSolved} Qs)`, f: `${frA.bySubject.physics.avgCoveragePct}% (${frA.bySubject.physics.questionsSolved} Qs)` },
    { label: 'Chemistry Coverage', m: `${myA.bySubject.chemistry.avgCoveragePct}% (${myA.bySubject.chemistry.questionsSolved} Qs)`, f: `${frA.bySubject.chemistry.avgCoveragePct}% (${frA.bySubject.chemistry.questionsSolved} Qs)` },
    { label: 'Mathematics Coverage', m: `${myA.bySubject.maths.avgCoveragePct}% (${myA.bySubject.maths.questionsSolved} Qs)`, f: `${frA.bySubject.maths.avgCoveragePct}% (${frA.bySubject.maths.questionsSolved} Qs)` }
  ];

  const myMastered = getMasteredTopicsList(mine, 10).map((t) => t.name);
  const frMastered = getMasteredTopicsList(friend, 10).map((t) => t.name);

  return `
    <div style="margin-top:16px;">
      <table class="compare-table">
        <thead>
          <tr>
            <th>Metric</th>
            <th>You (${escapeHtml(mine.profile.name)})</th>
            <th>Friend (${escapeHtml(friend.profile.name)})</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) => `
                <tr>
                  <td class="muted">${r.label}</td>
                  <td><strong>${escapeHtml(r.m)}</strong></td>
                  <td><strong>${escapeHtml(r.f)}</strong></td>
                </tr>
              `
            )
            .join('')}
        </tbody>
      </table>
      <div class="grid-2" style="margin-top:12px;">
        <div>
          <div class="form-label">Your Top Mastered Chapters</div>
          <div class="muted" style="font-size:12.5px;">${myMastered.length ? escapeHtml(myMastered.join(', ')) : 'None mastered yet'}</div>
        </div>
        <div>
          <div class="form-label">${escapeHtml(friend.profile.name)}'s Top Mastered Chapters</div>
          <div class="muted" style="font-size:12.5px;">${frMastered.length ? escapeHtml(frMastered.join(', ')) : 'None mastered yet'}</div>
        </div>
      </div>
    </div>
  `;
}

function renderShare(state) {
  const cardDataUrl = renderProgressCardDataUrl(state);
  const summaryText = buildShareSummaryText(state);

  return `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Share Your JEE Prep With Friends</h3>
            <div class="card-sub">Generate a compressed link containing your syllabus coverage, question counts &amp; study plan</div>
          </div>
        </div>

        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
          <button class="btn btn-primary" id="btn-gen-copy-link">Generate &amp; Copy Share Link</button>
          <button class="btn btn-secondary" id="btn-preview-shared">Preview Shared View</button>
          <button class="btn btn-ghost" id="btn-copy-summary">Copy Chat Summary</button>
        </div>

        <div class="form-group">
          <label class="form-label">Generated Share URL</label>
          <input class="input" id="share-url-output" type="text" readonly value="${escapeHtml(ui.lastShareUrl)}" placeholder="Click 'Generate & Copy Share Link' above..." />
        </div>

        <div class="form-group">
          <label class="form-label">WhatsApp / Discord / Telegram Summary</label>
          <textarea class="textarea" rows="7" readonly>${escapeHtml(summaryText)}</textarea>
        </div>

        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
          <button class="btn btn-secondary btn-sm" id="btn-export-json">Export JSON Backup</button>
          ${!isReadOnly() ? `<label class="btn btn-ghost btn-sm" style="cursor:pointer;">Import JSON Backup<input type="file" id="input-import-json" accept="application/json" class="hidden" /></label>` : ''}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Shareable Progress Card (PNG)</h3>
            <div class="card-sub">Download an image card to send in study groups</div>
          </div>
          <a class="btn btn-primary btn-sm" href="${cardDataUrl}" download="jee-progress-${escapeHtml((state.profile.name || 'aspirant').toLowerCase().replace(/\s+/g, '-'))}.png">Download PNG</a>
        </div>
        <img class="preview-img" src="${cardDataUrl}" alt="JEE Progress Card Preview" />
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Compare Progress With a Friend</h3>
          <div class="card-sub">Paste a friend's JEEForge share link or token below to compare side-by-side</div>
        </div>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <input class="input" id="input-friend-link" style="flex:1; min-width:240px;" placeholder="Paste friend's #share=... link or token here" />
        <button class="btn btn-primary" id="btn-load-friend-compare">Compare Now</button>
      </div>
      ${compareFriendState ? renderComparisonBlock(myState, compareFriendState) : ''}
    </div>
  `;
}

// ---------- Main Render & Event Wiring ----------
function renderApp() {
  const state = activeState();
  const daysLeft = daysUntilTarget(state.profile.targetDate);
  const banner = document.getElementById('shared-banner');
  if (isReadOnly()) {
    banner.classList.remove('hidden');
    document.getElementById('shared-banner-text').textContent = `Viewing ${state.profile.name}'s JEE prep plan & progress (read-only)`;
  } else {
    banner.classList.add('hidden');
  }

  document.getElementById('header-profile-line').textContent = `${state.profile.name} • ${state.profile.targetExam}${daysLeft !== null ? ` • ${daysLeft}d left` : ''}`;

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const active = btn.dataset.tab === ui.activeTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const main = document.getElementById('main-content');
  if (ui.activeTab === 'overview') main.innerHTML = renderOverview(state);
  else if (ui.activeTab === 'syllabus') main.innerHTML = renderSyllabus(state);
  else if (ui.activeTab === 'planner') main.innerHTML = renderPlanner(state);
  else if (ui.activeTab === 'share') main.innerHTML = renderShare(state);

  bindMainEvents();
}

function bindMainEvents() {
  const main = document.getElementById('main-content');

  // Overview jumps
  main.querySelectorAll('[data-jump-subject]').forEach((btn) => {
    btn.onclick = () => {
      ui.filters.subject = btn.dataset.jumpSubject;
      ui.activeTab = 'syllabus';
      renderApp();
    };
  });

  const ovLog = main.querySelector('#btn-ov-log');
  if (ovLog) ovLog.onclick = () => openLogPracticeModal();

  const goPlanner = main.querySelector('#btn-go-planner');
  if (goPlanner) {
    goPlanner.onclick = () => {
      ui.activeTab = 'planner';
      renderApp();
    };
  }

  // Syllabus filters
  const fSearch = main.querySelector('#filter-search');
  if (fSearch) {
    fSearch.oninput = (e) => {
      ui.filters.search = e.target.value;
      renderApp();
      const restored = document.getElementById('filter-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    };
  }
  const bindSelect = (id, key) => {
    const el = main.querySelector(id);
    if (el) {
      el.onchange = (e) => {
        ui.filters[key] = e.target.value;
        renderApp();
      };
    }
  };
  bindSelect('#filter-subject', 'subject');
  bindSelect('#filter-cls', 'cls');
  bindSelect('#filter-weightage', 'weightage');
  bindSelect('#filter-mastery', 'mastery');

  const btnClear = main.querySelector('#btn-reset-filters');
  if (btnClear) {
    btnClear.onclick = () => {
      ui.filters = { search: '', subject: 'all', cls: 'all', weightage: 'all', mastery: 'all' };
      renderApp();
    };
  }

  const btnAddTopic = main.querySelector('#btn-add-topic');
  if (btnAddTopic) btnAddTopic.onclick = openAddTopicModal;

  // Topic row actions
  main.querySelectorAll('[data-toggle-expand]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.toggleExpand;
      if (ui.expandedTopicIds.has(id)) ui.expandedTopicIds.delete(id);
      else ui.expandedTopicIds.add(id);
      renderApp();
    };
  });

  main.querySelectorAll('[data-mastery-select]').forEach((sel) => {
    sel.onchange = (e) => setMastery(sel.dataset.masterySelect, e.target.value);
  });

  main.querySelectorAll('[data-quick-ten]').forEach((btn) => {
    btn.onclick = () => logQuestionsForTopic(btn.dataset.quickTen, 10, 8, 15);
  });

  main.querySelectorAll('[data-open-log]').forEach((btn) => {
    btn.onclick = () => openLogPracticeModal(btn.dataset.openLog);
  });

  main.querySelectorAll('[data-subtopic]').forEach((cb) => {
    cb.onchange = () => toggleSubtopic(cb.dataset.subtopic, Number(cb.dataset.idx));
  });

  main.querySelectorAll('[data-stage]').forEach((btn) => {
    btn.onclick = () => toggleStage(btn.dataset.stage, btn.dataset.stageId);
  });

  main.querySelectorAll('[data-target-q]').forEach((inp) => {
    inp.onchange = (e) => {
      if (isReadOnly()) return;
      const topic = getAllTopics(myState).find((t) => t.id === inp.dataset.targetQ);
      if (!topic) return;
      const prog = ensureTopicProgress(topic);
      prog.targetQuestions = Math.max(10, Number(e.target.value) || 100);
      persistAndRender();
    };
  });

  main.querySelectorAll('[data-topic-notes]').forEach((ta) => {
    ta.onchange = (e) => {
      if (isReadOnly()) return;
      const topic = getAllTopics(myState).find((t) => t.id === ta.dataset.topicNotes);
      if (!topic) return;
      const prog = ensureTopicProgress(topic);
      prog.notes = e.target.value;
      saveState(myState);
      showToast('Topic notes saved');
    };
  });

  main.querySelectorAll('[data-plan-topic]').forEach((btn) => {
    btn.onclick = () => {
      const topic = getAllTopics(myState).find((t) => t.id === btn.dataset.planTopic);
      if (!topic) return;
      addPlanTask({
        title: `${topic.name} — Practice & PYQs`,
        topicId: topic.id,
        bucket: 'today',
        targetQuestions: 30
      });
    };
  });

  // Planner events
  const formAddPlan = main.querySelector('#form-add-plan');
  if (formAddPlan) {
    formAddPlan.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      addPlanTask({
        title: String(fd.get('title')),
        topicId: String(fd.get('topicId')),
        bucket: String(fd.get('bucket')),
        targetQuestions: fd.get('targetQuestions')
      });
    };
  }

  const btnAutoPlan = main.querySelector('#btn-auto-plan');
  if (btnAutoPlan) btnAutoPlan.onclick = autoPlanBalancedSprint;

  main.querySelectorAll('[data-plan-done]').forEach((cb) => {
    cb.onchange = () => {
      if (isReadOnly()) return;
      const item = myState.planner.find((p) => p.id === cb.dataset.planDone);
      if (item) {
        item.done = cb.checked;
        persistAndRender();
      }
    };
  });

  main.querySelectorAll('[data-plan-delete]').forEach((btn) => {
    btn.onclick = () => {
      if (isReadOnly()) return;
      myState.planner = myState.planner.filter((p) => p.id !== btn.dataset.planDelete);
      persistAndRender();
    };
  });

  main.querySelectorAll('[data-plan-move]').forEach((sel) => {
    sel.onchange = (e) => {
      if (isReadOnly()) return;
      const item = myState.planner.find((p) => p.id === sel.dataset.planMove);
      if (item) {
        item.bucket = e.target.value;
        persistAndRender();
      }
    };
  });

  main.querySelectorAll('[data-plan-log]').forEach((btn) => {
    btn.onclick = () => {
      const item = myState.planner.find((p) => p.id === btn.dataset.planLog);
      if (item) openLogPracticeModal(item.topicId, 30, item.id);
    };
  });

  // Timer controls
  const timerTopicSel = main.querySelector('#timer-topic-select');
  if (timerTopicSel) {
    timerTopicSel.onchange = (e) => {
      ui.timer.topicId = e.target.value;
    };
  }
  const timerDurSel = main.querySelector('#timer-duration-select');
  if (timerDurSel) {
    timerDurSel.onchange = (e) => {
      if (ui.timer.running) return;
      ui.timer.durationMins = Number(e.target.value);
      ui.timer.remainingSecs = ui.timer.durationMins * 60;
      renderApp();
    };
  }
  const btnTimerToggle = main.querySelector('#btn-timer-toggle');
  if (btnTimerToggle) {
    btnTimerToggle.onclick = () => {
      if (ui.timer.running) {
        clearInterval(ui.timer.intervalId);
        ui.timer.running = false;
        ui.timer.intervalId = null;
      } else {
        ui.timer.running = true;
        ui.timer.intervalId = setInterval(() => {
          ui.timer.remainingSecs = Math.max(0, ui.timer.remainingSecs - 1);
          const clock = document.getElementById('timer-display');
          if (clock) clock.textContent = formatClock(ui.timer.remainingSecs);
          if (ui.timer.remainingSecs === 0) {
            clearInterval(ui.timer.intervalId);
            ui.timer.running = false;
            showToast('Sprint complete! Log your practiced questions.');
            renderApp();
          }
        }, 1000);
      }
      renderApp();
    };
  }
  const btnTimerReset = main.querySelector('#btn-timer-reset');
  if (btnTimerReset) {
    btnTimerReset.onclick = () => {
      clearInterval(ui.timer.intervalId);
      ui.timer.running = false;
      ui.timer.remainingSecs = ui.timer.durationMins * 60;
      renderApp();
    };
  }
  const btnTimerFinish = main.querySelector('#btn-timer-finish');
  if (btnTimerFinish) {
    btnTimerFinish.onclick = () => {
      const elapsedMins = Math.max(1, Math.round((ui.timer.durationMins * 60 - ui.timer.remainingSecs) / 60));
      openLogPracticeModal(ui.timer.topicId, elapsedMins);
    };
  }

  // Share tab actions
  const btnGenCopy = main.querySelector('#btn-gen-copy-link');
  if (btnGenCopy) {
    btnGenCopy.onclick = async () => {
      const url = await generateAndCopyShareUrl(true);
      const out = document.getElementById('share-url-output');
      if (out) out.value = url;
    };
  }

  const btnPreviewShared = main.querySelector('#btn-preview-shared');
  if (btnPreviewShared) {
    btnPreviewShared.onclick = async () => {
      const url = await generateAndCopyShareUrl(false);
      window.location.hash = url.split('#')[1];
    };
  }

  const btnCopySummary = main.querySelector('#btn-copy-summary');
  if (btnCopySummary) {
    btnCopySummary.onclick = async () => {
      try {
        await navigator.clipboard.writeText(buildShareSummaryText(activeState()));
        showToast('Formatted progress summary copied!');
      } catch {
        showToast('Copy from the summary box above.');
      }
    };
  }

  const btnExport = main.querySelector('#btn-export-json');
  if (btnExport) {
    btnExport.onclick = () => {
      const blob = new Blob([JSON.stringify(activeState(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `jeeforge-backup-${getTodayISO()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    };
  }

  const inpImport = main.querySelector('#input-import-json');
  if (inpImport) {
    inpImport.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || !parsed.profile) throw new Error('Invalid backup file');
        myState = { ...createDefaultState(), ...parsed };
        persistAndRender();
        showToast('Backup imported successfully');
      } catch {
        showToast('Could not import file — invalid JSON format');
      }
    };
  }

  const btnFriendCompare = main.querySelector('#btn-load-friend-compare');
  if (btnFriendCompare) {
    btnFriendCompare.onclick = async () => {
      const val = (document.getElementById('input-friend-link')?.value || '').trim();
      if (!val) return;
      try {
        compareFriendState = await decodeShareToken(val);
        renderApp();
        showToast(`Loaded ${compareFriendState.profile.name}'s progress for comparison`);
      } catch {
        showToast('Invalid share link or token');
      }
    };
  }
}

// ---------- Global Controls & Hash Routing ----------
async function handleHashChange() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#share=')) {
    try {
      sharedState = await decodeShareToken(hash);
      ui.activeTab = 'overview';
      renderApp();
      return;
    } catch (err) {
      console.warn('Invalid share hash:', err);
      showToast('Share link is invalid or corrupted');
    }
  }
  sharedState = null;
  renderApp();
}

function init() {
  // Saved theme
  const savedTheme = localStorage.getItem('jeeforge_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.onclick = () => {
      ui.activeTab = btn.dataset.tab;
      renderApp();
    };
  });

  document.getElementById('btn-quick-log').onclick = () => openLogPracticeModal();
  document.getElementById('btn-quick-share').onclick = () => generateAndCopyShareUrl(true);
  document.getElementById('btn-open-settings').onclick = openSettingsModal;

  document.getElementById('btn-theme-toggle').onclick = () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('jeeforge_theme', next);
  };

  document.getElementById('modal-backdrop').onclick = (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  };

  // Shared banner actions
  document.getElementById('btn-exit-shared').onclick = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    sharedState = null;
    renderApp();
  };

  document.getElementById('btn-compare-shared').onclick = () => {
    if (!sharedState) return;
    compareFriendState = sharedState;
    history.replaceState(null, '', window.location.pathname + window.location.search);
    sharedState = null;
    ui.activeTab = 'share';
    renderApp();
  };

  document.getElementById('btn-clone-shared').onclick = () => {
    if (!sharedState) return;
    if (confirm(`Replace your current study plan tasks with ${sharedState.profile.name}'s plan? (Your own topic coverage & question counts stay intact.)`)) {
      myState.planner = (sharedState.planner || []).map((item) => ({
        ...item,
        done: false,
        completedQuestions: 0
      }));
      saveState(myState);
      history.replaceState(null, '', window.location.pathname + window.location.search);
      sharedState = null;
      ui.activeTab = 'planner';
      renderApp();
      showToast('Cloned friend study plan into your tracker!');
    }
  };

  window.addEventListener('hashchange', handleHashChange);
  handleHashChange();
}

init();
