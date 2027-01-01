/**
 * Sổ Mục Tiêu 2027+ — Core Application & Cloud Sync Engine
 * Editorial Minimalist UI + 100+ Years + Daily Rollover + Supabase 2-Way Cloud Sync + PWA
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'goalos_state_v1';
  const CLOUD_CFG_KEY = 'goalos_cloud_cfg_v1';
  const UI_PREF_KEY = 'goalos_ui_pref_v2'; // v2 defaults to warm alabaster light theme

  const MIN_YEAR_DEFAULT = 2025;
  const MAX_YEAR_DEFAULT = 2135;

  // ---------- CRISP STROKE SVG ICONS (Zero Emoji Clutter) ----------
  const ICON = {
    check: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
    tasks: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/></svg>',
    study: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    target: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>'
  };

  // ---------- DATE & CURRENCY UTILITIES ----------
  function getRealTodayStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseYMD(ymd) {
    const parts = String(ymd || '').split('-').map(Number);
    if (parts.length !== 3 || !parts[0]) return { y: 2027, m: 1, d: 1 };
    return { y: parts[0], m: parts[1], d: parts[2] };
  }

  function makeYMD(y, m, d) {
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function daysInMonth(y, m) {
    return new Date(y, m, 0).getDate();
  }

  function toUtcMs(ymd) {
    const { y, m, d } = parseYMD(ymd);
    return Date.UTC(y, m - 1, d);
  }

  function diffDays(ymdA, ymdB) {
    return Math.round((toUtcMs(ymdB) - toUtcMs(ymdA)) / 86400000);
  }

  function addDays(ymd, delta) {
    const dt = new Date(toUtcMs(ymd) + delta * 86400000);
    return makeYMD(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  function fmtDate(ymd) {
    if (!ymd) return '--';
    const { y, m, d } = parseYMD(ymd);
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }

  function fmtDateShort(ymd) {
    if (!ymd) return '--';
    const { m, d } = parseYMD(ymd);
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
  }

  function fmtDateHuman(ymd) {
    const { y, m, d } = parseYMD(ymd);
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const names = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    return `${names[wd]}, ${String(d).padStart(2, '0')} Tháng ${String(m).padStart(2, '0')}, ${y}`;
  }

  function fmtVND(amount) {
    const n = Math.round(Number(amount || 0));
    return n.toLocaleString('vi-VN') + ' ₫';
  }

  function fmtCompactVND(amount) {
    const n = Math.round(Number(amount || 0));
    if (n === 0) return '0 ₫';
    const abs = Math.abs(n);
    if (abs >= 1e9) return (n / 1e9).toFixed(2).replace(/\.00$/, '') + ' tỷ';
    if (abs >= 1e6) return (n / 1e6).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1') + ' tr';
    if (abs >= 1e3) return Math.round(n / 1e3).toLocaleString('vi-VN') + 'k';
    return n.toLocaleString('vi-VN') + ' ₫';
  }

  const MAX_SAFE_MONEY = 999999999999999; // 15 digits max — well inside Number.MAX_SAFE_INTEGER

  function parseMoneyInput(raw) {
    const digits = String(raw || '').replace(/[^\d]/g, '').slice(0, 15);
    const val = digits ? Number(digits) : 0;
    return Math.min(MAX_SAFE_MONEY, Math.max(0, val));
  }

  function formatMoneyInputLive(inputEl) {
    const val = parseMoneyInput(inputEl.value);
    inputEl.value = val > 0 ? val.toLocaleString('vi-VN') : '';
  }

  function requireTitle(raw) {
    const clean = String(raw || '').trim();
    if (!clean) {
      showToast('Vui lòng nhập tiêu đề hợp lệ (không để trống)', 'warn');
      return null;
    }
    return clean;
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- DEFAULT DATA MODEL ----------
  function createEmptyYearData() {
    const months = {};
    for (let m = 1; m <= 12; m++) {
      months[String(m)] = { target: 0, targetUpdatedAt: 0, days: {}, dayUpdatedAt: {} };
    }
    return {
      fund: { carryAcrossMonths: true, months },
      dailyTasks: [],
      studies: [],
      books: [],
      otherGoals: []
    };
  }

  function createInitialState() {
    return {
      version: 2,
      updatedAt: 0,
      deviceId: uid(),
      deletedIds: {},
      years: { '2027': createEmptyYearData() }
    };
  }

  // ---------- RUNTIME STATE (Live Midnight-Aware Clock: BUG-06) ----------
  let lastKnownToday = getRealTodayStr();
  function getTodayStr() {
    return getRealTodayStr();
  }
  function getDefaultYear() {
    const ry = parseYMD(getTodayStr()).y;
    return ry >= 2027 ? ry : 2027;
  }

  let appState = createInitialState();
  let uiPrefs = {
    theme: 'light',
    backdrop: true,
    selectedYear: getDefaultYear(),
    activeTab: 'dashboard',
    workSubTab: 'tasks',
    studyFilter: 'active',
    bookFilter: 'active',
    otherFilter: 'all',
    fundMonth: getDefaultYear() === parseYMD(getTodayStr()).y ? parseYMD(getTodayStr()).m : 1
  };

  let activeDate = getDefaultYear() === parseYMD(getTodayStr()).y ? getTodayStr() : `${getDefaultYear()}-01-01`;

  let cloudConfig = {
    enabled: false,
    provider: 'supabase',
    firebaseUrl: '',
    firebaseSecret: '',
    supabaseUrl: '',
    supabaseAnonKey: '',
    syncId: '',
    mobileWebUrl: 'https://vuquang2k50612-pixel.github.io/muc-tieu-2027/'
  };

  let serverInfo = {
    available: false,
    localUrl: window.location.origin,
    lanUrl: window.location.origin,
    lanIps: []
  };

  let syncRuntime = {
    status: 'local',
    lastSyncAt: 0,
    lastError: '',
    pendingCloudPush: false
  };

  let deferredInstallPrompt = null;
  let cloudPushTimer = null;

  function ensureYear(year) {
    const key = String(year);
    if (!appState.years) appState.years = {};
    if (!appState.deletedIds) appState.deletedIds = {};
    if (!appState.years[key]) {
      appState.years[key] = createEmptyYearData();
    } else {
      const yd = appState.years[key];
      if (!yd.fund) yd.fund = { carryAcrossMonths: true, months: {} };
      if (!yd.fund.months) yd.fund.months = {};
      for (let m = 1; m <= 12; m++) {
        const mk = String(m);
        if (!yd.fund.months[mk]) yd.fund.months[mk] = { target: 0, targetUpdatedAt: 0, days: {}, dayUpdatedAt: {} };
        if (!yd.fund.months[mk].days) yd.fund.months[mk].days = {};
        if (!yd.fund.months[mk].dayUpdatedAt) yd.fund.months[mk].dayUpdatedAt = {};
      }
      if (!Array.isArray(yd.dailyTasks)) yd.dailyTasks = [];
      if (!Array.isArray(yd.studies)) yd.studies = [];
      if (!Array.isArray(yd.books)) yd.books = [];
      if (!Array.isArray(yd.otherGoals)) yd.otherGoals = [];
    }
    return appState.years[key];
  }

  // ---------- CROSS-YEAR STUDY & BOOK HELPERS (BUG-08) ----------
  function getStudiesForYearView(year) {
    const curYd = ensureYear(year);
    const list = curYd.studies.map((s) => ({ ...s, _ownerYear: year }));
    const prevKey = String(year - 1);
    if (appState.years && appState.years[prevKey] && Array.isArray(appState.years[prevKey].studies)) {
      appState.years[prevKey].studies.forEach((s) => {
        if (!s.completed) list.push({ ...s, _ownerYear: year - 1 });
      });
    }
    return list;
  }

  function getBooksForYearView(year) {
    const curYd = ensureYear(year);
    const list = curYd.books.map((b) => ({ ...b, _ownerYear: year }));
    const prevKey = String(year - 1);
    if (appState.years && appState.years[prevKey] && Array.isArray(appState.years[prevKey].books)) {
      appState.years[prevKey].books.forEach((b) => {
        if (!b.completed) list.push({ ...b, _ownerYear: year - 1 });
      });
    }
    return list;
  }

  function findItemAcrossYears(collectionKey, id, hintYear) {
    const candidates = [Number(hintYear || uiPrefs.selectedYear), Number(uiPrefs.selectedYear) - 1];
    for (const cy of candidates) {
      const yd = appState.years?.[String(cy)];
      if (!yd || !Array.isArray(yd[collectionKey])) continue;
      const item = yd[collectionKey].find((x) => x.id === id);
      if (item) return { item, ownerYear: cy, yd };
    }
    for (const [yk, yd] of Object.entries(appState.years || {})) {
      if (!yd || !Array.isArray(yd[collectionKey])) continue;
      const item = yd[collectionKey].find((x) => x.id === id);
      if (item) return { item, ownerYear: Number(yk), yd };
    }
    return null;
  }

  // ---------- CORE ROLLOVER CALCULATIONS (BUG-01 & BUG-04 FIXED) ----------
  function computeFundMonthMetrics(year, month, refDay, activeDateStr = activeDate) {
    const yd = ensureYear(year);
    const totalDays = daysInMonth(year, month);
    const mData = yd.fund.months[String(month)];
    const monthTarget = Number(mData.target || 0);
    const baseDaily = monthTarget > 0 ? Math.round(monthTarget / totalDays) : 0;

    const ap = parseYMD(activeDateStr);
    const isFutureMonth = year > ap.y || (year === ap.y && month > ap.m);
    const isPastMonth = year < ap.y || (year === ap.y && month < ap.m);

    // Only carry over balance from ALREADY COMPLETED prior months relative to activeDateStr!
    // Never count unelapsed future months as "debt" (fixes BUG-01 & BUG-04)
    // Also supports surplus credit from over-saving in prior completed months!
    let priorMonthsNet = 0; // negative = shortfall debt, positive = surplus credit
    if (yd.fund.carryAcrossMonths && month > 1) {
      const completedUpperMonth = year < ap.y ? month - 1 : (year === ap.y ? Math.min(month - 1, ap.m - 1) : 0);
      for (let pm = 1; pm <= completedUpperMonth; pm++) {
        const pmData = yd.fund.months[String(pm)];
        const pmTarget = Number(pmData.target || 0);
        let pmSaved = 0;
        for (const v of Object.values(pmData.days || {})) pmSaved += Number(v || 0);
        priorMonthsNet += (pmSaved - pmTarget);
      }
    }
    const priorMonthsShortfall = priorMonthsNet < 0 ? -priorMonthsNet : 0;
    const priorMonthsSurplus = priorMonthsNet > 0 ? priorMonthsNet : 0;

    let totalSavedInMonth = 0;
    for (let d = 1; d <= totalDays; d++) {
      totalSavedInMonth += Number(mData.days[String(d)] || 0);
    }

    const clampedDay = Math.max(1, Math.min(totalDays, refDay));
    let savedBeforeRef = 0;
    for (let d = 1; d < clampedDay; d++) {
      savedBeforeRef += Number(mData.days[String(d)] || 0);
    }
    const savedOnRef = Number(mData.days[String(clampedDay)] || 0);

    const cumTargetPrev = clampedDay > 1 ? Math.round((monthTarget * (clampedDay - 1)) / totalDays) : 0;
    const cumTargetRef = Math.round((monthTarget * clampedDay) / totalDays);

    // Net offset from prior completed months (debt increases target, surplus reduces target)
    const netPriorAdj = priorMonthsShortfall - priorMonthsSurplus;
    const rolledOverFromPast = isFutureMonth ? 0 : Math.max(0, (netPriorAdj + cumTargetPrev) - savedBeforeRef);
    const totalDueForDay = isFutureMonth ? baseDaily : Math.max(0, (netPriorAdj + cumTargetRef) - savedBeforeRef);
    const remainingDueToday = isFutureMonth ? 0 : Math.max(0, totalDueForDay - savedOnRef);

    const dayCells = [];
    let runningSaved = 0;
    for (let d = 1; d <= totalDays; d++) {
      const saved = Number(mData.days[String(d)] || 0);
      const cumTargetD = Math.round((monthTarget * d) / totalDays);
      const dueEnteringD = Math.max(0, (netPriorAdj + cumTargetD) - runningSaved);
      runningSaved += saved;
      const shortfallAfterD = Math.max(0, (netPriorAdj + cumTargetD) - runningSaved);
      dayCells.push({
        day: d,
        dateStr: makeYMD(year, month, d),
        saved,
        dueEnteringD,
        shortfallAfterD
      });
    }

    return {
      year, month, totalDays, monthTarget, baseDaily,
      isFutureMonth, isPastMonth, priorMonthsShortfall, priorMonthsSurplus,
      totalSavedInMonth, monthRemaining: Math.max(0, monthTarget - totalSavedInMonth),
      clampedDay, savedOnRef, rolledOverFromPast, totalDueForDay, remainingDueToday, dayCells
    };
  }

  function computeAnnualFundSummary(year) {
    const yd = ensureYear(year);
    let annualTarget = 0;
    let annualSaved = 0;
    for (let m = 1; m <= 12; m++) {
      const md = yd.fund.months[String(m)];
      annualTarget += Number(md.target || 0);
      for (const v of Object.values(md.days || {})) annualSaved += Number(v || 0);
    }
    const pct = annualTarget > 0 ? Math.min(100, Math.round((annualSaved / annualTarget) * 100)) : 0;
    return { annualTarget, annualSaved, pct };
  }

  function evaluateRangeItemStatus(item, refDate) {
    if (item.completed) {
      const finishDate = item.completedAt || refDate;
      const lateDays = diffDays(item.deadlineDate, finishDate);
      return {
        state: 'completed',
        isActiveToday: false,
        isRollover: false,
        rolloverDays: lateDays > 0 ? lateDays : 0,
        badgeClass: 'badge-done',
        badgeText: lateDays > 0
          ? `Hoàn thành ${fmtDateShort(finishDate)} (+${lateDays} ngày)`
          : `Hoàn thành đúng hạn (${fmtDateShort(finishDate)})`
      };
    }

    if (refDate > item.deadlineDate) {
      const over = diffDays(item.deadlineDate, refDate);
      return {
        state: 'rollover',
        isActiveToday: true,
        isRollover: true,
        rolloverDays: over,
        badgeClass: 'badge-rollover',
        badgeText: `Cộng dồn +${over} ngày · Hạn gốc ${fmtDateShort(item.deadlineDate)}`
      };
    }

    if (refDate >= item.startDate && refDate <= item.deadlineDate) {
      const left = diffDays(refDate, item.deadlineDate);
      return {
        state: 'in_window',
        isActiveToday: true,
        isRollover: false,
        rolloverDays: 0,
        badgeClass: left === 0 ? 'badge-warn' : 'badge-active',
        badgeText: left === 0 ? 'Hạn cuối hôm nay' : `Còn ${left} ngày`
      };
    }

    const untilStart = diffDays(refDate, item.startDate);
    return {
      state: 'upcoming',
      isActiveToday: false,
      isRollover: false,
      rolloverDays: 0,
      badgeClass: 'badge-active',
      badgeText: `Bắt đầu sau ${untilStart} ngày`
    };
  }

  function getTasksForDate(year, dateStr) {
    const yd = ensureYear(year);
    return yd.dailyTasks
      .filter((t) => {
        if (t.date === dateStr) return true;
        if (t.autoRollover !== false && !t.completed && t.date < dateStr) return true;
        return false;
      })
      .map((t) => ({
        ...t,
        rolledDays: !t.completed && t.date < dateStr ? diffDays(t.date, dateStr) : 0
      }))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (a.rolledDays !== b.rolledDays) return b.rolledDays - a.rolledDays;
        return String(a.timeSlot || '99:99').localeCompare(String(b.timeSlot || '99:99'));
      });
  }

  // ---------- PERSISTENCE & CLOUD SYNC ----------
  function saveUiPrefs() {
    try { localStorage.setItem(UI_PREF_KEY, JSON.stringify(uiPrefs)); } catch (_) {}
  }

  function loadUiPrefs() {
    try {
      const raw = localStorage.getItem(UI_PREF_KEY);
      if (raw) uiPrefs = { ...uiPrefs, ...JSON.parse(raw) };
    } catch (_) {}
  }

  function saveCloudConfig() {
    try { localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cloudConfig)); } catch (_) {}
  }

  function loadCloudConfig() {
    try {
      const raw = localStorage.getItem(CLOUD_CFG_KEY);
      if (raw) cloudConfig = { ...cloudConfig, ...JSON.parse(raw) };
    } catch (_) {}
  }

  function saveLocalState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); }
    catch (err) { showToast('Cảnh báo bộ nhớ trình duyệt: ' + err.message, 'warn'); }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.years) appState = parsed;
      }
    } catch (_) {}
  }

  async function pushToLocalServer() {
    if (!serverInfo.available) return;
    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appState)
      });
    } catch (_) {}
  }

  function sanitizeSyncKey(id) {
    return String(id || 'muc-tieu-2027').trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'muc-tieu-2027';
  }

  async function cloudPull() {
    if (!cloudConfig.enabled) return null;
    const key = sanitizeSyncKey(cloudConfig.syncId);

    if (cloudConfig.provider === 'firebase') {
      const base = String(cloudConfig.firebaseUrl || '').trim().replace(/\/+$/, '');
      if (!base) throw new Error('Chưa nhập Firebase Database URL');
      const authQuery = cloudConfig.firebaseSecret ? `?auth=${encodeURIComponent(cloudConfig.firebaseSecret.trim())}` : '';
      const res = await fetch(`${base}/goalos/${key}.json${authQuery}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
      return await res.json();
    }

    if (cloudConfig.provider === 'supabase') {
      const base = String(cloudConfig.supabaseUrl || '').trim().replace(/\/+$/, '');
      const anon = String(cloudConfig.supabaseAnonKey || '').trim();
      if (!base || !anon) throw new Error('Chưa nhập đủ Supabase URL & Publishable Key');
      const headers = { apikey: anon, 'x-sync-key': key };
      if (anon.startsWith('eyJ')) headers.Authorization = `Bearer ${anon}`;
      const res = await fetch(
        `${base}/rest/v1/goalos_sync?id=eq.${encodeURIComponent(key)}&select=payload,updated_at`,
        { headers, cache: 'no-store' }
      );
      if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
      const rows = await res.json();
      return rows && rows[0] ? rows[0].payload : null;
    }
    return null;
  }

  async function cloudPush() {
    if (!cloudConfig.enabled) return;
    const key = sanitizeSyncKey(cloudConfig.syncId);
    syncRuntime.status = 'syncing';
    updateSyncIndicators();

    try {
      if (cloudConfig.provider === 'firebase') {
        const base = String(cloudConfig.firebaseUrl || '').trim().replace(/\/+$/, '');
        if (!base) throw new Error('Thiếu Firebase Database URL');
        const authQuery = cloudConfig.firebaseSecret ? `?auth=${encodeURIComponent(cloudConfig.firebaseSecret.trim())}` : '';
        const res = await fetch(`${base}/goalos/${key}.json${authQuery}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(appState)
        });
        if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
      } else if (cloudConfig.provider === 'supabase') {
        const base = String(cloudConfig.supabaseUrl || '').trim().replace(/\/+$/, '');
        const anon = String(cloudConfig.supabaseAnonKey || '').trim();
        if (!base || !anon) throw new Error('Thiếu Supabase URL hoặc Publishable Key');
        const headers = {
          apikey: anon,
          'x-sync-key': key,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates'
        };
        if (anon.startsWith('eyJ')) headers.Authorization = `Bearer ${anon}`;
        const res = await fetch(`${base}/rest/v1/goalos_sync`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ id: key, payload: appState, updated_at: appState.updatedAt })
        });
        if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
      }

      syncRuntime.status = 'synced';
      syncRuntime.lastSyncAt = Date.now();
      syncRuntime.lastError = '';
      syncRuntime.pendingCloudPush = false;
    } catch (err) {
      syncRuntime.status = navigator.onLine ? 'error' : 'pending';
      syncRuntime.lastError = err.message;
      syncRuntime.pendingCloudPush = true;
    }
    updateSyncIndicators();
  }

  // ---------- SMART 3-WAY STATE MERGE FOR MULTI-DEVICE SYNC (BUG-02 FIXED) ----------
  function mergeItemArrays(arrA, arrB, deletedIds, fallbackTsA, fallbackTsB) {
    const map = new Map();
    const ingest = (arr, fallbackTs) => {
      for (const item of arr || []) {
        if (!item || !item.id) continue;
        const ts = Number(item.updatedAt || fallbackTs || 0);
        const delTs = Number(deletedIds[item.id] || 0);
        if (delTs && delTs >= ts) continue;
        const prev = map.get(item.id);
        if (!prev || ts >= Number(prev.updatedAt || 0)) {
          map.set(item.id, { ...item, updatedAt: ts });
        }
      }
    };
    ingest(arrA, fallbackTsA);
    ingest(arrB, fallbackTsB);
    return Array.from(map.values());
  }

  function mergeAppStates(localState, remoteState) {
    if (!remoteState || !remoteState.years) return localState;
    if (!localState || !localState.years) return remoteState;

    const tsL = Number(localState.updatedAt || 0);
    const tsR = Number(remoteState.updatedAt || 0);

    // Merge deletion tombstones (keep tombstones within 90 days)
    const cutoff = Date.now() - 90 * 86400000;
    const deletedIds = {};
    for (const src of [localState.deletedIds || {}, remoteState.deletedIds || {}]) {
      for (const [id, ts] of Object.entries(src)) {
        const n = Number(ts || 0);
        if (n >= cutoff && n > Number(deletedIds[id] || 0)) deletedIds[id] = n;
      }
    }

    const allYearKeys = new Set([
      ...Object.keys(localState.years || {}),
      ...Object.keys(remoteState.years || {})
    ]);
    const mergedYears = {};

    for (const yk of allYearKeys) {
      const ly = localState.years?.[yk] || createEmptyYearData();
      const ry = remoteState.years?.[yk] || createEmptyYearData();

      const mergedMonths = {};
      for (let m = 1; m <= 12; m++) {
        const mk = String(m);
        const lm = ly.fund?.months?.[mk] || { target: 0, targetUpdatedAt: 0, days: {}, dayUpdatedAt: {} };
        const rm = ry.fund?.months?.[mk] || { target: 0, targetUpdatedAt: 0, days: {}, dayUpdatedAt: {} };

        const ltTs = Number(lm.targetUpdatedAt || (lm.target ? tsL : 0));
        const rtTs = Number(rm.targetUpdatedAt || (rm.target ? tsR : 0));
        const useRTarget = rtTs > ltTs;

        const mergedDays = {};
        const mergedDayTs = {};
        const dayKeys = new Set([
          ...Object.keys(lm.days || {}),
          ...Object.keys(rm.days || {}),
          ...Object.keys(lm.dayUpdatedAt || {}),
          ...Object.keys(rm.dayUpdatedAt || {})
        ]);
        for (const dk of dayKeys) {
          const ldTs = Number(lm.dayUpdatedAt?.[dk] || (lm.days?.[dk] !== undefined ? tsL : 0));
          const rdTs = Number(rm.dayUpdatedAt?.[dk] || (rm.days?.[dk] !== undefined ? tsR : 0));
          const pickRemote = rdTs > ldTs;
          const val = pickRemote ? rm.days?.[dk] : lm.days?.[dk];
          if (val !== undefined && Number(val) > 0) mergedDays[dk] = Number(val);
          const winTs = Math.max(ldTs, rdTs);
          if (winTs > 0) mergedDayTs[dk] = winTs;
        }

        mergedMonths[mk] = {
          target: useRTarget ? Number(rm.target || 0) : Number(lm.target || 0),
          targetUpdatedAt: Math.max(ltTs, rtTs),
          days: mergedDays,
          dayUpdatedAt: mergedDayTs
        };
      }

      mergedYears[yk] = {
        fund: {
          carryAcrossMonths: tsR > tsL ? (ry.fund?.carryAcrossMonths ?? true) : (ly.fund?.carryAcrossMonths ?? true),
          months: mergedMonths
        },
        dailyTasks: mergeItemArrays(ly.dailyTasks, ry.dailyTasks, deletedIds, tsL, tsR),
        studies: mergeItemArrays(ly.studies, ry.studies, deletedIds, tsL, tsR),
        books: mergeItemArrays(ly.books, ry.books, deletedIds, tsL, tsR),
        otherGoals: mergeItemArrays(ly.otherGoals, ry.otherGoals, deletedIds, tsL, tsR)
      };
    }

    return {
      version: 2,
      updatedAt: Math.max(tsL, tsR, Date.now()),
      deviceId: localState.deviceId || uid(),
      deletedIds,
      years: mergedYears
    };
  }

  async function syncFromCloudIfNewer(silent = true) {
    if (!cloudConfig.enabled || !navigator.onLine) return false;
    try {
      const remote = await cloudPull();
      if (syncRuntime.pendingCloudPush) {
        // Pull first & 3-way merge so offline edits NEVER clobber edits from the other device!
        if (remote && remote.years) {
          appState = mergeAppStates(appState, remote);
          ensureYear(uiPrefs.selectedYear);
          saveLocalState();
          await pushToLocalServer();
        }
        await cloudPush();
        renderAll();
        if (!silent) showToast('Đã gộp và đồng bộ an toàn giữa 2 thiết bị');
        return true;
      }

      if (remote && remote.years && Number(remote.updatedAt || 0) > Number(appState.updatedAt || 0)) {
        appState = mergeAppStates(appState, remote);
        ensureYear(uiPrefs.selectedYear);
        saveLocalState();
        await pushToLocalServer();
        syncRuntime.status = 'synced';
        syncRuntime.lastSyncAt = Date.now();
        updateSyncIndicators();
        renderAll();
        if (!silent) showToast('Đã cập nhật dữ liệu mới nhất từ Cloud');
        return true;
      } else if ((!remote || Number(appState.updatedAt || 0) > Number(remote.updatedAt || 0)) && Number(appState.updatedAt || 0) > 0) {
        await cloudPush();
      } else {
        syncRuntime.status = 'synced';
        syncRuntime.lastSyncAt = Date.now();
        syncRuntime.lastError = '';
        updateSyncIndicators();
        if (!silent) showToast('Dữ liệu đã đồng bộ mới nhất');
      }
    } catch (err) {
      syncRuntime.status = 'error';
      syncRuntime.lastError = err.message;
      updateSyncIndicators();
      if (!silent) showToast('Lỗi đồng bộ Cloud: ' + err.message, 'error');
    }
    return false;
  }

  function commitChange(toastMsg) {
    appState.updatedAt = Date.now();
    saveLocalState();
    pushToLocalServer();

    if (cloudConfig.enabled) {
      syncRuntime.pendingCloudPush = true;
      syncRuntime.status = 'pending';
      updateSyncIndicators();
      clearTimeout(cloudPushTimer);
      cloudPushTimer = setTimeout(() => cloudPush(), 450);
    }

    if (toastMsg) showToast(toastMsg);
    renderAll();
  }

  function updateSyncIndicators() {
    const dot1 = document.getElementById('syncDotSidebar');
    const dot2 = document.getElementById('syncDotTop');
    const txtSide = document.getElementById('syncTextSidebar');
    const txtTop = document.getElementById('syncLabelTop');
    if (!dot1 || !dot2) return;

    let cls = 'sync-dot';
    let labelTop = 'Chế độ cục bộ';
    let labelSide = 'Liên kết Điện thoại';

    if (cloudConfig.enabled) {
      if (syncRuntime.status === 'synced') {
        cls = 'sync-dot';
        labelTop = 'Đã đồng bộ Cloud';
        labelSide = 'Cloud đang hoạt động';
      } else if (syncRuntime.status === 'syncing' || syncRuntime.status === 'pending') {
        cls = 'sync-dot pending';
        labelTop = 'Đang đồng bộ...';
        labelSide = 'Đang đồng bộ...';
      } else if (syncRuntime.status === 'error') {
        cls = 'sync-dot error';
        labelTop = 'Lỗi đồng bộ';
        labelSide = 'Kiểm tra kết nối Cloud';
      }
    } else if (serverInfo.available) {
      cls = 'sync-dot';
      labelTop = 'Local PC';
    }

    dot1.className = cls;
    dot2.className = cls;
    txtTop.textContent = labelTop;
    txtSide.textContent = labelSide;
  }

  // ---------- QR PAIRING & PLATFORM DETECTION ----------
  function isStandaloneApp() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function detectMobilePlatform() {
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const isInAppWebView = /Zalo|FBAN|FBAV|Instagram|Line\/|TikTok|BytedanceWebview|MicroMessenger|; wv\)/i.test(ua);
    const isCriOS = /CriOS/i.test(ua);
    return { isIOS, isAndroid, isMobile: isIOS || isAndroid, isInAppWebView, isCriOS };
  }

  function checkUrlPairingHash() {
    const hash = window.location.hash || '';
    const params = new URLSearchParams(window.location.search || '');
    const b64 = hash.startsWith('#pair=') ? hash.slice(6) : (params.get('pair') || '');
    if (!b64) return false;
    try {
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const raw = JSON.parse(jsonStr);
      // Support BOTH compact QR keys (BUG-05) and legacy full keys
      const cfg = raw.p ? {
        provider: raw.p === 'f' ? 'firebase' : 'supabase',
        supabaseUrl: raw.s || '',
        supabaseAnonKey: raw.k || '',
        syncId: raw.i || '',
        mobileWebUrl: raw.w || '',
        firebaseUrl: raw.f || '',
        firebaseSecret: raw.fs || ''
      } : raw;
      if (cfg && (cfg.firebaseUrl || cfg.supabaseUrl)) {
        cloudConfig = { ...cloudConfig, ...cfg, enabled: true };
        saveCloudConfig();
        history.replaceState(null, '', window.location.pathname);
        showToast('Đã liên kết Cloud thành công, đang tải dữ liệu');
        return true;
      }
    } catch (err) {
      showToast('Mã liên kết QR không hợp lệ', 'error');
    }
    return false;
  }

  function buildPairingPayloadB64() {
    // Compact keys cut QR payload size nearly in half (fixes BUG-05!)
    const compact = {
      p: cloudConfig.provider === 'firebase' ? 'f' : 's',
      i: cloudConfig.syncId
    };
    if (cloudConfig.provider === 'firebase') {
      if (cloudConfig.firebaseUrl) compact.f = cloudConfig.firebaseUrl;
      if (cloudConfig.firebaseSecret) compact.fs = cloudConfig.firebaseSecret;
    } else {
      if (cloudConfig.supabaseUrl) compact.s = cloudConfig.supabaseUrl;
      if (cloudConfig.supabaseAnonKey) compact.k = cloudConfig.supabaseAnonKey;
    }
    if (cloudConfig.mobileWebUrl) compact.w = cloudConfig.mobileWebUrl;
    return btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
  }

  function buildPairingUrl(useQueryParam = false) {
    const baseUrl = (cloudConfig.mobileWebUrl || '').trim() || serverInfo.lanUrl || window.location.origin + window.location.pathname;
    const cleanBase = baseUrl.replace(/[?#].*$/, '');
    if (!cloudConfig.enabled) return cleanBase;
    const b64 = buildPairingPayloadB64();
    return useQueryParam ? `${cleanBase}?pair=${encodeURIComponent(b64)}` : `${cleanBase}#pair=${b64}`;
  }

  // ---------- TOAST (WITH UNDO SUPPORT: BUG-12) & MODAL ----------
  function showToast(msg, type = 'info', undoHandler = null) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const span = document.createElement('span');
    span.textContent = msg;
    el.appendChild(span);

    if (typeof undoHandler === 'function') {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo-btn';
      undoBtn.textContent = 'Hoàn tác';
      undoBtn.addEventListener('click', () => {
        undoHandler();
        el.remove();
      });
      el.appendChild(undoBtn);
    }

    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.22s';
      setTimeout(() => el.remove(), 230);
    }, undoHandler ? 5200 : 2900);
  }

  function openModal(html) {
    const backdrop = document.getElementById('modalBackdrop');
    document.getElementById('modalCard').innerHTML = html;
    backdrop.classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.add('hidden');
  }

  // ---------- YEAR & THEME ----------
  function populateYearSelectors() {
    const selDesktop = document.getElementById('selectYear');
    const selMobile = document.getElementById('selectYearMobile');

    const yearsSet = new Set();
    for (let y = MIN_YEAR_DEFAULT; y <= MAX_YEAR_DEFAULT; y++) yearsSet.add(y);
    for (const k of Object.keys(appState.years || {})) {
      const n = Number(k);
      if (n >= 2000 && n <= 2300) yearsSet.add(n);
    }
    yearsSet.add(Number(uiPrefs.selectedYear));

    const sorted = Array.from(yearsSet).sort((a, b) => a - b);
    const optionsHtml = sorted
      .map((y) => `<option value="${y}" ${y === Number(uiPrefs.selectedYear) ? 'selected' : ''}>Năm ${y}</option>`)
      .join('');

    selDesktop.innerHTML = optionsHtml;
    selMobile.innerHTML = optionsHtml;
    document.getElementById('brandYearBadge').textContent = uiPrefs.selectedYear;
  }

  function setSelectedYear(newYear) {
    const y = Math.max(2000, Math.min(2300, Number(newYear) || 2027));
    uiPrefs.selectedYear = y;
    ensureYear(y);

    const realNow = getTodayStr();
    const realParts = parseYMD(realNow);
    if (y === realParts.y) {
      activeDate = realNow;
      uiPrefs.fundMonth = realParts.m;
    } else {
      const curParts = parseYMD(activeDate);
      const maxD = daysInMonth(y, curParts.m);
      activeDate = makeYMD(y, curParts.m, Math.min(curParts.d, maxD));
      uiPrefs.fundMonth = curParts.m;
    }

    saveUiPrefs();
    populateYearSelectors();
    renderAll();
  }

  function setActiveDate(newDateStr) {
    if (!newDateStr) return;
    const { y, m } = parseYMD(newDateStr);
    activeDate = newDateStr;
    if (y !== Number(uiPrefs.selectedYear)) {
      uiPrefs.selectedYear = y;
      ensureYear(y);
      populateYearSelectors();
    }
    uiPrefs.fundMonth = m;
    saveUiPrefs();
    renderAll();
  }

  function applyTheme(theme) {
    uiPrefs.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    document.body.classList.toggle('has-backdrop', uiPrefs.backdrop !== false);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#111110' : '#F7F6F2');
    saveUiPrefs();
  }

  function renderRingSvg(pct, colorVar) {
    const safePct = Math.max(0, Math.min(100, Math.round(pct || 0)));
    const r = 22;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - safePct / 100);
    return `
      <div class="ring-wrap">
        <svg width="54" height="54" viewBox="0 0 54 54">
          <circle cx="27" cy="27" r="${r}" fill="none" stroke="var(--bg-hover)" stroke-width="4.5"/>
          <circle cx="27" cy="27" r="${r}" fill="none" stroke="${colorVar}" stroke-width="4.5" stroke-linecap="round"
            stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"/>
        </svg>
        <span class="ring-pct">${safePct}%</span>
      </div>
    `;
  }

  // ---------- NAVIGATION & BADGES ----------
  const TAB_META = {
    dashboard: { title: 'Hôm nay', sub: 'Tập trung vào khoản tích lũy và đầu việc trong ngày' },
    fund: { title: 'Quỹ dự phòng', sub: 'Mục tiêu theo tháng chia đều mỗi ngày, thiếu tự động cộng dồn' },
    work: { title: 'Công việc & Học vấn', sub: 'Lịch trình hàng ngày và lộ trình học tập tự cộng dồn hạn' },
    books: { title: 'Đọc sách', sub: 'Lịch đọc từng cuốn sách theo khoảng ngày, quá hạn tự chuyển tiếp' },
    other: { title: 'Mục tiêu khác', sub: 'Kế hoạch trọng tâm trong năm kèm dự toán chi phí đầu tư' }
  };

  function switchTab(tab) {
    uiPrefs.activeTab = tab;
    saveUiPrefs();
    renderAll();
  }

  function updateHeaderAndBadges() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const { m, d } = parseYMD(activeDate);

    document.getElementById('inputActiveDate').value = activeDate;
    document.getElementById('inputActiveDateMobile').value = activeDate;
    document.getElementById('labelActiveDateHuman').textContent = fmtDateHuman(activeDate);

    const meta = TAB_META[uiPrefs.activeTab] || TAB_META.dashboard;
    document.getElementById('pageTitle').textContent = `${meta.title} · ${y}`;
    document.getElementById('pageSubtitle').textContent = meta.sub;

    document.querySelectorAll('.nav-item, .bnav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === uiPrefs.activeTab);
    });

    const fundMetrics = computeFundMonthMetrics(y, m, d, activeDate);
    const todayTasks = getTasksForDate(y, activeDate).filter((t) => !t.completed);
    const activeStudies = getStudiesForYearView(y).filter((s) => evaluateRangeItemStatus(s, activeDate).isActiveToday);
    const activeBooks = getBooksForYearView(y).filter((b) => evaluateRangeItemStatus(b, activeDate).isActiveToday);
    const openOther = yd.otherGoals.filter((g) => !g.completed);

    const totalToday = (fundMetrics.remainingDueToday > 0 ? 1 : 0) + todayTasks.length + activeStudies.length + activeBooks.length;

    document.getElementById('badgeDashboard').textContent = totalToday > 0 ? totalToday : '';
    document.getElementById('badgeFund').textContent = fundMetrics.remainingDueToday > 0 ? fmtCompactVND(fundMetrics.remainingDueToday) : '';
    document.getElementById('badgeWork').textContent = todayTasks.length + activeStudies.length > 0 ? todayTasks.length + activeStudies.length : '';
    document.getElementById('badgeBooks').textContent = activeBooks.length > 0 ? activeBooks.length : '';
    document.getElementById('badgeOther').textContent = openOther.length > 0 ? openOther.length : '';
  }

  // ---------- VIEW 1: DASHBOARD (EDITORIAL DAILY OVERVIEW) ----------
  function renderDashboardView() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const { m, d } = parseYMD(activeDate);

    const fundM = computeFundMonthMetrics(y, m, d, activeDate);
    const annualFund = computeAnnualFundSummary(y);
    const todayTasks = getTasksForDate(y, activeDate);
    const pendingTasks = todayTasks.filter((t) => !t.completed);

    const allStudiesView = getStudiesForYearView(y);
    const activeStudies = allStudiesView
      .map((s) => ({ item: s, st: evaluateRangeItemStatus(s, activeDate) }))
      .filter((x) => x.st.isActiveToday)
      .sort((a, b) => b.st.rolloverDays - a.st.rolloverDays);

    const allBooksView = getBooksForYearView(y);
    const activeBooks = allBooksView
      .map((b) => ({ item: b, st: evaluateRangeItemStatus(b, activeDate) }))
      .filter((x) => x.st.isActiveToday)
      .sort((a, b) => b.st.rolloverDays - a.st.rolloverDays);

    const openOther = yd.otherGoals.filter((g) => !g.completed);
    const totalInvestNeeded = yd.otherGoals.reduce((acc, g) => acc + Number(g.investmentCost || 0), 0);
    const totalInvestPrepared = yd.otherGoals.reduce((acc, g) => acc + Number(g.preparedAmount || 0), 0);

    const rolloverTotal = activeStudies.filter((x) => x.st.isRollover).length + activeBooks.filter((x) => x.st.isRollover).length;
    const plat = detectMobilePlatform();
    const showMobileInstallBanner = plat.isMobile && !isStandaloneApp();

    const taskPct = todayTasks.length > 0 ? Math.round(((todayTasks.length - pendingTasks.length) / todayTasks.length) * 100) : 0;
    const studyPct = yd.studies.length > 0 ? Math.round((yd.studies.filter((s) => s.completed).length / yd.studies.length) * 100) : 0;
    const bookPct = yd.books.length > 0 ? Math.round((yd.books.filter((b) => b.completed).length / yd.books.length) * 100) : 0;

    return `
      ${showMobileInstallBanner ? `
        <section class="install-banner">
          <div>
            <div style="font-weight:700;font-size:0.92rem">Cài thành ứng dụng trên màn hình chính</div>
            <div style="font-size:0.79rem;color:var(--ink-secondary);margin-top:2px">
              ${plat.isInAppWebView
                ? 'Bạn đang mở trong trình duyệt phụ (Zalo/QR). Chuyển sang Chrome hoặc Safari để cài đặt.'
                : 'Mở toàn màn hình không thanh địa chỉ và dùng được cả khi mất mạng.'}
            </div>
          </div>
          <button type="button" class="btn btn-accent btn-sm" data-action="create-shortcut">
            ${ICON.phone} Cài App ngay
          </button>
        </section>
      ` : ''}

      <section class="cover-hero" style="background-image:url('./assets/cover-dashboard.jpg')">
        <div>
          <div class="cover-eyebrow">${esc(fmtDateHuman(activeDate))}</div>
          <h1 class="cover-title">Kế hoạch năm ${y}</h1>
          <div class="cover-desc">Theo dõi quỹ tích lũy, lịch làm việc, học vấn và đọc sách — tự động cộng dồn mọi hạng mục còn dang dở.</div>
        </div>
        <div class="cover-actions">
          <button type="button" class="btn-glass" data-action="toggle-backdrop">
            ${uiPrefs.backdrop !== false ? 'Tắt nền mờ' : 'Bật nền mờ'}
          </button>
          <button type="button" class="btn-glass" data-action="open-sync">
            ${ICON.phone} Đồng bộ & QR
          </button>
          <button type="button" class="btn-glass" data-action="create-shortcut">
            ${ICON.monitor} Màn hình chính
          </button>
        </div>
      </section>

      <section class="pillar-grid">
        <button type="button" class="pillar-card" data-goto-tab="fund">
          ${renderRingSvg(annualFund.pct, 'var(--pine)')}
          <div style="min-width:0">
            <div class="metric-label">Quỹ dự phòng ${y}</div>
            <div class="num" style="font-weight:700;font-size:0.95rem">${fmtCompactVND(annualFund.annualSaved)}</div>
            <div class="metric-sub">${fundM.remainingDueToday > 0 ? `Hôm nay: ${fmtCompactVND(fundM.remainingDueToday)}` : 'Đã xong hôm nay'}</div>
          </div>
        </button>

        <button type="button" class="pillar-card" data-goto-tab="work" data-work-sub="tasks">
          ${renderRingSvg(taskPct, 'var(--accent)')}
          <div style="min-width:0">
            <div class="metric-label">Task hôm nay</div>
            <div class="num" style="font-weight:700;font-size:0.95rem">${todayTasks.length - pendingTasks.length}/${todayTasks.length} việc</div>
            <div class="metric-sub">${pendingTasks.length > 0 ? `Còn ${pendingTasks.length} việc` : 'Hoàn tất ngày'}</div>
          </div>
        </button>

        <button type="button" class="pillar-card" data-goto-tab="work" data-work-sub="study">
          ${renderRingSvg(studyPct, 'var(--ochre)')}
          <div style="min-width:0">
            <div class="metric-label">Học vấn ${y}</div>
            <div class="num" style="font-weight:700;font-size:0.95rem">${yd.studies.filter((s) => s.completed).length}/${yd.studies.length} mục</div>
            <div class="metric-sub">${activeStudies.filter((x) => x.st.isRollover).length > 0 ? `${activeStudies.filter((x) => x.st.isRollover).length} mục cộng dồn` : 'Đúng tiến độ'}</div>
          </div>
        </button>

        <button type="button" class="pillar-card" data-goto-tab="books">
          ${renderRingSvg(bookPct, 'var(--ink-primary)')}
          <div style="min-width:0">
            <div class="metric-label">Đọc sách ${y}</div>
            <div class="num" style="font-weight:700;font-size:0.95rem">${yd.books.filter((b) => b.completed).length}/${yd.books.length} quyển</div>
            <div class="metric-sub">${activeBooks.length > 0 ? `Đang đọc ${activeBooks.length} cuốn` : 'Chưa có sách mở'}</div>
          </div>
        </button>
      </section>

      <section class="grid-2">
        <!-- QUỸ DỰ PHÒNG HÔM NAY -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${ICON.wallet} Quỹ dự phòng Tháng ${m}/${y}</div>
              <div class="card-sub">
                ${fundM.monthTarget > 0
                  ? `Mục tiêu ${fmtVND(fundM.monthTarget)} · ~${fmtVND(fundM.baseDaily)}/ngày`
                  : 'Đặt số tiền tích lũy tháng để tự chia theo ngày'}
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-goto-tab="fund">Chi tiết ${ICON.arrowRight}</button>
          </div>

          ${fundM.monthTarget === 0 ? `
            <div class="empty-state">
              Chưa thiết lập mục tiêu quỹ cho Tháng ${m}/${y}.<br/>
              <button type="button" class="btn btn-primary btn-sm" style="margin-top:12px" data-goto-tab="fund">Thiết lập ngay</button>
            </div>
          ` : `
            <div class="fund-due-panel">
              <div>
                <div class="micro-label">Cần tích ngày ${fmtDateShort(activeDate)}</div>
                <div class="num" style="font-size:1.5rem;font-weight:700;margin-top:2px;color:${fundM.remainingDueToday > 0 ? 'var(--ochre)' : 'var(--pine)'}">
                  ${fundM.remainingDueToday > 0 ? fmtVND(fundM.remainingDueToday) : 'Đã hoàn thành hôm nay'}
                </div>
                <div class="num" style="font-size:0.77rem;color:var(--ink-secondary);margin-top:3px">
                  Đã tích hôm nay: <strong>${fmtVND(fundM.savedOnRef)}</strong>
                  ${fundM.rolledOverFromPast > 0 ? ` · Cộng dồn: <strong style="color:var(--clay)">+${fmtVND(fundM.rolledOverFromPast)}</strong>` : ''}
                </div>
              </div>
              <div style="display:flex;gap:7px;flex-wrap:wrap">
                ${fundM.remainingDueToday > 0 ? `
                  <button type="button" class="btn btn-pine btn-sm" data-action="fund-pay-full-today">
                    ${ICON.check} Tích đủ hôm nay
                  </button>
                ` : ''}
                <button type="button" class="btn btn-outline btn-sm" data-action="fund-edit-day" data-day="${d}" data-month="${m}">
                  Nhập số khác
                </button>
              </div>
            </div>
            <div style="margin-top:14px">
              <div class="num" style="display:flex;justify-content:space-between;font-size:0.77rem;margin-bottom:6px;color:var(--ink-secondary)">
                <span>Tiến độ Tháng ${m}: ${fmtVND(fundM.totalSavedInMonth)} / ${fmtVND(fundM.monthTarget)}</span>
                <strong>${Math.min(100, Math.round((fundM.totalSavedInMonth / fundM.monthTarget) * 100))}%</strong>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${Math.min(100, Math.round((fundM.totalSavedInMonth / fundM.monthTarget) * 100))}%"></div>
              </div>
            </div>
          `}
        </div>

        <!-- LỊCH TASK HÔM NAY -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${ICON.tasks} Lịch Task ngày ${fmtDateShort(activeDate)}</div>
              <div class="card-sub">Ghi nhanh đầu việc cần xử lý trong ngày</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-goto-tab="work" data-work-sub="tasks">Tất cả ${ICON.arrowRight}</button>
          </div>

          <form id="formQuickTask" style="display:flex;gap:8px;margin-bottom:10px">
            <input type="text" class="input" name="title" placeholder="Thêm nhanh việc hôm nay..." required />
            <button type="submit" class="btn btn-primary">${ICON.plus} Thêm</button>
          </form>

          <div class="item-list">
            ${todayTasks.length === 0 ? `<div class="empty-state">Chưa có công việc nào trong ngày ${fmtDateShort(activeDate)}.</div>` :
              todayTasks.slice(0, 5).map((t) => `
                <div class="item-row ${t.completed ? 'is-completed' : ''} ${t.rolledDays > 0 ? 'is-rollover' : ''}">
                  <div class="item-left">
                    <button type="button" class="check-circle ${t.completed ? 'checked' : ''}" data-action="toggle-task" data-id="${t.id}" aria-label="Hoàn thành">
                      ${ICON.check}
                    </button>
                    <div class="item-body">
                      <div class="item-title">${esc(t.title)}</div>
                      <div class="item-meta">
                        ${t.timeSlot ? `<span style="display:inline-flex;align-items:center;gap:4px">${ICON.clock} ${esc(t.timeSlot)}</span>` : ''}
                        ${t.rolledDays > 0 ? `<span class="badge badge-rollover">Cộng dồn từ ${fmtDateShort(t.date)} (+${t.rolledDays} ngày)</span>` : ''}
                      </div>
                    </div>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>
      </section>

      <section class="grid-2">
        <!-- HỌC VẤN HÔM NAY -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${ICON.study} Học vấn hôm nay</div>
              <div class="card-sub">Quá hạn chưa xong tự động chuyển tiếp sang hôm nay</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-goto-tab="work" data-work-sub="study">Mở rộng ${ICON.arrowRight}</button>
          </div>
          <div class="item-list">
            ${activeStudies.length === 0
              ? `<div class="empty-state">Không có mục học vấn nào đang mở trong ngày hôm nay.</div>`
              : activeStudies.map(({ item, st }) => `
                <div class="item-row ${st.isRollover ? 'is-rollover' : ''}">
                  <div class="item-left">
                    <button type="button" class="check-circle" data-action="toggle-study" data-id="${item.id}" aria-label="Hoàn thành">${ICON.check}</button>
                    <div class="item-body">
                      <div class="item-title">${esc(item.title)}</div>
                      <div class="item-meta">
                        <span>${fmtDateShort(item.startDate)} – ${fmtDateShort(item.deadlineDate)}</span>
                        <span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span>
                      </div>
                    </div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-action="toggle-study" data-id="${item.id}">Hoàn thành</button>
                </div>
              `).join('')}
          </div>
        </div>

        <!-- SÁCH ĐANG ĐỌC HÔM NAY -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">${ICON.book} Sách đang đọc</div>
              <div class="card-sub">Sách trong lịch đọc hoặc quá hạn tự cộng dồn</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-goto-tab="books">Tủ sách ${ICON.arrowRight}</button>
          </div>
          <div class="item-list">
            ${activeBooks.length === 0
              ? `<div class="empty-state">Chưa có quyển sách nào trong lịch đọc hôm nay.</div>`
              : activeBooks.map(({ item, st }) => `
                <div class="item-row ${st.isRollover ? 'is-rollover' : ''}">
                  <div class="item-left">
                    <button type="button" class="check-circle" data-action="toggle-book" data-id="${item.id}" aria-label="Đọc xong">${ICON.check}</button>
                    <div class="item-body">
                      <div class="item-title">${esc(item.title)}</div>
                      <div class="item-meta">
                        <span>${fmtDateShort(item.startDate)} – ${fmtDateShort(item.deadlineDate)}</span>
                        <span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span>
                      </div>
                    </div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-action="toggle-book" data-id="${item.id}">Đọc xong</button>
                </div>
              `).join('')}
          </div>
        </div>
      </section>

      <!-- MỤC TIÊU KHÁC -->
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${ICON.target} Các mục tiêu khác năm ${y}</div>
            <div class="card-sub num">Tổng vốn cần đầu tư: <strong>${fmtVND(totalInvestNeeded)}</strong> · Còn cần chuẩn bị: <strong>${fmtVND(Math.max(0, totalInvestNeeded - totalInvestPrepared))}</strong></div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-goto-tab="other">${ICON.plus} Quản lý mục tiêu</button>
        </div>
        ${openOther.length === 0
          ? `<div class="empty-state">Chưa có mục tiêu khác nào trong năm ${y}.</div>`
          : `<div class="grid-3">
              ${openOther.slice(0, 3).map((g) => {
                const over = activeDate > g.deadlineDate ? diffDays(g.deadlineDate, activeDate) : 0;
                const left = activeDate <= g.deadlineDate ? diffDays(activeDate, g.deadlineDate) : 0;
                return `
                  <div class="goal-card ${over > 0 ? 'is-rollover' : ''}">
                    <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap">
                      <span class="badge badge-active">${esc(g.category || 'Mục tiêu')}</span>
                      <span class="badge ${over > 0 ? 'badge-rollover' : 'badge-warn'}">
                        ${over > 0 ? `Trễ +${over} ngày` : `Hạn ${fmtDateShort(g.deadlineDate)} (${left} ngày)`}
                      </span>
                    </div>
                    <div style="font-weight:700;font-size:0.95rem">${esc(g.title)}</div>
                    <div class="num" style="font-size:0.8rem;color:var(--ink-secondary);padding-top:8px;border-top:1px solid var(--border-hairline)">
                      Vốn đầu tư: <strong style="color:var(--ink-primary)">${fmtVND(g.investmentCost)}</strong>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`
        }
      </section>
    `;
  }

  // ---------- VIEW 2: QUỸ DỰ PHÒNG ----------
  function renderFundView() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const activeParts = parseYMD(activeDate);
    const selMonth = Number(uiPrefs.fundMonth || activeParts.m || 1);
    const refDay = (activeParts.y === y && activeParts.m === selMonth)
      ? activeParts.d
      : (y === activeParts.y && selMonth < activeParts.m ? daysInMonth(y, selMonth) : 1);

    const fm = computeFundMonthMetrics(y, selMonth, refDay, activeDate);
    const annual = computeAnnualFundSummary(y);
    const prevYearSummary = appState.years[String(y - 1)] ? computeAnnualFundSummary(y - 1) : null;

    // 12-month comparison metrics for dual bar chart & comparison table
    const monthlyStats = [];
    let maxBarVal = 1;
    for (let m = 1; m <= 12; m++) {
      const md = yd.fund.months[String(m)];
      const target = Number(md.target || 0);
      let saved = 0;
      for (const v of Object.values(md.days || {})) saved += Number(v || 0);
      const diff = saved - target;
      const pct = target > 0 ? Math.round((saved / target) * 100) : 0;
      if (target > maxBarVal) maxBarVal = target;
      if (saved > maxBarVal) maxBarVal = saved;
      monthlyStats.push({ m, target, saved, diff, pct });
    }

    const monthPillsHtml = monthlyStats.map((st) => `
      <button type="button" class="month-pill ${st.m === selMonth ? 'active' : ''}" data-action="select-fund-month" data-month="${st.m}">
        <div class="month-pill-name">
          <span>Tháng ${st.m}</span>
          <span style="color:${st.pct >= 100 && st.target > 0 ? 'var(--pine)' : 'var(--ink-muted)'}">${st.target > 0 ? st.pct + '%' : '—'}</span>
        </div>
        <div class="month-pill-sub">${st.target > 0 ? `${fmtCompactVND(st.saved)} / ${fmtCompactVND(st.target)}` : 'Chưa đặt'}</div>
      </button>
    `).join('');

    return `
      <section class="cover-hero" style="background-image:url('./assets/cover-wealth.jpg');min-height:164px">
        <div>
          <div class="cover-eyebrow">Quản lý tài chính · Năm ${y}</div>
          <h1 class="cover-title">Quỹ dự phòng ${fmtVND(annual.annualSaved)}</h1>
          <div class="cover-desc">
            Mục tiêu cả năm: ${fmtVND(annual.annualTarget)} (${annual.pct}%)
            ${prevYearSummary && prevYearSummary.annualSaved > 0 ? ` · So với năm ${y - 1}: ${annual.annualSaved >= prevYearSummary.annualSaved ? '+' : ''}${fmtCompactVND(annual.annualSaved - prevYearSummary.annualSaved)}` : ''}
          </div>
        </div>
        <label class="btn-glass" style="cursor:pointer">
          <input type="checkbox" id="chkCarryMonths" ${yd.fund.carryAcrossMonths ? 'checked' : ''} style="accent-color:#fff" />
          <span>Cộng dồn thiếu qua tháng sau</span>
        </label>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${ICON.wallet} Biểu đồ so sánh 12 tháng năm ${y}</div>
            <div class="card-sub">Bấm vào từng cột tháng để mở sổ chi tiết ngày của tháng đó</div>
          </div>
          <div class="chart-legend">
            <span><i class="legend-dot" style="background:var(--bg-hover);border:1px solid var(--border-medium)"></i>Mục tiêu</span>
            <span><i class="legend-dot" style="background:var(--pine)"></i>Đạt mục tiêu</span>
            <span><i class="legend-dot" style="background:var(--accent)"></i>Đang tích</span>
          </div>
        </div>

        <div class="chart-scroll-x">
          <div class="bar-chart-12">
          ${monthlyStats.map((st) => {
            const hT = st.target > 0 ? Math.max(6, Math.round((st.target / maxBarVal) * 100)) : 2;
            const hA = st.saved > 0 ? Math.max(6, Math.round((st.saved / maxBarVal) * 100)) : 2;
            return `
              <div class="bar-col ${st.m === selMonth ? 'active' : ''}" data-action="select-fund-month" data-month="${st.m}" title="Tháng ${st.m}: Đã tích ${fmtVND(st.saved)} / Mục tiêu ${fmtVND(st.target)}">
                <span class="bar-top-val">${st.saved > 0 ? fmtCompactVND(st.saved) : ''}</span>
                <div class="bar-pair">
                  <div class="bar-item target" style="height:${hT}%"></div>
                  <div class="bar-item actual ${st.saved < st.target ? 'short' : ''}" style="height:${hA}%"></div>
                </div>
                <span class="bar-lbl">T${st.m}</span>
              </div>
            `;
          }).join('')}
        </div>
        </div>

        <div class="month-strip" style="margin-top:16px">${monthPillsHtml}</div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Hạn mức & Sổ tích lũy Tháng ${selMonth}/${y}</div>
            <div class="card-sub">Chia đều cho ${fm.totalDays} ngày · Ngày chưa tích tự động cộng dồn vào hôm sau</div>
          </div>
        </div>

        <form id="formMonthTarget" class="form-grid" style="align-items:end;margin-bottom:18px">
          <div class="field">
            <label>Mục tiêu tích lũy Tháng ${selMonth}/${y} (VNĐ)</label>
            <input type="text" inputmode="numeric" class="input money-input num" id="inputMonthTarget"
              value="${fm.monthTarget > 0 ? fm.monthTarget.toLocaleString('vi-VN') : ''}"
              placeholder="Ví dụ: 3.000.000" />
            <div class="preset-chips">
              ${[1000000, 2000000, 3000000, 5000000, 10000000].map((v) =>
                `<button type="button" class="chip-btn" data-action="preset-fund" data-val="${v}">${fmtCompactVND(v)}</button>`
              ).join('')}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;padding-bottom:2px">
            <button type="submit" class="btn btn-primary">Lưu Tháng ${selMonth}</button>
            <button type="button" class="btn btn-outline" id="btnApplyAllMonths">Áp dụng cho cả 12 tháng</button>
          </div>
        </form>

        <div class="metric-strip" style="margin-bottom:18px">
          <div class="metric-cell">
            <span class="metric-label">Định mức gốc / ngày</span>
            <span class="metric-val">${fmtVND(fm.baseDaily)}</span>
            <span class="metric-sub">${fm.totalDays} ngày trong tháng</span>
          </div>
          <div class="metric-cell">
            <span class="metric-label">Đã tích Tháng ${selMonth}</span>
            <span class="metric-val pine">${fmtVND(fm.totalSavedInMonth)}</span>
            <span class="metric-sub">Còn lại: ${fmtCompactVND(fm.monthRemaining)}</span>
          </div>
          <div class="metric-cell">
            <span class="metric-label">Cộng dồn từ trước</span>
            <span class="metric-val ${fm.rolledOverFromPast > 0 ? 'clay' : fm.priorMonthsSurplus > 0 ? 'pine' : ''}">
              ${fm.priorMonthsSurplus > 0 && fm.rolledOverFromPast === 0 ? `Dư +${fmtCompactVND(fm.priorMonthsSurplus)}` : fmtVND(fm.rolledOverFromPast)}
            </span>
            <span class="metric-sub">${fm.isFutureMonth ? 'Chưa đến kỳ tháng này' : fm.priorMonthsShortfall > 0 ? `Gồm ${fmtCompactVND(fm.priorMonthsShortfall)} tháng trước` : fm.priorMonthsSurplus > 0 ? 'Tích dư tháng trước bù sang' : 'Phần chưa tích đủ'}</span>
          </div>
          <div class="metric-cell">
            <span class="metric-label">${fm.isFutureMonth ? `Xem trước Tháng ${selMonth}` : `Cần tích ngày ${fm.clampedDay}/${selMonth}`}</span>
            <span class="metric-val ${fm.isFutureMonth ? '' : fm.remainingDueToday > 0 ? 'ochre' : 'pine'}">${fm.isFutureMonth ? 'Chưa tới kỳ' : fmtVND(fm.remainingDueToday)}</span>
            <span class="metric-sub">${fm.isFutureMonth ? `Định mức dự kiến ~${fmtCompactVND(fm.baseDaily)}/ngày` : `Đã tích hôm nay: ${fmtCompactVND(fm.savedOnRef)}`}</span>
          </div>
        </div>

        ${fm.monthTarget > 0 ? `
          <div class="fund-due-panel" style="margin-bottom:18px">
            <div>
              <div style="font-weight:700;font-size:0.95rem">
                ${fm.isFutureMonth
                  ? `Tháng ${selMonth}/${y} chưa đến kỳ tích lũy (đang xem ngày ${fmtDateShort(activeDate)})`
                  : `Ngày ${String(fm.clampedDay).padStart(2, '0')}/${String(selMonth).padStart(2, '0')}/${y}: ${fm.remainingDueToday > 0 ? `cần tích <span class="num" style="color:var(--ochre)">${fmtVND(fm.remainingDueToday)}</span>` : `<span style="color:var(--pine)">đã hoàn thành định mức</span>`}`}
              </div>
              <div style="font-size:0.79rem;color:var(--ink-secondary);margin-top:2px">
                Chọn bất kỳ ô ngày nào bên dưới để nhập trước hoặc chỉnh sửa số tiền thực tích.
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${!fm.isFutureMonth && fm.remainingDueToday > 0 ? `
                <button type="button" class="btn btn-pine btn-sm" data-action="fund-pay-refday" data-month="${selMonth}" data-day="${fm.clampedDay}" data-add="${fm.remainingDueToday}">
                  ${ICON.check} Tích đủ ${fmtVND(fm.remainingDueToday)}
                </button>
              ` : ''}
              <button type="button" class="btn btn-outline btn-sm" data-action="fund-edit-day" data-month="${selMonth}" data-day="${fm.clampedDay}">
                ${fm.isFutureMonth ? `Ghi nhận trước ngày 1/${selMonth}` : `Sửa ngày ${fm.clampedDay}/${selMonth}`}
              </button>
            </div>
          </div>
        ` : ''}

        <div class="fund-calendar-grid">
          ${fm.dayCells.map((cell) => {
            const isTodayCell = cell.dateStr === activeDate;
            const isPastOrToday = cell.dateStr <= activeDate;
            const isPaid = cell.saved > 0 && (cell.shortfallAfterD === 0 || cell.saved >= fm.baseDaily);
            const isMissed = fm.monthTarget > 0 && isPastOrToday && cell.shortfallAfterD > 0 && cell.saved === 0;

            let statusTag = '';
            if (cell.saved > 0) statusTag = cell.shortfallAfterD > 0 ? `Thiếu ${fmtCompactVND(cell.shortfallAfterD)}` : 'Đã tích';
            else if (fm.monthTarget > 0 && cell.dateStr < activeDate && cell.shortfallAfterD > 0) statusTag = 'Đã cộng dồn';
            else if (fm.monthTarget > 0) statusTag = `~${fmtCompactVND(fm.baseDaily)}`;

            return `
              <button type="button"
                class="day-cell ${isTodayCell ? 'is-today' : ''} ${isPaid ? 'is-paid' : ''} ${isMissed ? 'is-missed' : ''}"
                data-action="fund-edit-day" data-month="${selMonth}" data-day="${cell.day}">
                <div class="day-num-row">
                  <span>${cell.day}</span>
                  ${isTodayCell ? `<span class="badge badge-accent" style="padding:1px 5px;font-size:0.64rem">Đang xem</span>` : ''}
                </div>
                <div class="day-amt" style="color:${cell.saved > 0 ? 'var(--pine)' : isMissed ? 'var(--ochre)' : 'var(--ink-primary)'}">
                  ${cell.saved > 0 ? '+' + fmtCompactVND(cell.saved) : (isTodayCell && fm.remainingDueToday > 0 ? fmtCompactVND(fm.remainingDueToday) : '0 ₫')}
                </div>
                <div class="day-status-tag">${esc(statusTag)}</div>
              </button>
            `;
          }).join('')}
        </div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Bảng đối chiếu số liệu tiết kiệm 12 tháng (${y})</div>
            <div class="card-sub">So sánh mục tiêu đặt ra, số tiền thực tích và chênh lệch thừa / thiếu từng tháng</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tháng</th>
                <th class="text-right">Mục tiêu</th>
                <th class="text-right">Thực tích</th>
                <th class="text-right">Chênh lệch</th>
                <th class="text-right">Hoàn thành</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              ${monthlyStats.map((st) => {
                const statusBadge = st.target === 0
                  ? '<span class="badge badge-active">Chưa đặt</span>'
                  : st.saved >= st.target
                    ? '<span class="badge badge-done">Đạt mục tiêu</span>'
                    : st.saved > 0
                      ? '<span class="badge badge-warn">Đang tích</span>'
                      : '<span class="badge badge-rollover">Chưa tích</span>';
                return `
                  <tr class="${st.m === selMonth ? 'is-highlight' : ''}" data-action="select-fund-month" data-month="${st.m}" style="cursor:pointer">
                    <td><strong>Tháng ${st.m}/${y}</strong></td>
                    <td class="text-right">${fmtVND(st.target)}</td>
                    <td class="text-right" style="color:var(--pine);font-weight:600">${fmtVND(st.saved)}</td>
                    <td class="text-right" style="color:${st.diff >= 0 ? 'var(--pine)' : 'var(--clay)'}">${st.target > 0 ? (st.diff >= 0 ? '+' : '') + fmtVND(st.diff) : '—'}</td>
                    <td class="text-right">${st.target > 0 ? st.pct + '%' : '—'}</td>
                    <td>${statusBadge}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td>Tổng năm ${y}</td>
                <td class="text-right">${fmtVND(annual.annualTarget)}</td>
                <td class="text-right" style="color:var(--pine)">${fmtVND(annual.annualSaved)}</td>
                <td class="text-right" style="color:${annual.annualSaved >= annual.annualTarget ? 'var(--pine)' : 'var(--clay)'}">
                  ${annual.annualTarget > 0 ? (annual.annualSaved >= annual.annualTarget ? '+' : '') + fmtVND(annual.annualSaved - annual.annualTarget) : '—'}
                </td>
                <td class="text-right">${annual.pct}%</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    `;
  }

  // ---------- VIEW 3: CÔNG VIỆC & HỌC VẤN ----------
  function renderWorkView() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const sub = uiPrefs.workSubTab || 'tasks';
    const todayTasks = getTasksForDate(y, activeDate);
    const activeStudyCount = getStudiesForYearView(y).filter((s) => !s.completed).length;

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
        <div class="segmented">
          <button type="button" class="seg-btn ${sub === 'tasks' ? 'active' : ''}" data-action="set-work-sub" data-sub="tasks">
            1. Lịch Task hàng ngày (${todayTasks.filter((t) => !t.completed).length})
          </button>
          <button type="button" class="seg-btn ${sub === 'study' ? 'active' : ''}" data-action="set-work-sub" data-sub="study">
            2. Quản lý Học vấn (${activeStudyCount})
          </button>
        </div>
      </div>

      ${sub === 'tasks' ? renderDailyTasksSection(y, yd, todayTasks) : renderStudySection(y, yd)}
    `;
  }

  function renderDailyTasksSection(y, yd, todayTasks) {
    const wdShort = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    let weekStripHtml = '';
    for (let offset = -3; offset <= 3; offset++) {
      const dtStr = addDays(activeDate, offset);
      const { y: dy, m: dm, d: dd } = parseYMD(dtStr);
      const wd = new Date(Date.UTC(dy, dm - 1, dd)).getUTCDay();
      weekStripHtml += `
        <button type="button" class="week-day-btn ${dtStr === activeDate ? 'active' : ''}" data-action="pick-date" data-date="${dtStr}">
          <span class="week-day-name">${wdShort[wd]}</span>
          <span class="week-day-num">${String(dd).padStart(2, '0')}/${String(dm).padStart(2, '0')}</span>
        </button>
      `;
    }

    const priLabels = {
      high: { text: 'Ưu tiên cao', cls: 'badge-rollover' },
      medium: { text: 'Trung bình', cls: 'badge-warn' },
      low: { text: 'Thấp', cls: 'badge-active' }
    };

    return `
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${ICON.plus} Thêm lịch Task hàng ngày</div>
            <div class="card-sub">Lên danh sách công việc theo ngày và khung giờ</div>
          </div>
        </div>

        <form id="formAddTask" class="form-grid">
          <div class="field" style="grid-column: span 2">
            <label>Tên công việc *</label>
            <input type="text" class="input" name="title" placeholder="Ví dụ: Hoàn thiện báo cáo, Tập thể dục 30 phút..." required />
          </div>
          <div class="field">
            <label>Ngày thực hiện</label>
            <input type="date" class="input" name="date" value="${activeDate}" required />
          </div>
          <div class="field">
            <label>Khung giờ (tùy chọn)</label>
            <input type="text" class="input" name="timeSlot" placeholder="08:30 - 10:00" />
          </div>
          <div class="field">
            <label>Mức ưu tiên</label>
            <select class="select" name="priority">
              <option value="high">Cao</option>
              <option value="medium" selected>Trung bình</option>
              <option value="low">Thấp</option>
            </select>
          </div>
          <div class="field">
            <label>Ghi chú</label>
            <input type="text" class="input" name="note" placeholder="Ghi chú ngắn..." />
          </div>
          <div class="field full" style="display:flex;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
            <label class="checkbox-row">
              <input type="checkbox" name="autoRollover" checked />
              <span>Tự động chuyển tiếp sang ngày hôm sau nếu chưa xong</span>
            </label>
            <button type="submit" class="btn btn-primary">${ICON.plus} Thêm vào lịch</button>
          </div>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${ICON.tasks} Lịch công việc ngày ${fmtDate(activeDate)}</div>
            <div class="card-sub">Chọn ngày trên thanh tuần để chuyển nhanh</div>
          </div>
        </div>

        <div class="week-strip">${weekStripHtml}</div>

        <div class="item-list">
          ${todayTasks.length === 0
            ? `<div class="empty-state">Chưa có công việc nào cho ngày ${fmtDate(activeDate)}.</div>`
            : todayTasks.map((t) => {
                const pri = priLabels[t.priority] || priLabels.medium;
                return `
                  <div class="item-row ${t.completed ? 'is-completed' : ''} ${t.rolledDays > 0 ? 'is-rollover' : ''}">
                    <div class="item-left">
                      <button type="button" class="check-circle ${t.completed ? 'checked' : ''}" data-action="toggle-task" data-id="${t.id}" aria-label="Hoàn thành">
                        ${ICON.check}
                      </button>
                      <div class="item-body">
                        <div class="item-title">${esc(t.title)}</div>
                        <div class="item-meta">
                          ${t.timeSlot ? `<span style="display:inline-flex;align-items:center;gap:4px">${ICON.clock} ${esc(t.timeSlot)}</span>` : ''}
                          <span class="badge ${pri.cls}">${pri.text}</span>
                          ${t.rolledDays > 0 ? `<span class="badge badge-rollover">Cộng dồn từ ${fmtDateShort(t.date)} (+${t.rolledDays} ngày)</span>` : ''}
                        </div>
                        ${t.note ? `<div class="item-desc">${esc(t.note)}</div>` : ''}
                      </div>
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn btn-ghost btn-sm" data-action="edit-task" data-id="${t.id}" title="Sửa">${ICON.edit}</button>
                      <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-task" data-id="${t.id}" title="Xóa">${ICON.trash}</button>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      </section>
    `;
  }

  function renderStudySection(y, yd) {
    const filter = uiPrefs.studyFilter || 'active';
    const defaultDeadline = addDays(activeDate, 7);

    const enriched = getStudiesForYearView(y)
      .map((s) => ({ item: s, st: evaluateRangeItemStatus(s, activeDate) }))
      .filter(({ item }) => (filter === 'active' ? !item.completed : filter === 'done' ? item.completed : true))
      .sort((a, b) => {
        if (a.item.completed !== b.item.completed) return a.item.completed ? 1 : -1;
        if (a.st.rolloverDays !== b.st.rolloverDays) return b.st.rolloverDays - a.st.rolloverDays;
        return a.item.deadlineDate.localeCompare(b.item.deadlineDate);
      });

    return `
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${ICON.study} Thêm mục tiêu Học vấn</div>
            <div class="card-sub">Hết hạn chưa hoàn thành sẽ tự động cộng dồn ngày cho đến khi bạn xác nhận xong</div>
          </div>
        </div>

        <form id="formAddStudy" class="form-grid">
          <div class="field" style="grid-column: span 2">
            <label>Nội dung học tập / Kỹ năng *</label>
            <input type="text" class="input" name="title" placeholder="Ví dụ: Hoàn thành khóa Tiếng Anh giao tiếp..." required />
          </div>
          <div class="field">
            <label>Ngày bắt đầu</label>
            <input type="date" class="input" name="startDate" value="${activeDate}" required />
          </div>
          <div class="field">
            <label>Giới hạn ngày hoàn thành *</label>
            <input type="date" class="input" name="deadlineDate" value="${defaultDeadline}" required />
          </div>
          <div class="field full">
            <label>Ghi chú / Tài liệu</label>
            <input type="text" class="input" name="note" placeholder="Link khóa học hoặc mục tiêu cụ thể..." />
          </div>
          <div class="field full" style="display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">${ICON.plus} Thêm việc học</button>
          </div>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Lộ trình Học vấn năm ${y}</div>
            <div class="card-sub">Tính cộng dồn theo ngày ${fmtDate(activeDate)}</div>
          </div>
          <div class="segmented">
            <button type="button" class="seg-btn ${filter === 'active' ? 'active' : ''}" data-action="set-study-filter" data-filter="active">Đang học</button>
            <button type="button" class="seg-btn ${filter === 'done' ? 'active' : ''}" data-action="set-study-filter" data-filter="done">Đã xong</button>
            <button type="button" class="seg-btn ${filter === 'all' ? 'active' : ''}" data-action="set-study-filter" data-filter="all">Tất cả</button>
          </div>
        </div>

        <div class="item-list">
          ${enriched.length === 0
            ? `<div class="empty-state">Chưa có mục học vấn nào trong danh sách này.</div>`
            : enriched.map(({ item, st }) => {
                const origSpan = Math.max(1, diffDays(item.startDate, item.deadlineDate) + 1);
                return `
                  <div class="item-row ${item.completed ? 'is-completed' : ''} ${st.isRollover ? 'is-rollover' : ''}">
                    <div class="item-left">
                      <button type="button" class="check-circle ${item.completed ? 'checked' : ''}" data-action="toggle-study" data-id="${item.id}" aria-label="Hoàn thành">
                        ${ICON.check}
                      </button>
                      <div class="item-body">
                        <div class="item-title">${esc(item.title)}</div>
                        <div class="item-meta">
                          ${item._ownerYear && item._ownerYear !== y ? `<span class="badge badge-accent">Chuyển tiếp từ năm ${item._ownerYear}</span>` : ''}
                          <span style="display:inline-flex;align-items:center;gap:4px">${ICON.calendar} ${fmtDate(item.startDate)} – ${fmtDate(item.deadlineDate)} (${origSpan} ngày)</span>
                          <span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span>
                        </div>
                        ${item.note ? `<div class="item-desc">${esc(item.note)}</div>` : ''}
                      </div>
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn ${item.completed ? 'btn-outline' : 'btn-pine'} btn-sm" data-action="toggle-study" data-id="${item.id}">
                        ${item.completed ? 'Mở lại' : 'Hoàn thành'}
                      </button>
                      <button type="button" class="btn btn-ghost btn-sm" data-action="edit-study" data-id="${item.id}" title="Sửa">${ICON.edit}</button>
                      <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-study" data-id="${item.id}" title="Xóa">${ICON.trash}</button>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      </section>
    `;
  }

  // ---------- VIEW 4: QUẢN LÝ ĐỌC SÁCH ----------
  function renderBooksView() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const filter = uiPrefs.bookFilter || 'active';
    const defaultBookEnd = addDays(activeDate, 4);

    const allWithStatus = getBooksForYearView(y).map((b) => ({ item: b, st: evaluateRangeItemStatus(b, activeDate) }));
    const doneCount = allWithStatus.filter((x) => x.item.completed).length;
    const rolloverCount = allWithStatus.filter((x) => x.st.isRollover).length;
    const readingCount = allWithStatus.filter((x) => !x.item.completed).length;
    const onTimeDone = allWithStatus.filter((x) => x.item.completed && x.st.rolloverDays === 0).length;
    const onTimeRate = doneCount > 0 ? Math.round((onTimeDone / doneCount) * 100) : 0;

    // Books completed per month (T1..T12)
    const booksPerMonth = Array(12).fill(0);
    allWithStatus.forEach(({ item }) => {
      if (item.completed) {
        const dt = parseYMD(item.completedAt || item.deadlineDate);
        if (dt.y === y && dt.m >= 1 && dt.m <= 12) booksPerMonth[dt.m - 1]++;
      }
    });
    const maxBooksM = Math.max(1, ...booksPerMonth);

    const filtered = allWithStatus
      .filter(({ item }) => (filter === 'active' ? !item.completed : filter === 'done' ? item.completed : true))
      .sort((a, b) => {
        if (a.item.completed !== b.item.completed) return a.item.completed ? 1 : -1;
        if (a.st.rolloverDays !== b.st.rolloverDays) return b.st.rolloverDays - a.st.rolloverDays;
        return a.item.deadlineDate.localeCompare(b.item.deadlineDate);
      });

    return `
      <section class="cover-hero" style="background-image:url('./assets/cover-books.jpg');min-height:164px">
        <div>
          <div class="cover-eyebrow">Thư viện cá nhân · Năm ${y}</div>
          <h1 class="cover-title">Đọc sách & Tích lũy tri thức</h1>
          <div class="cover-desc">Đã hoàn thành ${doneCount}/${yd.books.length} quyển · Tỷ lệ đọc đúng hạn: ${doneCount > 0 ? onTimeRate + '%' : 'Chưa có dữ liệu'}</div>
        </div>
      </section>

      <section class="metric-strip cols-4">
        <div class="metric-cell">
          <span class="metric-label">Đang đọc</span>
          <span class="metric-val">${readingCount} quyển</span>
          <span class="metric-sub">Theo dõi đến khi xong</span>
        </div>
        <div class="metric-cell">
          <span class="metric-label">Đang cộng dồn hạn</span>
          <span class="metric-val ${rolloverCount > 0 ? 'clay' : ''}">${rolloverCount} quyển</span>
          <span class="metric-sub">Tự chuyển tiếp vào hôm nay</span>
        </div>
        <div class="metric-cell">
          <span class="metric-label">Đã đọc xong (${y})</span>
          <span class="metric-val pine">${doneCount} quyển</span>
          <span class="metric-sub">Đúng hạn: ${onTimeDone} quyển</span>
        </div>
        <div class="metric-cell">
          <span class="metric-label">Tỷ lệ đúng hạn</span>
          <span class="metric-val accent">${doneCount > 0 ? onTimeRate + '%' : '—'}</span>
          <span class="metric-sub">Hiệu suất kỷ luật đọc</span>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${ICON.book} Biểu đồ sách hoàn thành theo tháng (${y})</div>
            <div class="card-sub">Theo dõi nhịp độ đọc sách qua 12 tháng trong năm</div>
          </div>
        </div>
        <div class="chart-scroll-x">
          <div class="bar-chart-12" style="height:142px">
          ${booksPerMonth.map((cnt, idx) => {
            const h = cnt > 0 ? Math.max(12, Math.round((cnt / maxBooksM) * 100)) : 3;
            return `
              <div class="bar-col">
                <span class="bar-top-val">${cnt > 0 ? cnt : ''}</span>
                <div class="bar-pair" style="height:98px">
                  <div class="bar-item single" style="height:${h}%;background:${cnt > 0 ? 'var(--pine)' : 'var(--bg-hover)'}"></div>
                </div>
                <span class="bar-lbl">T${idx + 1}</span>
              </div>
            `;
          }).join('')}
        </div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${ICON.book} Thêm sách mới & Khoảng ngày đọc</div>
            <div class="card-sub">Ví dụ: từ ${fmtDateShort(activeDate)} đến ${fmtDateShort(defaultBookEnd)} — chưa đọc xong tự động cộng dồn ngày</div>
          </div>
        </div>

        <form id="formAddBook" class="form-grid">
          <div class="field" style="grid-column: span 2">
            <label>Tên quyển sách *</label>
            <input type="text" class="input" name="title" placeholder="Ví dụ: Nhà Giả Kim, Atomic Habits..." required />
          </div>
          <div class="field">
            <label>Tác giả (tùy chọn)</label>
            <input type="text" class="input" name="author" placeholder="James Clear" />
          </div>
          <div class="field">
            <label>Từ ngày</label>
            <input type="date" class="input" name="startDate" value="${activeDate}" required />
          </div>
          <div class="field">
            <label>Đến ngày (Hạn đọc xong) *</label>
            <input type="date" class="input" name="deadlineDate" value="${defaultBookEnd}" required />
          </div>
          <div class="field">
            <label>Ghi chú / Bài học</label>
            <input type="text" class="input" name="note" placeholder="Điều tâm đắc hoặc mục tiêu đọc..." />
          </div>
          <div class="field full" style="display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">${ICON.plus} Thêm vào tủ sách</button>
          </div>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Tủ sách năm ${y}</div>
            <div class="card-sub">Trạng thái tính đến ngày ${fmtDate(activeDate)}</div>
          </div>
          <div class="segmented">
            <button type="button" class="seg-btn ${filter === 'active' ? 'active' : ''}" data-action="set-book-filter" data-filter="active">Đang đọc</button>
            <button type="button" class="seg-btn ${filter === 'done' ? 'active' : ''}" data-action="set-book-filter" data-filter="done">Đã xong</button>
            <button type="button" class="seg-btn ${filter === 'all' ? 'active' : ''}" data-action="set-book-filter" data-filter="all">Tất cả</button>
          </div>
        </div>

        <div class="item-list">
          ${filtered.length === 0
            ? `<div class="empty-state">Chưa có quyển sách nào ở mục này.</div>`
            : filtered.map(({ item, st }) => {
                const plannedDays = Math.max(1, diffDays(item.startDate, item.deadlineDate) + 1);
                return `
                  <div class="item-row ${item.completed ? 'is-completed' : ''} ${st.isRollover ? 'is-rollover' : ''}">
                    <div class="item-left">
                      <button type="button" class="check-circle ${item.completed ? 'checked' : ''}" data-action="toggle-book" data-id="${item.id}" aria-label="Đọc xong">
                        ${ICON.check}
                      </button>
                      <div class="item-body">
                        <div class="item-title">${esc(item.title)} ${item.author ? `<span style="font-weight:400;color:var(--ink-muted)">— ${esc(item.author)}</span>` : ''}</div>
                        <div class="item-meta">
                          ${item._ownerYear && item._ownerYear !== y ? `<span class="badge badge-accent">Chuyển tiếp từ năm ${item._ownerYear}</span>` : ''}
                          <span style="display:inline-flex;align-items:center;gap:4px">${ICON.calendar} ${fmtDate(item.startDate)} – ${fmtDate(item.deadlineDate)} (${plannedDays} ngày)</span>
                          <span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span>
                        </div>
                        ${item.note ? `<div class="item-desc">${esc(item.note)}</div>` : ''}
                      </div>
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn ${item.completed ? 'btn-outline' : 'btn-pine'} btn-sm" data-action="toggle-book" data-id="${item.id}">
                        ${item.completed ? 'Đọc lại' : 'Đọc xong'}
                      </button>
                      <button type="button" class="btn btn-ghost btn-sm" data-action="edit-book" data-id="${item.id}" title="Sửa">${ICON.edit}</button>
                      <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-book" data-id="${item.id}" title="Xóa">${ICON.trash}</button>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      </section>

      ${allWithStatus.length > 0 ? `
        <section class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Bảng so sánh hiệu suất đọc sách (${y})</div>
              <div class="card-sub">Đối chiếu số ngày dự kiến ban đầu với thực tế hoàn thành hoặc số ngày bị cộng dồn</div>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tên sách</th>
                  <th class="text-right">Kế hoạch</th>
                  <th class="text-right">Thực tế</th>
                  <th class="text-right">Chênh lệch</th>
                  <th>Đánh giá</th>
                </tr>
              </thead>
              <tbody>
                ${allWithStatus.map(({ item, st }) => {
                  const planned = Math.max(1, diffDays(item.startDate, item.deadlineDate) + 1);
                  const endRef = item.completed ? (item.completedAt || activeDate) : (activeDate > item.startDate ? activeDate : item.startDate);
                  const actual = Math.max(1, diffDays(item.startDate, endRef) + 1);
                  const delta = item.completed ? diffDays(item.deadlineDate, item.completedAt || activeDate) : st.rolloverDays;
                  return `
                    <tr>
                      <td><strong>${esc(item.title)}</strong></td>
                      <td class="text-right">${planned} ngày</td>
                      <td class="text-right">${item.completed ? `${actual} ngày` : `Ngày thứ ${actual}`}</td>
                      <td class="text-right" style="color:${delta > 0 ? 'var(--clay)' : 'var(--pine)'}">
                        ${delta > 0 ? `+${delta} ngày trễ` : item.completed && delta < 0 ? `Sớm ${Math.abs(delta)} ngày` : 'Đúng hạn'}
                      </td>
                      <td><span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>
      ` : ''}
    `;
  }

  // ---------- VIEW 5: CÁC MỤC TIÊU KHÁC ----------
  function renderOtherGoalsView() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const filter = uiPrefs.otherFilter || 'all';

    const totalGoals = yd.otherGoals.length;
    const doneGoals = yd.otherGoals.filter((g) => g.completed).length;
    const totalInvest = yd.otherGoals.reduce((s, g) => s + Number(g.investmentCost || 0), 0);
    const openInvest = yd.otherGoals
      .filter((g) => !g.completed)
      .reduce((s, g) => s + Math.max(0, Number(g.investmentCost || 0) - Number(g.preparedAmount || 0)), 0);

    const priMap = {
      very_high: { label: 'Rất cao', cls: 'badge-rollover' },
      high: { label: 'Cao', cls: 'badge-warn' },
      medium: { label: 'Trung bình', cls: 'badge-active' },
      low: { label: 'Thấp', cls: 'badge-done' }
    };

    const filtered = yd.otherGoals
      .filter((g) => (filter === 'active' ? !g.completed : filter === 'done' ? g.completed : true))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return String(a.deadlineDate).localeCompare(String(b.deadlineDate));
      });

    // Category investment allocation chart data
    const catTotals = {};
    yd.otherGoals.forEach((g) => {
      const cat = g.category || 'Khác';
      catTotals[cat] = (catTotals[cat] || 0) + Number(g.investmentCost || 0);
    });
    const catEntries = Object.entries(catTotals).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);

    return `
      <section class="metric-strip cols-3">
        <div class="metric-cell">
          <span class="metric-label">Tiến độ năm ${y}</span>
          <span class="metric-val">${doneGoals} / ${totalGoals}</span>
          <span class="metric-sub">Hoàn thành ${totalGoals > 0 ? Math.round((doneGoals / totalGoals) * 100) : 0}% mục tiêu</span>
        </div>
        <div class="metric-cell">
          <span class="metric-label">Tổng vốn cần đầu tư</span>
          <span class="metric-val accent">${fmtVND(totalInvest)}</span>
          <span class="metric-sub">Dự toán cho tất cả mục tiêu</span>
        </div>
        <div class="metric-cell">
          <span class="metric-label">Vốn còn cần chuẩn bị</span>
          <span class="metric-val ${openInvest > 0 ? 'ochre' : 'pine'}">${fmtVND(openInvest)}</span>
          <span class="metric-sub">Cho các mục tiêu chưa hoàn thành</span>
        </div>
      </section>

      ${catEntries.length > 0 ? `
        <section class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Phân bổ vốn đầu tư theo danh mục (${y})</div>
              <div class="card-sub">So sánh tỷ trọng ngân sách dự kiến giữa các nhóm mục tiêu</div>
            </div>
          </div>
          <div class="hbar-list">
            ${catEntries.map(([cat, amt]) => {
              const pct = totalInvest > 0 ? Math.round((amt / totalInvest) * 100) : 0;
              return `
                <div class="hbar-row">
                  <div class="hbar-head">
                    <strong>${esc(cat)}</strong>
                    <span>${fmtVND(amt)} (${pct}%)</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%;background:var(--accent)"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${ICON.target} Danh sách mục tiêu năm ${y}</div>
            <div class="card-sub">Bao gồm dự toán tiền đầu tư, hạn hoàn thành, mức ưu tiên và các bước nhỏ</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <div class="segmented">
              <button type="button" class="seg-btn ${filter === 'all' ? 'active' : ''}" data-action="set-other-filter" data-filter="all">Tất cả</button>
              <button type="button" class="seg-btn ${filter === 'active' ? 'active' : ''}" data-action="set-other-filter" data-filter="active">Đang làm</button>
              <button type="button" class="seg-btn ${filter === 'done' ? 'active' : ''}" data-action="set-other-filter" data-filter="done">Đã xong</button>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-other-goal-modal">${ICON.plus} Thêm mục tiêu</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px">
          ${filtered.length === 0
            ? `<div class="empty-state">
                Chưa có mục tiêu nào trong danh sách này.<br/>
                <button type="button" class="btn btn-primary btn-sm" style="margin-top:12px" data-action="open-other-goal-modal">${ICON.plus} Tạo mục tiêu đầu tiên</button>
              </div>`
            : filtered.map((g) => {
                const pri = priMap[g.priority] || priMap.high;
                const isOverdue = !g.completed && activeDate > g.deadlineDate;
                const overdueDays = isOverdue ? diffDays(g.deadlineDate, activeDate) : 0;
                const daysLeft = !g.completed && !isOverdue ? diffDays(activeDate, g.deadlineDate) : 0;
                const cost = Number(g.investmentCost || 0);
                const prep = Number(g.preparedAmount || 0);
                const subtasks = Array.isArray(g.subtasks) ? g.subtasks : [];

                return `
                  <div class="goal-card ${g.completed ? 'is-completed' : ''} ${isOverdue ? 'is-rollover' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
                      <div class="item-left">
                        <button type="button" class="check-circle ${g.completed ? 'checked' : ''}" data-action="toggle-other-goal" data-id="${g.id}" aria-label="Hoàn thành">
                          ${ICON.check}
                        </button>
                        <div class="item-body">
                          <div class="item-title" style="font-size:1rem">${esc(g.title)}</div>
                          <div class="item-meta">
                            <span class="badge badge-active">${esc(g.category || 'Khác')}</span>
                            <span class="badge ${pri.cls}">Ưu tiên ${pri.label.toLowerCase()}</span>
                            <span>Hạn: <strong>${fmtDate(g.deadlineDate)}</strong></span>
                            ${g.completed
                              ? `<span class="badge badge-done">Hoàn thành ${fmtDateShort(g.completedAt || activeDate)}</span>`
                              : isOverdue
                                ? `<span class="badge badge-rollover">Quá hạn +${overdueDays} ngày</span>`
                                : `<span class="badge badge-warn">Còn ${daysLeft} ngày</span>`
                            }
                          </div>
                        </div>
                      </div>

                      <div class="item-actions">
                        <button type="button" class="btn ${g.completed ? 'btn-outline' : 'btn-pine'} btn-sm" data-action="toggle-other-goal" data-id="${g.id}">
                          ${g.completed ? 'Mở lại' : 'Hoàn thành'}
                        </button>
                        <button type="button" class="btn btn-ghost btn-sm" data-action="edit-other-goal" data-id="${g.id}" title="Sửa">${ICON.edit}</button>
                        <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-other-goal" data-id="${g.id}" title="Xóa">${ICON.trash}</button>
                      </div>
                    </div>

                    <div class="goal-finance-bar num">
                      <div>
                        <span style="color:var(--ink-muted)">Cần đầu tư:</span>
                        <strong style="color:var(--accent-ink);margin-left:4px">${fmtVND(cost)}</strong>
                        ${cost > 0 ? `<span style="color:var(--ink-muted);margin-left:10px">· Đã chuẩn bị: <strong style="color:var(--pine)">${fmtVND(prep)}</strong> (Thiếu ${fmtVND(Math.max(0, cost - prep))})</span>` : ''}
                      </div>
                      ${cost > 0 ? `
                        <div style="min-width:130px;flex:0 1 200px">
                          <div class="progress-track">
                            <div class="progress-fill" style="width:${Math.min(100, Math.round((prep / cost) * 100))}%"></div>
                          </div>
                        </div>
                      ` : ''}
                    </div>

                    ${g.description ? `<div class="item-desc" style="padding-left:31px">${esc(g.description)}</div>` : ''}

                    ${subtasks.length > 0 ? `
                      <div class="subtask-list" style="padding-left:31px">
                        ${subtasks.map((st) => `
                          <label class="checkbox-row">
                            <input type="checkbox" data-action="toggle-other-subtask" data-goal-id="${g.id}" data-sub-id="${st.id}" ${st.done ? 'checked' : ''} />
                            <span style="${st.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${esc(st.text)}</span>
                          </label>
                        `).join('')}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
        </div>
      </section>
    `;
  }

  // ---------- MODALS ----------
  function openFundDayModal(month, day) {
    const y = Number(uiPrefs.selectedYear);
    const fm = computeFundMonthMetrics(y, month, day);
    const yd = ensureYear(y);
    const currentSaved = Number(yd.fund.months[String(month)].days[String(day)] || 0);
    const dateLabel = fmtDate(makeYMD(y, month, day));

    openModal(`
      <div class="modal-header">
        <h3>Sổ quỹ ngày ${dateLabel}</h3>
        <button type="button" class="icon-circle-btn" data-action="close-modal" aria-label="Đóng">${ICON.close}</button>
      </div>
      <div class="guide-steps num" style="margin-bottom:14px">
        <div>Định mức gốc mỗi ngày: <strong>${fmtVND(fm.baseDaily)}</strong></div>
        <div>Cộng dồn từ các ngày trước: <strong style="color:var(--ochre)">${fmtVND(fm.rolledOverFromPast)}</strong></div>
        <div>Tổng mức cần tích đến hết ngày ${dateLabel}: <strong style="color:var(--pine)">${fmtVND(fm.totalDueForDay)}</strong></div>
      </div>
      <form id="formSaveFundDay" data-month="${month}" data-day="${day}" style="display:flex;flex-direction:column;gap:14px">
        <div class="field">
          <label>Số tiền thực tích ngày ${dateLabel} (VNĐ)</label>
          <input type="text" inputmode="numeric" class="input money-input num" id="inputFundDayVal"
            value="${currentSaved > 0 ? currentSaved.toLocaleString('vi-VN') : ''}"
            placeholder="Nhập 0 nếu chưa tích (sẽ tự cộng dồn sang ngày mai)" autofocus />
          <div class="preset-chips">
            ${fm.totalDueForDay > 0 ? `<button type="button" class="chip-btn pine" data-action="fill-day-amt" data-val="${fm.totalDueForDay}">Đủ cả cộng dồn (${fmtVND(fm.totalDueForDay)})</button>` : ''}
            ${fm.baseDaily > 0 ? `<button type="button" class="chip-btn" data-action="fill-day-amt" data-val="${fm.baseDaily}">Mức 1 ngày (${fmtVND(fm.baseDaily)})</button>` : ''}
            <button type="button" class="chip-btn" data-action="fill-day-amt" data-val="0">Chưa tích (0 ₫)</button>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-outline" data-action="close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu ngày ${day}/${month}</button>
        </div>
      </form>
    `);
  }

  function openEditTaskModal(taskId) {
    const yd = ensureYear(uiPrefs.selectedYear);
    const t = yd.dailyTasks.find((x) => x.id === taskId);
    if (!t) return;
    openModal(`
      <div class="modal-header">
        <h3>Chỉnh sửa Task</h3>
        <button type="button" class="icon-circle-btn" data-action="close-modal">${ICON.close}</button>
      </div>
      <form id="formEditTask" data-id="${t.id}" class="form-grid">
        <div class="field full">
          <label>Tên công việc *</label>
          <input type="text" class="input" name="title" value="${esc(t.title)}" required />
        </div>
        <div class="field">
          <label>Ngày thực hiện</label>
          <input type="date" class="input" name="date" value="${esc(t.date)}" required />
        </div>
        <div class="field">
          <label>Khung giờ</label>
          <input type="text" class="input" name="timeSlot" value="${esc(t.timeSlot || '')}" />
        </div>
        <div class="field">
          <label>Mức ưu tiên</label>
          <select class="select" name="priority">
            <option value="high" ${t.priority === 'high' ? 'selected' : ''}>Cao</option>
            <option value="medium" ${t.priority === 'medium' ? 'selected' : ''}>Trung bình</option>
            <option value="low" ${t.priority === 'low' ? 'selected' : ''}>Thấp</option>
          </select>
        </div>
        <div class="field">
          <label>Ghi chú</label>
          <input type="text" class="input" name="note" value="${esc(t.note || '')}" />
        </div>
        <div class="field full">
          <label class="checkbox-row">
            <input type="checkbox" name="autoRollover" ${t.autoRollover !== false ? 'checked' : ''} />
            <span>Tự động cộng dồn sang ngày hôm sau nếu chưa xong</span>
          </label>
        </div>
        <div class="field full" style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-outline" data-action="close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu thay đổi</button>
        </div>
      </form>
    `);
  }

  function openEditStudyModal(studyId) {
    const found = findItemAcrossYears('studies', studyId, uiPrefs.selectedYear);
    if (!found) return;
    const s = found.item;
    openModal(`
      <div class="modal-header">
        <h3>Chỉnh sửa mục tiêu Học vấn</h3>
        <button type="button" class="icon-circle-btn" data-action="close-modal">${ICON.close}</button>
      </div>
      <form id="formEditStudy" data-id="${s.id}" data-owner-year="${found.ownerYear}" class="form-grid">
        <div class="field full">
          <label>Nội dung học tập *</label>
          <input type="text" class="input" name="title" value="${esc(s.title)}" required />
        </div>
        <div class="field">
          <label>Ngày bắt đầu</label>
          <input type="date" class="input" name="startDate" value="${esc(s.startDate)}" required />
        </div>
        <div class="field">
          <label>Giới hạn ngày hoàn thành *</label>
          <input type="date" class="input" name="deadlineDate" value="${esc(s.deadlineDate)}" required />
        </div>
        <div class="field full">
          <label>Ghi chú</label>
          <input type="text" class="input" name="note" value="${esc(s.note || '')}" />
        </div>
        <div class="field full" style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-outline" data-action="close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu thay đổi</button>
        </div>
      </form>
    `);
  }

  function openEditBookModal(bookId) {
    const found = findItemAcrossYears('books', bookId, uiPrefs.selectedYear);
    if (!found) return;
    const b = found.item;
    openModal(`
      <div class="modal-header">
        <h3>Chỉnh sửa kế hoạch Đọc sách</h3>
        <button type="button" class="icon-circle-btn" data-action="close-modal">${ICON.close}</button>
      </div>
      <form id="formEditBook" data-id="${b.id}" data-owner-year="${found.ownerYear}" class="form-grid">
        <div class="field full">
          <label>Tên quyển sách *</label>
          <input type="text" class="input" name="title" value="${esc(b.title)}" required />
        </div>
        <div class="field full">
          <label>Tác giả</label>
          <input type="text" class="input" name="author" value="${esc(b.author || '')}" />
        </div>
        <div class="field">
          <label>Từ ngày</label>
          <input type="date" class="input" name="startDate" value="${esc(b.startDate)}" required />
        </div>
        <div class="field">
          <label>Đến ngày (Hạn hoàn thành) *</label>
          <input type="date" class="input" name="deadlineDate" value="${esc(b.deadlineDate)}" required />
        </div>
        <div class="field full">
          <label>Ghi chú / Bài học</label>
          <input type="text" class="input" name="note" value="${esc(b.note || '')}" />
        </div>
        <div class="field full" style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-outline" data-action="close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu thay đổi</button>
        </div>
      </form>
    `);
  }

  function openOtherGoalModal(goalId = null) {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const existing = goalId ? yd.otherGoals.find((g) => g.id === goalId) : null;

    const defaultDeadline = existing ? existing.deadlineDate : `${y}-12-31`;
    const subtasksText = existing && Array.isArray(existing.subtasks)
      ? existing.subtasks.map((s) => s.text).join('\n')
      : '';

    openModal(`
      <div class="modal-header">
        <h3>${existing ? 'Chỉnh sửa mục tiêu' : `Thêm mục tiêu năm ${y}`}</h3>
        <button type="button" class="icon-circle-btn" data-action="close-modal">${ICON.close}</button>
      </div>

      <form id="formSaveOtherGoal" data-id="${existing ? existing.id : ''}" class="form-grid">
        <div class="field full">
          <label>Tên mục tiêu *</label>
          <input type="text" class="input" name="title" required
            value="${esc(existing ? existing.title : '')}"
            placeholder="Ví dụ: Mua Macbook mới, Chứng chỉ IELTS 7.5..." />
        </div>

        <div class="field">
          <label>Cần đầu tư bao nhiêu tiền? (VNĐ) *</label>
          <input type="text" inputmode="numeric" class="input money-input num" name="investmentCost"
            value="${existing && existing.investmentCost > 0 ? Number(existing.investmentCost).toLocaleString('vi-VN') : ''}"
            placeholder="Ví dụ: 25.000.000 (hoặc 0)" />
        </div>

        <div class="field">
          <label>Đã chuẩn bị được (VNĐ)</label>
          <input type="text" inputmode="numeric" class="input money-input num" name="preparedAmount"
            value="${existing && existing.preparedAmount > 0 ? Number(existing.preparedAmount).toLocaleString('vi-VN') : ''}"
            placeholder="Tùy chọn" />
        </div>

        <div class="field">
          <label>Hạn hoàn thành *</label>
          <input type="date" class="input" name="deadlineDate" required value="${esc(defaultDeadline)}" />
        </div>

        <div class="field">
          <label>Mức độ ưu tiên</label>
          <select class="select" name="priority">
            <option value="very_high" ${existing?.priority === 'very_high' ? 'selected' : ''}>Rất cao</option>
            <option value="high" ${!existing || existing?.priority === 'high' ? 'selected' : ''}>Cao</option>
            <option value="medium" ${existing?.priority === 'medium' ? 'selected' : ''}>Trung bình</option>
            <option value="low" ${existing?.priority === 'low' ? 'selected' : ''}>Thấp</option>
          </select>
        </div>

        <div class="field full">
          <label>Danh mục</label>
          <select class="select" name="category">
            ${['Tài chính & Tài sản', 'Sự nghiệp & Công việc', 'Học tập & Chứng chỉ', 'Sức khỏe & Thể hình', 'Mua sắm lớn', 'Gia đình & Du lịch', 'Khác'].map((cat) =>
              `<option value="${cat}" ${existing?.category === cat ? 'selected' : ''}>${cat}</option>`
            ).join('')}
          </select>
        </div>

        <div class="field full">
          <label>Mô tả chi tiết & Kế hoạch</label>
          <textarea class="textarea" name="description" placeholder="Ghi rõ tiêu chí hoàn thành, phương án thực hiện...">${esc(existing ? existing.description : '')}</textarea>
        </div>

        <div class="field full">
          <label>Các bước nhỏ cần làm (mỗi dòng 1 bước)</label>
          <textarea class="textarea" name="subtasksRaw" placeholder="Bước 1: Tìm hiểu thông tin&#10;Bước 2: Chuẩn bị đủ vốn">${esc(subtasksText)}</textarea>
        </div>

        <div class="field full" style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-outline" data-action="close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Cập nhật' : 'Lưu mục tiêu'}</button>
        </div>
      </form>
    `);
  }

  function openMobileInstallGuideModal() {
    const plat = detectMobilePlatform();
    const pairLink = buildPairingUrl(false);
    const pairQueryLink = buildPairingUrl(true);
    const noProto = pairQueryLink.replace(/^https?:\/\//, '');
    const chromeIntentUrl = `intent://${noProto}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(pairQueryLink)};end`;

    openModal(`
      <div class="modal-header">
        <h3>Cài đặt thành App trên Điện thoại</h3>
        <button type="button" class="icon-circle-btn" data-action="close-modal">${ICON.close}</button>
      </div>

      ${plat.isInAppWebView ? `
        <div class="guide-steps" style="border-color:var(--ochre);margin-bottom:14px">
          <div><strong style="color:var(--ochre)">Đang mở trong trình duyệt phụ (Zalo / Quét QR)</strong></div>
          <div>Trình duyệt phụ không hỗ trợ cài App ra màn hình chính. Hãy mở sang ${plat.isIOS ? 'Safari' : 'Chrome'}:</div>
          ${plat.isAndroid ? `
            <a href="${esc(chromeIntentUrl)}" class="btn btn-primary" style="width:100%;text-decoration:none;margin-top:4px">
              Mở sang Google Chrome & Cài App
            </a>
          ` : ''}
          <button type="button" class="btn btn-outline" style="width:100%;margin-top:4px" data-action="copy-text" data-text="${esc(pairLink)}">
            ${ICON.copy} Sao chép Link (kèm khóa Cloud)
          </button>
        </div>
      ` : ''}

      ${plat.isIOS ? `
        <div class="guide-steps">
          <div><strong>Trên iPhone / iPad (Safari):</strong></div>
          <div>1. Bấm nút <strong>Chia sẻ (biểu tượng vuông mũi tên lên)</strong> ở thanh dưới cùng Safari.</div>
          <div>2. Kéo xuống chọn <strong>"Thêm vào MH chính" (Add to Home Screen)</strong>.</div>
          <div>3. Bấm <strong>"Thêm"</strong> ở góc trên phải để tạo App toàn màn hình.</div>
        </div>
      ` : `
        <div class="guide-steps">
          <div><strong>Trên Android (Chrome):</strong></div>
          <div>1. Bấm biểu tượng <strong>3 chấm (⋮)</strong> ở góc trên phải.</div>
          <div>2. Chọn <strong>"Cài đặt ứng dụng" (Install app)</strong> rồi xác nhận <strong>Cài đặt</strong>.</div>
        </div>
      `}
    `);
  }

  function openSyncModal(activeSyncTab = 'cloud') {
    const pairUrl = buildPairingUrl();
    const lanUrl = serverInfo.lanUrl || window.location.origin;
    const qrTarget = activeSyncTab === 'wifi' ? lanUrl : pairUrl;
    const qrSvg = window.GoalQR ? window.GoalQR.renderQRSvg(qrTarget, 188) : '';

    openModal(`
      <div class="modal-header">
        <h3>Đồng bộ Cloud & Điện thoại</h3>
        <button type="button" class="icon-circle-btn" data-action="close-modal">${ICON.close}</button>
      </div>

      <div class="segmented" style="margin-bottom:16px">
        <button type="button" class="seg-btn ${activeSyncTab === 'cloud' ? 'active' : ''}" data-action="switch-sync-tab" data-tab="cloud">Đồng bộ Cloud</button>
        <button type="button" class="seg-btn ${activeSyncTab === 'wifi' ? 'active' : ''}" data-action="switch-sync-tab" data-tab="wifi">QR Wi-Fi nội bộ</button>
        <button type="button" class="seg-btn ${activeSyncTab === 'desktop' ? 'active' : ''}" data-action="switch-sync-tab" data-tab="desktop">Màn hình chính & Sao lưu</button>
      </div>

      ${activeSyncTab === 'cloud' ? `
        ${cloudConfig.enabled ? `
          <div style="margin-bottom:16px;padding:16px;background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:var(--radius-md);display:flex;flex-wrap:wrap;gap:16px;align-items:center">
            <div class="qr-box">${qrSvg}</div>
            <div style="flex:1;min-width:210px">
              <div style="font-weight:700;margin-bottom:4px">Mã QR ghép đôi điện thoại</div>
              <div style="font-size:0.8rem;color:var(--ink-secondary);margin-bottom:10px">
                Quét mã này bằng điện thoại của bạn để mở ứng dụng và tự động nạp cấu hình đồng bộ. <strong>Không chia sẻ mã QR này cho người khác.</strong>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn btn-outline btn-sm" data-action="copy-text" data-text="${esc(pairUrl)}">${ICON.copy} Sao chép link</button>
                <button type="button" class="btn btn-outline btn-sm" id="btnManualCloudPull">Đồng bộ ngay</button>
              </div>
            </div>
          </div>
        ` : ''}

        <form id="formCloudConfig" class="form-grid">
          <div class="field">
            <label>Nền tảng Cloud</label>
            <select class="select" name="provider" id="selectCloudProvider">
              <option value="supabase" ${cloudConfig.provider === 'supabase' ? 'selected' : ''}>Supabase Database</option>
              <option value="firebase" ${cloudConfig.provider === 'firebase' ? 'selected' : ''}>Firebase Realtime Database</option>
            </select>
          </div>
          <div class="field">
            <label>Mã kênh bí mật (Sync ID)</label>
            <input type="password" class="input" name="syncId" value="${esc(cloudConfig.syncId)}" required />
          </div>

          <div class="field full ${cloudConfig.provider !== 'firebase' ? 'hidden' : ''}" id="boxFirebaseFields">
            <label>Firebase Realtime Database URL</label>
            <input type="url" class="input" name="firebaseUrl" value="${esc(cloudConfig.firebaseUrl)}" placeholder="https://...firebasedatabase.app" />
            <label style="margin-top:8px">Database Secret (tùy chọn)</label>
            <input type="password" class="input" name="firebaseSecret" value="${esc(cloudConfig.firebaseSecret)}" />
          </div>

          <div class="field full ${cloudConfig.provider !== 'supabase' ? 'hidden' : ''}" id="boxSupabaseFields">
            <label>Supabase Project URL</label>
            <input type="url" class="input" name="supabaseUrl" value="${esc(cloudConfig.supabaseUrl)}" placeholder="https://xxxx.supabase.co" />
            <label style="margin-top:8px">Supabase Publishable Key</label>
            <input type="password" class="input" name="supabaseAnonKey" value="${esc(cloudConfig.supabaseAnonKey)}" />
          </div>

          <div class="field full">
            <label>Đường dẫn Web HTTPS cho điện thoại</label>
            <input type="url" class="input" name="mobileWebUrl" value="${esc(cloudConfig.mobileWebUrl)}" />
          </div>

          <div class="field full" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
            <label class="checkbox-row">
              <input type="checkbox" name="enabled" ${cloudConfig.enabled ? 'checked' : ''} />
              <span>Bật tự động đồng bộ hai chiều</span>
            </label>
            <button type="submit" class="btn btn-primary">Lưu cấu hình</button>
          </div>
        </form>
      ` : ''}

      ${activeSyncTab === 'wifi' ? `
        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;padding:8px 0">
          <div class="qr-box">${qrSvg}</div>
          <div>
            <div style="font-weight:700;font-size:0.98rem">Truy cập qua Wi-Fi nội bộ</div>
            <div style="font-size:0.82rem;color:var(--ink-secondary);margin-top:4px">Khi PC và điện thoại cùng Wi-Fi, mở nhanh tại:</div>
            <div class="num" style="margin-top:8px;padding:6px 12px;background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:var(--radius-sm);font-weight:600">
              ${esc(lanUrl)}
            </div>
          </div>
        </div>
      ` : ''}

      ${activeSyncTab === 'desktop' ? `
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="guide-steps">
            <div><strong>Đưa ra Màn hình chính Windows (Desktop)</strong></div>
            <div>Tạo biểu tượng mở nhanh dạng ứng dụng độc lập ngoài màn hình chính PC.</div>
            <div style="margin-top:4px">
              <button type="button" class="btn btn-primary btn-sm" data-action="create-shortcut">${ICON.monitor} Tạo biểu tượng trên Desktop</button>
            </div>
          </div>
          <div class="guide-steps">
            <div><strong>Sao lưu & Khôi phục dữ liệu (.JSON)</strong></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
              <button type="button" class="btn btn-outline btn-sm" data-action="export-json">Tải bản sao lưu (.json)</button>
              <label class="btn btn-outline btn-sm" style="cursor:pointer">
                Khôi phục từ file (.json)
                <input type="file" id="inputImportJson" accept=".json,application/json" class="hidden" />
              </label>
            </div>
          </div>
        </div>
      ` : ''}
    `);
  }

  // ---------- MAIN RENDER ----------
  function renderAll() {
    updateHeaderAndBadges();
    updateSyncIndicators();
    const container = document.getElementById('mainContainer');
    const tab = uiPrefs.activeTab;

    if (tab === 'dashboard') container.innerHTML = renderDashboardView();
    else if (tab === 'fund') container.innerHTML = renderFundView();
    else if (tab === 'work') container.innerHTML = renderWorkView();
    else if (tab === 'books') container.innerHTML = renderBooksView();
    else if (tab === 'other') container.innerHTML = renderOtherGoalsView();
  }

  async function handleCreateDesktopShortcut() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice.catch(() => null);
      deferredInstallPrompt = null;
      if (choice && choice.outcome === 'accepted') {
        document.getElementById('btnInstallPwa')?.classList.add('hidden');
        showToast('Đang cài đặt ứng dụng ra màn hình chính');
      }
      return;
    }
    const plat = detectMobilePlatform();
    if (plat.isMobile || !serverInfo.available) {
      openMobileInstallGuideModal();
      return;
    }
    try {
      const res = await fetch('/api/create-shortcut', { method: 'POST' });
      const data = await res.json();
      if (data.ok) showToast('Đã tạo biểu tượng ngoài Màn hình chính Windows');
      else showToast('Không thể tạo shortcut: ' + (data.error || ''), 'error');
    } catch (err) {
      showToast('Lỗi kết nối Local Server: ' + err.message, 'error');
    }
  }

  function exportJsonBackup() {
    const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `muc-tieu-backup-${activeDate}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Đã tải xuống file sao lưu');
  }

  // ---------- EVENTS ----------
  function bindEvents() {
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('selectYear').addEventListener('change', (e) => setSelectedYear(e.target.value));
    document.getElementById('selectYearMobile').addEventListener('change', (e) => setSelectedYear(e.target.value));
    document.getElementById('btnPrevYear').addEventListener('click', () => setSelectedYear(Number(uiPrefs.selectedYear) - 1));
    document.getElementById('btnNextYear').addEventListener('click', () => setSelectedYear(Number(uiPrefs.selectedYear) + 1));
    document.getElementById('btnJumpCurrentYear').addEventListener('click', () => setSelectedYear(getDefaultYear()));

    document.getElementById('btnGoCustomYear').addEventListener('click', () => {
      const val = Number(document.getElementById('inputCustomYear').value);
      if (val >= 2000 && val <= 2300) {
        setSelectedYear(val);
        document.getElementById('inputCustomYear').value = '';
      } else {
        showToast('Nhập năm trong khoảng 2000 – 2300', 'warn');
      }
    });

    document.getElementById('inputActiveDate').addEventListener('change', (e) => setActiveDate(e.target.value));
    document.getElementById('inputActiveDateMobile').addEventListener('change', (e) => setActiveDate(e.target.value));
    document.getElementById('btnResetToday').addEventListener('click', () => setActiveDate(getTodayStr()));

    // BUG-13: ESC closes open modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('modalBackdrop').classList.contains('hidden')) {
        closeModal();
      }
    });

    const toggleTheme = () => applyTheme(uiPrefs.theme === 'dark' ? 'light' : 'dark');
    document.getElementById('btnToggleTheme').addEventListener('click', toggleTheme);
    document.getElementById('btnToggleThemeMobile').addEventListener('click', toggleTheme);
    document.getElementById('btnOpenSyncModal').addEventListener('click', () => openSyncModal('cloud'));
    document.getElementById('btnOpenSyncTop').addEventListener('click', () => openSyncModal('cloud'));
    document.getElementById('btnDesktopShortcut').addEventListener('click', handleCreateDesktopShortcut);
    document.getElementById('btnInstallPwa').addEventListener('click', handleCreateDesktopShortcut);

    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

    document.addEventListener('input', (e) => {
      if (e.target.classList && e.target.classList.contains('money-input')) {
        formatMoneyInputLive(e.target);
      }
    });

    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'chkCarryMonths') {
        ensureYear(uiPrefs.selectedYear).fund.carryAcrossMonths = t.checked;
        commitChange('Đã cập nhật chế độ cộng dồn tháng');
      } else if (t.id === 'selectCloudProvider') {
        const isFb = t.value === 'firebase';
        document.getElementById('boxFirebaseFields')?.classList.toggle('hidden', !isFb);
        document.getElementById('boxSupabaseFields')?.classList.toggle('hidden', isFb);
      } else if (t.id === 'inputImportJson' && t.files && t.files[0]) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const imported = JSON.parse(reader.result);
            if (!imported || !imported.years) throw new Error('File không đúng định dạng');
            appState = imported;
            commitChange('Đã khôi phục dữ liệu thành công');
            populateYearSelectors();
            closeModal();
          } catch (err) {
            showToast('Lỗi đọc file JSON: ' + err.message, 'error');
          }
        };
        reader.readAsText(t.files[0]);
      } else if (t.dataset.action === 'toggle-other-subtask') {
        const g = ensureYear(uiPrefs.selectedYear).otherGoals.find((x) => x.id === t.dataset.goalId);
        if (g && Array.isArray(g.subtasks)) {
          const st = g.subtasks.find((x) => x.id === t.dataset.subId);
          if (st) { st.done = t.checked; commitChange(); }
        }
      }
    });

    document.addEventListener('click', async (e) => {
      const gotoBtn = e.target.closest('[data-goto-tab]');
      if (gotoBtn) {
        if (gotoBtn.dataset.workSub) uiPrefs.workSubTab = gotoBtn.dataset.workSub;
        switchTab(gotoBtn.dataset.gotoTab);
        return;
      }

      const btn = e.target.closest('[data-action]');
      if (!btn) {
        if (e.target.id === 'btnApplyAllMonths') {
          const val = parseMoneyInput(document.getElementById('inputMonthTarget')?.value);
          const yd = ensureYear(uiPrefs.selectedYear);
          const nowTs = Date.now();
          for (let m = 1; m <= 12; m++) {
            yd.fund.months[String(m)].target = val;
            yd.fund.months[String(m)].targetUpdatedAt = nowTs;
          }
          commitChange(`Đã áp dụng ${fmtVND(val)}/tháng cho cả 12 tháng`);
        } else if (e.target.id === 'btnManualCloudPull') {
          await syncFromCloudIfNewer(false);
        }
        return;
      }

      const act = btn.dataset.action;
      const y = Number(uiPrefs.selectedYear);
      const yd = ensureYear(y);

      if (act === 'close-modal') closeModal();
      else if (act === 'toggle-backdrop') {
        uiPrefs.backdrop = uiPrefs.backdrop === false ? true : false;
        applyTheme(uiPrefs.theme);
        renderAll();
      }
      else if (act === 'open-sync') openSyncModal('cloud');
      else if (act === 'switch-sync-tab') openSyncModal(btn.dataset.tab);
      else if (act === 'create-shortcut') handleCreateDesktopShortcut();
      else if (act === 'export-json') exportJsonBackup();
      else if (act === 'copy-text') {
        navigator.clipboard?.writeText(btn.dataset.text || '');
        showToast('Đã sao chép đường dẫn');
      } else if (act === 'select-fund-month') {
        uiPrefs.fundMonth = Number(btn.dataset.month);
        saveUiPrefs();
        renderAll();
      } else if (act === 'preset-fund') {
        const inp = document.getElementById('inputMonthTarget');
        if (inp) inp.value = Number(btn.dataset.val).toLocaleString('vi-VN');
      } else if (act === 'fund-pay-full-today') {
        const { m, d } = parseYMD(activeDate);
        const fm = computeFundMonthMetrics(y, m, d, activeDate);
        const cur = Number(yd.fund.months[String(m)].days[String(d)] || 0);
        yd.fund.months[String(m)].days[String(d)] = cur + fm.remainingDueToday;
        yd.fund.months[String(m)].dayUpdatedAt[String(d)] = Date.now();
        commitChange(`Đã tích đủ ${fmtVND(fm.remainingDueToday)} cho ngày ${fmtDateShort(activeDate)}`);
      } else if (act === 'fund-pay-refday') {
        const m = Number(btn.dataset.month);
        const d = Number(btn.dataset.day);
        const add = Number(btn.dataset.add || 0);
        const cur = Number(yd.fund.months[String(m)].days[String(d)] || 0);
        yd.fund.months[String(m)].days[String(d)] = cur + add;
        yd.fund.months[String(m)].dayUpdatedAt[String(d)] = Date.now();
        commitChange(`Đã tích ${fmtVND(add)} cho ngày ${d}/${m}/${y}`);
      } else if (act === 'fund-edit-day') openFundDayModal(Number(btn.dataset.month), Number(btn.dataset.day));
      else if (act === 'fill-day-amt') {
        const inp = document.getElementById('inputFundDayVal');
        if (inp) {
          const v = Number(btn.dataset.val || 0);
          inp.value = v > 0 ? v.toLocaleString('vi-VN') : '';
        }
      } else if (act === 'set-work-sub') { uiPrefs.workSubTab = btn.dataset.sub; saveUiPrefs(); renderAll(); }
      else if (act === 'pick-date') setActiveDate(btn.dataset.date);
      else if (act === 'toggle-task') {
        const task = yd.dailyTasks.find((t) => t.id === btn.dataset.id);
        if (task) {
          task.completed = !task.completed;
          task.completedAt = task.completed ? activeDate : null;
          task.updatedAt = Date.now();
          commitChange(task.completed ? 'Đã hoàn thành công việc' : 'Đã mở lại công việc');
        }
      } else if (act === 'edit-task') openEditTaskModal(btn.dataset.id);
      else if (act === 'delete-task') {
        const removed = yd.dailyTasks.find((t) => t.id === btn.dataset.id);
        if (removed) {
          yd.dailyTasks = yd.dailyTasks.filter((t) => t.id !== btn.dataset.id);
          appState.deletedIds[removed.id] = Date.now();
          commitChange();
          showToast(`Đã xóa "${removed.title}"`, 'info', () => {
            delete appState.deletedIds[removed.id];
            removed.updatedAt = Date.now();
            ensureYear(y).dailyTasks.push(removed);
            commitChange('Đã khôi phục công việc');
          });
        }
      } else if (act === 'set-study-filter') { uiPrefs.studyFilter = btn.dataset.filter; saveUiPrefs(); renderAll(); }
      else if (act === 'toggle-study') {
        const found = findItemAcrossYears('studies', btn.dataset.id, y);
        if (found) {
          found.item.completed = !found.item.completed;
          found.item.completedAt = found.item.completed ? activeDate : null;
          found.item.updatedAt = Date.now();
          commitChange(found.item.completed ? 'Đã hoàn thành mục tiêu học vấn' : 'Đã mở lại mục học vấn');
        }
      } else if (act === 'edit-study') openEditStudyModal(btn.dataset.id);
      else if (act === 'delete-study') {
        const found = findItemAcrossYears('studies', btn.dataset.id, y);
        if (found) {
          found.yd.studies = found.yd.studies.filter((s) => s.id !== btn.dataset.id);
          appState.deletedIds[found.item.id] = Date.now();
          commitChange();
          showToast(`Đã xóa "${found.item.title}"`, 'info', () => {
            delete appState.deletedIds[found.item.id];
            found.item.updatedAt = Date.now();
            ensureYear(found.ownerYear).studies.push(found.item);
            commitChange('Đã khôi phục mục học vấn');
          });
        }
      } else if (act === 'set-book-filter') { uiPrefs.bookFilter = btn.dataset.filter; saveUiPrefs(); renderAll(); }
      else if (act === 'toggle-book') {
        const found = findItemAcrossYears('books', btn.dataset.id, y);
        if (found) {
          found.item.completed = !found.item.completed;
          found.item.completedAt = found.item.completed ? activeDate : null;
          found.item.updatedAt = Date.now();
          commitChange(found.item.completed ? `Đã đọc xong "${found.item.title}"` : 'Đã chuyển về đang đọc');
        }
      } else if (act === 'edit-book') openEditBookModal(btn.dataset.id);
      else if (act === 'delete-book') {
        const found = findItemAcrossYears('books', btn.dataset.id, y);
        if (found) {
          found.yd.books = found.yd.books.filter((b) => b.id !== btn.dataset.id);
          appState.deletedIds[found.item.id] = Date.now();
          commitChange();
          showToast(`Đã xóa "${found.item.title}"`, 'info', () => {
            delete appState.deletedIds[found.item.id];
            found.item.updatedAt = Date.now();
            ensureYear(found.ownerYear).books.push(found.item);
            commitChange('Đã khôi phục sách');
          });
        }
      } else if (act === 'set-other-filter') { uiPrefs.otherFilter = btn.dataset.filter; saveUiPrefs(); renderAll(); }
      else if (act === 'open-other-goal-modal') openOtherGoalModal(null);
      else if (act === 'edit-other-goal') openOtherGoalModal(btn.dataset.id);
      else if (act === 'toggle-other-goal') {
        const g = yd.otherGoals.find((x) => x.id === btn.dataset.id);
        if (g) {
          g.completed = !g.completed;
          g.completedAt = g.completed ? activeDate : null;
          g.updatedAt = Date.now();
          commitChange(g.completed ? `Đã hoàn thành "${g.title}"` : 'Đã mở lại mục tiêu');
        }
      } else if (act === 'delete-other-goal') {
        const removed = yd.otherGoals.find((x) => x.id === btn.dataset.id);
        if (removed) {
          yd.otherGoals = yd.otherGoals.filter((x) => x.id !== btn.dataset.id);
          appState.deletedIds[removed.id] = Date.now();
          commitChange();
          showToast(`Đã xóa "${removed.title}"`, 'info', () => {
            delete appState.deletedIds[removed.id];
            removed.updatedAt = Date.now();
            ensureYear(y).otherGoals.push(removed);
            commitChange('Đã khôi phục mục tiêu');
          });
        }
      }
    });

    document.addEventListener('submit', async (e) => {
      const form = e.target;
      e.preventDefault();
      const y = Number(uiPrefs.selectedYear);
      const yd = ensureYear(y);

      const nowTs = Date.now();
      if (form.id === 'formQuickTask') {
        const title = requireTitle(form.elements.title.value);
        if (!title) return;
        yd.dailyTasks.push({ id: uid(), title, date: activeDate, timeSlot: '', priority: 'medium', note: '', autoRollover: true, completed: false, completedAt: null, updatedAt: nowTs });
        form.reset();
        commitChange('Đã thêm công việc');
      } else if (form.id === 'formMonthTarget') {
        const val = parseMoneyInput(document.getElementById('inputMonthTarget').value);
        const selM = Number(uiPrefs.fundMonth || 1);
        yd.fund.months[String(selM)].target = val;
        yd.fund.months[String(selM)].targetUpdatedAt = nowTs;
        commitChange(`Đã lưu hạn mức Tháng ${selM}/${y}`);
      } else if (form.id === 'formSaveFundDay') {
        const m = Number(form.dataset.month);
        const d = Number(form.dataset.day);
        const val = parseMoneyInput(document.getElementById('inputFundDayVal').value);
        if (val > 0) yd.fund.months[String(m)].days[String(d)] = val;
        else delete yd.fund.months[String(m)].days[String(d)];
        yd.fund.months[String(m)].dayUpdatedAt[String(d)] = nowTs;
        closeModal();
        commitChange(`Đã cập nhật ngày ${d}/${m}/${y}`);
      } else if (form.id === 'formAddTask') {
        const fd = new FormData(form);
        const title = requireTitle(fd.get('title'));
        if (!title) return;
        const taskDate = fd.get('date') || activeDate;
        ensureYear(parseYMD(taskDate).y).dailyTasks.push({
          id: uid(), title, date: taskDate,
          timeSlot: String(fd.get('timeSlot') || '').trim(), priority: fd.get('priority') || 'medium',
          note: String(fd.get('note') || '').trim(), autoRollover: form.elements.autoRollover.checked,
          completed: false, completedAt: null, updatedAt: nowTs
        });
        commitChange('Đã thêm vào lịch');
      } else if (form.id === 'formAddStudy') {
        const fd = new FormData(form);
        const title = requireTitle(fd.get('title'));
        if (!title) return;
        if (fd.get('deadlineDate') < fd.get('startDate')) { showToast('Hạn hoàn thành phải lớn hơn hoặc bằng ngày bắt đầu', 'warn'); return; }
        yd.studies.push({
          id: uid(), title,
          startDate: fd.get('startDate'), deadlineDate: fd.get('deadlineDate'),
          note: String(fd.get('note') || '').trim(), completed: false, completedAt: null, updatedAt: nowTs
        });
        commitChange('Đã thêm mục tiêu học vấn');
      } else if (form.id === 'formAddBook') {
        const fd = new FormData(form);
        const title = requireTitle(fd.get('title'));
        if (!title) return;
        if (fd.get('deadlineDate') < fd.get('startDate')) { showToast('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu', 'warn'); return; }
        yd.books.push({
          id: uid(), title, author: String(fd.get('author') || '').trim(),
          startDate: fd.get('startDate'), deadlineDate: fd.get('deadlineDate'),
          note: String(fd.get('note') || '').trim(), completed: false, completedAt: null, updatedAt: nowTs
        });
        commitChange('Đã thêm sách vào kế hoạch');
      } else if (form.id === 'formEditTask') {
        const fd = new FormData(form);
        const title = requireTitle(fd.get('title'));
        if (!title) return;
        const idx = yd.dailyTasks.findIndex((x) => x.id === form.dataset.id);
        if (idx >= 0) {
          const t = yd.dailyTasks[idx];
          const newDate = fd.get('date') || t.date;
          const newYear = parseYMD(newDate).y;
          t.title = title;
          t.date = newDate;
          t.timeSlot = String(fd.get('timeSlot') || '').trim();
          t.priority = fd.get('priority') || 'medium';
          t.note = String(fd.get('note') || '').trim();
          t.autoRollover = form.elements.autoRollover.checked;
          t.updatedAt = nowTs;
          // BUG-03 FIX: Move task into target year's array when date crosses year boundary!
          if (newYear !== y) {
            yd.dailyTasks.splice(idx, 1);
            ensureYear(newYear).dailyTasks.push(t);
            closeModal();
            commitChange(`Đã cập nhật và chuyển công việc sang năm ${newYear}`);
          } else {
            closeModal();
            commitChange('Đã lưu công việc');
          }
        }
      } else if (form.id === 'formEditStudy') {
        const fd = new FormData(form);
        const title = requireTitle(fd.get('title'));
        if (!title) return;
        const found = findItemAcrossYears('studies', form.dataset.id, form.dataset.ownerYear || y);
        if (found) {
          if (fd.get('deadlineDate') < fd.get('startDate')) { showToast('Hạn hoàn thành phải >= ngày bắt đầu', 'warn'); return; }
          found.item.title = title;
          found.item.startDate = fd.get('startDate');
          found.item.deadlineDate = fd.get('deadlineDate');
          found.item.note = String(fd.get('note') || '').trim();
          found.item.updatedAt = nowTs;
          closeModal();
          commitChange('Đã lưu mục tiêu học vấn');
        }
      } else if (form.id === 'formEditBook') {
        const fd = new FormData(form);
        const title = requireTitle(fd.get('title'));
        if (!title) return;
        const found = findItemAcrossYears('books', form.dataset.id, form.dataset.ownerYear || y);
        if (found) {
          if (fd.get('deadlineDate') < fd.get('startDate')) { showToast('Ngày kết thúc phải >= ngày bắt đầu', 'warn'); return; }
          found.item.title = title;
          found.item.author = String(fd.get('author') || '').trim();
          found.item.startDate = fd.get('startDate');
          found.item.deadlineDate = fd.get('deadlineDate');
          found.item.note = String(fd.get('note') || '').trim();
          found.item.updatedAt = nowTs;
          closeModal();
          commitChange('Đã lưu kế hoạch đọc sách');
        }
      } else if (form.id === 'formSaveOtherGoal') {
        const fd = new FormData(form);
        const title = requireTitle(fd.get('title'));
        if (!title) return;
        const existingId = form.dataset.id;
        const rawLines = String(fd.get('subtasksRaw') || '').split('\n').map((l) => l.trim()).filter(Boolean);
        const prevGoal = existingId ? yd.otherGoals.find((g) => g.id === existingId) : null;
        const prevMap = new Map((prevGoal?.subtasks || []).map((s) => [s.text, s.done]));
        const subtasks = rawLines.map((line) => ({ id: uid(), text: line, done: prevMap.get(line) || false }));

        const payload = {
          id: existingId || uid(),
          title,
          investmentCost: parseMoneyInput(fd.get('investmentCost')),
          preparedAmount: parseMoneyInput(fd.get('preparedAmount')),
          deadlineDate: fd.get('deadlineDate'),
          priority: fd.get('priority') || 'high',
          category: fd.get('category') || 'Khác',
          description: String(fd.get('description') || '').trim(),
          subtasks,
          completed: prevGoal ? prevGoal.completed : false,
          completedAt: prevGoal ? prevGoal.completedAt : null,
          updatedAt: nowTs
        };

        if (existingId && prevGoal) Object.assign(prevGoal, payload);
        else yd.otherGoals.push(payload);
        closeModal();
        commitChange(existingId ? 'Đã cập nhật mục tiêu' : 'Đã thêm mục tiêu mới');
      } else if (form.id === 'formCloudConfig') {
        const fd = new FormData(form);
        cloudConfig = {
          provider: fd.get('provider') || 'supabase',
          syncId: String(fd.get('syncId') || '').trim(),
          firebaseUrl: String(fd.get('firebaseUrl') || '').trim(),
          firebaseSecret: String(fd.get('firebaseSecret') || '').trim(),
          supabaseUrl: String(fd.get('supabaseUrl') || '').trim(),
          supabaseAnonKey: String(fd.get('supabaseAnonKey') || '').trim(),
          mobileWebUrl: String(fd.get('mobileWebUrl') || '').trim(),
          enabled: form.elements.enabled.checked
        };
        saveCloudConfig();
        if (cloudConfig.enabled) {
          await syncFromCloudIfNewer(false);
          await cloudPush();
        } else {
          syncRuntime.status = 'local';
        }
        updateSyncIndicators();
        openSyncModal('cloud');
      }
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      document.getElementById('btnInstallPwa')?.classList.remove('hidden');
    });

    window.addEventListener('online', () => {
      if (cloudConfig.enabled) syncFromCloudIfNewer(true);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (cloudConfig.enabled) syncFromCloudIfNewer(true);
        else if (serverInfo.available) pullFromLocalServerIfNewer();
      }
    });
  }

  async function pullFromLocalServerIfNewer() {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok && data.exists && data.state && data.state.years) {
        if (Number(data.state.updatedAt || 0) > Number(appState.updatedAt || 0)) {
          appState = data.state;
          saveLocalState();
          populateYearSelectors();
          renderAll();
        } else if (Number(appState.updatedAt || 0) > Number(data.state.updatedAt || 0)) {
          await pushToLocalServer();
        }
      } else if (data.ok && !data.exists && Number(appState.updatedAt || 0) > 0) {
        await pushToLocalServer();
      }
    } catch (_) {}
  }

  // ---------- INIT ----------
  async function init() {
    loadUiPrefs();
    loadCloudConfig();
    loadLocalState();
    applyTheme(uiPrefs.theme || 'light');

    const pairedFromQr = checkUrlPairingHash();

    ensureYear(uiPrefs.selectedYear);
    const todayNow = getTodayStr();
    if (parseYMD(activeDate).y !== Number(uiPrefs.selectedYear)) {
      activeDate = Number(uiPrefs.selectedYear) === parseYMD(todayNow).y ? todayNow : `${uiPrefs.selectedYear}-01-01`;
    }

    populateYearSelectors();
    bindEvents();

    const plat = detectMobilePlatform();
    if (plat.isMobile && !isStandaloneApp()) {
      document.getElementById('btnInstallPwa')?.classList.remove('hidden');
    }

    renderAll();

    // BUG-15: Auto-refresh once when a new Service Worker takes control on mobile PWA
    if ('serviceWorker' in navigator) {
      if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
        navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {});
      } else {
        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });
        navigator.serviceWorker.register('./sw.js?v=8').catch(() => {});
      }
    }

    // BUG-06: Live midnight rollover watcher (auto-advances "Today" past 00:00)
    setInterval(() => {
      const currentDay = getTodayStr();
      if (currentDay !== lastKnownToday) {
        const wasOnPreviousToday = activeDate === lastKnownToday;
        lastKnownToday = currentDay;
        if (wasOnPreviousToday) {
          setActiveDate(currentDay);
          showToast(`Chào ngày mới ${fmtDate(currentDay)} — Đã cập nhật mục cộng dồn`);
        }
      }
    }, 30000);

    try {
      const infoRes = await fetch('/api/info', { cache: 'no-store' });
      if (infoRes.ok) {
        const info = await infoRes.json();
        if (info && info.ok) {
          serverInfo = {
            available: true,
            localUrl: info.localUrl,
            lanUrl: info.lanUrl,
            lanIps: info.lanIps || []
          };
          if (info.defaultCloud && info.defaultCloud.supabaseUrl) {
            const needsAutoProvision =
              !cloudConfig.enabled ||
              (!cloudConfig.firebaseUrl && !cloudConfig.supabaseUrl) ||
              cloudConfig.syncId === 'muc-tieu-2027' ||
              cloudConfig.syncId === 'goalos-2027-vq89x7m2k4p9' ||
              !cloudConfig.mobileWebUrl;
            if (needsAutoProvision) {
              cloudConfig = { ...cloudConfig, ...info.defaultCloud };
              saveCloudConfig();
            }
          }
          await pullFromLocalServerIfNewer();
        }
      }
    } catch (_) {
      serverInfo.available = false;
    }

    if (cloudConfig.enabled) {
      await syncFromCloudIfNewer(!pairedFromQr);
    }
    updateSyncIndicators();

    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (cloudConfig.enabled) syncFromCloudIfNewer(true);
      else if (serverInfo.available) pullFromLocalServerIfNewer();
    }, 10000);
  }

  init();
})();
