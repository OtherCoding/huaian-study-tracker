(function () {
  const PRE_DONE_YANYU = ["yanyu-1", "yanyu-2", "yanyu-3", "yanyu-4", "yanyu-5"];
  const RING_CIRCUMFERENCE = 2 * Math.PI * 68;
  const SR_INTERVALS = [1, 3, 7, 15, 30];

  const TAB_META = {
    today: { title: "今日作战室", sub: "三段式高效闭环（输入→配速输出→复盘巩固）· 90分钟100题，第80分钟停笔涂卡" },
    curriculum: { title: "考场战略与课程", sub: "90分钟舍得配速蓝图 + 模块ROI通关线 + 公基分层 + 精讲进度" },
    notes: { title: "实战 · 闪卡 · 错题", sub: "10月时政75条挖空背诵 + 主动回忆闪卡 + 27题实战 + 遗忘曲线错题二刷" },
    schedule: { title: "日历与配速成长", sub: "从 11-09 摸底(40%·108s/题)出发的提速轨迹与全景排期" }
  };

  function todayStr() {
    return formatDate(new Date());
  }

  function formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDays(dateStr, offset) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + offset);
    return formatDate(dt);
  }

  function diffDays(startStr, endStr) {
    const [y1, m1, d1] = startStr.split("-").map(Number);
    const [y2, m2, d2] = endStr.split("-").map(Number);
    const t1 = new Date(y1, m1 - 1, d1).getTime();
    const t2 = new Date(y2, m2 - 1, d2).getTime();
    return Math.round((t2 - t1) / 86400000);
  }

  function buildPreDoneLessons() {
    const map = {};
    window.PLAN_ITEMS.forEach((item) => {
      if (PRE_DONE_YANYU.includes(item.id)) {
        const arr = [];
        for (let n = item.lessonStart; n <= item.lessonEnd; n++) arr.push(n);
        map[item.id] = arr;
      }
    });
    return map;
  }

  function defaultState() {
    return {
      settings: {
        startDate: todayStr(),
        examDate: "",
        scheduleMode: "cross",
        dailyLessonsTarget: window.STUDY_CONFIG.dailyLessonTarget,
        dailyHoursTarget: window.STUDY_CONFIG.dailyHoursTarget
      },
      activeRound: 1,
      wakeupHandledDate: "",
      minimalStartModeDate: "",
      archivedModules: [...PRE_DONE_YANYU],
      completedLessons: buildPreDoneLessons(),
      completedExercises: {},
      round2Done: {},
      gongjiDone: {},
      pacingLogs: [
        { id: "baseline-1109", date: "2026-11-09", subject: "入学摸底", total: 10, correct: 4, mins: 18 }
      ],
      dailyLogs: {},
      notes: [],
      srQueue: [],
      quizAnswers: {},
      quizSubmitted: false,
      hotMastered: {},
      hotClozeMode: false
    };
  }

  const asObject = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const asArray = (v) => (Array.isArray(v) ? v : []);

  // 把任意来源（本地、备份文件、快照、云端）的数据补齐成完整的 state。以后字段结构有变化，只改这里
  function normalizeState(parsed) {
    const src = asObject(parsed);
    const base = defaultState();
    return {
      ...base,
      ...src,
      settings: { ...base.settings, ...asObject(src.settings) },
      archivedModules: Array.isArray(src.archivedModules) ? src.archivedModules : base.archivedModules,
      completedLessons: { ...base.completedLessons, ...asObject(src.completedLessons) },
      completedExercises: asObject(src.completedExercises),
      round2Done: asObject(src.round2Done),
      gongjiDone: asObject(src.gongjiDone),
      pacingLogs: asArray(src.pacingLogs).length ? src.pacingLogs : base.pacingLogs,
      dailyLogs: asObject(src.dailyLogs),
      notes: asArray(src.notes),
      srQueue: asArray(src.srQueue),
      quizAnswers: asObject(src.quizAnswers),
      quizSubmitted: !!src.quizSubmitted,
      hotMastered: asObject(src.hotMastered),
      hotClozeMode: !!src.hotClozeMode
    };
  }

  // 是否有真实学习记录。判断一次「覆盖」会不会丢东西时用
  function hasRealProgress(s) {
    const src = asObject(s);
    const someDone = (map) => Object.keys(asObject(map)).some((k) => map[k] === true || asArray(map[k]).length > 0);
    const lessons = asObject(src.completedLessons);
    const dailyLogs = asObject(src.dailyLogs);
    const hasLessons = Object.keys(lessons).some((id) => !PRE_DONE_YANYU.includes(id) && asArray(lessons[id]).length > 0);
    const hasLogs = Object.keys(dailyLogs).some((d) => {
      const log = asObject(dailyLogs[d]);
      return (log.lessons || 0) > 0 || (log.minutes || 0) > 0 || Object.values(asObject(log.habits)).some(Boolean);
    });
    return (
      hasLessons ||
      hasLogs ||
      asArray(src.notes).length > 0 ||
      asArray(src.srQueue).length > 0 ||
      asArray(src.pacingLogs).length > 1 ||
      Object.keys(asObject(src.quizAnswers)).length > 0 ||
      someDone(src.hotMastered) ||
      someDone(src.gongjiDone) ||
      someDone(src.round2Done) ||
      someDone(src.completedExercises)
    );
  }

  function summarizeProgress(s) {
    const src = asObject(s);
    const lessons = asObject(src.completedLessons);
    let total = 0;
    let done = 0;
    window.PLAN_ITEMS.forEach((item) => {
      const n = item.lessonEnd - item.lessonStart + 1;
      total += n;
      done += Math.min(n, asArray(lessons[item.id]).length);
    });
    return `已学 ${done}/${total} 节 · 笔记 ${asArray(src.notes).length} 条 · 错题队列 ${asArray(src.srQueue).length} 条`;
  }

  const boot = StudyStore.init({ hasProgress: hasRealProgress });
  let state = normalizeState(boot.data);

  // 别的标签页或云端更新了进度：立刻采用并重绘，避免这个页面拿着旧数据把新进度覆盖掉
  StudyStore.on("change", (data, source) => {
    state = normalizeState(data);
    renderAll();
    if (source === "cloud") maybeShowWakeupModal();
  });
  StudyStore.on("error", (msg) => alert(msg));
  let viewDateStr = todayStr();
  let calendarMonthDate = new Date();
  let currentSubjectFilter = "ALL";
  let currentNoteFilter = "ALL";
  let currentSrFilter = "due";
  let revealedSrIds = new Set();
  let flippedCards = new Set();

  // 10月时政热点挖空背诵（运行时状态，不持久化）
  let currentHotCat = "ALL";
  let hotRandomIds = null;
  let hotRevealAll = false;
  const revealedCloze = new Set();

  let currentPreset = window.PACING_PRESETS[0];
  let timerMode = currentPreset.mode;
  let timerTargetSeconds = currentPreset.mins * 60;
  let timerSeconds = currentPreset.mins * 60;
  let timerElapsedForSave = 0;
  let timerInterval = null;
  let bubbleWarned = false;
  let lastActivityAt = Date.now();
  let idleWarned = false;

  function touchActivity() {
    lastActivityAt = Date.now();
    idleWarned = false;
  }

  function saveState() {
    touchActivity();
    StudyStore.save(state);
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add("hidden"), 3000);
  }

  function ensureDayLog(dateStr) {
    if (!state.dailyLogs[dateStr]) {
      state.dailyLogs[dateStr] = { lessons: 0, minutes: 0, habits: {} };
    }
    return state.dailyLogs[dateStr];
  }

  function switchTab(tabName, subtabName) {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
    if (TAB_META[tabName]) {
      document.getElementById("pageHeading").textContent = TAB_META[tabName].title;
      document.getElementById("pageSubheading").textContent = TAB_META[tabName].sub;
    }
    if (subtabName) {
      document.querySelectorAll(".subtab-btn").forEach((b) => b.classList.toggle("active", b.dataset.subtab === subtabName));
      document.querySelectorAll(".subtab-panel").forEach((p) => p.classList.toggle("active", p.id === `subtab-${subtabName}`));
    }
  }

  function addOrUpdateSrItem({ id, subject, title, content, reason }) {
    if (state.srQueue.some((item) => item.id === id)) return;
    state.srQueue.unshift({
      id,
      subject,
      title,
      content,
      reason: reason || "知识点盲区",
      intervalIdx: 0,
      nextReviewDate: todayStr(),
      reviews: 0
    });
  }

  function getDueSrItems() {
    const today = todayStr();
    return state.srQueue.filter((item) => item.nextReviewDate <= today);
  }

  function buildSchedule() {
    const archivedSet = new Set(state.archivedModules || []);
    const items = window.PLAN_ITEMS.filter((i) => !archivedSet.has(i.id));
    const mode = state.settings.scheduleMode;
    const result = [];

    if (mode === "sequential") {
      let cursor = 0;
      for (const item of items) {
        result.push({ item, startDay: cursor, endDay: cursor + item.days - 1 });
        cursor += item.days;
      }
      return { entries: result, totalDays: cursor };
    }

    const zhiceItems = items.filter((i) => i.category === "职测");
    const zongyingItems = items.filter((i) => i.category === "综应");

    let zCursor = 0;
    for (const item of zhiceItems) {
      result.push({ item, startDay: zCursor, endDay: zCursor + item.days - 1 });
      zCursor += item.days;
    }

    let yCursor = 0;
    for (const item of zongyingItems) {
      result.push({ item, startDay: yCursor, endDay: yCursor + item.days - 1 });
      yCursor += item.days + 1;
    }

    return { entries: result, totalDays: Math.max(zCursor, yCursor) };
  }

  function isItemDone(item) {
    const total = item.lessonEnd - item.lessonStart + 1;
    return (state.completedLessons[item.id] || []).length >= total;
  }

  function getItemProgress(item) {
    const total = item.lessonEnd - item.lessonStart + 1;
    const doneCount = (state.completedLessons[item.id] || []).length;
    return { doneCount, total, pct: Math.round((doneCount / total) * 100) };
  }

  function toggleLesson(itemId, lessonNum) {
    const arr = state.completedLessons[itemId] || [];
    const idx = arr.indexOf(lessonNum);
    const log = ensureDayLog(viewDateStr);
    if (idx === -1) {
      arr.push(lessonNum);
      log.lessons += 1;
      log.minutes += window.STUDY_CONFIG.lessonMinutes;
      showToast(`已完成第 ${lessonNum} 课，自动记入 +1 课时 / +30 分钟`);
    } else {
      arr.splice(idx, 1);
      log.lessons = Math.max(0, log.lessons - 1);
      log.minutes = Math.max(0, log.minutes - window.STUDY_CONFIG.lessonMinutes);
    }
    state.completedLessons[itemId] = arr;
    saveState();
    renderAll();
  }

  function toggleExercise(itemId, exIdx) {
    const arr = state.completedExercises[itemId] || [];
    const idx = arr.indexOf(exIdx);
    if (idx === -1) arr.push(exIdx);
    else arr.splice(idx, 1);
    state.completedExercises[itemId] = arr;
    saveState();
    renderAll();
  }

  function toggleRound2(itemId) {
    state.round2Done[itemId] = !state.round2Done[itemId];
    saveState();
    renderAll();
  }

  function createTaskCardHTML(item, extraLabel) {
    const prog = getItemProgress(item);
    const done = prog.doneCount >= prog.total;
    const checkedLessons = new Set(state.completedLessons[item.id] || []);
    const checkedEx = new Set(state.completedExercises[item.id] || []);
    const isRound2 = !!state.round2Done[item.id];

    let lessonPills = "";
    for (let n = item.lessonStart; n <= item.lessonEnd; n++) {
      const isChecked = checkedLessons.has(n);
      lessonPills += `<button class="${isChecked ? "lesson-pill checked" : "lesson-pill"}" data-action="toggle-lesson" data-id="${item.id}" data-lesson="${n}">${isChecked ? "✓" : "○"} ${n}课</button>`;
    }

    let exHTML = "";
    item.exercises.forEach((ex, i) => {
      const checked = checkedEx.has(i);
      exHTML += `
        <label class="exercise-item ${checked ? "checked" : ""}">
          <input type="checkbox" data-action="toggle-ex" data-id="${item.id}" data-ex="${i}" ${checked ? "checked" : ""} />
          <span>${ex}</span>
        </label>
      `;
    });

    return `
      <div class="task-card ${done ? "is-done" : ""}" data-subject="${item.subject}">
        <div class="task-card-top">
          <div class="task-badges">
            <span class="subject-badge subj-${item.subject}">${item.subject}</span>
            <span class="meta-pill">建议 ${item.days} 天</span>
            ${item.optional ? `<span class="meta-pill optional">选学</span>` : ""}
            ${extraLabel ? `<span class="meta-pill">${extraLabel}</span>` : ""}
          </div>
          <span class="meta-pill">${prog.doneCount}/${prog.total} 节 · ${prog.pct}%</span>
        </div>
        <div class="task-title">${item.courseTitle}</div>
        <div class="task-focus">学习重点：${item.focus}</div>
        <div class="lessons-grid">${lessonPills}</div>
        <div class="exercises-box">${exHTML}</div>
        <div class="task-footer">
          <span>${done ? "一轮已完成" : prog.doneCount > 0 ? "正在学习中" : "待开始"}</span>
          <div style="display:flex;align-items:center;gap:10px">
            ${!done ? `<button class="btn btn-outline btn-xs" data-action="complete-module" data-id="${item.id}">✓ 整块标为已学完</button>` : ""}
            <label class="round2-toggle">
              <input type="checkbox" data-action="toggle-round2" data-id="${item.id}" ${isRound2 ? "checked" : ""} />
              <span>二轮复习巩固</span>
            </label>
          </div>
        </div>
      </div>
    `;
  }

  function renderRoundsAndGuidance() {
    document.getElementById("roundsBar").innerHTML = window.EXAM_BLUEPRINT.rounds
      .map(
        (r) => `<button class="round-chip ${state.activeRound === r.id ? "active" : ""}" data-action="set-round" data-round="${r.id}" title="${r.desc}">${r.title}</button>`
      )
      .join("");

    document.getElementById("teacherReminderText").textContent = window.TEACHER_GUIDANCE.reminder;
    document.getElementById("zhiceGuidanceList").innerHTML = window.TEACHER_GUIDANCE.zhice
      .map((g) => `<li><strong>【${g.label}】</strong>${g.text}</li>`)
      .join("");
    document.getElementById("zongyingGuidanceList").innerHTML = window.TEACHER_GUIDANCE.zongying
      .map((g) => `<li><strong>【${g.label}】</strong>${g.text}</li>`)
      .join("");
  }

  function calculateStreak() {
    let streak = 0;
    let cursor = todayStr();
    while (true) {
      const log = state.dailyLogs[cursor];
      const hasStudy = log && (log.lessons > 0 || log.minutes >= 30 || Object.values(log.habits || {}).some(Boolean));
      if (hasStudy) {
        streak++;
        cursor = addDays(cursor, -1);
      } else {
        break;
      }
    }
    return streak;
  }

  function renderPredictedScore() {
    let score = 0;
    let measuredCount = 0;
    window.EXAM_BLUEPRINT.modules.forEach((m) => {
      const latest = state.pacingLogs.find((p) => p.subject === m.subject);
      if (latest) {
        measuredCount++;
        score += (latest.correct / latest.total) * m.count;
      } else {
        score += 0.4 * m.count; // 默认按11-09摸底40%基线估算
      }
    });
    const rounded = Math.round(score);
    document.getElementById("predictedScoreVal").textContent = rounded;
    document.getElementById("predictedScoreBar").style.width = `${Math.min(100, rounded)}%`;
    document.getElementById("predictedScoreStatus").textContent =
      measuredCount === 0
        ? "基于摸底40%基线"
        : rounded >= 70
        ? `已达标 (${measuredCount}/5实测)`
        : `距70分差${70 - rounded}分 (${measuredCount}/5实测)`;
  }

  function renderKPIs() {
    renderPredictedScore();
    const log = ensureDayLog(viewDateStr);
    const targetLessons = Number(state.settings.dailyLessonsTarget) || 8;

    document.getElementById("todayLessonCount").textContent = log.lessons;
    document.getElementById("todayHoursValue").textContent = (log.minutes / 60).toFixed(1);
    document.getElementById("todayLessonBadge").textContent = `目标 ${targetLessons}-10 课 / ${state.settings.dailyHoursTarget}h`;
    document.getElementById("todayLessonBar").style.width = `${Math.min(100, Math.round((log.lessons / targetLessons) * 100))}%`;

    let totalLessons = 0;
    let doneLessons = 0;
    let doneModules = 0;
    for (const item of window.PLAN_ITEMS) {
      const cnt = item.lessonEnd - item.lessonStart + 1;
      const done = (state.completedLessons[item.id] || []).length;
      totalLessons += cnt;
      doneLessons += Math.min(cnt, done);
      if (done >= cnt) doneModules++;
    }
    const overallPct = totalLessons ? Math.round((doneLessons / totalLessons) * 100) : 0;
    document.getElementById("overallPercent").textContent = `${overallPct}%`;
    document.getElementById("overallLessonsText").textContent = `${doneLessons} / ${totalLessons} 节`;
    document.getElementById("completedModulesCount").textContent = doneModules;
    document.getElementById("totalModulesCount").textContent = window.PLAN_ITEMS.length;
    document.getElementById("overallBar").style.width = `${overallPct}%`;

    const dueItems = getDueSrItems();
    document.getElementById("srDueCount").textContent = dueItems.length;
    document.getElementById("srTotalBadge").textContent = state.srQueue.length;
    const navBadge = document.getElementById("srDueBadge");
    if (dueItems.length > 0) {
      navBadge.textContent = dueItems.length;
      navBadge.classList.remove("hidden");
    } else {
      navBadge.classList.add("hidden");
    }

    document.getElementById("todayDateLabel").textContent = viewDateStr;
    document.getElementById("streakCount").textContent = calculateStreak();
    const isTargetMet = log.lessons >= targetLessons || log.minutes >= (Number(state.settings.dailyHoursTarget) || 6) * 60;
    document.getElementById("todayCheckinStatus").textContent = isTargetMet ? "今日已达标" : "继续加油";

    const countdownEl = document.getElementById("countdownText");
    if (state.settings.examDate) {
      const left = diffDays(todayStr(), state.settings.examDate);
      countdownEl.textContent = left >= 0 ? `还剩 ${left} 天` : `已过 ${Math.abs(left)} 天`;
    } else {
      countdownEl.textContent = "点击设置日期";
    }
  }

  function renderTodaySrPreview() {
    const dueItems = getDueSrItems();
    const el = document.getElementById("todaySrPreviewList");
    if (dueItems.length === 0) {
      el.innerHTML = `<div class="sr-preview-item"><span>今日到期错题已清零！建议用右侧「抽背闪卡」或「10月时政27题」完成今天的主动输出。</span></div>`;
      return;
    }
    el.innerHTML = dueItems
      .slice(0, 4)
      .map(
        (item) => `
      <div class="sr-preview-item">
        <div>
          <span class="meta-pill">${escapeHtml(item.subject)}</span>
          <span class="meta-pill">${escapeHtml(item.reason)}</span>
          <strong style="margin-left:4px">${escapeHtml(item.title).slice(0, 42)}...</strong>
        </div>
        <button class="btn btn-outline btn-xs" data-action="sr-pass" data-sr-id="${escapeHtml(item.id)}">✓ 独立做对</button>
      </div>
    `
      )
      .join("");
  }

  function renderTodayTasks() {
    const dayIndex = diffDays(state.settings.startDate, viewDateStr);
    document.getElementById("currentDayPill").textContent =
      dayIndex >= 0 ? `第 ${dayIndex + 1} 天 · ${viewDateStr}` : `未开始 · ${viewDateStr}`;

    const { entries } = buildSchedule();
    const zhiceEl = document.getElementById("todayZhiceContainer");
    const zyEl = document.getElementById("todayZongyingContainer");

    if (dayIndex < 0) {
      zhiceEl.innerHTML = `<div class="task-card">当前查看日期早于设定的开始日期（${state.settings.startDate}），可在左侧「计划设置」调整。</div>`;
      zyEl.innerHTML = "";
      return;
    }

    const todayEntries = entries.filter((e) => dayIndex >= e.startDay && dayIndex <= e.endDay);
    const zhiceToday = todayEntries.filter((e) => e.item.category === "职测");
    const zyToday = todayEntries.filter((e) => e.item.category === "综应");

    zhiceEl.innerHTML = zhiceToday.length
      ? zhiceToday
          .map((e) => {
            const span = e.endDay - e.startDay + 1;
            const pos = dayIndex - e.startDay + 1;
            return createTaskCardHTML(e.item, `排期 ${pos}/${span} 天`);
          })
          .join("")
      : `<div class="task-card">职测一轮排期已完成！请进入「考场战略与课程」查漏补缺或开启二轮200必考点提炼。</div>`;

    zyEl.innerHTML = zyToday.length
      ? zyToday
          .map((e) => {
            const span = e.endDay - e.startDay + 1;
            const pos = dayIndex - e.startDay + 1;
            return createTaskCardHTML(e.item, `排期 ${pos}/${span} 天`);
          })
          .join("")
      : `<div class="task-card">今日无新增综应课时，可复盘之前综应例题（同一道例题做2-3遍优化作答语言）。</div>`;
  }

  function renderRecentPacing() {
    const el = document.getElementById("recentPacingList");
    el.innerHTML = state.pacingLogs
      .slice(0, 4)
      .map((p) => {
        const acc = Math.round((p.correct / p.total) * 100);
        const secPerQ = Math.round((p.mins * 60) / p.total);
        const isGood = acc >= 75 && secPerQ <= 55;
        return `
          <div class="pacing-row ${isGood ? "pass" : "warn"}">
            <span>${escapeHtml(String(p.date).slice(5))} · ${escapeHtml(p.subject)} (${p.correct}/${p.total})</span>
            <strong>${acc}% · ${secPerQ}秒/题</strong>
          </div>
        `;
      })
      .join("");
  }

  function renderDailyHabits() {
    const log = ensureDayLog(viewDateStr);
    document.getElementById("dailyHabitsList").innerHTML = window.DAILY_HABITS.map((h) => {
      const checked = !!(log.habits && log.habits[h.id]);
      return `
        <label class="habit-item ${checked ? "checked" : ""}">
          <input type="checkbox" data-action="toggle-habit" data-habit="${h.id}" ${checked ? "checked" : ""} />
          <div>
            <div class="habit-title">${h.title}</div>
            <div class="habit-desc">${h.desc}</div>
          </div>
        </label>
      `;
    }).join("");
  }

  function renderTriageBlueprint() {
    document.getElementById("triageBlueprintGrid").innerHTML = window.EXAM_TRIAGE.map((t) => {
      const itemsHtml = t.items
        .map(
          (it) => `
        <div class="triage-item">
          <div class="triage-item-top">
            <span class="subject-badge subj-${it.subject}">${it.subject} · ${it.count}题</span>
            <span>限 ${it.mins} 分钟 · 目标 ≥${it.targetAcc}%</span>
          </div>
          <div style="color:var(--text-secondary)">${it.rule}</div>
        </div>
      `
        )
        .join("");
      return `
        <div class="triage-tier">
          <div class="triage-tier-head">${t.tier}</div>
          <div class="triage-tier-desc">${t.strategy}</div>
          ${itemsHtml}
        </div>
      `;
    }).join("");
  }

  function renderRoiAndGongji() {
    renderTriageBlueprint();

    document.getElementById("roiGrid").innerHTML = window.EXAM_BLUEPRINT.modules
      .map((m) => {
        const latest = state.pacingLogs.find((p) => p.subject === m.subject);
        const targetSec = Math.round((m.targetMins * 60) / m.count);
        let actualHtml = `<span style="color:var(--text-muted)">暂无实测配速</span>`;
        if (latest) {
          const acc = Math.round((latest.correct / latest.total) * 100);
          const sec = Math.round((latest.mins * 60) / latest.total);
          const pass = acc >= m.targetAcc && sec <= targetSec;
          actualHtml = `<strong style="color:${pass ? "var(--emerald)" : "var(--danger)"}">实测 ${acc}% · ${sec}s/题</strong>`;
        }
        return `
          <div class="roi-card">
            <div class="roi-card-top">
              <span class="subject-badge subj-${m.subject}">${m.subject} (${m.count}题)</span>
              <span class="roi-tag">${m.roi}</span>
            </div>
            <div class="roi-metrics">通关线：<strong>≥${m.targetAcc}%</strong> · 限 ${m.targetMins}分 (${targetSec}s/题)</div>
            <div class="roi-metrics">${actualHtml}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${m.note}</div>
          </div>
        `;
      })
      .join("");

    document.getElementById("gongjiGrid").innerHTML = window.GONGJI_SYLLABUS.map((grp) => {
      const itemsHtml = grp.items
        .map((it) => {
          const done = !!state.gongjiDone[it.id];
          return `
            <div class="gongji-item ${done ? "done" : ""}" data-action="toggle-gongji" data-gj-id="${it.id}">
              <span>${done ? "✓" : "○"} ${it.name}</span>
              <span class="meta-pill">${it.count}考点</span>
            </div>
          `;
        })
        .join("");

      return `
        <div class="gongji-group">
          <div class="gongji-group-head">
            <span>${grp.group}</span>
            <span class="priority-badge ${grp.priorityLevel}">${grp.priority}</span>
          </div>
          <div class="gongji-items">${itemsHtml}</div>
        </div>
      `;
    }).join("");
  }

  function renderCurriculum() {
    renderRoiAndGongji();
    const subjects = ["言语理解", "判断推理", "资料分析", "常识判断", "数量关系", "综应"];
    document.getElementById("subjectSummaryBar").innerHTML = subjects
      .map((subj) => {
        const items = window.PLAN_ITEMS.filter((i) => i.subject === subj);
        let total = 0;
        let done = 0;
        items.forEach((it) => {
          total += it.lessonEnd - it.lessonStart + 1;
          done += (state.completedLessons[it.id] || []).length;
        });
        const pct = total ? Math.round((done / total) * 100) : 0;
        return `
          <div class="subj-stat-card">
            <div class="row"><span>${subj}</span><span>${done}/${total} (${pct}%)</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      })
      .join("");

    const statusFilter = document.getElementById("statusFilterSelect").value;
    const kw = document.getElementById("curriculumSearch").value.trim().toLowerCase();

    const filtered = window.PLAN_ITEMS.filter((item) => {
      if (currentSubjectFilter !== "ALL" && item.subject !== currentSubjectFilter) return false;
      const prog = getItemProgress(item);
      if (statusFilter === "todo" && prog.doneCount > 0) return false;
      if (statusFilter === "doing" && (prog.doneCount === 0 || prog.doneCount >= prog.total)) return false;
      if (statusFilter === "done" && prog.doneCount < prog.total) return false;
      if (statusFilter === "round2" && !state.round2Done[item.id]) return false;
      if (kw) {
        const hay = `${item.subject} ${item.courseTitle} ${item.focus}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const listEl = document.getElementById("curriculumList");
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="task-card">没有匹配的课程模块，请尝试切换筛选条件。</div>`;
      return;
    }
    listEl.innerHTML = filtered.map((item) => createTaskCardHTML(item)).join("");
  }

  function renderPacingTrend() {
    const el = document.getElementById("pacingTrendList");
    el.innerHTML = state.pacingLogs
      .map((p) => {
        const acc = Math.round((p.correct / p.total) * 100);
        const sec = Math.round((p.mins * 60) / p.total);
        return `
          <div class="trend-card">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px">
              <strong>${escapeHtml(p.subject)}</strong>
              <span style="color:var(--text-muted)">${escapeHtml(p.date)}</span>
            </div>
            <div>正确率：<strong>${acc}%</strong> (${p.correct}/${p.total}) · <strong>${sec}秒/题</strong></div>
          </div>
        `;
      })
      .join("");
  }

  function renderCalendarAndRoadmap() {
    renderPacingTrend();
    const year = calendarMonthDate.getFullYear();
    const month = calendarMonthDate.getMonth();
    document.getElementById("calMonthTitle").textContent = `${year}年${month + 1}月`;

    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const targetLessons = Number(state.settings.dailyLessonsTarget) || 8;
    const targetMins = (Number(state.settings.dailyHoursTarget) || 6) * 60;
    const today = todayStr();

    let cells = "";
    for (let i = 0; i < startWeekday; i++) cells += `<div class="cal-cell empty"></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const log = state.dailyLogs[ds];
      let cls = "cal-cell";
      let sub = "";
      if (log && (log.lessons >= targetLessons || log.minutes >= targetMins)) {
        cls += " status-full";
        sub = `${log.lessons}课`;
      } else if (log && (log.lessons > 0 || log.minutes > 0)) {
        cls += " status-part";
        sub = `${log.lessons}课`;
      }
      if (ds === today) cls += " is-today";
      cells += `<div class="${cls}" data-date="${ds}"><span>${d}</span>${sub ? `<span class="cal-sub">${sub}</span>` : ""}</div>`;
    }
    document.getElementById("calendarGrid").innerHTML = cells;

    const { entries, totalDays } = buildSchedule();
    document.getElementById("totalPlanDaysLabel").textContent = `剩余课程预计共 ${totalDays} 天完成（已学完言语1-33）`;
    const todayIdx = diffDays(state.settings.startDate, today);

    document.getElementById("roadmapList").innerHTML = entries
      .map((e) => {
        const sDate = addDays(state.settings.startDate, e.startDay);
        const eDate = addDays(state.settings.startDate, e.endDay);
        const isToday = todayIdx >= e.startDay && todayIdx <= e.endDay;
        const done = isItemDone(e.item);
        return `
          <div class="roadmap-row ${isToday ? "is-today" : ""}">
            <div>
              <span class="subject-badge subj-${e.item.subject}">${e.item.subject}</span>
              <strong style="margin-left:6px">${e.item.courseTitle}</strong>
            </div>
            <div style="font-size:12px; color:var(--text-muted)">
              ${sDate.slice(5)} ~ ${eDate.slice(5)} (${e.item.days}天) ${done ? "✓" : ""}
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderFlashcards() {
    const grid = document.getElementById("flashcardsGrid");
    document.getElementById("flashcardProgressPill").textContent = `共 ${window.FLASHCARDS.length} 张`;
    grid.innerHTML = window.FLASHCARDS.map((fc) => {
      const isFlipped = flippedCards.has(fc.id);
      return `
        <div class="flashcard">
          <div>
            <span class="meta-pill" style="margin-bottom:6px;display:inline-block">${fc.subject}</span>
            <div class="flashcard-front">${escapeHtml(fc.front)}</div>
          </div>
          ${isFlipped ? `<div class="flashcard-back">${escapeHtml(fc.back)}</div>` : ""}
          <div class="flashcard-actions">
            <button class="btn btn-outline btn-xs" data-action="flip-fc" data-fc-id="${fc.id}">${isFlipped ? "收起答案" : "👁 翻转核对"}</button>
            <button class="btn btn-danger btn-xs" data-action="fc-to-sr" data-fc-id="${fc.id}">没记住 → 送入错题队列</button>
          </div>
        </div>
      `;
    }).join("");
  }

  // ====== 10月时政热点挖空背诵 ======
  function renderHotChips() {
    const el = document.getElementById("hotCatFilters");
    const all = window.SHIZHENG_2026_10_HOTSPOTS;
    const counts = {};
    all.forEach((h) => {
      counts[h.cat] = (counts[h.cat] || 0) + 1;
    });
    el.innerHTML =
      `<button class="filter-chip ${currentHotCat === "ALL" ? "active" : ""}" data-hotcat="ALL">全部 (${all.length})</button>` +
      window.SHIZHENG_CATS.map(
        (c) => `<button class="filter-chip ${currentHotCat === c ? "active" : ""}" data-hotcat="${c}">${c} (${counts[c] || 0})</button>`
      ).join("");
  }

  function renderHotBody(item) {
    return item.body
      .split(/(\{\{.+?\}\})/g)
      .map((part, i) => {
        if (!part.startsWith("{{")) return escapeHtml(part);
        const text = part.slice(2, -2);
        const key = `${item.id}#${i}`;
        const hidden = state.hotClozeMode && !hotRevealAll && !revealedCloze.has(key);
        return hidden
          ? `<span class="hot-blank is-hidden" data-action="reveal-cloze" data-cloze-key="${key}" title="点击显示答案">？</span>`
          : `<span class="hot-blank is-shown${state.hotClozeMode ? " clickable" : ""}" data-action="reveal-cloze" data-cloze-key="${key}">${escapeHtml(text)}</span>`;
      })
      .join("");
  }

  function renderHotspots() {
    renderHotChips();
    const all = window.SHIZHENG_2026_10_HOTSPOTS;
    const mastered = state.hotMastered || {};
    const masteredCount = all.filter((h) => mastered[h.id]).length;

    document.getElementById("hotProgressPill").textContent = `已掌握 ${masteredCount} / ${all.length}`;
    document.getElementById("hotProgressBar").style.width = `${Math.round((masteredCount / all.length) * 100)}%`;

    const kw = (document.getElementById("hotSearchInput").value || "").trim().toLowerCase();
    const onlyTodo = document.getElementById("hotOnlyTodoToggle").checked;

    const list = all.filter((h) => {
      if (hotRandomIds && !hotRandomIds.includes(h.id)) return false;
      if (currentHotCat !== "ALL" && h.cat !== currentHotCat) return false;
      if (onlyTodo && mastered[h.id]) return false;
      if (kw) {
        const hay = `${h.no} ${h.date} ${h.cat} ${h.title} ${h.body} ${h.hook}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const el = document.getElementById("hotspotList");
    if (list.length === 0) {
      el.innerHTML = `<div class="note-card">没有匹配的热点。试试「显示全部」或清空搜索词。</div>`;
      return;
    }

    el.innerHTML = list
      .map((h) => {
        const isMastered = !!mastered[h.id];
        return `
          <div class="hot-card ${isMastered ? "is-mastered" : ""}">
            <div class="hot-card-top">
              <span class="hot-no">${h.no}</span>
              <span class="meta-pill">${h.cat}</span>
              <span class="meta-pill">${h.date}</span>
              <div class="hot-card-actions">
                <button class="btn ${isMastered ? "btn-success" : "btn-outline"} btn-xs" data-action="hot-master" data-hot-id="${h.id}">${
          isMastered ? "✓ 已掌握（点击取消）" : "✓ 已掌握"
        }</button>
                <button class="btn btn-danger btn-xs" data-action="hot-to-sr" data-hot-id="${h.id}">没记住 → 错题队列</button>
              </div>
            </div>
            <div class="hot-title">${escapeHtml(h.title)}</div>
            <div class="hot-body">${renderHotBody(h)}</div>
            <div class="hot-hook"><strong>🎯 考点锚点：</strong>${escapeHtml(h.hook)}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderQuiz() {
    const container = document.getElementById("quizContainer");
    const questions = window.SHIZHENG_2026_10_QUIZ;
    let correctCount = 0;

    container.innerHTML = questions
      .map((item) => {
        const userAns = state.quizAnswers[item.id];
        const isCorrect = userAns === item.answer;
        if (state.quizSubmitted && isCorrect) correctCount++;

        const optsHtml = item.options
          .map((opt) => {
            const letter = opt.charAt(0);
            let cls = "quiz-opt";
            if (!state.quizSubmitted && userAns === letter) cls += " selected";
            if (state.quizSubmitted) {
              if (letter === item.answer) cls += " correct";
              else if (userAns === letter && userAns !== item.answer) cls += " wrong";
            }
            return `
              <label class="${cls}" data-action="pick-quiz" data-qid="${item.id}" data-letter="${letter}">
                <input type="radio" name="${item.id}" value="${letter}" ${userAns === letter ? "checked" : ""} ${state.quizSubmitted ? "disabled" : ""} />
                <span>${escapeHtml(opt)}</span>
              </label>
            `;
          })
          .join("");

        const analysisHtml = state.quizSubmitted
          ? `<div class="quiz-analysis"><strong>正确答案：${item.answer}</strong>${userAns ? (isCorrect ? "（你答对了）" : `（你选了 ${userAns}，已加入错题队列）`) : "（未作答，已加入错题队列）"}<br/>${escapeHtml(item.analysis)}</div>`
          : "";

        return `
          <div class="quiz-card">
            <div class="quiz-q">${escapeHtml(item.q)}</div>
            <div class="quiz-options">${optsHtml}</div>
            ${analysisHtml}
          </div>
        `;
      })
      .join("");

    const badge = document.getElementById("quizScoreBadge");
    badge.textContent = state.quizSubmitted
      ? `得分：${correctCount} / ${questions.length} (${Math.round((correctCount / questions.length) * 100)}%)`
      : `已答 ${Object.keys(state.quizAnswers).length} / ${questions.length} 题`;
  }

  function renderSrQueue() {
    const today = todayStr();
    const list = currentSrFilter === "due" ? getDueSrItems() : state.srQueue;
    const el = document.getElementById("srQueueList");

    if (list.length === 0) {
      el.innerHTML = `<div class="note-card">${currentSrFilter === "due" ? "今日到期错题已全部复盘完毕！" : "暂无错题记录。去「10月时政真题实战」或「闪卡」检验吧。"}</div>`;
      return;
    }

    el.innerHTML = list
      .map((item) => {
        const isRevealed = revealedSrIds.has(item.id);
        const intervalDays = SR_INTERVALS[Math.min(item.intervalIdx, SR_INTERVALS.length - 1)];
        const isDue = item.nextReviewDate <= today;
        return `
          <div class="sr-card">
            <div class="task-card-top">
              <div class="task-badges">
                <span class="meta-pill">${escapeHtml(item.subject)}</span>
                <span class="meta-pill">${escapeHtml(item.reason)}</span>
                <span class="meta-pill">当前间隔 ${intervalDays}天 · 已复习 ${escapeHtml(item.reviews)}次</span>
              </div>
              <span class="meta-pill">${isDue ? "今日到期" : `下次：${escapeHtml(item.nextReviewDate)}`}</span>
            </div>
            <div class="note-card-title">${escapeHtml(item.title)}</div>
            ${
              isRevealed
                ? `<div class="quiz-analysis">${escapeHtml(item.content)}</div>`
                : `<button class="btn btn-outline btn-xs" style="margin-top:6px" data-action="sr-reveal" data-sr-id="${escapeHtml(item.id)}">👁 先自己回忆，再点击查看解析</button>`
            }
            <div class="sr-card-actions">
              <select class="select-input" data-action="sr-reason" data-sr-id="${escapeHtml(item.id)}">
                ${["知识点盲区", "审题失误", "技巧不熟", "超时放弃"]
                  .map((r) => `<option value="${r}" ${item.reason === r ? "selected" : ""}>错因：${r}</option>`)
                  .join("")}
              </select>
              <div style="display:flex;gap:6px">
                <button class="btn btn-success btn-xs" data-action="sr-pass" data-sr-id="${escapeHtml(item.id)}">✓ 独立做对 (升级间隔)</button>
                <button class="btn btn-danger btn-xs" data-action="sr-fail" data-sr-id="${escapeHtml(item.id)}">✗ 仍不会 (明日重刷)</button>
                <button class="btn btn-outline btn-xs" data-action="sr-del" data-sr-id="${escapeHtml(item.id)}">移除</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderNotes() {
    const listEl = document.getElementById("notesList");
    const filtered = state.notes.filter((n) => currentNoteFilter === "ALL" || n.type === currentNoteFilter);
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="note-card">暂无记录，可在左侧添加课堂笔记、人民日报评论金句或错题分析。</div>`;
      return;
    }
    const typeLabels = { note: "课堂笔记", quote: "时政金句", mistake: "错题本" };
    listEl.innerHTML = filtered
      .map(
        (n) => `
      <div class="note-card">
        <div class="note-card-head">
          <div>
            <span class="meta-pill">${escapeHtml(typeLabels[n.type] || n.type)}</span>
            <span class="meta-pill">${escapeHtml(n.subject)}</span>
            <span style="font-size:11.5px;color:var(--text-muted);margin-left:4px">${escapeHtml(n.createdAt)}</span>
          </div>
          <button class="btn btn-outline btn-xs" data-action="delete-note" data-note-id="${escapeHtml(n.id)}">删除</button>
        </div>
        <div class="note-card-title">${escapeHtml(n.title)}</div>
        <div class="note-card-content">${escapeHtml(n.content)}</div>
      </div>
    `
      )
      .join("");
  }

  // 同时转义引号：进度数据可能来自备份文件或云端，拼进 HTML 属性前也必须安全
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function maybeShowWakeupModal() {
    const modal = document.getElementById("wakeupModal");
    if (diagnoseProgress().level === "urgent" && state.wakeupHandledDate !== todayStr() && modal.classList.contains("hidden")) {
      modal.classList.remove("hidden");
    }
  }

  function diagnoseProgress() {
    const today = todayStr();
    const dailyTarget = Number(state.settings.dailyLessonsTarget) || 8;
    let lastStudyDate = null;
    const dates = Object.keys(state.dailyLogs).sort().reverse();
    for (const d of dates) {
      const log = state.dailyLogs[d];
      if (log && (log.lessons > 0 || log.minutes >= 30 || Object.values(log.habits || {}).some(Boolean))) {
        lastStudyDate = d;
        break;
      }
    }
    const refDate = lastStudyDate || state.settings.startDate;
    const daysSinceLastStudy = Math.max(0, diffDays(refDate, today));

    const { entries } = buildSchedule();
    const todayIdx = diffDays(state.settings.startDate, today);
    let expectedLessons = 0;
    let actualLessons = 0;
    let remainingLessons = 0;

    entries.forEach((e) => {
      const total = e.item.lessonEnd - e.item.lessonStart + 1;
      const done = (state.completedLessons[e.item.id] || []).length;
      actualLessons += done;
      remainingLessons += Math.max(0, total - done);
      if (todayIdx >= e.startDay) {
        const span = e.endDay - e.startDay + 1;
        const elapsedInItem = Math.min(span, todayIdx - e.startDay + 1);
        expectedLessons += Math.round((total * elapsedInItem) / span);
      }
    });

    const lagLessons = Math.max(0, expectedLessons - actualLessons);

    // 7-day average speed
    let sum7 = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDays(today, -i);
      if (state.dailyLogs[d]) sum7 += state.dailyLogs[d].lessons || 0;
    }
    const effectiveDailySpeed = sum7 > 0 ? Math.max(2, sum7 / 7) : dailyTarget;
    const estDaysLeft = Math.ceil(remainingLessons / effectiveDailySpeed);
    const projectedFinishDate = addDays(today, estDaysLeft);

    const nextModule = entries.find((e) => !isItemDone(e.item));
    const topGapText = nextModule
      ? `当前首要主战场：${nextModule.item.subject}「${nextModule.item.courseTitle}」（还剩 ${
          nextModule.item.lessonEnd - nextModule.item.lessonStart + 1 - (state.completedLessons[nextModule.item.id] || []).length
        } 节）`
      : "所有排期模块已基本完成，请专注模考与二轮复盘！";

    let level = "ok";
    if (daysSinceLastStudy >= 2 || lagLessons >= dailyTarget * 2) level = "urgent";
    else if (daysSinceLastStudy === 1 || lagLessons > 0) level = "warn";

    return {
      level,
      daysSinceLastStudy,
      lagLessons,
      remainingLessons,
      projectedFinishDate,
      topGapText,
      isMinimalToday: state.minimalStartModeDate === today
    };
  }

  function renderWakeupUI() {
    const diag = diagnoseProgress();
    const banner = document.getElementById("wakeupBanner");
    const badge = document.getElementById("wakeupLevelBadge");
    const textEl = document.getElementById("wakeupBannerText");

    banner.className = "wakeup-banner";
    if (diag.isMinimalToday) {
      banner.classList.add("minimal");
      badge.textContent = "🚀 最低启动模式";
      textEl.textContent = `今日目标已切换为「2节核心课 + 5道到期错题/闪卡」，先用15分钟打破断卡！预计一轮完成：${diag.projectedFinishDate}`;
      document.title = "【🚀 15分钟最低启动】每日工作台";
    } else if (diag.level === "urgent") {
      banner.classList.add("urgent");
      badge.textContent = `⚠ 严重滞后`;
      textEl.textContent = `距上次学习已 ${diag.daysSinceLastStudy} 天，当前落后计划 ${diag.lagLessons} 课时，预计一轮完成推迟至 ${diag.projectedFinishDate}。`;
      document.title = `【⚠ 断卡${diag.daysSinceLastStudy}天·落后${diag.lagLessons}课】每日工作台`;
    } else if (diag.level === "warn") {
      banner.classList.add("warn");
      badge.textContent = "⚡ 进度提醒";
      textEl.textContent = `当前略慢于计划（落后 ${diag.lagLessons} 课时），今天多推进 1-2 节即可追平！`;
      document.title = `【⚡ 落后${diag.lagLessons}课】每日工作台`;
    } else {
      banner.classList.add("hidden");
      document.title = "每日工作台 · 淮安事业编高效备考作战室";
    }

    // Populate modal fields
    document.getElementById("wkSleepDays").textContent = `${diag.daysSinceLastStudy} 天`;
    document.getElementById("wkLagLessons").textContent = `${diag.lagLessons} 课时`;
    document.getElementById("wkProjectedDate").textContent = diag.projectedFinishDate;
    document.getElementById("wkTopGapText").textContent = diag.topGapText;
    document.getElementById("wakeupIntroText").textContent =
      "别被历史欠账吓到——选择下面任意一种止损方式，立刻把今天拉回可控节奏：";

    return diag;
  }

  function renderAll() {
    renderWakeupUI();
    renderRoundsAndGuidance();
    renderKPIs();
    renderTodaySrPreview();
    renderTodayTasks();
    renderRecentPacing();
    renderDailyHabits();
    renderCurriculum();
    renderCalendarAndRoadmap();
    renderFlashcards();
    renderHotspots();
    renderQuiz();
    renderSrQueue();
    renderNotes();
  }

  function initPacingPresets() {
    const sel = document.getElementById("pacingPresetSelect");
    sel.innerHTML = window.PACING_PRESETS.map((p) => `<option value="${p.id}">${p.label}</option>`).join("");
  }

  function updateTimerDisplay() {
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    document.getElementById("timerDisplay").textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    const ring = document.getElementById("timerRingProgress");
    if (ring) {
      let ratio = 1;
      if (timerMode === "pomodoro" && timerTargetSeconds > 0) {
        ratio = timerSeconds / timerTargetSeconds;
      } else if (timerMode === "stopwatch") {
        ratio = (timerSeconds % 3600) / 3600;
      }
      ring.style.strokeDasharray = RING_CIRCUMFERENCE;
      ring.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - ratio);
    }
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    document.getElementById("timerStartBtn").textContent = "开始计时";
    document.getElementById("timerHint").textContent = timerElapsedForSave > 0 ? "已暂停" : "准备开始";
  }

  function saveTimerElapsed() {
    const mins = Math.floor(timerElapsedForSave / 60);
    if (mins <= 0) {
      showToast("当前专注时间不足 1 分钟");
      return;
    }
    const log = ensureDayLog(viewDateStr);
    log.minutes += mins;
    timerElapsedForSave = 0;
    saveState();
    renderKPIs();
    renderCalendarAndRoadmap();
    showToast(`已将 ${mins} 分钟专注时长记入 ${viewDateStr}`);
  }

  // ===== 数据备份面板 =====

  const CLOUD_STATUS_LABEL = {
    off: "未开启",
    idle: "未备份",
    pending: "待备份",
    syncing: "同步中",
    synced: "已同步",
    error: "备份失败",
    conflict: "待处理",
    blocked: "已拦截"
  };

  function fmtDateTime(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function renderCloudStatus(status) {
    const pill = document.getElementById("cloudStatusPill");
    pill.textContent = CLOUD_STATUS_LABEL[status.kind] || "未知";
    pill.className = `meta-pill cloud-status ${status.kind}`;
    document.getElementById("cloudStatusText").textContent = status.text;
  }

  let snapshotsExpanded = false;

  function renderSnapshots() {
    const items = StudyStore.listSnapshots();
    const listEl = document.getElementById("snapshotList");
    listEl.classList.toggle("hidden", !snapshotsExpanded);
    document.getElementById("toggleSnapshotsBtn").textContent = snapshotsExpanded ? "收起" : `展开（${items.length}）`;
    if (!snapshotsExpanded) return;
    if (!items.length) {
      listEl.innerHTML = `<div class="note-card">暂无快照。每天第一次改动前、导入或清空前，会自动留存一份。</div>`;
      return;
    }
    listEl.innerHTML = items
      .map(
        (s) => `
      <div class="snapshot-row">
        <div>
          <strong>${fmtDateTime(s.at)}</strong>
          <span class="meta-pill">${escapeHtml(s.label)}</span>
          <span class="backup-hint">${summarizeProgress(s.data)}</span>
        </div>
        <button class="btn btn-outline btn-xs" data-snapshot-action="restore" data-snapshot-id="${escapeHtml(s.id)}">恢复</button>
        <button class="btn btn-danger btn-xs" data-snapshot-action="delete" data-snapshot-id="${escapeHtml(s.id)}">删除</button>
      </div>
    `
      )
      .join("");
  }

  function renderBackupPanel() {
    const updatedAt = StudyStore.getUpdatedAt();
    document.getElementById("backupOwnerName").textContent = StudyStore.ownerLabel(StudyStore.getOwner());
    document.getElementById("backupOwnerMeta").textContent = updatedAt
      ? `最近记录：${fmtDateTime(updatedAt)} · 更新部署、刷新页面都不会丢失`
      : "还没有学习记录。打卡后会自动保存在这个浏览器里";

    const cloud = StudyStore.currentCloud();
    document.getElementById("cloudConfigForm").classList.toggle("hidden", !!cloud);
    document.getElementById("cloudActions").classList.toggle("hidden", !cloud);
    const boundInfo = document.getElementById("cloudBoundInfo");
    boundInfo.classList.toggle("hidden", !cloud);
    if (cloud) {
      boundInfo.textContent =
        `仓库 ${cloud.repo} · 分支 ${cloud.branch} · 账号 @${cloud.login}` +
        (cloud.privateRepo ? "" : "。这是公开仓库：备份分支里的进度任何人可见，介意的话可改填一个私有仓库");
    }
    renderCloudStatus(StudyStore.getStatus());
    renderSnapshots();
  }

  let pendingConflict = null;

  function hideConflictModal() {
    document.getElementById("conflictModal").classList.add("hidden");
    pendingConflict = null;
  }

  function showConflictModal(conflict) {
    pendingConflict = conflict;
    document.getElementById("conflictRemoteDesc").textContent =
      `云端 · 记录于 ${fmtDateTime(conflict.remote.updatedAt)} · ${summarizeProgress(conflict.remote.data)}`;
    document.getElementById("conflictLocalDesc").textContent =
      `本机 · 记录于 ${fmtDateTime(conflict.local.updatedAt)} · ${summarizeProgress(conflict.local.data)}`;
    document.getElementById("conflictModal").classList.remove("hidden");
  }

  function initEvents() {
    initPacingPresets();

    document.getElementById("siteOwnerName").textContent = `@${(window.SITE_CONFIG || {}).owner || ""}`;
    document.getElementById("cloudRepoInput").value = (window.SITE_CONFIG || {}).repo || "";

    document.getElementById("toggleGuidanceBtn").addEventListener("click", () => {
      document.getElementById("guidanceDrawer").classList.toggle("hidden");
    });

    // Wakeup Modal & Browser Notification
    const wkModal = document.getElementById("wakeupModal");
    document.getElementById("openWakeupModalBtn").addEventListener("click", () => wkModal.classList.remove("hidden"));
    document.getElementById("closeWakeupBtn").addEventListener("click", () => {
      state.wakeupHandledDate = todayStr();
      saveState();
      wkModal.classList.add("hidden");
    });

    document.getElementById("wkRebalanceBtn").addEventListener("click", () => {
      const doneIds = window.PLAN_ITEMS.filter((it) => isItemDone(it)).map((it) => it.id);
      state.archivedModules = Array.from(new Set([...(state.archivedModules || []), ...doneIds]));
      state.settings.startDate = todayStr();
      state.wakeupHandledDate = todayStr();
      state.minimalStartModeDate = "";
      saveState();
      wkModal.classList.add("hidden");
      viewDateStr = todayStr();
      renderAll();
      showToast("已止损重排！剩余课程已从今天起重新排期");
    });

    document.getElementById("wkMinimalBtn").addEventListener("click", () => {
      state.minimalStartModeDate = todayStr();
      state.wakeupHandledDate = todayStr();
      saveState();
      wkModal.classList.add("hidden");
      renderAll();
      showToast("已开启「15分钟最低启动包」，先完成2节核心课打破断卡！");
    });

    document.getElementById("wkHighRoiBtn").addEventListener("click", () => {
      const doneIds = window.PLAN_ITEMS.filter((it) => isItemDone(it)).map((it) => it.id);
      state.archivedModules = Array.from(new Set([...(state.archivedModules || []), ...doneIds, "shuliang-13"]));
      state.settings.startDate = todayStr();
      state.wakeupHandledDate = todayStr();
      state.minimalStartModeDate = "";
      saveState();
      wkModal.classList.add("hidden");
      viewDateStr = todayStr();
      renderAll();
      showToast("已切换高ROI冲刺排期，优先攻克判断/资料/言语！");
    });

    document.getElementById("enableNotifyBtn").addEventListener("click", () => {
      if (!("Notification" in window)) {
        showToast("当前浏览器不支持桌面通知");
        return;
      }
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          new Notification("每日工作台提醒已开启", { body: "打开网页发现滞后或有到期错题时，将为你弹出桌面提醒。" });
          showToast("桌面提醒已开启！");
        } else {
          showToast("未获得通知权限，请在浏览器地址栏允许通知");
        }
      });
    });

    // 30-min idle monitor
    setInterval(() => {
      if (timerInterval || idleWarned) return;
      if (Date.now() - lastActivityAt >= 30 * 60 * 1000) {
        idleWarned = true;
        showToast("⏰ 网页已打开 30 分钟未行动，建议立即开启一个 25 分钟番茄钟听 1 节课！");
      }
    }, 60000);

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll(".subtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab("notes", btn.dataset.subtab));
    });

    document.getElementById("jumpToSrBtn").addEventListener("click", () => switchTab("notes", "sr"));
    document.getElementById("goSrTabBtn").addEventListener("click", () => switchTab("notes", "sr"));
    document.getElementById("goFlashcardBtn").addEventListener("click", () => switchTab("notes", "flashcards"));

    document.getElementById("prevDayBtn").addEventListener("click", () => {
      viewDateStr = addDays(viewDateStr, -1);
      renderAll();
    });
    document.getElementById("nextDayBtn").addEventListener("click", () => {
      viewDateStr = addDays(viewDateStr, 1);
      renderAll();
    });
    document.getElementById("goTodayBtn").addEventListener("click", () => {
      viewDateStr = todayStr();
      renderAll();
    });

    document.getElementById("lessonPlusBtn").addEventListener("click", () => {
      const log = ensureDayLog(viewDateStr);
      log.lessons += 1;
      saveState();
      renderKPIs();
      renderCalendarAndRoadmap();
    });
    document.getElementById("lessonMinusBtn").addEventListener("click", () => {
      const log = ensureDayLog(viewDateStr);
      log.lessons = Math.max(0, log.lessons - 1);
      saveState();
      renderKPIs();
      renderCalendarAndRoadmap();
    });
    document.getElementById("minsAdd30Btn").addEventListener("click", () => {
      const log = ensureDayLog(viewDateStr);
      log.minutes += 30;
      saveState();
      renderKPIs();
      renderCalendarAndRoadmap();
      showToast("已手动增加 30 分钟学习时长");
    });

    document.getElementById("copyCheckinBtn").addEventListener("click", () => {
      const log = ensureDayLog(viewDateStr);
      const hours = (log.minutes / 60).toFixed(1);
      const doneHabits = window.DAILY_HABITS.filter((h) => log.habits && log.habits[h.id]).map((h) => h.title);
      const dayIdx = diffDays(state.settings.startDate, viewDateStr);
      const { entries } = buildSchedule();
      const todayTasks = entries
        .filter((e) => dayIdx >= e.startDay && dayIdx <= e.endDay)
        .map((e) => `${e.item.subject}·${e.item.courseTitle}`);

      const text = [
        `【每日工作台 · 学习打卡反馈】${viewDateStr}`,
        `当前阶段：第${state.activeRound}轮备考`,
        `今日计划：${todayTasks.length ? todayTasks.join("、") : "自主巩固/二轮复习"}`,
        `完成课时：${log.lessons} 课时（累计学习 ${hours} 小时）`,
        `完成事项：${doneHabits.length ? doneHabits.join("、") : "课程学习与练习"}`,
        `备注：已按计划听课并整理笔记，请刘老师查收！`
      ].join("\n");

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast("已复制今日打卡文案，可直接发给刘老师！"));
      } else {
        prompt("请复制以下打卡文案发给刘老师：", text);
      }
    });

    document.body.addEventListener("click", (e) => {
      const target = e.target.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;

      if (action === "set-round") {
        state.activeRound = Number(target.dataset.round);
        saveState();
        renderRoundsAndGuidance();
      } else if (action === "toggle-lesson") {
        toggleLesson(target.dataset.id, Number(target.dataset.lesson));
      } else if (action === "complete-module") {
        const item = window.PLAN_ITEMS.find((i) => i.id === target.dataset.id);
        if (item) {
          const allLessons = [];
          for (let n = item.lessonStart; n <= item.lessonEnd; n++) allLessons.push(n);
          state.completedLessons[item.id] = allLessons;
          saveState();
          renderAll();
          showToast(`已将「${item.courseTitle}」全部标为已完成`);
        }
      } else if (action === "toggle-gongji") {
        const id = target.dataset.gjId;
        state.gongjiDone[id] = !state.gongjiDone[id];
        saveState();
        renderRoiAndGongji();
      } else if (action === "flip-fc") {
        const id = target.dataset.fcId;
        if (flippedCards.has(id)) flippedCards.delete(id);
        else flippedCards.add(id);
        renderFlashcards();
      } else if (action === "fc-to-sr") {
        const fc = window.FLASHCARDS.find((f) => f.id === target.dataset.fcId);
        if (fc) {
          addOrUpdateSrItem({
            id: `fc-${fc.id}`,
            subject: fc.subject,
            title: fc.front,
            content: fc.back,
            reason: "知识点盲区"
          });
          saveState();
          renderAll();
          showToast("已将该考点送入间隔重复队列，明天继续抽背！");
        }
      } else if (action === "reveal-cloze") {
        if (!state.hotClozeMode) return;
        const key = target.dataset.clozeKey;
        if (revealedCloze.has(key)) revealedCloze.delete(key);
        else revealedCloze.add(key);
        renderHotspots();
      } else if (action === "hot-master") {
        const id = target.dataset.hotId;
        state.hotMastered[id] = !state.hotMastered[id];
        saveState();
        renderHotspots();
      } else if (action === "hot-to-sr") {
        const h = window.SHIZHENG_2026_10_HOTSPOTS.find((x) => x.id === target.dataset.hotId);
        if (h) {
          const srId = `hot-${h.id}`;
          if (state.srQueue.some((i) => i.id === srId)) {
            showToast("这条热点已经在错题队列里了");
          } else {
            addOrUpdateSrItem({
              id: srId,
              subject: "时政积累",
              title: `【10月时政·${h.no}】${h.title}`,
              content: `${h.body.replace(/\{\{|\}\}/g, "")}\n\n🎯 考点锚点：${h.hook}`,
              reason: "知识点盲区"
            });
            saveState();
            renderAll();
            showToast("已送入间隔重复队列，明天继续抽背！");
          }
        }
      } else if (action === "delete-note") {
        state.notes = state.notes.filter((n) => n.id !== target.dataset.noteId);
        saveState();
        renderNotes();
      } else if (action === "pick-quiz" && !state.quizSubmitted) {
        state.quizAnswers[target.dataset.qid] = target.dataset.letter;
        saveState();
        renderQuiz();
      } else if (action === "sr-reveal") {
        revealedSrIds.add(target.dataset.srId);
        renderSrQueue();
      } else if (action === "sr-pass") {
        const item = state.srQueue.find((i) => i.id === target.dataset.srId);
        if (item) {
          item.intervalIdx = Math.min(SR_INTERVALS.length - 1, item.intervalIdx + 1);
          const days = SR_INTERVALS[item.intervalIdx];
          item.nextReviewDate = addDays(todayStr(), days);
          item.reviews += 1;
          saveState();
          renderAll();
          showToast(`已升级复习间隔：${days} 天后（${item.nextReviewDate}）再次复盘`);
        }
      } else if (action === "sr-fail") {
        const item = state.srQueue.find((i) => i.id === target.dataset.srId);
        if (item) {
          item.intervalIdx = 0;
          item.nextReviewDate = addDays(todayStr(), 1);
          item.reviews += 1;
          saveState();
          renderAll();
          showToast("已重置为 1 天间隔，明天继续二刷");
        }
      } else if (action === "sr-del") {
        state.srQueue = state.srQueue.filter((i) => i.id !== target.dataset.srId);
        saveState();
        renderAll();
      }
    });

    document.body.addEventListener("change", (e) => {
      const target = e.target;
      const action = target.dataset && target.dataset.action;
      if (!action) return;
      if (action === "toggle-ex") {
        toggleExercise(target.dataset.id, Number(target.dataset.ex));
      } else if (action === "toggle-round2") {
        toggleRound2(target.dataset.id);
      } else if (action === "toggle-habit") {
        const log = ensureDayLog(viewDateStr);
        log.habits[target.dataset.habit] = target.checked;
        saveState();
        renderDailyHabits();
        renderKPIs();
      } else if (action === "sr-reason") {
        const item = state.srQueue.find((i) => i.id === target.dataset.srId);
        if (item) {
          item.reason = target.value;
          saveState();
        }
      }
    });

    document.getElementById("submitQuizBtn").addEventListener("click", () => {
      state.quizSubmitted = true;
      let wrongCount = 0;
      window.SHIZHENG_2026_10_QUIZ.forEach((item) => {
        if (state.quizAnswers[item.id] !== item.answer) {
          wrongCount++;
          addOrUpdateSrItem({
            id: `quiz-${item.id}`,
            subject: "时政积累",
            title: item.q,
            content: `正确答案：${item.answer}\n${item.analysis}`,
            reason: "知识点盲区"
          });
        }
      });
      saveState();
      renderAll();
      showToast(`已判分！${wrongCount} 道错题/未答题已自动加入间隔重复队列`);
    });

    document.getElementById("resetQuizBtn").addEventListener("click", () => {
      state.quizAnswers = {};
      state.quizSubmitted = false;
      saveState();
      renderQuiz();
    });

    // ====== 10月时政热点挖空背诵控件 ======
    const hotClozeToggle = document.getElementById("hotClozeToggle");
    const hotOnlyTodoToggle = document.getElementById("hotOnlyTodoToggle");
    const hotSearchInput = document.getElementById("hotSearchInput");
    hotClozeToggle.checked = !!state.hotClozeMode;

    hotClozeToggle.addEventListener("change", () => {
      state.hotClozeMode = hotClozeToggle.checked;
      hotRevealAll = false;
      revealedCloze.clear();
      saveState();
      renderHotspots();
    });

    hotOnlyTodoToggle.addEventListener("change", renderHotspots);
    hotSearchInput.addEventListener("input", renderHotspots);

    document.getElementById("hotRevealAllBtn").addEventListener("click", () => {
      state.hotClozeMode = true;
      hotClozeToggle.checked = true;
      hotRevealAll = true;
      saveState();
      renderHotspots();
    });

    document.getElementById("hotHideAllBtn").addEventListener("click", () => {
      state.hotClozeMode = true;
      hotClozeToggle.checked = true;
      hotRevealAll = false;
      revealedCloze.clear();
      saveState();
      renderHotspots();
    });

    document.getElementById("hotRandomBtn").addEventListener("click", () => {
      const pool = window.SHIZHENG_2026_10_HOTSPOTS.filter((h) => !(state.hotMastered || {})[h.id]);
      const source = pool.length >= 5 ? pool : window.SHIZHENG_2026_10_HOTSPOTS;
      const picked = [];
      while (picked.length < 5 && source.length > 0) {
        picked.push(source.splice(Math.floor(Math.random() * source.length), 1)[0].id);
      }
      hotRandomIds = picked;
      currentHotCat = "ALL";
      hotSearchInput.value = "";
      hotRevealAll = false;
      revealedCloze.clear();
      renderHotspots();
      showToast("已随机抽取 5 条未掌握的热点");
    });

    document.getElementById("hotClearFilterBtn").addEventListener("click", () => {
      hotRandomIds = null;
      currentHotCat = "ALL";
      hotOnlyTodoToggle.checked = false;
      hotSearchInput.value = "";
      renderHotspots();
    });

    document.getElementById("hotCatFilters").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hotcat]");
      if (!btn) return;
      currentHotCat = btn.dataset.hotcat;
      hotRandomIds = null;
      renderHotspots();
    });

    document.querySelectorAll("[data-srfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-srfilter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentSrFilter = btn.dataset.srfilter;
        renderSrQueue();
      });
    });

    document.getElementById("pacingPresetSelect").addEventListener("change", (e) => {
      stopTimer();
      currentPreset = window.PACING_PRESETS.find((p) => p.id === e.target.value) || window.PACING_PRESETS[0];
      timerMode = currentPreset.mode;
      timerTargetSeconds = currentPreset.mins * 60;
      timerSeconds = timerMode === "pomodoro" ? timerTargetSeconds : 0;
      timerElapsedForSave = 0;
      bubbleWarned = false;
      document.getElementById("timerHint").textContent = currentPreset.questions ? `${currentPreset.questions}题配速训练` : "准备开始";
      updateTimerDisplay();
    });

    document.getElementById("pacingLogForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const subject = document.getElementById("pacingSubjectInput").value;
      const total = Number(document.getElementById("pacingTotalInput").value);
      const correct = Number(document.getElementById("pacingCorrectInput").value);
      const mins = Number(document.getElementById("pacingMinsInput").value);
      if (!total || !mins) return;
      state.pacingLogs.unshift({
        id: String(Date.now()),
        date: viewDateStr,
        subject,
        total,
        correct: Math.min(total, correct),
        mins
      });
      saveState();
      e.target.reset();
      renderAll();
      showToast(`已记录 ${subject} 配速：${Math.round((correct / total) * 100)}% · ${Math.round((mins * 60) / total)}秒/题`);
    });

    document.getElementById("subjectFilters").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-subject]");
      if (!btn) return;
      document.querySelectorAll("#subjectFilters .filter-chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentSubjectFilter = btn.dataset.subject;
      renderCurriculum();
    });
    document.getElementById("statusFilterSelect").addEventListener("change", renderCurriculum);
    document.getElementById("curriculumSearch").addEventListener("input", renderCurriculum);

    document.getElementById("calPrevMonth").addEventListener("click", () => {
      calendarMonthDate.setMonth(calendarMonthDate.getMonth() - 1);
      renderCalendarAndRoadmap();
    });
    document.getElementById("calNextMonth").addEventListener("click", () => {
      calendarMonthDate.setMonth(calendarMonthDate.getMonth() + 1);
      renderCalendarAndRoadmap();
    });
    document.getElementById("calendarGrid").addEventListener("click", (e) => {
      const cell = e.target.closest(".cal-cell[data-date]");
      if (!cell) return;
      const ds = cell.dataset.date;
      const log = state.dailyLogs[ds];
      document.getElementById("calendarDayDetail").textContent = log
        ? `${ds}：完成 ${log.lessons} 课时，累计学习 ${(log.minutes / 60).toFixed(1)} 小时。`
        : `${ds}：暂无学习记录。`;
    });

    document.getElementById("timerStartBtn").addEventListener("click", () => {
      if (timerInterval) {
        stopTimer();
        return;
      }
      document.getElementById("timerStartBtn").textContent = "暂停";
      document.getElementById("timerHint").textContent = currentPreset.questions ? `${currentPreset.questions}题计时中` : "专注学习中";
      timerInterval = setInterval(() => {
        timerElapsedForSave += 1;
        if (timerMode === "pomodoro") {
          timerSeconds -= 1;
          if (currentPreset.warnAtMinsLeft && !bubbleWarned && timerSeconds <= currentPreset.warnAtMinsLeft * 60) {
            bubbleWarned = true;
            showToast("⏰ 剩余 10 分钟，请立即开始涂答题卡！");
          }
          if (timerSeconds <= 0) {
            stopTimer();
            saveTimerElapsed();
            timerSeconds = timerTargetSeconds;
          }
        } else {
          timerSeconds += 1;
        }
        updateTimerDisplay();
      }, 1000);
    });

    document.getElementById("timerResetBtn").addEventListener("click", () => {
      stopTimer();
      timerSeconds = timerMode === "pomodoro" ? timerTargetSeconds : 0;
      timerElapsedForSave = 0;
      bubbleWarned = false;
      document.getElementById("timerHint").textContent = "准备开始";
      updateTimerDisplay();
    });

    document.getElementById("timerSaveBtn").addEventListener("click", saveTimerElapsed);

    document.getElementById("noteForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const type = document.getElementById("noteTypeInput").value;
      const subject = document.getElementById("noteSubjectInput").value;
      const reason = document.getElementById("noteReasonInput").value;
      const title = document.getElementById("noteTitleInput").value.trim();
      const content = document.getElementById("noteContentInput").value.trim();
      if (!title || !content) return;

      const id = String(Date.now());
      state.notes.unshift({ id, type, subject, title, content, createdAt: todayStr() });
      if (type === "mistake") {
        addOrUpdateSrItem({ id: `note-${id}`, subject, title, content, reason });
      }
      saveState();
      e.target.reset();
      renderAll();
      showToast(type === "mistake" ? "已保存并加入间隔重复错题队列" : "已保存到备考积累本");
    });

    document.querySelectorAll("[data-notefilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-notefilter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentNoteFilter = btn.dataset.notefilter;
        renderNotes();
      });
    });

    const modal = document.getElementById("settingsModal");
    function openModal() {
      document.getElementById("settingStartDate").value = state.settings.startDate;
      document.getElementById("settingExamDate").value = state.settings.examDate || "";
      document.getElementById("settingScheduleMode").value = state.settings.scheduleMode;
      document.getElementById("settingDailyLessons").value = state.settings.dailyLessonsTarget;
      document.getElementById("settingDailyHours").value = state.settings.dailyHoursTarget;
      renderBackupPanel();
      modal.classList.remove("hidden");
    }

    document.getElementById("openSettingsBtn").addEventListener("click", openModal);
    document.getElementById("examCountdownChip").addEventListener("click", openModal);
    document.getElementById("closeSettingsBtn").addEventListener("click", () => modal.classList.add("hidden"));

    document.getElementById("saveSettingsBtn").addEventListener("click", () => {
      state.settings.startDate = document.getElementById("settingStartDate").value || todayStr();
      state.settings.examDate = document.getElementById("settingExamDate").value || "";
      state.settings.scheduleMode = document.getElementById("settingScheduleMode").value;
      state.settings.dailyLessonsTarget = Number(document.getElementById("settingDailyLessons").value) || 8;
      state.settings.dailyHoursTarget = Number(document.getElementById("settingDailyHours").value) || 6;
      saveState();
      modal.classList.add("hidden");
      renderAll();
      showToast("设置已保存并重新排期");
    });

    document.getElementById("exportDataBtn").addEventListener("click", () => {
      const payload = StudyStore.exportEnvelope() || { schema: 1, updatedAt: null, owner: null, data: state };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `每日工作台备份_${todayStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("importDataInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      e.target.value = ""; // 允许再次选择同一个文件
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = StudyStore.parseImported(String(reader.result));
        if (!result.ok) {
          alert(`导入失败：${result.error}`);
          return;
        }
        // 先核对这份备份是谁的：不是本档案的，必须本人确认才覆盖
        const notice = StudyStore.importNotice(result);
        if (notice && !confirm(notice)) return;
        const kept = StudyStore.takeSnapshot("导入备份前自动留存");
        state = normalizeState(result.data);
        saveState();
        renderAll();
        modal.classList.add("hidden");
        showToast(kept ? "备份数据恢复成功，覆盖前的进度已存入历史快照" : "备份数据恢复成功");
      };
      reader.readAsText(file);
    });

    document.getElementById("resetAllBtn").addEventListener("click", () => {
      if (confirm("确定要清空所有打卡记录、课时进度和笔记吗？\n\n清空前会自动留一份快照，需要时可以恢复。")) {
        const kept = StudyStore.takeSnapshot("清空前自动留存");
        state = defaultState();
        saveState();
        renderAll();
        modal.classList.add("hidden");
        showToast(kept ? "已重置，需要找回时到「计划设置与备份 → 历史快照」" : "已重置全部数据");
      }
    });

    document.getElementById("toggleSnapshotsBtn").addEventListener("click", () => {
      snapshotsExpanded = !snapshotsExpanded;
      renderSnapshots();
    });

    document.getElementById("snapshotList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-snapshot-action]");
      if (!btn) return;
      const id = btn.dataset.snapshotId;
      if (btn.dataset.snapshotAction === "delete") {
        if (confirm("删除这份快照？")) {
          StudyStore.deleteSnapshot(id);
          renderSnapshots();
        }
        return;
      }
      const snap = StudyStore.getSnapshot(id);
      if (!snap) return;
      if (!confirm(`恢复到 ${fmtDateTime(snap.at)} 的进度？\n\n当前进度会先自动留一份快照，可以再恢复回来。`)) return;
      StudyStore.takeSnapshot("回滚到历史快照前自动留存");
      state = normalizeState(snap.data);
      saveState();
      renderAll();
      renderBackupPanel();
      showToast("已恢复到历史快照");
    });

    StudyStore.on("status", renderCloudStatus);
    StudyStore.on("conflict", showConflictModal);

    document.getElementById("cloudConnectBtn").addEventListener("click", async () => {
      const btn = document.getElementById("cloudConnectBtn");
      btn.disabled = true;
      btn.textContent = "正在核实账号…";
      try {
        await StudyStore.connect({
          token: document.getElementById("cloudTokenInput").value,
          repo: document.getElementById("cloudRepoInput").value
        });
        document.getElementById("cloudTokenInput").value = "";
        renderBackupPanel();
        showToast("已绑定 GitHub 账号，云端备份已开启");
        const result = await StudyStore.syncNow();
        if (result && (result.message || result.error)) showToast(result.message || result.error);
      } catch (err) {
        alert(`连接失败：${err.message}`);
      } finally {
        btn.disabled = false;
        btn.textContent = "绑定账号并开启";
      }
    });

    document.getElementById("cloudSyncNowBtn").addEventListener("click", async () => {
      const result = await StudyStore.syncNow();
      if (!result || result.busy) return showToast("正在同步中，请稍候");
      if (result.conflict) return; // 冲突弹窗已弹出
      if (result.blocked || result.error) return showToast(result.message || result.error);
      if (result.pushed) return showToast("已备份到云端");
      if (result.pulled) return showToast("已同步其他设备上的最新进度");
      if (result.missing) return showToast("云端还没有备份，开始记录后会自动备份");
      showToast("云端与本机进度一致");
    });

    document.getElementById("cloudPullBtn").addEventListener("click", async () => {
      if (!confirm("用云端备份覆盖本机当前进度？\n\n覆盖前会自动留一份快照。")) return;
      const result = await StudyStore.syncNow({ forcePull: true });
      if (result && result.pulled) {
        renderBackupPanel();
        showToast("已从云端恢复");
      } else if (result && result.missing) {
        showToast("云端还没有备份");
      } else if (result && (result.message || result.error)) {
        showToast(result.message || result.error);
      }
    });

    document.getElementById("cloudDisconnectBtn").addEventListener("click", () => {
      if (!confirm("断开后不再自动备份到云端，本机进度不受影响。确定断开？")) return;
      StudyStore.disconnect();
      renderBackupPanel();
      showToast("已断开云端备份");
    });

    document.getElementById("conflictUseRemoteBtn").addEventListener("click", async () => {
      if (!pendingConflict) return;
      try {
        await pendingConflict.useRemote();
        hideConflictModal();
        showToast("已改用云端进度，本机原进度已存入历史快照");
      } catch (err) {
        alert(err.message);
      }
    });

    document.getElementById("conflictKeepLocalBtn").addEventListener("click", async () => {
      if (!pendingConflict) return;
      try {
        await pendingConflict.keepLocal();
        hideConflictModal();
        showToast("已保留本机进度并上传云端");
      } catch (err) {
        alert(err.message);
      }
    });

    document.getElementById("conflictLaterBtn").addEventListener("click", () => {
      if (pendingConflict) pendingConflict.later();
      hideConflictModal();
    });
  }

  initEvents();
  updateTimerDisplay();
  renderAll();
  maybeShowWakeupModal();

  if (boot.corrupt) {
    alert("本地进度数据读取异常：读不出来的原始数据已单独留底，没有丢弃。请先到「计划设置与备份」导出备份，并检查历史快照。");
  }

  const openDiag = diagnoseProgress();
  if ("Notification" in window && Notification.permission === "granted" && openDiag.level !== "ok") {
    new Notification("每日工作台 · 进度提醒", {
      body: `距上次学习 ${openDiag.daysSinceLastStudy} 天，当前落后 ${openDiag.lagLessons} 课时，点击回到工作台。`
    });
  }
})();
