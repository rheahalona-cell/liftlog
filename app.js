(() => {
  'use strict';

  const STORAGE_KEY = 'liftlog_state_v1';
  const todayISO = () => {
    const d = new Date();
    const off = d.getTimezoneOffset();
    const local = new Date(d.getTime() - off * 60000);
    return local.toISOString().slice(0, 10);
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));

  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const isBilateral = (unit = '') => /per hand|each|per side/i.test(unit);

  const fmtTime = (sec) => {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  const est1RM = (weight, reps) => {
    const w = Number(weight);
    const r = Number(reps);
    if (!w || !r || r <= 0) return null;
    if (r === 1) return Math.round(w);
    if (r > 15) return null;
    return Math.round(w * (1 + r / 30));
  };

  const setVolume = (s, unit) => {
    if (s.tag !== 'working') return 0;
    const w = Number(s.weight);
    const r = Number(s.reps);
    if (!w || !r || w <= 0 || r <= 0) return 0;
    return w * r * (isBilateral(unit) ? 2 : 1);
  };

  const unitShort = (unit = '') => {
    if (/total \(bar/i.test(unit)) return 'total';
    if (/per hand/i.test(unit)) return '/hand';
    if (/per side/i.test(unit)) return '/side';
    if (/bodyweight/i.test(unit)) return 'BW';
    if (/cable/i.test(unit)) return 'stack';
    if (/machine/i.test(unit)) return 'mach';
    if (/plates/i.test(unit)) return 'plates';
    return unit || '';
  };

  /* Audio chimes via Web Audio API (100% offline) */
  let audioCtx = null;
  function beep(freq = 660, duration = 0.14, count = 1, gap = 0.12) {
    if (!state.soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      for (let i = 0; i < count; i++) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = now + i * (duration + gap);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + duration + 0.02);
      }
    } catch (_) {}
  }

  /* State management */
  function createInitialState() {
    const seed = clone(window.LIFTLOG_SEED);
    return {
      exercises: seed.exercises,
      days: seed.days,
      history: seed.history,
      soundOn: true,
      activeView: 'workout',
      activeDayId: 'day2', // Day 1 completed on 2026-12-29
      activeDate: todayISO(),
      activeWeek: 'Week 1',
      historyTab: 'exercises',
      historyFilter: 'All',
      historySearch: '',
      timerTab: 'incline',
      plateBar: 45,
      plateTarget: 70,
      availablePlates: [45, 35, 25, 10, 5, 2.5],
      drafts: {}, // dayId -> { exercises: [{ exerciseId, sets, notes, showCues, showNotes }], cardioNote, boneDone }
      deferredInstallAvailable: false
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.exercises && parsed.days && Array.isArray(parsed.history)) {
          return Object.assign(createInitialState(), parsed);
        }
      }
    } catch (_) {}
    return createInitialState();
  }

  let state = loadState();
  let saveTimer = null;
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    }, 80);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* History helpers */
  function getExerciseSessions(exerciseId) {
    const results = [];
    for (const sess of state.history) {
      const entry = (sess.entries || []).find((e) => e.exerciseId === exerciseId);
      if (entry && entry.sets && entry.sets.length) {
        results.push({
          sessionId: sess.id,
          date: sess.date,
          week: sess.week,
          dayTitle: sess.dayTitle,
          unit: entry.unit || (state.exercises[exerciseId]?.unit || ''),
          notes: entry.notes || '',
          sets: entry.sets
        });
      }
    }
    results.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    return results;
  }

  function getExerciseStats(exerciseId) {
    const ex = state.exercises[exerciseId];
    const sessions = getExerciseSessions(exerciseId);
    let latestDate = null;
    let latestWeight = null;
    let latestSets = [];
    let bestWeight = null;
    let best1RM = null;
    let totalSessions = sessions.length;

    const points = [];
    // chronological ascending for chart
    const asc = [...sessions].reverse();
    for (const s of asc) {
      const working = s.sets.filter((x) => x.tag === 'working' && Number(x.weight) > 0);
      const allNonWarm = s.sets.filter((x) => x.tag !== 'warmup');
      if (working.length) {
        const topW = Math.max(...working.map((x) => Number(x.weight)));
        const top1 = working
          .map((x) => est1RM(x.weight, x.reps))
          .filter((v) => v != null);
        const max1 = top1.length ? Math.max(...top1) : null;
        points.push({ date: s.date, weight: topW, est1rm: max1, week: s.week });
        if (bestWeight === null || topW > bestWeight) bestWeight = topW;
        if (max1 !== null && (best1RM === null || max1 > best1RM)) best1RM = max1;
      } else if (allNonWarm.length) {
        points.push({ date: s.date, weight: 0, est1rm: null, week: s.week, bwOnly: true });
      }
    }

    if (sessions.length) {
      latestDate = sessions[0].date;
      latestSets = sessions[0].sets;
      const wSets = latestSets.filter((x) => x.tag === 'working' && Number(x.weight) > 0);
      latestWeight = wSets.length ? Math.max(...wSets.map((x) => Number(x.weight))) : null;
    }

    return {
      ex,
      sessions,
      points,
      totalSessions,
      latestDate,
      latestWeight,
      latestSets,
      bestWeight,
      best1RM,
      baseline: ex?.baseline || null
    };
  }

  function formatPrevSummary(sets, unit) {
    if (!sets || !sets.length) return '';
    const nonWarm = sets.filter((s) => s.tag !== 'warmup');
    const source = nonWarm.length ? nonWarm : sets;
    const isBW = source.every((s) => s.tag === 'bodyweight' || Number(s.weight) === 0);
    if (isBW) {
      const reps = source.map((s) => s.reps).filter(Boolean);
      const unique = [...new Set(reps)];
      return `${source.length}×${unique.length === 1 ? unique[0] : reps.join('/')} BW`;
    }
    // group identical weight x reps
    const groups = [];
    for (const s of source) {
      const key = `${s.weight}×${s.reps}`;
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.count++;
      else groups.push({ key, weight: s.weight, reps: s.reps, count: 1 });
    }
    return groups
      .map((g) => `${g.count}×${g.reps} @ ${g.weight} lb`)
      .join(', ') + (unitShort(unit) && unitShort(unit) !== 'total' ? ` (${unitShort(unit)})` : '');
  }

  /* Ensure draft exists for a given day */
  function getDraft(dayId) {
    if (state.drafts[dayId]) return state.drafts[dayId];
    const day = state.days.find((d) => d.id === dayId);
    if (!day) return null;
    const isWeek1 = state.activeWeek === 'Week 1';
    const items = day.exercises.map((exId) => {
      const ex = state.exercises[exId];
      const stats = getExerciseStats(exId);
      const prevNonWarm = stats.latestSets.filter((s) => s.tag !== 'warmup');
      const setCount = isWeek1 ? 2 : Math.max(prevNonWarm.length || 3, 2);
      const isBW = ex && ex.unit === 'Bodyweight';
      const defaultSets = [];
      for (let i = 0; i < setCount; i++) {
        const prev = prevNonWarm[i] || prevNonWarm[prevNonWarm.length - 1];
        defaultSets.push({
          tag: isBW ? 'bodyweight' : 'working',
          weight: prev ? (prev.weight === 0 ? '' : prev.weight) : '',
          reps: prev ? prev.reps : '',
          rir: '',
          done: false
        });
      }
      return {
        exerciseId: exId,
        sets: defaultSets,
        notes: '',
        showCues: false,
        showNotes: false
      };
    });
    state.drafts[dayId] = {
      exercises: items,
      cardioNote: '',
      boneDone: false
    };
    saveState();
    return state.drafts[dayId];
  }

  function refreshDraftToEmpty(dayId) {
    delete state.drafts[dayId];
    saveState();
  }

  /* Navigation */
  function setView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add('active');
    document.querySelectorAll('[data-nav]').forEach((b) => {
      b.classList.toggle('active', b.dataset.nav === viewName);
    });
    renderView(viewName);
    window.scrollTo({ top: 0, behavior: 'instant' });
    saveState();
  }

  function renderView(viewName) {
    if (viewName === 'workout') renderWorkout();
    else if (viewName === 'history') renderHistory();
    else if (viewName === 'timers') renderTimers();
    else if (viewName === 'tools') renderTools();
  }

  /* Rest Timer Controller */
  const rest = {
    total: 90,
    remaining: 0,
    running: false,
    label: 'Rest Timer',
    interval: null
  };

  function updateRestUI() {
    const bar = document.getElementById('rest-bar');
    const timeEl = document.getElementById('rest-time');
    const labelEl = document.getElementById('rest-label');
    const toggleBtn = document.getElementById('rest-toggle');
    if (rest.remaining <= 0 && !rest.running) {
      bar.classList.add('hidden');
    } else {
      bar.classList.remove('hidden');
      timeEl.textContent = fmtTime(rest.remaining);
      labelEl.textContent = rest.label;
      toggleBtn.textContent = rest.running ? 'Pause' : 'Resume';
    }
    const bigRest = document.getElementById('timer-rest-clock');
    if (bigRest) bigRest.textContent = fmtTime(rest.remaining > 0 ? rest.remaining : rest.total);
    const bigFill = document.getElementById('timer-rest-fill');
    if (bigFill) {
      const pct = rest.total > 0 ? ((rest.total - rest.remaining) / rest.total) * 100 : 0;
      bigFill.style.width = `${Math.min(100, Math.max(0, rest.remaining > 0 ? pct : 0))}%`;
    }
  }

  function startRestTimer(seconds, label = 'Rest Timer') {
    clearInterval(rest.interval);
    rest.total = seconds;
    rest.remaining = seconds;
    rest.label = label;
    rest.running = true;
    updateRestUI();
    rest.interval = setInterval(() => {
      if (!rest.running) return;
      rest.remaining = Math.max(0, rest.remaining - 1);
      if (rest.remaining === 3) beep(520, 0.08, 1);
      if (rest.remaining === 0) {
        rest.running = false;
        clearInterval(rest.interval);
        beep(880, 0.14, 3, 0.1);
        showToast('Rest complete — ready for next set!');
      }
      updateRestUI();
    }, 1000);
  }

  document.getElementById('rest-minus').addEventListener('click', () => {
    rest.remaining = Math.max(5, rest.remaining - 15);
    rest.total = Math.max(rest.total, rest.remaining);
    updateRestUI();
  });
  document.getElementById('rest-plus').addEventListener('click', () => {
    rest.remaining += 15;
    rest.total = Math.max(rest.total, rest.remaining);
    updateRestUI();
  });
  document.getElementById('rest-toggle').addEventListener('click', () => {
    if (rest.remaining <= 0) return;
    rest.running = !rest.running;
    updateRestUI();
  });
  document.getElementById('rest-close').addEventListener('click', () => {
    clearInterval(rest.interval);
    rest.running = false;
    rest.remaining = 0;
    updateRestUI();
  });

  /* === RENDER: WORKOUT VIEW === */
  function renderWorkout() {
    const container = document.getElementById('view-workout');
    const day = state.days.find((d) => d.id === state.activeDayId) || state.days[0];
    const draft = getDraft(day.id);
    const rampText = window.LIFTLOG_SEED.rampGuide[state.activeWeek] || 'Double progression · 1–2 RIR';

    let workingSetsDone = 0;
    let totalVol = 0;
    for (const item of draft.exercises) {
      const ex = state.exercises[item.exerciseId];
      for (const s of item.sets) {
        if (s.done && s.tag !== 'warmup') workingSetsDone++;
        if (s.done) totalVol += setVolume(s, ex?.unit || '');
      }
    }

    const weekOptions = ['Week 1', 'Week 2', 'Week 3', 'Week 4+', 'Week 5', 'Week 6', 'Week 7', 'Week 8', 'Week 9', 'Week 10', 'Week 11', 'Week 12']
      .map((w) => `<option value="${w}" ${state.activeWeek === w ? 'selected' : ''}>${w}</option>`).join('');

    const savedExact = state.history.find((s) => s.dayId === day.id && s.date === state.activeDate);
    const savedWeek = state.history.find((s) => s.dayId === day.id && s.week === state.activeWeek);
    const savedMatch = savedExact || savedWeek;
    let savedBanner = '';
    if (savedMatch) {
      let sSets = 0;
      let sVol = 0;
      for (const e of (savedMatch.entries || [])) {
        for (const st of (e.sets || [])) {
          if (st.tag !== 'warmup') sSets++;
          sVol += setVolume(st, e.unit);
        }
      }
      savedBanner = `
        <div class="done-banner">
          <div class="done-banner-text">
            <strong>✓ Already logged (${esc(savedMatch.date)})</strong> · ${sSets} working sets · ${sVol.toLocaleString()} lb
            <div class="done-banner-sub">This screen is a blank sheet for your next workout. Tap History to view your saved log.</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-view-saved-history">View Log</button>
        </div>
      `;
    }

    let html = `
      <div class="day-strip" role="tablist" aria-label="Select workout day">
        ${state.days.map((d, idx) => {
          const doneThisWeek = state.history.some((s) => s.dayId === d.id && s.week === state.activeWeek);
          return `
            <button type="button" class="day-pill ${d.id === day.id ? 'active' : ''}" data-select-day="${d.id}">
              <span class="d-num">Day ${idx + 1}${doneThisWeek ? '<span class="d-done" title="Logged this week">✓</span>' : ''}</span>
              <span class="d-name">${esc(d.short)}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="session-bar">
        <div class="session-top">
          <div class="session-title-group">
            <h2>${esc(day.title)}</h2>
            <div class="session-sub">${esc(day.subtitle)}</div>
          </div>
          <div class="session-controls">
            <input type="date" id="workout-date" value="${esc(state.activeDate)}" aria-label="Workout date" />
            <select id="workout-week" aria-label="Training week">${weekOptions}</select>
          </div>
        </div>
        ${savedBanner}
        <div class="session-sub" style="color: var(--warm);">Ramp guide: ${esc(rampText)}</div>
        <div class="session-stats">
          <span>Checked off now: <strong class="tabular">${workingSetsDone}</strong> working sets · <strong class="tabular">${totalVol.toLocaleString()} lb</strong> volume</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-ex-today">+ Add Extra Lift</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-finish-workout">Finish &amp; Save</button>
          </div>
        </div>
      </div>

      <div class="exercise-list">
    `;

    // Bone Stimulus Block (Days 2 & 4)
    if (day.boneBlock) {
      html += `
        <div class="ex-card is-special">
          <div class="ex-header">
            <div class="ex-title-row">
              <div class="ex-name-wrap">
                <h3 class="ex-name">${esc(day.boneBlock.title)}</h3>
                <div class="ex-badges">
                  <span class="chip chip-warm">Osteopenia Bone Stimulus</span>
                  <span class="chip">Right hip · No jumping</span>
                </div>
              </div>
              <button type="button" class="check-btn ${draft.boneDone ? 'checked' : ''}" id="btn-bone-done" title="Mark bone block complete">
                ✓
              </button>
            </div>
          </div>
          <div class="special-body">
            <span class="special-desc">${esc(day.boneBlock.desc)}</span>
            <button type="button" class="btn btn-secondary btn-sm" data-launch-timer="heel">Open Counter</button>
          </div>
        </div>
      `;
    }

    // Exercise Cards
    draft.exercises.forEach((item, exIdx) => {
      const ex = state.exercises[item.exerciseId] || {
        id: item.exerciseId,
        name: item.exerciseId,
        unit: 'Total',
        cues: 'Focus on controlled reps and neutral neck.',
        defaultRestSec: 75
      };
      const stats = getExerciseStats(ex.id);
      const prevSummary = stats.latestSets.length ? formatPrevSummary(stats.latestSets, ex.unit) : '';
      const prevNonWarm = stats.latestSets.filter((s) => s.tag !== 'warmup');

      html += `
        <article class="ex-card" data-ex-idx="${exIdx}">
          <div class="ex-header">
            <div class="ex-title-row">
              <div class="ex-name-wrap">
                <h3 class="ex-name">${esc(ex.name)}</h3>
                <div class="ex-badges">
                  <span class="chip">${esc(ex.unit)}</span>
                  ${ex.unilateral ? `<span class="chip chip-warm">Right leg first</span>` : ''}
                  ${ex.custom ? `<span class="chip chip-accent">Custom</span>` : ''}
                </div>
              </div>
              <span class="chip tabular" style="font-size:12px;">${ex.defaultRestSec || 75}s rest</span>
            </div>
            <div class="ex-prev">
              ${prevSummary ? `<span>Prev (${esc(stats.latestDate)}): <strong>${esc(prevSummary)}</strong></span>` : `<span style="color:var(--text-dim);">No logged session yet</span>`}
              ${ex.baseline && ex.baseline.display && ex.baseline.display !== 'Not found' ? `<span class="baseline-tag">Jun/Jul: ${esc(ex.baseline.display)}</span>` : ''}
            </div>
          </div>

          <div class="ex-action-row">
            <button type="button" class="btn btn-ghost btn-sm" data-toggle-cue="${exIdx}">${item.showCues ? 'Hide Cues' : 'C6 / Hip Cues'}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-swap-ex="${exIdx}">⇄ Swap</button>
            ${ex.isBarbell ? `<button type="button" class="btn btn-ghost btn-sm" data-plate-for="${exIdx}">Plates</button>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" data-open-history="${ex.id}">History</button>
            <button type="button" class="btn btn-ghost btn-sm" data-toggle-notes="${exIdx}">${item.notes || item.showNotes ? 'Notes •' : 'Notes'}</button>
          </div>

          ${item.showCues ? `<div class="cue-panel"><strong>Form &amp; Safety:</strong> ${esc(ex.cues || 'Keep neck neutral and right hip aligned.')}</div>` : ''}

          <div class="sets-wrap">
            <div class="set-head">
              <div>Set</div>
              <div class="align-left">Prev</div>
              <div>${ex.unit === 'Bodyweight' ? 'Load' : 'lb'}</div>
              <div>Reps</div>
              <div>RIR</div>
              <div>Done</div>
              <div></div>
            </div>
            ${item.sets.map((s, sIdx) => {
              const tagLabel = s.tag === 'warmup' ? 'W' : s.tag === 'bodyweight' ? 'BW' : (
                item.sets.slice(0, sIdx + 1).filter((x) => x.tag !== 'warmup').length
              );
              const prevMatch = prevNonWarm[sIdx] || prevNonWarm[prevNonWarm.length - 1];
              const prevHint = prevMatch
                ? (prevMatch.tag === 'bodyweight' || Number(prevMatch.weight) === 0 ? `${prevMatch.reps} BW` : `${prevMatch.weight}×${prevMatch.reps}`)
                : '—';
              return `
                <div class="set-row ${s.done ? 'done' : ''} ${s.tag === 'warmup' ? 'warmup' : ''}">
                  <button type="button" class="tag-btn ${s.tag}" data-cycle-tag="${exIdx}:${sIdx}" title="Tap to cycle: Working / Warm-up / Bodyweight">${tagLabel}</button>
                  <div class="prev-cell tabular" title="Previous set">${esc(prevHint)}</div>
                  <input class="set-input" type="number" step="0.5" min="0" inputmode="decimal" placeholder="${s.tag === 'bodyweight' ? 'BW' : 'lb'}" value="${esc(s.weight)}" data-set-field="${exIdx}:${sIdx}:weight" aria-label="Weight in pounds" />
                  <input class="set-input" type="number" step="1" min="0" inputmode="numeric" placeholder="reps" value="${esc(s.reps)}" data-set-field="${exIdx}:${sIdx}:reps" aria-label="Repetitions" />
                  <input class="set-input" type="number" step="0.5" min="0" max="10" inputmode="decimal" placeholder="—" value="${esc(s.rir)}" data-set-field="${exIdx}:${sIdx}:rir" aria-label="Reps in reserve" />
                  <button type="button" class="check-btn ${s.done ? 'checked' : ''}" data-toggle-done="${exIdx}:${sIdx}" aria-label="Mark set complete">✓</button>
                  <button type="button" class="del-btn" data-del-set="${exIdx}:${sIdx}" title="Remove set">&times;</button>
                </div>
              `;
            }).join('')}

            <div class="sets-footer">
              <div class="sets-footer-left">
                <button type="button" class="btn btn-secondary btn-sm" data-add-set="${exIdx}:working">+ Working Set</button>
                <button type="button" class="btn btn-ghost btn-sm" data-add-set="${exIdx}:warmup">+ Warm-up</button>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" style="color:var(--text-dim);" data-remove-ex="${exIdx}">Remove</button>
            </div>

            ${item.showNotes || item.notes ? `
              <div class="ex-notes-box">
                <input type="text" placeholder="Exercise note (e.g., felt easy, slight trap tightness, tempo)..." value="${esc(item.notes)}" data-ex-notes="${exIdx}" />
              </div>
            ` : ''}
          </div>
        </article>
      `;
    });

    // Cardio Finisher Card
    if (day.cardio) {
      const targetTab = day.cardio.type === 'kb_emom' ? 'kb' : day.cardio.type === 'step_ups' ? 'stepups' : 'incline';
      html += `
        <div class="ex-card is-special">
          <div class="ex-header">
            <div class="ex-title-row">
              <div class="ex-name-wrap">
                <h3 class="ex-name">${esc(day.cardio.title)}</h3>
                <div class="ex-badges"><span class="chip chip-accent">Quick Cardio Finisher</span></div>
              </div>
              <button type="button" class="btn btn-primary btn-sm" data-launch-timer="${targetTab}">Start Timer</button>
            </div>
          </div>
          <div class="special-body" style="flex-direction:column; align-items:stretch;">
            <span class="special-desc">${esc(day.cardio.desc)}</span>
            <input type="text" id="cardio-note-input" placeholder="Log cardio (e.g., 11.5 min @ 10% / 4% incline)" value="${esc(draft.cardioNote || '')}" />
          </div>
        </div>
      `;
    }

    html += `</div>`;
    container.innerHTML = html;

    // Bind events
    container.querySelectorAll('[data-select-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeDayId = btn.dataset.selectDay;
        saveState();
        renderWorkout();
      });
    });

    document.getElementById('workout-date').addEventListener('change', (e) => {
      state.activeDate = e.target.value;
      saveState();
      renderWorkout();
    });
    document.getElementById('workout-week').addEventListener('change', (e) => {
      state.activeWeek = e.target.value;
      saveState();
      renderWorkout();
    });
    const viewSavedBtn = document.getElementById('btn-view-saved-history');
    if (viewSavedBtn) {
      viewSavedBtn.addEventListener('click', () => {
        state.historyTab = 'sessions';
        setView('history');
      });
    }
    document.getElementById('btn-add-ex-today').addEventListener('click', () => openAddExerciseModal(day.id));
    document.getElementById('btn-finish-workout').addEventListener('click', () => finishWorkout(day.id));

    const boneBtn = document.getElementById('btn-bone-done');
    if (boneBtn) {
      boneBtn.addEventListener('click', () => {
        draft.boneDone = !draft.boneDone;
        if (draft.boneDone) { beep(740, 0.1, 1); showToast('Bone stimulus block done!'); }
        saveState();
        renderWorkout();
      });
    }

    const cardioInput = document.getElementById('cardio-note-input');
    if (cardioInput) {
      cardioInput.addEventListener('input', (e) => {
        draft.cardioNote = e.target.value;
        saveState();
      });
    }

    container.querySelectorAll('[data-launch-timer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.timerTab = btn.dataset.launchTimer;
        setView('timers');
      });
    });

    container.querySelectorAll('[data-toggle-cue]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.toggleCue);
        draft.exercises[i].showCues = !draft.exercises[i].showCues;
        renderWorkout();
      });
    });

    container.querySelectorAll('[data-toggle-notes]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.toggleNotes);
        draft.exercises[i].showNotes = !draft.exercises[i].showNotes;
        renderWorkout();
      });
    });

    container.querySelectorAll('[data-ex-notes]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        draft.exercises[Number(inp.dataset.exNotes)].notes = e.target.value;
        saveState();
      });
    });

    container.querySelectorAll('[data-swap-ex]').forEach((btn) => {
      btn.addEventListener('click', () => openSwapModal(day.id, Number(btn.dataset.swapEx)));
    });

    container.querySelectorAll('[data-plate-for]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = draft.exercises[Number(btn.dataset.plateFor)];
        const wSet = item.sets.find((s) => s.tag === 'working' && Number(s.weight) >= 45);
        if (wSet) state.plateTarget = Number(wSet.weight);
        openPlateModal();
      });
    });

    container.querySelectorAll('[data-open-history]').forEach((btn) => {
      btn.addEventListener('click', () => openExerciseHistoryModal(btn.dataset.openHistory));
    });

    container.querySelectorAll('[data-cycle-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [ei, si] = btn.dataset.cycleTag.split(':').map(Number);
        const s = draft.exercises[ei].sets[si];
        const order = ['working', 'warmup', 'bodyweight'];
        s.tag = order[(order.indexOf(s.tag) + 1) % order.length];
        if (s.tag === 'bodyweight' && !s.weight) s.weight = 0;
        saveState();
        renderWorkout();
      });
    });

    container.querySelectorAll('[data-set-field]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const [ei, si, field] = inp.dataset.setField.split(':');
        draft.exercises[Number(ei)].sets[Number(si)][field] = e.target.value;
        saveState();
      });
    });

    container.querySelectorAll('[data-toggle-done]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [ei, si] = btn.dataset.toggleDone.split(':').map(Number);
        const item = draft.exercises[ei];
        const s = item.sets[si];
        s.done = !s.done;
        if (s.done && s.tag !== 'warmup') {
          const ex = state.exercises[item.exerciseId];
          startRestTimer(ex?.defaultRestSec || 75, `Rest · ${ex?.name || 'Next set'}`);
          beep(620, 0.08, 1);
        }
        saveState();
        renderWorkout();
      });
    });

    container.querySelectorAll('[data-del-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [ei, si] = btn.dataset.delSet.split(':').map(Number);
        if (draft.exercises[ei].sets.length > 1) {
          draft.exercises[ei].sets.splice(si, 1);
        } else {
          draft.exercises[ei].sets[0] = { tag: 'working', weight: '', reps: '', rir: '', done: false };
        }
        saveState();
        renderWorkout();
      });
    });

    container.querySelectorAll('[data-add-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [ei, type] = btn.dataset.addSet.split(':');
        const sets = draft.exercises[Number(ei)].sets;
        const last = sets[sets.length - 1] || { weight: '', reps: '' };
        sets.push({
          tag: type,
          weight: type === 'warmup' ? '' : last.weight,
          reps: type === 'warmup' ? 10 : last.reps,
          rir: '',
          done: false
        });
        saveState();
        renderWorkout();
      });
    });

    container.querySelectorAll('[data-remove-ex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.removeEx);
        const ex = state.exercises[draft.exercises[i].exerciseId];
        if (confirm(`Remove "${ex?.name || 'exercise'}" from today's workout?`)) {
          draft.exercises.splice(i, 1);
          saveState();
          renderWorkout();
        }
      });
    });
  }

  function finishWorkout(dayId) {
    const day = state.days.find((d) => d.id === dayId);
    const draft = getDraft(dayId);
    const entries = [];
    const skipped = [];

    for (const item of draft.exercises) {
      const ex = state.exercises[item.exerciseId];
      const completed = item.sets.filter((s) => s.done || (Number(s.reps) > 0 && (Number(s.weight) > 0 || s.tag === 'bodyweight')));
      if (completed.length) {
        entries.push({
          exerciseId: item.exerciseId,
          name: ex?.name || item.exerciseId,
          unit: ex?.unit || 'Total',
          notes: item.notes || '',
          sets: completed.map((s) => ({
            tag: s.tag,
            weight: Number(s.weight) || 0,
            reps: Number(s.reps) || 0,
            rir: s.rir === '' ? '' : Number(s.rir),
            done: true
          }))
        });
      } else {
        skipped.push(ex?.name || item.exerciseId);
      }
    }

    if (!entries.length && !draft.cardioNote && !draft.boneDone) {
      showToast('Check off or enter at least one set first!');
      return;
    }

    const session = {
      id: `session_${state.activeDate}_${dayId}_${Date.now()}`,
      date: state.activeDate,
      week: state.activeWeek,
      dayId,
      dayTitle: day.title,
      boneDone: !!draft.boneDone,
      cardioNote: draft.cardioNote || '',
      entries,
      skipped
    };

    state.history.unshift(session);
    refreshDraftToEmpty(dayId);

    // Advance suggestion to next consecutive day in the 4-day block
    const nextIdx = (state.days.findIndex((d) => d.id === dayId) + 1) % state.days.length;
    state.activeDayId = state.days[nextIdx].id;
    beep(784, 0.12, 2, 0.1);
    saveState();
    showToast(`Saved ${day.title}! Next up: ${state.days[nextIdx].short}`);
    state.historyTab = 'sessions';
    setView('history');
  }

  /* === MODAL HELPERS === */
  const backdrop = document.getElementById('modal-backdrop');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    backdrop.classList.add('open');
    modalBody.scrollTop = 0;
    requestAnimationFrame(() => { modalBody.scrollTop = 0; });
  }
  function closeModal() {
    modalBody.scrollTop = 0;
    backdrop.classList.remove('open');
  }
  document.getElementById('modal-close').addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  /* === SWAP EXERCISE MODAL === */
  function openSwapModal(dayId, exIdx) {
    const day = state.days.find((d) => d.id === dayId);
    const draft = getDraft(dayId);
    const currentId = draft.exercises[exIdx].exerciseId;
    const currentEx = state.exercises[currentId];
    let selectedScope = 'today'; // 'today' | 'permanent'
    let locFilter = 'All';
    let q = '';

    function renderSwapBody() {
      const recommended = (currentEx?.swaps || []).map((id) => state.exercises[id]).filter(Boolean);
      const others = Object.values(state.exercises).filter(
        (e) => e.id !== currentId && !(currentEx?.swaps || []).includes(e.id)
      );
      const matches = (e) => {
        if (locFilter !== 'All' && !(e.locations || []).includes(locFilter)) return false;
        if (q && !e.name.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      };
      const recList = recommended.filter(matches);
      const otherList = others.filter(matches);

      modalBody.innerHTML = `
        <div class="seg-tabs" role="tablist">
          <button type="button" class="${selectedScope === 'today' ? 'active' : ''}" data-scope="today">Just today</button>
          <button type="button" class="${selectedScope === 'permanent' ? 'active' : ''}" data-scope="permanent">Replace going forward</button>
        </div>

        <input type="text" class="search-input" style="margin-bottom:0;" id="swap-search" placeholder="Search exercises..." value="${esc(q)}" />

        <div class="filter-row" style="margin-bottom:0;">
          ${window.LIFTLOG_SEED.locations.map((loc) => `
            <button type="button" class="filter-chip ${locFilter === loc ? 'active' : ''}" data-loc="${esc(loc)}">${esc(loc)}</button>
          `).join('')}
        </div>

        ${recList.length ? `
          <div class="text-sm" style="color:var(--accent); font-weight:600;">Recommended C6 &amp; Hip-Safe Swaps</div>
          <div class="stack-sm">
            ${recList.map((e) => `
              <button type="button" class="swap-opt" data-pick-swap="${e.id}">
                <div class="so-top">
                  <span class="so-name">${esc(e.name)}</span>
                  <span class="chip">${esc(e.unit)}</span>
                </div>
                <span class="so-cue">${esc(e.cues || '')}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}

        ${otherList.length ? `
          <div class="text-sm text-muted" style="font-weight:600; margin-top:4px;">All Other Exercises</div>
          <div class="stack-sm">
            ${otherList.map((e) => `
              <button type="button" class="swap-opt" data-pick-swap="${e.id}">
                <div class="so-top">
                  <span class="so-name">${esc(e.name)}</span>
                  <span class="chip">${esc(e.category)} · ${esc(e.unit)}</span>
                </div>
              </button>
            `).join('')}
          </div>
        ` : ''}

        <div class="divider"></div>
        <button type="button" class="btn btn-secondary" id="btn-swap-create-custom">+ Create Custom Exercise</button>
      `;

      modalBody.querySelectorAll('[data-scope]').forEach((b) => {
        b.addEventListener('click', () => { selectedScope = b.dataset.scope; renderSwapBody(); });
      });
      modalBody.querySelectorAll('[data-loc]').forEach((b) => {
        b.addEventListener('click', () => { locFilter = b.dataset.loc; renderSwapBody(); });
      });
      const searchEl = document.getElementById('swap-search');
      searchEl.addEventListener('input', (e) => {
        q = e.target.value;
        renderSwapBody();
        const s = document.getElementById('swap-search');
        s.focus();
        s.setSelectionRange(q.length, q.length);
      });
      modalBody.querySelectorAll('[data-pick-swap]').forEach((b) => {
        b.addEventListener('click', () => {
          const newId = b.dataset.pickSwap;
          const newEx = state.exercises[newId];
          const prevStats = getExerciseStats(newId);
          const prevNW = prevStats.latestSets.filter((s) => s.tag !== 'warmup');
          draft.exercises[exIdx] = {
            exerciseId: newId,
            sets: (prevNW.length ? prevNW : [{ tag: newEx.unit === 'Bodyweight' ? 'bodyweight' : 'working', weight: '', reps: '' }, { tag: newEx.unit === 'Bodyweight' ? 'bodyweight' : 'working', weight: '', reps: '' }])
              .map((s) => ({ tag: s.tag, weight: s.weight === 0 ? '' : s.weight, reps: s.reps, rir: '', done: false })),
            notes: '',
            showCues: true,
            showNotes: false
          };
          if (selectedScope === 'permanent') {
            day.exercises[exIdx] = newId;
            showToast(`Replaced going forward with ${newEx.name}`);
          } else {
            showToast(`Swapped for today to ${newEx.name}`);
          }
          saveState();
          closeModal();
          renderWorkout();
        });
      });
      document.getElementById('btn-swap-create-custom').addEventListener('click', () => {
        openCustomExerciseModal((newExId) => {
          const newEx = state.exercises[newExId];
          draft.exercises[exIdx] = {
            exerciseId: newExId,
            sets: [
              { tag: newEx.unit === 'Bodyweight' ? 'bodyweight' : 'working', weight: '', reps: '', rir: '', done: false },
              { tag: newEx.unit === 'Bodyweight' ? 'bodyweight' : 'working', weight: '', reps: '', rir: '', done: false }
            ],
            notes: '',
            showCues: false,
            showNotes: false
          };
          if (selectedScope === 'permanent') day.exercises[exIdx] = newExId;
          saveState();
          closeModal();
          renderWorkout();
        });
      });
    }

    openModal(`Swap: ${currentEx?.name || 'Exercise'}`, '');
    renderSwapBody();
  }

  function openAddExerciseModal(dayId) {
    const draft = getDraft(dayId);
    let q = '';
    function renderBody() {
      const list = Object.values(state.exercises).filter(
        (e) => !q || e.name.toLowerCase().includes(q.toLowerCase())
      );
      modalBody.innerHTML = `
        <input type="text" class="search-input" style="margin-bottom:0;" id="add-ex-search" placeholder="Search library..." value="${esc(q)}" />
        <button type="button" class="btn btn-primary" id="btn-add-custom-new">+ Create Custom Exercise</button>
        <div class="stack-sm">
          ${list.map((e) => `
            <button type="button" class="swap-opt" data-add-lib="${e.id}">
              <div class="so-top">
                <span class="so-name">${esc(e.name)}</span>
                <span class="chip">${esc(e.category)} · ${esc(e.unit)}</span>
              </div>
            </button>
          `).join('')}
        </div>
      `;
      const s = document.getElementById('add-ex-search');
      s.addEventListener('input', (e) => {
        q = e.target.value;
        renderBody();
        const s2 = document.getElementById('add-ex-search');
        s2.focus();
        s2.setSelectionRange(q.length, q.length);
      });
      modalBody.querySelectorAll('[data-add-lib]').forEach((b) => {
        b.addEventListener('click', () => {
          const ex = state.exercises[b.dataset.addLib];
          draft.exercises.push({
            exerciseId: ex.id,
            sets: [
              { tag: ex.unit === 'Bodyweight' ? 'bodyweight' : 'working', weight: '', reps: '', rir: '', done: false },
              { tag: ex.unit === 'Bodyweight' ? 'bodyweight' : 'working', weight: '', reps: '', rir: '', done: false }
            ],
            notes: '',
            showCues: false,
            showNotes: false
          });
          saveState();
          closeModal();
          renderWorkout();
          showToast(`Added ${ex.name} to today`);
        });
      });
      document.getElementById('btn-add-custom-new').addEventListener('click', () => {
        openCustomExerciseModal((newExId) => {
          const ex = state.exercises[newExId];
          draft.exercises.push({
            exerciseId: ex.id,
            sets: [
              { tag: ex.unit === 'Bodyweight' ? 'bodyweight' : 'working', weight: '', reps: '', rir: '', done: false },
              { tag: ex.unit === 'Bodyweight' ? 'bodyweight' : 'working', weight: '', reps: '', rir: '', done: false }
            ],
            notes: '',
            showCues: false,
            showNotes: false
          });
          saveState();
          closeModal();
          renderWorkout();
        });
      });
    }
    openModal('Add Exercise to Today', '');
    renderBody();
  }

  function openCustomExerciseModal(onCreated) {
    openModal('Create Custom Exercise', `
      <form id="custom-ex-form" class="stack-sm" style="gap:10px;">
        <div class="field">
          <label>Exercise Name *</label>
          <input type="text" id="ce-name" required placeholder="e.g., Landmine Squat, Cable Kickback" />
        </div>
        <div class="config-grid" style="grid-template-columns:1fr 1fr; margin-top:0;">
          <div class="field">
            <label>Body Area</label>
            <select id="ce-cat">
              <option value="Upper">Upper</option>
              <option value="Lower">Lower</option>
              <option value="Core">Core</option>
            </select>
          </div>
          <div class="field">
            <label>Weight Unit</label>
            <select id="ce-unit">
              <option value="Total (bar + plates)">Total (bar + plates)</option>
              <option value="Per hand">Per hand</option>
              <option value="Per side">Per side</option>
              <option value="Cable stack">Cable stack</option>
              <option value="Machine stack">Machine stack</option>
              <option value="Bodyweight">Bodyweight</option>
            </select>
          </div>
        </div>
        <div class="config-grid" style="grid-template-columns:1fr 1fr; margin-top:0;">
          <div class="field">
            <label>Default Rest (sec)</label>
            <input type="number" id="ce-rest" value="75" min="15" max="300" />
          </div>
          <div class="field">
            <label>Location Tag</label>
            <select id="ce-loc">
              <option value="Commercial Gym">Commercial Gym</option>
              <option value="Dumbbells / Home">Dumbbells / Home</option>
              <option value="TRX / Bodyweight">TRX / Bodyweight</option>
            </select>
          </div>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; color:var(--text-muted);">
          <input type="checkbox" id="ce-barbell" style="width:auto;" /> Barbell lift (show Plate Calculator shortcut)
        </label>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; color:var(--text-muted);">
          <input type="checkbox" id="ce-unilateral" style="width:auto;" /> Unilateral (show "Right leg first" badge)
        </label>
        <div class="field">
          <label>C6 / Right-Hip Form Cues (optional)</label>
          <textarea id="ce-cues" rows="2" placeholder="e.g., keep chin tucked, start right side first..."></textarea>
        </div>
        <button type="submit" class="btn btn-primary" style="margin-top:4px;">Save Custom Exercise</button>
      </form>
    `);

    document.getElementById('custom-ex-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('ce-name').value.trim();
      if (!name) return;
      const id = 'custom_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' + Date.now().toString(36).slice(-4);
      state.exercises[id] = {
        id,
        name,
        category: document.getElementById('ce-cat').value,
        unit: document.getElementById('ce-unit').value,
        isBarbell: document.getElementById('ce-barbell').checked,
        unilateral: document.getElementById('ce-unilateral').checked,
        locations: [document.getElementById('ce-loc').value],
        defaultRestSec: Number(document.getElementById('ce-rest').value) || 75,
        cues: document.getElementById('ce-cues').value.trim(),
        custom: true,
        swaps: []
      };
      saveState();
      showToast(`Created "${name}"`);
      if (onCreated) onCreated(id);
      else { closeModal(); renderView(state.activeView); }
    });
  }

  /* === RENDER: HISTORY & PRs VIEW === */
  function renderHistory() {
    const container = document.getElementById('view-history');
    const totalSessions = state.history.length;
    let totalWorkingSets = 0;
    let totalVolume = 0;
    for (const sess of state.history) {
      for (const e of (sess.entries || [])) {
        for (const s of (e.sets || [])) {
          if (s.tag !== 'warmup') totalWorkingSets++;
          totalVolume += setVolume(s, e.unit);
        }
      }
    }

    let html = `
      <div class="kpi-strip">
        <div class="kpi-card">
          <div class="kpi-val">${totalSessions}</div>
          <div class="kpi-lbl">Sessions</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${totalWorkingSets}</div>
          <div class="kpi-lbl">Working Sets</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${totalVolume.toLocaleString()}</div>
          <div class="kpi-lbl">Volume (lb)</div>
        </div>
      </div>

      <div class="seg-tabs">
        <button type="button" class="${state.historyTab === 'exercises' ? 'active' : ''}" data-htab="exercises">By Exercise &amp; PRs</button>
        <button type="button" class="${state.historyTab === 'sessions' ? 'active' : ''}" data-htab="sessions">Past Sessions</button>
      </div>
    `;

    if (state.historyTab === 'exercises') {
      const filters = ['All', 'Has Logs', 'Upper', 'Lower', 'Custom'];
      const q = (state.historySearch || '').toLowerCase();
      const allEx = Object.values(state.exercises)
        .map((e) => getExerciseStats(e.id))
        .filter((st) => {
          if (q && !st.ex.name.toLowerCase().includes(q)) return false;
          if (state.historyFilter === 'Has Logs') return st.totalSessions > 0 || (st.baseline && st.baseline.weight);
          if (state.historyFilter === 'Upper') return st.ex.category === 'Upper';
          if (state.historyFilter === 'Lower') return st.ex.category === 'Lower';
          if (state.historyFilter === 'Custom') return !!st.ex.custom;
          return true;
        })
        .sort((a, b) => {
          const aScore = (a.totalSessions > 0 ? 2 : 0) + (a.baseline?.weight ? 1 : 0);
          const bScore = (b.totalSessions > 0 ? 2 : 0) + (b.baseline?.weight ? 1 : 0);
          if (bScore !== aScore) return bScore - aScore;
          return a.ex.name.localeCompare(b.ex.name);
        });

      html += `
        <input type="text" id="history-search" class="search-input" placeholder="Search exercise (e.g., Bench Press, Face Pull)..." value="${esc(state.historySearch)}" />
        <div class="filter-row">
          ${filters.map((f) => `<button type="button" class="filter-chip ${state.historyFilter === f ? 'active' : ''}" data-hfilter="${f}">${f}</button>`).join('')}
        </div>
        <div class="pr-grid">
          ${allEx.map((st) => {
            const latestLabel = st.latestWeight !== null ? `${st.latestWeight} lb` : st.totalSessions > 0 ? 'BW' : '—';
            const bestLabel = st.bestWeight !== null ? `${st.bestWeight} lb` : '—';
            const baseLabel = st.baseline?.weight ? `${st.baseline.weight} lb` : '—';
            return `
              <button type="button" class="pr-card" data-open-ex="${st.ex.id}">
                <div class="pr-top">
                  <div>
                    <div class="pr-name">${esc(st.ex.name)}</div>
                    <div style="font-size:12px; color:var(--text-dim); margin-top:2px;">
                      ${esc(st.ex.category)} · ${esc(st.ex.unit)}${st.latestDate ? ` · Last ${esc(st.latestDate)}` : ''}
                    </div>
                  </div>
                  ${st.best1RM ? `<span class="chip chip-accent tabular">Est 1RM ${st.best1RM}</span>` : `<span class="chip">${st.totalSessions} log${st.totalSessions === 1 ? '' : 's'}</span>`}
                </div>
                <div class="pr-metrics">
                  <div class="pr-metric">
                    <span class="m-lbl">Current</span>
                    <span class="m-val accent">${esc(latestLabel)}</span>
                  </div>
                  <div class="pr-metric">
                    <span class="m-lbl">Best Logged</span>
                    <span class="m-val">${esc(bestLabel)}</span>
                  </div>
                  <div class="pr-metric">
                    <span class="m-lbl">Jun/Jul Base</span>
                    <span class="m-val warm">${esc(baseLabel)}</span>
                  </div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else {
      if (!state.history.length) {
        html += `<div class="panel"><p class="muted">No saved workouts yet. Finish a session on the Workout tab to see it here!</p></div>`;
      } else {
        html += state.history.map((sess) => {
          let wSets = 0;
          let vol = 0;
          for (const e of (sess.entries || [])) {
            for (const s of (e.sets || [])) {
              if (s.tag !== 'warmup') wSets++;
              vol += setVolume(s, e.unit);
            }
          }
          return `
            <div class="log-card">
              <div class="log-card-head">
                <div>
                  <div style="font-weight:700; font-size:15px;">${esc(sess.dayTitle)}</div>
                  <div style="font-size:12.5px; color:var(--text-muted);">${esc(sess.date)} · ${esc(sess.week)} · ${wSets} working sets · ${vol.toLocaleString()} lb</div>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-del-session="${esc(sess.id)}">Delete</button>
              </div>
              ${(sess.entries || []).map((e) => `
                <div class="log-entry">
                  <span class="le-name">${esc(e.name)}</span>
                  <span class="le-sets">${esc(formatPrevSummary(e.sets, e.unit))}</span>
                </div>
              `).join('')}
              ${sess.cardioNote ? `<div class="log-entry"><span class="le-name" style="color:var(--accent);">Cardio</span><span class="le-sets">${esc(sess.cardioNote)}</span></div>` : ''}
              ${sess.skipped && sess.skipped.length ? `<div class="log-entry"><span class="le-name" style="color:var(--text-dim);">Skipped</span><span class="le-sets">${esc(sess.skipped.join(', '))}</span></div>` : ''}
            </div>
          `;
        }).join('');
      }
    }

    container.innerHTML = html;

    container.querySelectorAll('[data-htab]').forEach((b) => {
      b.addEventListener('click', () => { state.historyTab = b.dataset.htab; renderHistory(); });
    });
    container.querySelectorAll('[data-hfilter]').forEach((b) => {
      b.addEventListener('click', () => { state.historyFilter = b.dataset.hfilter; renderHistory(); });
    });
    const hs = document.getElementById('history-search');
    if (hs) {
      hs.addEventListener('input', (e) => {
        state.historySearch = e.target.value;
        renderHistory();
        const el = document.getElementById('history-search');
        el.focus();
        el.setSelectionRange(state.historySearch.length, state.historySearch.length);
      });
    }
    container.querySelectorAll('[data-open-ex]').forEach((b) => {
      b.addEventListener('click', () => openExerciseHistoryModal(b.dataset.openEx));
    });
    container.querySelectorAll('[data-del-session]').forEach((b) => {
      b.addEventListener('click', () => {
        if (confirm('Delete this saved workout session?')) {
          state.history = state.history.filter((s) => s.id !== b.dataset.delSession);
          saveState();
          renderHistory();
          showToast('Session deleted');
        }
      });
    });
  }

  /* === EXERCISE DETAIL & SVG PROGRESS CHART MODAL === */
  function buildProgressChartSVG(points, metric, baselineVal) {
    const W = 520, H = 200;
    const padL = 46, padR = 20, padT = 18, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const valid = points.filter((p) => (metric === 'est1rm' ? p.est1rm != null : !p.bwOnly && p.weight > 0));
    if (!valid.length && !baselineVal) {
      return `<div style="text-align:center; padding:26px 10px; color:var(--text-dim); font-size:13px;">Log a weighted working set to plot your progress curve here.</div>`;
    }

    const vals = valid.map((p) => (metric === 'est1rm' ? p.est1rm : p.weight));
    if (baselineVal) vals.push(baselineVal);
    let minV = Math.min(...vals);
    let maxV = Math.max(...vals);
    if (minV === maxV) { minV = Math.max(0, minV - 10); maxV = maxV + 10; }
    else { const pad = (maxV - minV) * 0.18; minV = Math.max(0, Math.floor((minV - pad) / 5) * 5); maxV = Math.ceil((maxV + pad) / 5) * 5; }

    const xFor = (i) => valid.length <= 1 ? padL + plotW / 2 : padL + (i / (valid.length - 1)) * plotW;
    const yFor = (v) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

    const ticks = [minV, Math.round((minV + maxV) / 2), maxV];
    const grid = ticks.map((t) => {
      const y = yFor(t);
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#253039" stroke-width="1"/>
              <text x="${padL - 8}" y="${y + 4}" fill="#6E7E89" font-size="12" text-anchor="end">${t}</text>`;
    }).join('');

    let baseLine = '';
    if (baselineVal) {
      const by = yFor(baselineVal);
      baseLine = `<line x1="${padL}" y1="${by}" x2="${W - padR}" y2="${by}" stroke="#E0A44A" stroke-width="1.5" stroke-dasharray="5,4"/>
                  <text x="${W - padR}" y="${Math.max(padT + 10, by - 5)}" fill="#E0A44A" font-size="12" text-anchor="end">Jun/Jul Base (${baselineVal} lb)</text>`;
    }

    let linePath = '';
    if (valid.length >= 2) {
      const d = valid.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(metric === 'est1rm' ? p.est1rm : p.weight).toFixed(1)}`).join(' ');
      linePath = `<path d="${d}" fill="none" stroke="#38B2AC" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    const dots = valid.map((p, i) => {
      const v = metric === 'est1rm' ? p.est1rm : p.weight;
      const x = xFor(i).toFixed(1);
      const y = yFor(v).toFixed(1);
      const label = p.date.slice(5);
      return `
        <circle cx="${x}" cy="${y}" r="5" fill="#0D1114" stroke="#38B2AC" stroke-width="2.5"/>
        <text x="${x}" y="${Number(y) - 10}" fill="#EEF2F4" font-size="12" font-weight="600" text-anchor="middle">${v}</text>
        <text x="${x}" y="${H - 10}" fill="#6E7E89" font-size="12" text-anchor="middle">${label}</text>
      `;
    }).join('');

    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Progress chart">${grid}${baseLine}${linePath}${dots}</svg>`;
  }

  function openExerciseHistoryModal(exId) {
    const stats = getExerciseStats(exId);
    const ex = stats.ex;
    if (!ex) return;
    let metric = 'weight';

    function draw() {
      const baseVal = metric === 'est1rm' ? (ex.baseline?.est1rm || null) : (ex.baseline?.weight || null);
      const chartSvg = buildProgressChartSVG(stats.points, metric, baseVal);

      modalBody.innerHTML = `
        <div class="kpi-strip" style="margin-bottom:0;">
          <div class="kpi-card">
            <div class="kpi-val">${stats.latestWeight !== null ? `${stats.latestWeight}` : '—'}</div>
            <div class="kpi-lbl">Current (lb)</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">${stats.bestWeight !== null ? `${stats.bestWeight}` : '—'}</div>
            <div class="kpi-lbl">Best (lb)</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val" style="color:var(--warm);">${ex.baseline?.weight ? `${ex.baseline.weight}` : '—'}</div>
            <div class="kpi-lbl">Jun/Jul Base</div>
          </div>
        </div>

        ${ex.baseline && ex.baseline.display && ex.baseline.display !== 'Not found' ? `
          <div class="text-sm" style="color:var(--warm);">Baseline: ${esc(ex.baseline.display)} · ${esc(ex.baseline.status)}</div>
        ` : ''}

        <div class="seg-tabs" style="margin-bottom:0;">
          <button type="button" class="${metric === 'weight' ? 'active' : ''}" data-cmetric="weight">Top Working Weight</button>
          <button type="button" class="${metric === 'est1rm' ? 'active' : ''}" data-cmetric="est1rm">Est. 1RM (Epley)</button>
        </div>

        <div class="chart-box">${chartSvg}</div>

        ${ex.cues ? `<div class="cue-panel" style="border-radius:var(--radius-sm); border:1px solid var(--border);"><strong>C6 / Hip Cue:</strong> ${esc(ex.cues)}</div>` : ''}

        <div class="text-sm" style="font-weight:700; color:var(--text);">Session History (${stats.sessions.length})</div>
        ${stats.sessions.length ? stats.sessions.map((sess) => {
          const wSets = sess.sets.filter((s) => s.tag !== 'warmup');
          const vol = sess.sets.reduce((acc, s) => acc + setVolume(s, sess.unit), 0);
          return `
            <div class="log-card" style="margin-bottom:0;">
              <div class="log-card-head">
                <strong style="font-size:13.5px;">${esc(sess.date)} · ${esc(sess.week)}</strong>
                <span class="chip tabular">${vol > 0 ? `${vol.toLocaleString()} lb` : 'Bodyweight'}</span>
              </div>
              <div style="display:flex; flex-direction:column; gap:3px; font-size:13px;">
                ${sess.sets.map((s) => `
                  <div style="display:flex; justify-content:space-between; color:${s.tag === 'warmup' ? 'var(--warm)' : 'var(--text-muted)'};">
                    <span>${s.tag === 'warmup' ? 'Warm-up' : s.tag === 'bodyweight' ? 'Bodyweight' : 'Working'}</span>
                    <span class="tabular">${s.tag === 'bodyweight' || Number(s.weight) === 0 ? `${s.reps} reps BW` : `${s.weight} lb × ${s.reps}`}${s.rir !== '' && s.rir != null ? ` · RIR ${s.rir}` : ''}</span>
                  </div>
                `).join('')}
              </div>
              ${sess.notes ? `<div style="font-size:12px; color:var(--text-dim); margin-top:6px;">Note: ${esc(sess.notes)}</div>` : ''}
            </div>
          `;
        }).join('') : `<div class="text-sm text-muted">No logged workouts for this lift yet.</div>`}
      `;

      modalBody.querySelectorAll('[data-cmetric]').forEach((b) => {
        b.addEventListener('click', () => { metric = b.dataset.cmetric; draw(); });
      });
    }

    openModal(ex.name, '');
    draw();
  }

  /* === GUIDED TIMERS ENGINE === */
  const inclineCfg = { warmup: 60, push: 60, recover: 60, rounds: 4, cooldown: 60, pushGrade: 10, recGrade: 4 };
  const inclineRun = { running: false, phaseIdx: 0, remaining: 0, phases: [], interval: null };
  function buildInclinePhases() {
    const p = [];
    if (inclineCfg.warmup > 0) p.push({ name: 'Warm-up', grade: '2%', sec: inclineCfg.warmup, kind: '' });
    for (let i = 1; i <= inclineCfg.rounds; i++) {
      p.push({ name: `Round ${i}/${inclineCfg.rounds} · Steep Push`, grade: `${inclineCfg.pushGrade}%`, sec: inclineCfg.push, kind: 'push' });
      p.push({ name: `Round ${i}/${inclineCfg.rounds} · Recovery`, grade: `${inclineCfg.recGrade}%`, sec: inclineCfg.recover, kind: 'recover' });
    }
    if (inclineCfg.cooldown > 0) p.push({ name: 'Cool-down', grade: '1–2%', sec: inclineCfg.cooldown, kind: '' });
    return p;
  }

  const kbRun = { minutes: 8, round: 1, secInMin: 60, running: false, interval: null };
  const stepRun = { minutes: 8, remaining: 480, running: false, interval: null };
  const heelRun = { sets: 3, targetReps: 10, curSet: 1, curRep: 0 };

  function renderTimers() {
    const container = document.getElementById('view-timers');
    const tab = state.timerTab || 'incline';

    let html = `
      <div class="row-between" style="margin-bottom:10px;">
        <h2 style="margin:0; font-size:19px;">Guided Timers</h2>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-sound-toggle">
          ${state.soundOn ? 'Sound: On' : 'Sound: Off'}
        </button>
      </div>

      <div class="seg-tabs">
        <button type="button" class="${tab === 'incline' ? 'active' : ''}" data-ttab="incline">Incline Walk</button>
        <button type="button" class="${tab === 'rest' ? 'active' : ''}" data-ttab="rest">Rest</button>
        <button type="button" class="${tab === 'kb' ? 'active' : ''}" data-ttab="kb">KB EMOM</button>
        <button type="button" class="${tab === 'heel' ? 'active' : ''}" data-ttab="heel">Heel Drops</button>
        <button type="button" class="${tab === 'stepups' ? 'active' : ''}" data-ttab="stepups">Step-Ups</button>
      </div>
    `;

    if (tab === 'incline') {
      if (!inclineRun.phases.length) {
        inclineRun.phases = buildInclinePhases();
        inclineRun.phaseIdx = 0;
        inclineRun.remaining = inclineRun.phases[0]?.sec || 60;
      }
      const cur = inclineRun.phases[inclineRun.phaseIdx];
      const totalSec = inclineRun.phases.reduce((a, b) => a + b.sec, 0);
      const elapsed = inclineRun.phases.slice(0, inclineRun.phaseIdx).reduce((a, b) => a + b.sec, 0) + (cur ? cur.sec - inclineRun.remaining : 0);
      const pct = totalSec ? (elapsed / totalSec) * 100 : 0;
      const done = inclineRun.phaseIdx >= inclineRun.phases.length;

      html += `
        <div class="panel">
          <h3>Incline Power Walk Intervals</h3>
          <p class="muted">Tall posture, relaxed shoulders (C6-friendly), skip handrails if balanced.</p>

          <div class="timer-stage ${done ? 'done' : (cur?.kind || '')}">
            <div class="stage-label" id="inc-label">${done ? 'Workout Complete!' : esc(cur.name)}</div>
            <div class="stage-clock" id="inc-clock">${done ? '00:00' : fmtTime(inclineRun.remaining)}</div>
            <div class="stage-sub" id="inc-sub">${done ? `Total ${fmtTime(totalSec)} logged!` : `Target Incline: ${esc(cur.grade)} · Total ${fmtTime(totalSec)}`}</div>
            <div class="progress-track"><div class="progress-fill" id="inc-fill" style="width:${pct.toFixed(1)}%;"></div></div>
          </div>

          <div class="timer-btn-row">
            <button type="button" class="btn btn-primary" id="inc-start">${inclineRun.running ? 'Pause' : (done ? 'Restart' : 'Start')}</button>
            <button type="button" class="btn btn-secondary" id="inc-skip">Next Phase</button>
            <button type="button" class="btn btn-secondary" id="inc-reset">Reset</button>
          </div>

          <div class="config-grid" style="margin-top:14px;">
            <div class="field"><label>Push Incline (%)</label><input type="number" id="inc-pg" value="${inclineCfg.pushGrade}" min="3" max="20" /></div>
            <div class="field"><label>Recovery (%)</label><input type="number" id="inc-rg" value="${inclineCfg.recGrade}" min="0" max="12" /></div>
            <div class="field"><label>Rounds</label><input type="number" id="inc-rounds" value="${inclineCfg.rounds}" min="1" max="12" /></div>
            <div class="field"><label>Push Sec</label><input type="number" id="inc-psec" value="${inclineCfg.push}" min="15" max="300" step="15" /></div>
          </div>
        </div>
      `;
    } else if (tab === 'rest') {
      html += `
        <div class="panel">
          <h3>Rest Timer</h3>
          <p class="muted">Auto-starts whenever you check off a working set during your workout.</p>
          <div class="timer-stage">
            <div class="stage-label">Rest Countdown</div>
            <div class="stage-clock" id="timer-rest-clock">${fmtTime(rest.remaining > 0 ? rest.remaining : rest.total)}</div>
            <div class="stage-sub">${esc(rest.label)}</div>
            <div class="progress-track"><div class="progress-fill" id="timer-rest-fill"></div></div>
          </div>
          <div class="preset-grid">
            ${[30, 45, 60, 75, 90, 120].map((s) => `<button type="button" class="btn btn-secondary btn-sm" data-start-rest="${s}">${s < 60 ? `${s}s` : `${s / 60}m${s % 60 ? ` ${s % 60}s` : ''}`}</button>`).join('')}
          </div>
        </div>
      `;
    } else if (tab === 'kb') {
      const done = kbRun.round > kbRun.minutes;
      html += `
        <div class="panel">
          <h3>Kettlebell Swing EMOM</h3>
          <p class="muted">Perform 10–12 crisp Russian swings (chest height, neutral neck) at the top of each minute; breathe until the next chime.</p>
          <div class="timer-stage ${done ? 'done' : (kbRun.running ? 'push' : '')}">
            <div class="stage-label" id="kb-label">${done ? 'EMOM Complete!' : `Minute ${kbRun.round} of ${kbRun.minutes}`}</div>
            <div class="stage-clock" id="kb-clock">${done ? '00:00' : fmtTime(kbRun.secInMin)}</div>
            <div class="stage-sub">${done ? 'Great hinge conditioning!' : 'Top of every minute = 10–12 swings'}</div>
          </div>
          <div class="preset-grid">
            ${[6, 8, 10].map((m) => `<button type="button" class="btn ${kbRun.minutes === m ? 'btn-primary' : 'btn-secondary'} btn-sm" data-kb-min="${m}">${m} min</button>`).join('')}
          </div>
          <div class="timer-btn-row">
            <button type="button" class="btn btn-primary" id="kb-toggle">${kbRun.running ? 'Pause' : (done ? 'Restart' : 'Start')}</button>
            <button type="button" class="btn btn-secondary" id="kb-reset">Reset</button>
          </div>
        </div>
      `;
    } else if (tab === 'heel') {
      const done = heelRun.curSet > heelRun.sets;
      html += `
        <div class="panel">
          <h3>Heel Drops / Marching Stomps</h3>
          <p class="muted">Right-hip osteopenia stimulus — zero jumping! Rise onto toes, tall spine, soft knees, light rack hold, drop heels firmly.</p>
          <div class="timer-stage ${done ? 'done' : ''}">
            <div class="stage-label">${done ? 'Bone Block Complete!' : `Set ${heelRun.curSet} of ${heelRun.sets}`}</div>
            <button type="button" class="tap-circle" id="heel-tap" ${done ? 'disabled' : ''}>
              <span class="big-n">${done ? '✓' : `${heelRun.curRep}/${heelRun.targetReps}`}</span>
              <span class="tap-hint">${done ? 'Done!' : 'Tap Each Drop'}</span>
            </button>
            <div class="stage-sub">If anything jars C6/neck, soften the drop slightly.</div>
          </div>
          <div class="timer-btn-row">
            <button type="button" class="btn btn-secondary" id="heel-reset">Reset Counter</button>
            <button type="button" class="btn btn-secondary" data-heel-sets="${heelRun.sets === 2 ? 3 : 2}">Switch to ${heelRun.sets === 2 ? '3' : '2'} sets</button>
          </div>
        </div>
      `;
    } else if (tab === 'stepups') {
      const total = stepRun.minutes * 60;
      const elapsed = total - stepRun.remaining;
      const legSide = Math.floor(elapsed / 30) % 2 === 0 ? 'RIGHT LEG LEAD' : 'LEFT LEG LEAD';
      const done = stepRun.remaining <= 0;
      html += `
        <div class="panel">
          <h3>Low Step-Up Conditioning</h3>
          <p class="muted">Use an 8–12" box at a brisk, controlled pace. Switches lead-leg cue every 30 seconds.</p>
          <div class="timer-stage ${done ? 'done' : (stepRun.running ? 'push' : '')}">
            <div class="stage-label" id="step-label">${done ? 'Finisher Complete!' : legSide}</div>
            <div class="stage-clock" id="step-clock">${fmtTime(stepRun.remaining)}</div>
            <div class="stage-sub">${stepRun.minutes} min total · Tall posture, drive through full foot</div>
          </div>
          <div class="preset-grid">
            ${[6, 8, 10].map((m) => `<button type="button" class="btn ${stepRun.minutes === m ? 'btn-primary' : 'btn-secondary'} btn-sm" data-step-min="${m}">${m} min</button>`).join('')}
          </div>
          <div class="timer-btn-row">
            <button type="button" class="btn btn-primary" id="step-toggle">${stepRun.running ? 'Pause' : (done ? 'Restart' : 'Start')}</button>
            <button type="button" class="btn btn-secondary" id="step-reset">Reset</button>
          </div>
        </div>
      `;
    }

    container.innerHTML = html;

    document.getElementById('btn-sound-toggle').addEventListener('click', () => {
      state.soundOn = !state.soundOn;
      saveState();
      if (state.soundOn) beep(660, 0.1, 1);
      renderTimers();
    });
    container.querySelectorAll('[data-ttab]').forEach((b) => {
      b.addEventListener('click', () => { state.timerTab = b.dataset.ttab; renderTimers(); });
    });

    if (tab === 'incline') {
      const updateConfig = () => {
        inclineCfg.pushGrade = Number(document.getElementById('inc-pg').value) || 10;
        inclineCfg.recGrade = Number(document.getElementById('inc-rg').value) || 4;
        inclineCfg.rounds = Math.max(1, Number(document.getElementById('inc-rounds').value) || 4);
        inclineCfg.push = Math.max(15, Number(document.getElementById('inc-psec').value) || 60);
        clearInterval(inclineRun.interval);
        inclineRun.running = false;
        inclineRun.phases = buildInclinePhases();
        inclineRun.phaseIdx = 0;
        inclineRun.remaining = inclineRun.phases[0].sec;
        renderTimers();
      };
      ['inc-pg', 'inc-rg', 'inc-rounds', 'inc-psec'].forEach((id) => {
        document.getElementById(id).addEventListener('change', updateConfig);
      });
      document.getElementById('inc-reset').addEventListener('click', () => {
        clearInterval(inclineRun.interval);
        inclineRun.running = false;
        inclineRun.phases = buildInclinePhases();
        inclineRun.phaseIdx = 0;
        inclineRun.remaining = inclineRun.phases[0].sec;
        renderTimers();
      });
      document.getElementById('inc-skip').addEventListener('click', () => {
        if (inclineRun.phaseIdx < inclineRun.phases.length) {
          inclineRun.phaseIdx++;
          inclineRun.remaining = inclineRun.phases[inclineRun.phaseIdx]?.sec || 0;
          if (inclineRun.phaseIdx >= inclineRun.phases.length) {
            clearInterval(inclineRun.interval);
            inclineRun.running = false;
            beep(880, 0.14, 3, 0.1);
          } else beep(660, 0.12, 1);
          renderTimers();
        }
      });
      document.getElementById('inc-start').addEventListener('click', () => {
        if (inclineRun.phaseIdx >= inclineRun.phases.length) {
          inclineRun.phaseIdx = 0;
          inclineRun.remaining = inclineRun.phases[0].sec;
        }
        inclineRun.running = !inclineRun.running;
        clearInterval(inclineRun.interval);
        if (inclineRun.running) {
          beep(660, 0.1, 1);
          inclineRun.interval = setInterval(() => {
            if (!inclineRun.running) return;
            inclineRun.remaining--;
            if (inclineRun.remaining <= 3 && inclineRun.remaining > 0) beep(520, 0.06, 1);
            if (inclineRun.remaining <= 0) {
              inclineRun.phaseIdx++;
              if (inclineRun.phaseIdx >= inclineRun.phases.length) {
                inclineRun.running = false;
                clearInterval(inclineRun.interval);
                beep(880, 0.15, 3, 0.1);
                showToast('Incline Walk Complete!');
              } else {
                inclineRun.remaining = inclineRun.phases[inclineRun.phaseIdx].sec;
                beep(740, 0.12, 2, 0.08);
              }
            }
            if (state.activeView === 'timers' && state.timerTab === 'incline') renderTimers();
          }, 1000);
        }
        renderTimers();
      });
    } else if (tab === 'rest') {
      updateRestUI();
      container.querySelectorAll('[data-start-rest]').forEach((b) => {
        b.addEventListener('click', () => startRestTimer(Number(b.dataset.startRest), 'Rest Timer'));
      });
    } else if (tab === 'kb') {
      container.querySelectorAll('[data-kb-min]').forEach((b) => {
        b.addEventListener('click', () => {
          clearInterval(kbRun.interval);
          kbRun.running = false;
          kbRun.minutes = Number(b.dataset.kbMin);
          kbRun.round = 1;
          kbRun.secInMin = 60;
          renderTimers();
        });
      });
      document.getElementById('kb-reset').addEventListener('click', () => {
        clearInterval(kbRun.interval);
        kbRun.running = false;
        kbRun.round = 1;
        kbRun.secInMin = 60;
        renderTimers();
      });
      document.getElementById('kb-toggle').addEventListener('click', () => {
        if (kbRun.round > kbRun.minutes) { kbRun.round = 1; kbRun.secInMin = 60; }
        kbRun.running = !kbRun.running;
        clearInterval(kbRun.interval);
        if (kbRun.running) {
          beep(740, 0.12, 2, 0.08);
          kbRun.interval = setInterval(() => {
            kbRun.secInMin--;
            if (kbRun.secInMin <= 3 && kbRun.secInMin > 0) beep(520, 0.06, 1);
            if (kbRun.secInMin <= 0) {
              kbRun.round++;
              if (kbRun.round > kbRun.minutes) {
                kbRun.running = false;
                clearInterval(kbRun.interval);
                beep(880, 0.15, 3, 0.1);
                showToast('KB EMOM complete!');
              } else {
                kbRun.secInMin = 60;
                beep(740, 0.12, 2, 0.08);
              }
            }
            if (state.activeView === 'timers' && state.timerTab === 'kb') renderTimers();
          }, 1000);
        }
        renderTimers();
      });
    } else if (tab === 'heel') {
      document.getElementById('heel-tap').addEventListener('click', () => {
        heelRun.curRep++;
        beep(600, 0.05, 1);
        if (heelRun.curRep >= heelRun.targetReps) {
          heelRun.curSet++;
          heelRun.curRep = 0;
          if (heelRun.curSet > heelRun.sets) {
            beep(880, 0.14, 3, 0.1);
            showToast('Bone stimulus block complete!');
          } else {
            beep(740, 0.12, 2, 0.08);
            showToast(`Set done! Next: Set ${heelRun.curSet}`);
          }
        }
        renderTimers();
      });
      document.getElementById('heel-reset').addEventListener('click', () => {
        heelRun.curSet = 1; heelRun.curRep = 0; renderTimers();
      });
      container.querySelectorAll('[data-heel-sets]').forEach((b) => {
        b.addEventListener('click', () => {
          heelRun.sets = Number(b.dataset.heelSets); heelRun.curSet = 1; heelRun.curRep = 0; renderTimers();
        });
      });
    } else if (tab === 'stepups') {
      container.querySelectorAll('[data-step-min]').forEach((b) => {
        b.addEventListener('click', () => {
          clearInterval(stepRun.interval);
          stepRun.running = false;
          stepRun.minutes = Number(b.dataset.stepMin);
          stepRun.remaining = stepRun.minutes * 60;
          renderTimers();
        });
      });
      document.getElementById('step-reset').addEventListener('click', () => {
        clearInterval(stepRun.interval);
        stepRun.running = false;
        stepRun.remaining = stepRun.minutes * 60;
        renderTimers();
      });
      document.getElementById('step-toggle').addEventListener('click', () => {
        if (stepRun.remaining <= 0) stepRun.remaining = stepRun.minutes * 60;
        stepRun.running = !stepRun.running;
        clearInterval(stepRun.interval);
        if (stepRun.running) {
          beep(660, 0.1, 1);
          stepRun.interval = setInterval(() => {
            stepRun.remaining--;
            const elapsed = stepRun.minutes * 60 - stepRun.remaining;
            if (stepRun.remaining > 0 && elapsed % 30 === 0) beep(720, 0.1, 1);
            if (stepRun.remaining <= 0) {
              stepRun.running = false;
              clearInterval(stepRun.interval);
              beep(880, 0.15, 3, 0.1);
              showToast('Step-up conditioning complete!');
            }
            if (state.activeView === 'timers' && state.timerTab === 'stepups') renderTimers();
          }, 1000);
        }
        renderTimers();
      });
    }
  }

  /* === BARBELL PLATE CALCULATOR === */
  function calculatePlates(totalWeight, barWeight, avail) {
    const target = Number(totalWeight) || 0;
    const bar = Number(barWeight) || 45;
    if (target <= bar) return { perSide: [], remainder: 0, achieved: bar, belowBar: target < bar };
    let perSideTarget = (target - bar) / 2;
    const sorted = [...avail].sort((a, b) => b - a);
    const chosen = [];
    for (const p of sorted) {
      while (perSideTarget + 0.001 >= p) {
        chosen.push(p);
        perSideTarget = Math.round((perSideTarget - p) * 100) / 100;
      }
    }
    const sideSum = chosen.reduce((a, b) => a + b, 0);
    return {
      perSide: chosen,
      sideSum,
      remainder: Math.round(perSideTarget * 100) / 100,
      achieved: bar + sideSum * 2,
      belowBar: false
    };
  }

  function buildPlateCalcHTML() {
    const res = calculatePlates(state.plateTarget, state.plateBar, state.availablePlates);
    const plateStyles = {
      45: { h: 112, w: 18, c: '#38B2AC' },
      35: { h: 98, w: 16, c: '#4B8BBE' },
      25: { h: 86, w: 15, c: '#48BB78' },
      10: { h: 66, w: 12, c: '#E0A44A' },
      5:  { h: 52, w: 10, c: '#9BAAB5' },
      2.5:{ h: 40, w: 9,  c: '#E57373' }
    };

    const grouped = [];
    for (const p of res.perSide) {
      const last = grouped[grouped.length - 1];
      if (last && last.p === p) last.n++;
      else grouped.push({ p, n: 1 });
    }
    const breakdown = res.perSide.length
      ? grouped.map((g) => `${g.n} × ${g.p} lb`).join('  +  ')
      : (res.belowBar ? 'Target is below bar weight' : 'Empty bar — no plates needed');

    // Draw right half sleeve diagram
    let x = 52;
    const svgPlates = res.perSide.slice(0, 12).map((p) => {
      const st = plateStyles[p] || { h: 50, w: 10, c: '#38B2AC' };
      const y = 70 - st.h / 2;
      const el = `<rect x="${x}" y="${y}" width="${st.w}" height="${st.h}" rx="3" fill="${st.c}" stroke="#0D1114" stroke-width="1.5"/>
                  <text x="${x + st.w / 2}" y="${70 + st.h / 2 + 13}" fill="#9BAAB5" font-size="11" text-anchor="middle">${p}</text>`;
      x += st.w + 3;
      return el;
    }).join('');

    return `
      <div class="plate-controls">
        <button type="button" class="btn btn-secondary btn-sm" data-pstep="-5">-5</button>
        <button type="button" class="btn btn-secondary btn-sm" data-pstep="-2.5">-2.5</button>
        <input type="number" id="plate-target-inp" class="plate-weight-input" step="2.5" min="0" value="${state.plateTarget}" aria-label="Target total barbell weight" />
        <button type="button" class="btn btn-secondary btn-sm" data-pstep="2.5">+2.5</button>
        <button type="button" class="btn btn-secondary btn-sm" data-pstep="5">+5</button>
      </div>

      <div class="preset-grid" style="margin-bottom:10px;">
        ${[45, 65, 70, 85, 95, 105, 115, 135].map((w) => `
          <button type="button" class="filter-chip ${Number(state.plateTarget) === w ? 'active' : ''}" data-pset="${w}">${w}</button>
        `).join('')}
      </div>

      <div class="plate-visual">
        <svg viewBox="0 0 280 145" style="width:100%; max-width:340px; margin:0 auto; display:block;" role="img" aria-label="Barbell sleeve plate diagram">
          <rect x="6" y="64" width="268" height="12" rx="4" fill="#6E7E89"/>
          <rect x="40" y="54" width="10" height="32" rx="2" fill="#EEF2F4"/>
          ${svgPlates}
        </svg>
        <div class="plate-summary">Per side: ${esc(breakdown)}</div>
        <div class="plate-sub">
          ${res.sideSum ? `${res.sideSum} lb/side + ${state.plateBar} lb bar = <strong>${res.achieved} lb total</strong>` : `${state.plateBar} lb bar`}
          ${res.remainder > 0 ? `<br><span style="color:var(--warm);">Closest achievable with selected plates (short by ${res.remainder * 2} lb total).</span>` : ''}
        </div>
      </div>

      <div class="row-between" style="margin-top:10px;">
        <span class="text-sm text-muted">Bar weight:</span>
        <div style="display:flex; gap:6px;">
          ${[45, 35, 15].map((b) => `<button type="button" class="filter-chip ${state.plateBar === b ? 'active' : ''}" data-pbar="${b}">${b} lb</button>`).join('')}
        </div>
      </div>

      <div class="text-sm text-muted" style="margin-top:8px;">Available plates (per side):</div>
      <div class="plate-toggle-grid">
        ${[45, 35, 25, 10, 5, 2.5].map((p) => `
          <button type="button" class="plate-toggle ${state.availablePlates.includes(p) ? 'on' : ''}" data-ptoggle="${p}">${p} lb</button>
        `).join('')}
      </div>
    `;
  }

  function bindPlateEvents(root, rerender) {
    root.querySelectorAll('[data-pstep]').forEach((b) => {
      b.addEventListener('click', () => {
        state.plateTarget = Math.max(state.plateBar, Number(state.plateTarget) + Number(b.dataset.pstep));
        saveState(); rerender();
      });
    });
    root.querySelectorAll('[data-pset]').forEach((b) => {
      b.addEventListener('click', () => {
        state.plateTarget = Number(b.dataset.pset);
        saveState(); rerender();
      });
    });
    root.querySelectorAll('[data-pbar]').forEach((b) => {
      b.addEventListener('click', () => {
        state.plateBar = Number(b.dataset.pbar);
        saveState(); rerender();
      });
    });
    root.querySelectorAll('[data-ptoggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = Number(b.dataset.ptoggle);
        if (state.availablePlates.includes(p)) {
          state.availablePlates = state.availablePlates.filter((x) => x !== p);
        } else {
          state.availablePlates.push(p);
        }
        saveState(); rerender();
      });
    });
    const inp = root.querySelector('#plate-target-inp');
    if (inp) {
      inp.addEventListener('change', (e) => {
        state.plateTarget = Math.max(0, Number(e.target.value) || 0);
        saveState(); rerender();
      });
    }
  }

  function openPlateModal() {
    const rerender = () => {
      modalBody.innerHTML = buildPlateCalcHTML();
      bindPlateEvents(modalBody, rerender);
    };
    openModal('Barbell Plate Calculator', '');
    rerender();
  }

  /* === RENDER: TOOLS & DATA VIEW === */
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    state.deferredInstallAvailable = true;
    if (state.activeView === 'tools') renderTools();
  });

  function renderTools() {
    const container = document.getElementById('view-tools');
    container.innerHTML = `
      <div class="panel">
        <h3>Barbell Plate Calculator</h3>
        <div id="tools-plate-root">${buildPlateCalcHTML()}</div>
      </div>

      <div class="panel">
        <h3>Export &amp; Backup (Google Sheet Compatible)</h3>
        <p class="muted">All workouts stay safely on your device and work offline. Export CSV anytime to paste or import straight into your Google Sheet.</p>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" class="btn btn-primary" id="btn-export-csv">Export CSV (Sheet Format)</button>
          <button type="button" class="btn btn-secondary" id="btn-export-json">Backup JSON</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            Restore JSON
            <input type="file" id="inp-import-json" accept="application/json" style="display:none;" />
          </label>
        </div>
      </div>

      <div class="panel">
        <h3>Custom Exercise Library</h3>
        <p class="muted">Add your own lifts, travel substitutes, or favorite machines with custom units and C6/hip cues.</p>
        <button type="button" class="btn btn-secondary" id="btn-tools-custom">+ Create Custom Exercise</button>
        <div class="stack-sm" style="margin-top:10px;">
          ${Object.values(state.exercises).filter((e) => e.custom).map((e) => `
            <div class="log-entry" style="padding:8px 0;">
              <div>
                <div class="le-name">${esc(e.name)}</div>
                <div class="text-sm text-muted">${esc(e.category)} · ${esc(e.unit)}</div>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-del-custom="${e.id}">Delete</button>
            </div>
          `).join('') || `<div class="text-sm text-muted">No custom exercises added yet.</div>`}
        </div>
      </div>

      <div class="panel">
        <h3>Install as Standalone Phone App</h3>
        <p class="muted">Add LiftLog to your Home Screen for full-screen, offline gym access with zero app store needed:</p>
        <ul style="margin:0 0 10px 18px; padding:0; font-size:13px; color:var(--text-muted); line-height:1.6;">
          <li><strong>iPhone (Safari):</strong> Tap the <strong>Share</strong> icon → <strong>Add to Home Screen</strong>.</li>
          <li><strong>Android (Chrome):</strong> Tap the <strong>⋮ Menu</strong> → <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li>
        </ul>
        ${deferredPrompt ? `<button type="button" class="btn btn-primary" id="btn-install-pwa">Install LiftLog Now</button>` : ''}
      </div>

      <div class="panel">
        <h3>Reset App Data</h3>
        <p class="muted">Resets LiftLog back to the initial 4-day plan, June/July baselines, and your Dec 29 Day 1 session.</p>
        <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">Reset to Seed Data</button>
      </div>
    `;

    const plateRoot = document.getElementById('tools-plate-root');
    const rerenderPlates = () => {
      plateRoot.innerHTML = buildPlateCalcHTML();
      bindPlateEvents(plateRoot, rerenderPlates);
    };
    bindPlateEvents(plateRoot, rerenderPlates);

    document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
    document.getElementById('btn-export-json').addEventListener('click', exportJSON);
    document.getElementById('inp-import-json').addEventListener('change', importJSON);
    document.getElementById('btn-tools-custom').addEventListener('click', () => openCustomExerciseModal(() => { closeModal(); renderTools(); }));

    container.querySelectorAll('[data-del-custom]').forEach((b) => {
      b.addEventListener('click', () => {
        if (confirm('Delete this custom exercise?')) {
          delete state.exercises[b.dataset.delCustom];
          saveState();
          renderTools();
        }
      });
    });

    const instBtn = document.getElementById('btn-install-pwa');
    if (instBtn && deferredPrompt) {
      instBtn.addEventListener('click', async () => {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        renderTools();
      });
    }

    document.getElementById('btn-reset-all').addEventListener('click', () => {
      if (confirm('Reset all local data back to the initial Day 1 seed? Export a JSON backup first if you have newer logs.')) {
        localStorage.removeItem(STORAGE_KEY);
        state = createInitialState();
        saveState();
        showToast('App reset to initial data');
        setView('workout');
      }
    });
  }

  /* === CSV (Exact Google Sheet Columns) & JSON BACKUP === */
  function csvEsc(v) {
    const s = String(v ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function exportCSV() {
    const headers = ['Date', 'Week', 'Workout Day', 'Exercise', 'Set Type', 'Sets', 'Reps / Duration', 'Weight (lb)', 'Unit / Note', 'RIR', 'Working Volume (lb)', 'Notes'];
    const rows = [headers.join(',')];
    const asc = [...state.history].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    for (const sess of asc) {
      for (const e of (sess.entries || [])) {
        // group identical consecutive sets for clean Google Sheet compatibility
        const groups = [];
        for (const s of (e.sets || [])) {
          const key = `${s.tag}|${s.weight}|${s.reps}|${s.rir ?? ''}`;
          const last = groups[groups.length - 1];
          if (last && last.key === key) last.count++;
          else groups.push({ key, s, count: 1 });
        }
        for (const g of groups) {
          const st = g.s.tag === 'warmup' ? 'Warm-up' : 'Working';
          const vol = g.s.tag === 'working' && Number(g.s.weight) > 0 && Number(g.s.reps) > 0
            ? g.count * Number(g.s.reps) * Number(g.s.weight) * (isBilateral(e.unit) ? 2 : 1)
            : (g.s.tag === 'bodyweight' ? 0 : '');
          rows.push([
            sess.date, sess.week, sess.dayTitle, e.name, st, g.count,
            g.s.reps, g.s.weight, e.unit, g.s.rir ?? '', vol, e.notes || ''
          ].map(csvEsc).join(','));
        }
      }
      if (sess.skipped && sess.skipped.length) {
        for (const name of sess.skipped) {
          rows.push([sess.date, sess.week, sess.dayTitle, name, 'Working', 0, '—', '', '', '', '', 'Skipped'].map(csvEsc).join(','));
        }
      }
      if (sess.cardioNote) {
        rows.push([sess.date, sess.week, sess.dayTitle, 'Cardio Finisher', 'Cardio', 1, sess.cardioNote, '', 'Cardio', '', '', sess.cardioNote].map(csvEsc).join(','));
      }
    }

    downloadFile(`liftlog_export_${todayISO()}.csv`, rows.join('\n'), 'text/csv;charset=utf-8;');
    showToast('CSV exported (Google Sheet format)!');
  }

  function exportJSON() {
    downloadFile(`liftlog_backup_${todayISO()}.json`, JSON.stringify(state, null, 2), 'application/json');
    showToast('JSON backup downloaded!');
  }

  function importJSON(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.exercises || !parsed.days || !Array.isArray(parsed.history)) {
          throw new Error('Invalid backup format');
        }
        state = Object.assign(createInitialState(), parsed);
        saveState();
        showToast('Backup restored!');
        renderView(state.activeView);
      } catch (_) {
        showToast('Could not read backup file.');
      }
    };
    reader.readAsText(file);
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* Global bindings */
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.nav));
  });
  document.getElementById('btn-open-plate-top').addEventListener('click', openPlateModal);

  /* Register Service Worker when hosted over http/https */
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  /* Initial render */
  setView(state.activeView || 'workout');
  updateRestUI();
})();
