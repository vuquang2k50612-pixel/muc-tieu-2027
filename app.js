/**
 * GoalOS 2027+ — Core Application & Cloud Sync Engine
 * Supports 100+ years, Reserve Fund daily rollover, Daily Tasks, Study rollover,
 * Book Reading rollover, Other Goals with Investment Cost, Local Server + Cloud 4G Sync + PWA.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'goalos_state_v1';
  const CLOUD_CFG_KEY = 'goalos_cloud_cfg_v1';
  const UI_PREF_KEY = 'goalos_ui_pref_v1';

  const MIN_YEAR_DEFAULT = 2025;
  const MAX_YEAR_DEFAULT = 2135; // 110+ years out of the box, plus custom year jump up to 2250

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

  // Exact calendar-day difference (b - a), immune to timezone / DST bugs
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
    return `${names[wd]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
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

  function parseMoneyInput(raw) {
    const digits = String(raw || '').replace(/[^\d]/g, '');
    return digits ? Number(digits) : 0;
  }

  function formatMoneyInputLive(inputEl) {
    const val = parseMoneyInput(inputEl.value);
    inputEl.value = val > 0 ? val.toLocaleString('vi-VN') : '';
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
      months[String(m)] = { target: 0, days: {} };
    }
    return {
      fund: {
        carryAcrossMonths: true,
        months
      },
      dailyTasks: [],
      studies: [],
      books: [],
      otherGoals: []
    };
  }

  function createInitialState() {
    return {
      version: 1,
      updatedAt: 0,
      deviceId: uid(),
      years: {
        '2027': createEmptyYearData()
      }
    };
  }

  // ---------- APPLICATION RUNTIME STATE ----------
  const realToday = getRealTodayStr();
  const realYear = parseYMD(realToday).y;
  const defaultYear = realYear >= 2027 ? realYear : 2027;

  let appState = createInitialState();
  let uiPrefs = {
    theme: 'dark',
    selectedYear: defaultYear,
    activeTab: 'dashboard',
    workSubTab: 'tasks', // 'tasks' | 'study'
    studyFilter: 'active', // 'active' | 'done' | 'all'
    bookFilter: 'active', // 'active' | 'done' | 'all'
    otherFilter: 'all', // 'all' | 'active' | 'done'
    fundMonth: defaultYear === realYear ? parseYMD(realToday).m : 1
  };

  let activeDate = defaultYear === realYear ? realToday : `${defaultYear}-01-01`;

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
    status: 'local', // 'local' | 'synced' | 'syncing' | 'pending' | 'error'
    lastSyncAt: 0,
    lastError: '',
    pendingCloudPush: false
  };

  let deferredInstallPrompt = null;
  let cloudPushTimer = null;

  // ---------- YEAR DATA ACCESSOR ----------
  function ensureYear(year) {
    const key = String(year);
    if (!appState.years) appState.years = {};
    if (!appState.years[key]) {
      appState.years[key] = createEmptyYearData();
    } else {
      const yd = appState.years[key];
      if (!yd.fund) yd.fund = { carryAcrossMonths: true, months: {} };
      if (!yd.fund.months) yd.fund.months = {};
      for (let m = 1; m <= 12; m++) {
        if (!yd.fund.months[String(m)]) yd.fund.months[String(m)] = { target: 0, days: {} };
        if (!yd.fund.months[String(m)].days) yd.fund.months[String(m)].days = {};
      }
      if (!Array.isArray(yd.dailyTasks)) yd.dailyTasks = [];
      if (!Array.isArray(yd.studies)) yd.studies = [];
      if (!Array.isArray(yd.books)) yd.books = [];
      if (!Array.isArray(yd.otherGoals)) yd.otherGoals = [];
    }
    return appState.years[key];
  }

  // ---------- CORE ROLLOVER CALCULATIONS ----------
  /**
   * Computes exact daily & cumulative reserve fund stats for (year, month, day)
   * Any unpaid amount from prior days (and optionally prior months) rolls into today!
   */
  function computeFundMonthMetrics(year, month, refDay) {
    const yd = ensureYear(year);
    const totalDays = daysInMonth(year, month);
    const mData = yd.fund.months[String(month)];
    const monthTarget = Number(mData.target || 0);
    const baseDaily = monthTarget > 0 ? Math.round(monthTarget / totalDays) : 0;

    // Prior months shortfall if carryAcrossMonths is enabled
    let priorMonthsShortfall = 0;
    if (yd.fund.carryAcrossMonths && month > 1) {
      for (let pm = 1; pm < month; pm++) {
        const pmData = yd.fund.months[String(pm)];
        const pmTarget = Number(pmData.target || 0);
        let pmSaved = 0;
        for (const v of Object.values(pmData.days || {})) pmSaved += Number(v || 0);
        if (pmTarget > pmSaved) {
          priorMonthsShortfall += (pmTarget - pmSaved);
        }
      }
    }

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

    // Rolled-over debt entering clampedDay from previous days + prior months
    const rolledOverFromPast = Math.max(0, (priorMonthsShortfall + cumTargetPrev) - savedBeforeRef);

    // Total needed on clampedDay (before subtracting today's payment)
    const totalDueForDay = Math.max(0, (priorMonthsShortfall + cumTargetRef) - savedBeforeRef);

    // Remaining still needed right now on clampedDay
    const remainingDueToday = Math.max(0, totalDueForDay - savedOnRef);

    // Per-day breakdown for calendar grid
    const dayCells = [];
    let runningSaved = 0;
    for (let d = 1; d <= totalDays; d++) {
      const saved = Number(mData.days[String(d)] || 0);
      const cumTargetD = Math.round((monthTarget * d) / totalDays);
      const dueEnteringD = Math.max(0, (priorMonthsShortfall + cumTargetD) - runningSaved);
      runningSaved += saved;
      const shortfallAfterD = Math.max(0, (priorMonthsShortfall + cumTargetD) - runningSaved);
      dayCells.push({
        day: d,
        dateStr: makeYMD(year, month, d),
        saved,
        dueEnteringD,
        shortfallAfterD
      });
    }

    return {
      year,
      month,
      totalDays,
      monthTarget,
      baseDaily,
      priorMonthsShortfall,
      totalSavedInMonth,
      monthRemaining: Math.max(0, monthTarget - totalSavedInMonth),
      clampedDay,
      savedOnRef,
      rolledOverFromPast,
      totalDueForDay,
      remainingDueToday,
      dayCells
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

  /**
   * Evaluates rollover status for a Study Goal or Book relative to refDate (YYYY-MM-DD)
   */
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
          ? `✅ Hoàn thành ${fmtDateShort(finishDate)} (sau +${lateDays} ngày cộng dồn)`
          : `✅ Hoàn thành đúng hạn (${fmtDateShort(finishDate)})`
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
        badgeText: `🔥 Tự động cộng dồn +${over} ngày (Hạn gốc: ${fmtDateShort(item.deadlineDate)})`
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
        badgeText: left === 0 ? '⏰ Hạn cuối hôm nay!' : `🟢 Đang trong hạn (còn ${left} ngày)`
      };
    }

    const untilStart = diffDays(refDate, item.startDate);
    return {
      state: 'upcoming',
      isActiveToday: false,
      isRollover: false,
      rolloverDays: 0,
      badgeClass: 'badge-active',
      badgeText: `⏳ Sắp tới (bắt đầu sau ${untilStart} ngày)`
    };
  }

  function getTasksForDate(year, dateStr) {
    const yd = ensureYear(year);
    return yd.dailyTasks
      .filter((t) => {
        if (t.date === dateStr) return true;
        // Auto-rollover unfinished tasks from earlier dates into activeDate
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

  // ---------- PERSISTENCE & SYNC ENGINE ----------
  function saveUiPrefs() {
    try {
      localStorage.setItem(UI_PREF_KEY, JSON.stringify(uiPrefs));
    } catch (_) {}
  }

  function loadUiPrefs() {
    try {
      const raw = localStorage.getItem(UI_PREF_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        uiPrefs = { ...uiPrefs, ...parsed };
      }
    } catch (_) {}
  }

  function saveCloudConfig() {
    try {
      localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cloudConfig));
    } catch (_) {}
  }

  function loadCloudConfig() {
    try {
      const raw = localStorage.getItem(CLOUD_CFG_KEY);
      if (raw) {
        cloudConfig = { ...cloudConfig, ...JSON.parse(raw) };
      }
    } catch (_) {}
  }

  function saveLocalState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch (err) {
      showToast('Cảnh báo bộ nhớ trình duyệt: ' + err.message, 'warn');
    }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.years) {
          appState = parsed;
        }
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
      const authQuery = cloudConfig.firebaseSecret
        ? `?auth=${encodeURIComponent(cloudConfig.firebaseSecret.trim())}`
        : '';
      const res = await fetch(`${base}/goalos/${key}.json${authQuery}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
      return await res.json();
    }

    if (cloudConfig.provider === 'supabase') {
      const base = String(cloudConfig.supabaseUrl || '').trim().replace(/\/+$/, '');
      const anon = String(cloudConfig.supabaseAnonKey || '').trim();
      if (!base || !anon) throw new Error('Chưa nhập đủ Supabase URL & Publishable Key');
      const headers = {
        apikey: anon,
        'x-sync-key': key
      };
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
        const authQuery = cloudConfig.firebaseSecret
          ? `?auth=${encodeURIComponent(cloudConfig.firebaseSecret.trim())}`
          : '';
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
          body: JSON.stringify({
            id: key,
            payload: appState,
            updated_at: appState.updatedAt
          })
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

  async function syncFromCloudIfNewer(silent = true) {
    if (!cloudConfig.enabled || !navigator.onLine) return false;
    try {
      if (syncRuntime.pendingCloudPush) {
        await cloudPush();
        return true;
      }
      const remote = await cloudPull();
      if (remote && remote.years && Number(remote.updatedAt || 0) > Number(appState.updatedAt || 0)) {
        appState = remote;
        ensureYear(uiPrefs.selectedYear);
        saveLocalState();
        await pushToLocalServer();
        syncRuntime.status = 'synced';
        syncRuntime.lastSyncAt = Date.now();
        updateSyncIndicators();
        renderAll();
        if (!silent) showToast('Đã cập nhật dữ liệu mới nhất từ Cloud!', 'success');
        return true;
      } else if (!remote && Number(appState.updatedAt || 0) > 0) {
        // Cloud is empty, upload local data
        await cloudPush();
      } else {
        syncRuntime.status = 'synced';
        syncRuntime.lastSyncAt = Date.now();
        syncRuntime.lastError = '';
        updateSyncIndicators();
        if (!silent) showToast('Dữ liệu giữa máy và Cloud đã đồng bộ mới nhất!', 'success');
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
      cloudPushTimer = setTimeout(() => {
        cloudPush();
      }, 500);
    }

    if (toastMsg) showToast(toastMsg, 'success');
    renderAll();
  }

  function updateSyncIndicators() {
    const dot1 = document.getElementById('syncDotSidebar');
    const dot2 = document.getElementById('syncDotTop');
    const txtSide = document.getElementById('syncTextSidebar');
    const txtTop = document.getElementById('syncLabelTop');
    if (!dot1 || !dot2) return;

    let cls = 'sync-dot';
    let labelTop = 'Chế độ Local';
    let labelSide = 'Liên kết Điện thoại & Cloud';

    if (cloudConfig.enabled) {
      if (syncRuntime.status === 'synced') {
        cls = 'sync-dot';
        labelTop = 'Cloud 4G: Đã đồng bộ';
        labelSide = 'Cloud 4G đang hoạt động';
      } else if (syncRuntime.status === 'syncing' || syncRuntime.status === 'pending') {
        cls = 'sync-dot pending';
        labelTop = 'Đang đồng bộ Cloud...';
        labelSide = 'Đang đồng bộ Cloud...';
      } else if (syncRuntime.status === 'error') {
        cls = 'sync-dot error';
        labelTop = 'Lỗi Cloud (Đã lưu Local)';
        labelSide = 'Kiểm tra cài đặt Cloud';
      }
    } else if (serverInfo.available) {
      cls = 'sync-dot';
      labelTop = 'Local PC + Wi-Fi';
    }

    dot1.className = cls;
    dot2.className = cls;
    txtTop.textContent = labelTop;
    txtSide.textContent = labelSide;
  }

  // ---------- QR PAIRING HASH / QUERY HANDLER ----------
  function isStandaloneApp() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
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
    let b64 = '';
    if (hash.startsWith('#pair=')) {
      b64 = hash.slice(6);
    } else if (params.get('pair')) {
      b64 = params.get('pair');
    }
    if (!b64) return false;
    try {
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const cfg = JSON.parse(jsonStr);
      if (cfg && (cfg.firebaseUrl || cfg.supabaseUrl)) {
        cloudConfig = { ...cloudConfig, ...cfg, enabled: true };
        saveCloudConfig();
        history.replaceState(null, '', window.location.pathname);
        showToast('🎉 Đã tự động nhận cấu hình Cloud! Đang tải dữ liệu...', 'success');
        return true;
      }
    } catch (err) {
      showToast('Mã liên kết QR không hợp lệ: ' + err.message, 'error');
    }
    return false;
  }

  function buildPairingPayloadB64() {
    const payload = {
      provider: cloudConfig.provider,
      firebaseUrl: cloudConfig.firebaseUrl,
      firebaseSecret: cloudConfig.firebaseSecret,
      supabaseUrl: cloudConfig.supabaseUrl,
      supabaseAnonKey: cloudConfig.supabaseAnonKey,
      syncId: cloudConfig.syncId,
      mobileWebUrl: cloudConfig.mobileWebUrl
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  }

  function buildPairingUrl(useQueryParam = false) {
    const baseUrl = (cloudConfig.mobileWebUrl || '').trim() || serverInfo.lanUrl || window.location.origin + window.location.pathname;
    const cleanBase = baseUrl.replace(/[?#].*$/, '');
    if (!cloudConfig.enabled) return cleanBase;
    const b64 = buildPairingPayloadB64();
    return useQueryParam ? `${cleanBase}?pair=${encodeURIComponent(b64)}` : `${cleanBase}#pair=${b64}`;
  }

  // ---------- TOAST & MODAL HELPERS ----------
  function showToast(msg, type = 'info') {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function openModal(html) {
    const backdrop = document.getElementById('modalBackdrop');
    const card = document.getElementById('modalCard');
    card.innerHTML = html;
    backdrop.classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.add('hidden');
  }

  // ---------- YEAR & HEADER CONTROLS ----------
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

    // Adjust activeDate into selected year sensibly
    const realParts = parseYMD(realToday);
    if (y === realParts.y) {
      activeDate = realToday;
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
    saveUiPrefs();
  }

  // ---------- NAVIGATION & BADGES ----------
  const TAB_META = {
    dashboard: {
      title: 'Tổng quan Hôm nay',
      sub: 'Tất cả tiền tích lũy, công việc, học vấn và sách cần hoàn thành trong ngày (kèm khoản cộng dồn)'
    },
    fund: {
      title: 'Quản lý Quỹ dự phòng',
      sub: 'Mục tiêu tích lũy theo tháng chia đều mỗi ngày — hôm nay chưa tích tự động cộng dồn sang ngày hôm sau'
    },
    work: {
      title: 'Quản lý Công việc & Học vấn',
      sub: 'Gồm 2 chức năng: Lịch Task hàng ngày và Mục tiêu Học vấn tự động cộng dồn ngày đến khi hoàn thành'
    },
    books: {
      title: 'Quản lý Đọc sách',
      sub: 'Đặt khoảng ngày đọc cho từng cuốn sách — quá hạn chưa xong tự động cộng dồn tiếp vào hôm nay'
    },
    other: {
      title: 'Các mục tiêu khác & Chi phí đầu tư',
      sub: 'Quản lý các mục tiêu lớn trong năm, hạn hoàn thành, mức ưu tiên và số tiền cần đầu tư'
    }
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
    document.getElementById('pageTitle').textContent = `${meta.title} (${y})`;
    document.getElementById('pageSubtitle').textContent = meta.sub;

    document.querySelectorAll('.nav-item, .bnav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === uiPrefs.activeTab);
    });

    // Badges calculation
    const fundMetrics = computeFundMonthMetrics(y, m, d);
    const todayTasks = getTasksForDate(y, activeDate).filter((t) => !t.completed);
    const activeStudies = yd.studies.filter((s) => evaluateRangeItemStatus(s, activeDate).isActiveToday);
    const activeBooks = yd.books.filter((b) => evaluateRangeItemStatus(b, activeDate).isActiveToday);
    const openOther = yd.otherGoals.filter((g) => !g.completed);

    const totalTodayActionCount =
      (fundMetrics.remainingDueToday > 0 ? 1 : 0) +
      todayTasks.length +
      activeStudies.length +
      activeBooks.length;

    document.getElementById('badgeDashboard').textContent = totalTodayActionCount > 0 ? totalTodayActionCount : '';
    document.getElementById('badgeFund').textContent =
      fundMetrics.remainingDueToday > 0 ? fmtCompactVND(fundMetrics.remainingDueToday) : '';
    document.getElementById('badgeWork').textContent =
      todayTasks.length + activeStudies.length > 0 ? todayTasks.length + activeStudies.length : '';
    document.getElementById('badgeBooks').textContent = activeBooks.length > 0 ? activeBooks.length : '';
    document.getElementById('badgeOther').textContent = openOther.length > 0 ? openOther.length : '';
  }

  // ---------- VIEW 1: DASHBOARD (TỔNG QUAN HÔM NAY) ----------
  function renderDashboardView() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const { m, d } = parseYMD(activeDate);

    const fundM = computeFundMonthMetrics(y, m, d);
    const annualFund = computeAnnualFundSummary(y);
    const todayTasks = getTasksForDate(y, activeDate);
    const pendingTasks = todayTasks.filter((t) => !t.completed);

    const activeStudies = yd.studies
      .map((s) => ({ item: s, st: evaluateRangeItemStatus(s, activeDate) }))
      .filter((x) => x.st.isActiveToday)
      .sort((a, b) => b.st.rolloverDays - a.st.rolloverDays);

    const activeBooks = yd.books
      .map((b) => ({ item: b, st: evaluateRangeItemStatus(b, activeDate) }))
      .filter((x) => x.st.isActiveToday)
      .sort((a, b) => b.st.rolloverDays - a.st.rolloverDays);

    const openOther = yd.otherGoals.filter((g) => !g.completed);
    const totalInvestNeeded = yd.otherGoals.reduce((acc, g) => acc + Number(g.investmentCost || 0), 0);
    const totalInvestPrepared = yd.otherGoals.reduce((acc, g) => acc + Number(g.preparedAmount || 0), 0);

    const plat = detectMobilePlatform();
    const showMobileInstallBanner = plat.isMobile && !isStandaloneApp();

    return `
      ${showMobileInstallBanner ? `
        <section class="card" style="border:2px solid var(--primary);background:linear-gradient(135deg, rgba(79,70,229,0.28), rgba(16,185,129,0.2))">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
            <div>
              <div style="font-weight:800;font-size:1.02rem">📲 Cài đặt thành App trên Màn hình chính Điện thoại</div>
              <div style="font-size:0.81rem;color:var(--text-muted);margin-top:2px">
                ${plat.isInAppWebView
                  ? '⚠️ Bạn đang mở trong trình duyệt phụ (Zalo/QR). Bấm nút bên cạnh để mở bằng Safari/Chrome và cài thành App!'
                  : 'Mở full màn hình như ứng dụng thật, có icon riêng ngoài màn hình chính và chạy mượt cả khi mất mạng.'}
              </div>
            </div>
            <button type="button" class="btn btn-primary" data-action="create-shortcut">
              📲 Cài thành App ngay
            </button>
          </div>
        </section>
      ` : ''}

      <section class="hero-banner">
        <div>
          <div class="hero-title">🎯 Bảng Điều Khiển Năm ${y} — ${esc(fmtDateHuman(activeDate))}</div>
          <div class="hero-desc">
            Mọi khoản tiền chưa tích, bài học quá hạn và sách chưa đọc xong đều được tự động cộng dồn trực tiếp vào ngày đang xem.
          </div>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary btn-sm" data-action="open-sync">📱 Liên kết Điện thoại / 4G</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="create-shortcut">🖥️ Đưa ra Màn hình chính</button>
        </div>
      </section>

      <section class="grid-4">
        <div class="stat-card">
          <span class="stat-label">💰 Cần tích quỹ hôm nay (${fmtDateShort(activeDate)})</span>
          <span class="stat-value ${fundM.remainingDueToday > 0 ? 'warn' : 'money'}">${fmtVND(fundM.remainingDueToday)}</span>
          <span class="stat-note">
            ${fundM.rolledOverFromPast > 0
              ? `Gồm ${fmtVND(fundM.rolledOverFromPast)} cộng dồn ngày trước`
              : fundM.monthTarget > 0
                ? `Đã tích cả năm: ${fmtVND(annualFund.annualSaved)}`
                : 'Chưa đặt mục tiêu quỹ tháng này'}
          </span>
        </div>

        <div class="stat-card">
          <span class="stat-label">📋 Task công việc hôm nay</span>
          <span class="stat-value primary">${todayTasks.length - pendingTasks.length}/${todayTasks.length}</span>
          <span class="stat-note">${pendingTasks.length > 0 ? `Còn ${pendingTasks.length} việc cần hoàn thành` : 'Đã xong hết việc trong ngày!'}</span>
        </div>

        <div class="stat-card">
          <span class="stat-label">🎓 Học vấn & 📚 Đọc sách hôm nay</span>
          <span class="stat-value">${activeStudies.length} học • ${activeBooks.length} sách</span>
          <span class="stat-note">
            ${activeStudies.filter((x) => x.st.isRollover).length + activeBooks.filter((x) => x.st.isRollover).length > 0
              ? `🔥 Có ${activeStudies.filter((x) => x.st.isRollover).length + activeBooks.filter((x) => x.st.isRollover).length} mục đang cộng dồn quá hạn`
              : 'Tất cả đang đúng tiến độ'}
          </span>
        </div>

        <div class="stat-card">
          <span class="stat-label">🎯 Vốn đầu tư Mục tiêu khác (${y})</span>
          <span class="stat-value money">${fmtCompactVND(totalInvestNeeded)}</span>
          <span class="stat-note">${openOther.length} mục tiêu đang mở • Đã chuẩn bị ${fmtCompactVND(totalInvestPrepared)}</span>
        </div>
      </section>

      <section class="grid-2">
        <!-- QUỸ DỰ PHÒNG HÔM NAY -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">💰 Quỹ Dự Phòng — Tháng ${m}/${y}</div>
              <div class="card-sub">
                ${fundM.monthTarget > 0
                  ? `Mục tiêu tháng: ${fmtVND(fundM.monthTarget)} (~${fmtVND(fundM.baseDaily)}/ngày)`
                  : 'Hãy nhập số tiền cần tích trong tháng để chia tự động mỗi ngày'}
              </div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-goto-tab="fund">Chi tiết tháng →</button>
          </div>

          ${fundM.monthTarget === 0 ? `
            <div class="empty-state">
              Bạn chưa đặt mục tiêu tích lũy cho Tháng ${m}/${y}.<br/>
              <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" data-goto-tab="fund">Thiết lập Quỹ dự phòng ngay</button>
            </div>
          ` : `
            <div class="fund-due-box">
              <div>
                <div style="font-size:0.78rem;color:var(--text-muted);font-weight:600">SỐ TIỀN PHẢI TÍCH NGÀY ${fmtDateShort(activeDate)}</div>
                <div style="font-size:1.55rem;font-weight:800;color:${fundM.remainingDueToday > 0 ? 'var(--warning)' : 'var(--success)'}">
                  ${fundM.remainingDueToday > 0 ? fmtVND(fundM.remainingDueToday) : '✅ Đã tích đủ hôm nay!'}
                </div>
                <div style="font-size:0.77rem;color:var(--text-muted);margin-top:2px">
                  Đã tích hôm nay: <strong>${fmtVND(fundM.savedOnRef)}</strong>
                  ${fundM.rolledOverFromPast > 0 ? ` • Cộng dồn từ ngày trước: <strong style="color:var(--danger)">+${fmtVND(fundM.rolledOverFromPast)}</strong>` : ''}
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${fundM.remainingDueToday > 0 ? `
                  <button type="button" class="btn btn-success btn-sm" data-action="fund-pay-full-today">
                    ✓ Tích đủ ${fmtVND(fundM.remainingDueToday)}
                  </button>
                ` : ''}
                <button type="button" class="btn btn-outline btn-sm" data-action="fund-edit-day" data-day="${d}" data-month="${m}">
                  ✎ Nhập số tiền khác
                </button>
              </div>
            </div>
            <div style="margin-top:14px">
              <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:5px;color:var(--text-muted)">
                <span>Tiến độ Tháng ${m}: ${fmtVND(fundM.totalSavedInMonth)} / ${fmtVND(fundM.monthTarget)}</span>
                <span>${Math.min(100, Math.round((fundM.totalSavedInMonth / fundM.monthTarget) * 100))}%</span>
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
              <div class="card-title">📋 Lịch Task Ngày ${fmtDateShort(activeDate)}</div>
              <div class="card-sub">Thêm nhanh việc cần làm hôm nay</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-goto-tab="work" data-work-sub="tasks">Quản lý lịch →</button>
          </div>

          <form id="formQuickTask" style="display:flex;gap:8px;margin-bottom:12px">
            <input type="text" class="input" name="title" placeholder="Nhập nhanh task hôm nay (VD: Họp nhóm 9h)..." required />
            <button type="submit" class="btn btn-primary">+ Thêm</button>
          </form>

          <div class="item-list">
            ${todayTasks.length === 0 ? `<div class="empty-state">Chưa có task nào cho ngày ${fmtDateShort(activeDate)}.</div>` :
              todayTasks.slice(0, 5).map((t) => `
                <div class="item-row ${t.completed ? 'is-completed' : ''} ${t.rolledDays > 0 ? 'is-rollover' : ''}">
                  <div class="item-left">
                    <button type="button" class="check-circle ${t.completed ? 'checked' : ''}" data-action="toggle-task" data-id="${t.id}">
                      ${t.completed ? '✓' : ''}
                    </button>
                    <div class="item-body">
                      <div class="item-title">${esc(t.title)}</div>
                      <div class="item-meta">
                        ${t.timeSlot ? `<span>🕒 ${esc(t.timeSlot)}</span>` : ''}
                        ${t.rolledDays > 0 ? `<span class="badge badge-rollover">🔥 Cộng dồn từ ${fmtDateShort(t.date)} (+${t.rolledDays} ngày)</span>` : ''}
                      </div>
                    </div>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>
      </section>

      <section class="grid-2">
        <!-- HỌC VẤN CẦN LÀM HÔM NAY -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">🎓 Việc Học Cần Làm Hôm Nay</div>
              <div class="card-sub">Tự động giữ lại & cộng dồn ngày nếu quá hạn chưa xong</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-goto-tab="work" data-work-sub="study">Tất cả việc học →</button>
          </div>
          <div class="item-list">
            ${activeStudies.length === 0
              ? `<div class="empty-state">Không có việc học nào đang mở hoặc quá hạn trong ngày hôm nay.</div>`
              : activeStudies.map(({ item, st }) => `
                <div class="item-row ${st.isRollover ? 'is-rollover' : ''}">
                  <div class="item-left">
                    <button type="button" class="check-circle" data-action="toggle-study" data-id="${item.id}" title="Đánh dấu hoàn thành"></button>
                    <div class="item-body">
                      <div class="item-title">${esc(item.title)}</div>
                      <div class="item-meta">
                        <span>📅 ${fmtDateShort(item.startDate)} → ${fmtDateShort(item.deadlineDate)}</span>
                        <span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span>
                      </div>
                    </div>
                  </div>
                  <button type="button" class="btn btn-success btn-sm" data-action="toggle-study" data-id="${item.id}">Xong</button>
                </div>
              `).join('')}
          </div>
        </div>

        <!-- SÁCH ĐANG ĐỌC HÔM NAY -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">📚 Sách Đang Đọc Hôm Nay</div>
              <div class="card-sub">Sách trong lịch đọc hoặc quá hạn tự động cộng dồn vào hôm nay</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-goto-tab="books">Tủ sách ${y} →</button>
          </div>
          <div class="item-list">
            ${activeBooks.length === 0
              ? `<div class="empty-state">Chưa có quyển sách nào đang trong lịch đọc hôm nay.</div>`
              : activeBooks.map(({ item, st }) => `
                <div class="item-row ${st.isRollover ? 'is-rollover' : ''}">
                  <div class="item-left">
                    <button type="button" class="check-circle" data-action="toggle-book" data-id="${item.id}" title="Đánh dấu đã đọc xong"></button>
                    <div class="item-body">
                      <div class="item-title">📖 ${esc(item.title)}</div>
                      <div class="item-meta">
                        <span>📅 ${fmtDateShort(item.startDate)} → ${fmtDateShort(item.deadlineDate)}</span>
                        <span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span>
                      </div>
                    </div>
                  </div>
                  <button type="button" class="btn btn-success btn-sm" data-action="toggle-book" data-id="${item.id}">Đọc xong</button>
                </div>
              `).join('')}
          </div>
        </div>
      </section>

      <!-- MỤC TIÊU KHÁC SUMMARY -->
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🎯 Các Mục Tiêu Khác Năm ${y}</div>
            <div class="card-sub">Tổng vốn cần đầu tư: <strong>${fmtVND(totalInvestNeeded)}</strong> (Còn thiếu vốn: <strong>${fmtVND(Math.max(0, totalInvestNeeded - totalInvestPrepared))}</strong>)</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-goto-tab="other">+ Quản lý & Thêm mục tiêu</button>
        </div>
        ${openOther.length === 0
          ? `<div class="empty-state">Chưa có mục tiêu khác nào đang mở trong năm ${y}. Bấm "+ Quản lý & Thêm mục tiêu" để lên kế hoạch!</div>`
          : `<div class="grid-3">
              ${openOther.slice(0, 3).map((g) => {
                const over = activeDate > g.deadlineDate ? diffDays(g.deadlineDate, activeDate) : 0;
                const left = activeDate <= g.deadlineDate ? diffDays(activeDate, g.deadlineDate) : 0;
                return `
                  <div class="stat-card" style="justify-content:space-between">
                    <div>
                      <div style="display:flex;justify-content:space-between;gap:6px;align-items:center">
                        <span class="badge badge-active">${esc(g.category || 'Mục tiêu')}</span>
                        <span class="badge ${over > 0 ? 'badge-rollover' : 'badge-warn'}">
                          ${over > 0 ? `🔥 Trễ +${over} ngày` : `Hạn ${fmtDateShort(g.deadlineDate)} (${left} ngày)`}
                        </span>
                      </div>
                      <div style="font-weight:800;font-size:1rem;margin-top:8px">${esc(g.title)}</div>
                    </div>
                    <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border-color);font-size:0.8rem">
                      💰 Đầu tư: <strong style="color:var(--warning)">${fmtVND(g.investmentCost)}</strong>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`
        }
      </section>
    `;
  }

  // ---------- VIEW 2: QUỸ DỰ PHÒNG (RESERVE FUND) ----------
  function renderFundView() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const activeParts = parseYMD(activeDate);
    const selMonth = Number(uiPrefs.fundMonth || activeParts.m || 1);
    const refDay = (activeParts.y === y && activeParts.m === selMonth)
      ? activeParts.d
      : (y === activeParts.y && selMonth < activeParts.m ? daysInMonth(y, selMonth) : 1);

    const fm = computeFundMonthMetrics(y, selMonth, refDay);
    const annual = computeAnnualFundSummary(y);

    let monthPillsHtml = '';
    for (let m = 1; m <= 12; m++) {
      const md = yd.fund.months[String(m)];
      const t = Number(md.target || 0);
      let s = 0;
      for (const v of Object.values(md.days || {})) s += Number(v || 0);
      const pct = t > 0 ? Math.min(100, Math.round((s / t) * 100)) : 0;
      monthPillsHtml += `
        <button type="button" class="month-pill ${m === selMonth ? 'active' : ''}" data-action="select-fund-month" data-month="${m}">
          <div class="month-pill-name">
            <span>Tháng ${m}</span>
            <span style="color:${pct >= 100 && t > 0 ? 'var(--success)' : 'var(--text-muted)'}">${t > 0 ? pct + '%' : '--'}</span>
          </div>
          <div class="month-pill-sub">${t > 0 ? `${fmtCompactVND(s)} / ${fmtCompactVND(t)}` : 'Chưa đặt mức'}</div>
        </button>
      `;
    }

    return `
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🏦 Tổng Quỹ Dự Phòng Năm ${y}</div>
            <div class="card-sub">Đã tích lũy: <strong>${fmtVND(annual.annualSaved)}</strong> / Mục tiêu năm: <strong>${fmtVND(annual.annualTarget)}</strong> (${annual.pct}%)</div>
          </div>
          <label class="checkbox-row">
            <input type="checkbox" id="chkCarryMonths" ${yd.fund.carryAcrossMonths ? 'checked' : ''} />
            <span>Cộng dồn tiền thiếu tháng trước sang tháng sau</span>
          </label>
        </div>
        <div class="progress-track" style="margin-bottom:16px">
          <div class="progress-fill" style="width:${annual.pct}%"></div>
        </div>
        <div class="month-strip">${monthPillsHtml}</div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">⚙️ Cấu Hình & Tích Lũy Tháng ${selMonth}/${y} (${fm.totalDays} ngày)</div>
            <div class="card-sub">Điền số tiền phải tích trong Tháng ${selMonth} — hệ thống tự chia đều cho ${fm.totalDays} ngày và cộng dồn nếu bỏ lỡ</div>
          </div>
        </div>

        <form id="formMonthTarget" class="form-grid" style="align-items:end;margin-bottom:16px">
          <div class="field">
            <label>Số tiền mục tiêu Tháng ${selMonth}/${y} (VNĐ)</label>
            <input type="text" inputmode="numeric" class="input money-input" id="inputMonthTarget"
              value="${fm.monthTarget > 0 ? fm.monthTarget.toLocaleString('vi-VN') : ''}"
              placeholder="VD: 3.000.000" />
            <div class="preset-chips">
              ${[1000000, 2000000, 3000000, 5000000, 10000000].map((v) =>
                `<button type="button" class="chip-btn" data-action="preset-fund" data-val="${v}">${fmtCompactVND(v)}</button>`
              ).join('')}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;padding-bottom:2px">
            <button type="submit" class="btn btn-primary">💾 Lưu mức Tháng ${selMonth}</button>
            <button type="button" class="btn btn-outline" id="btnApplyAllMonths">Áp dụng mức này cho cả 12 tháng</button>
          </div>
        </form>

        <div class="grid-4" style="margin-bottom:16px">
          <div class="stat-card">
            <span class="stat-label">Định mức gốc mỗi ngày</span>
            <span class="stat-value primary">${fmtVND(fm.baseDaily)}</span>
            <span class="stat-note">Chia cho ${fm.totalDays} ngày trong Tháng ${selMonth}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Đã tích trong Tháng ${selMonth}</span>
            <span class="stat-value money">${fmtVND(fm.totalSavedInMonth)}</span>
            <span class="stat-note">Còn lại cả tháng: ${fmtVND(fm.monthRemaining)}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Cộng dồn từ trước Ngày ${fm.clampedDay}/${selMonth}</span>
            <span class="stat-value ${fm.rolledOverFromPast > 0 ? 'danger' : ''}">${fmtVND(fm.rolledOverFromPast)}</span>
            <span class="stat-note">${fm.priorMonthsShortfall > 0 ? `(Gồm ${fmtVND(fm.priorMonthsShortfall)} nợ tháng trước)` : 'Các ngày trước chưa tích đủ'}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Cần tích Ngày ${fm.clampedDay}/${selMonth}/${y}</span>
            <span class="stat-value ${fm.remainingDueToday > 0 ? 'warn' : 'money'}">${fmtVND(fm.remainingDueToday)}</span>
            <span class="stat-note">Đã tích ngày ${fm.clampedDay}/${selMonth}: ${fmtVND(fm.savedOnRef)}</span>
          </div>
        </div>

        ${fm.monthTarget > 0 ? `
          <div class="fund-due-box" style="margin-bottom:18px">
            <div>
              <div style="font-weight:800;font-size:1.05rem">
                📌 Ngày đang chọn (${String(fm.clampedDay).padStart(2, '0')}/${String(selMonth).padStart(2, '0')}/${y}):
                ${fm.remainingDueToday > 0
                  ? `Cần tích <span style="color:var(--warning)">${fmtVND(fm.remainingDueToday)}</span>`
                  : `<span style="color:var(--success)">Đã hoàn thành định mức hôm nay!</span>`}
              </div>
              <div style="font-size:0.8rem;color:var(--text-muted)">
                Bấm vào ô ngày bất kỳ bên dưới để tích tiền, sửa số tiền, hoặc bỏ tích (hệ thống sẽ tự tính lại khoản cộng dồn sang ngày kế tiếp).
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${fm.remainingDueToday > 0 ? `
                <button type="button" class="btn btn-success" data-action="fund-pay-refday" data-month="${selMonth}" data-day="${fm.clampedDay}" data-add="${fm.remainingDueToday}">
                  ✓ Xác nhận tích đủ ${fmtVND(fm.remainingDueToday)}
                </button>
              ` : ''}
              <button type="button" class="btn btn-outline" data-action="fund-edit-day" data-month="${selMonth}" data-day="${fm.clampedDay}">
                ✎ Sửa tiền Ngày ${fm.clampedDay}/${selMonth}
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
            if (cell.saved > 0) {
              statusTag = cell.shortfallAfterD > 0 ? `Thiếu ${fmtCompactVND(cell.shortfallAfterD)}` : '✓ Đã tích';
            } else if (fm.monthTarget > 0 && cell.dateStr < activeDate && cell.shortfallAfterD > 0) {
              statusTag = '↪ Đã cộng dồn';
            } else if (fm.monthTarget > 0) {
              statusTag = `Mức ~${fmtCompactVND(fm.baseDaily)}`;
            }

            return `
              <button type="button"
                class="day-cell ${isTodayCell ? 'is-today' : ''} ${isPaid ? 'is-paid' : ''} ${isMissed ? 'is-missed' : ''}"
                data-action="fund-edit-day" data-month="${selMonth}" data-day="${cell.day}">
                <div class="day-num-row">
                  <span>Ngày ${cell.day}</span>
                  ${isTodayCell ? `<span class="badge badge-active" style="padding:1px 6px;font-size:0.63rem">Đang xem</span>` : ''}
                </div>
                <div class="day-amt" style="color:${cell.saved > 0 ? 'var(--success)' : isMissed ? 'var(--warning)' : 'var(--text-main)'}">
                  ${cell.saved > 0 ? '+' + fmtCompactVND(cell.saved) : (isTodayCell && fm.remainingDueToday > 0 ? 'Cần ' + fmtCompactVND(fm.remainingDueToday) : '0 ₫')}
                </div>
                <div class="day-status-tag">${esc(statusTag)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  // ---------- VIEW 3: CÔNG VIỆC & HỌC VẤN (2 SUB-FUNCTIONS) ----------
  function renderWorkView() {
    const y = Number(uiPrefs.selectedYear);
    const yd = ensureYear(y);
    const sub = uiPrefs.workSubTab || 'tasks';

    const todayTasks = getTasksForDate(y, activeDate);
    const activeStudyCount = yd.studies.filter((s) => !s.completed).length;

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
        <div class="segmented">
          <button type="button" class="seg-btn ${sub === 'tasks' ? 'active' : ''}" data-action="set-work-sub" data-sub="tasks">
            📋 1. Quản lý Task Hàng Ngày (${todayTasks.filter((t) => !t.completed).length})
          </button>
          <button type="button" class="seg-btn ${sub === 'study' ? 'active' : ''}" data-action="set-work-sub" data-sub="study">
            🎓 2. Quản lý Học Vấn — Tự cộng dồn (${activeStudyCount})
          </button>
        </div>
      </div>

      ${sub === 'tasks' ? renderDailyTasksSection(y, yd, todayTasks) : renderStudySection(y, yd)}
    `;
  }

  function renderDailyTasksSection(y, yd, todayTasks) {
    // Build 7-day strip centered around activeDate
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
      high: { text: 'Ưu tiên Cao', cls: 'badge-rollover' },
      medium: { text: 'Trung bình', cls: 'badge-warn' },
      low: { text: 'Thấp', cls: 'badge-active' }
    };

    return `
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">➕ Thêm Lịch / Task Hàng Ngày</div>
            <div class="card-sub">Lên lịch công việc theo ngày và khung giờ cho năm ${y}</div>
          </div>
        </div>

        <form id="formAddTask" class="form-grid">
          <div class="field" style="grid-column: span 2">
            <label>Tên công việc / Lịch trình *</label>
            <input type="text" class="input" name="title" placeholder="VD: Làm báo cáo tuần, Tập thể dục 30 phút..." required />
          </div>
          <div class="field">
            <label>Ngày thực hiện</label>
            <input type="date" class="input" name="date" value="${activeDate}" required />
          </div>
          <div class="field">
            <label>Khung giờ (tùy chọn)</label>
            <input type="text" class="input" name="timeSlot" placeholder="VD: 08:30 - 10:00" />
          </div>
          <div class="field">
            <label>Mức độ ưu tiên</label>
            <select class="select" name="priority">
              <option value="high">🔥 Cao</option>
              <option value="medium" selected>⚡ Trung bình</option>
              <option value="low">🌱 Thấp</option>
            </select>
          </div>
          <div class="field">
            <label>Ghi chú thêm</label>
            <input type="text" class="input" name="note" placeholder="Chi tiết ngắn (nếu có)..." />
          </div>
          <div class="field full" style="display:flex;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
            <label class="checkbox-row">
              <input type="checkbox" name="autoRollover" checked />
              <span>Tự động cộng dồn sang ngày hôm sau nếu hết ngày chưa hoàn thành</span>
            </label>
            <button type="submit" class="btn btn-primary">+ Thêm vào lịch ngày</button>
          </div>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📅 Danh Sách Task Ngày ${fmtDate(activeDate)}</div>
            <div class="card-sub">Bấm vào các ngày trên thanh tuần để chuyển nhanh lịch từng ngày</div>
          </div>
        </div>

        <div class="week-strip">${weekStripHtml}</div>

        <div class="item-list">
          ${todayTasks.length === 0
            ? `<div class="empty-state">Chưa có task nào cho ngày ${fmtDate(activeDate)}. Hãy thêm lịch ở khung phía trên!</div>`
            : todayTasks.map((t) => {
                const pri = priLabels[t.priority] || priLabels.medium;
                return `
                  <div class="item-row ${t.completed ? 'is-completed' : ''} ${t.rolledDays > 0 ? 'is-rollover' : ''}">
                    <div class="item-left">
                      <button type="button" class="check-circle ${t.completed ? 'checked' : ''}" data-action="toggle-task" data-id="${t.id}">
                        ${t.completed ? '✓' : ''}
                      </button>
                      <div class="item-body">
                        <div class="item-title">${esc(t.title)}</div>
                        <div class="item-meta">
                          ${t.timeSlot ? `<span>🕒 ${esc(t.timeSlot)}</span>` : ''}
                          <span class="badge ${pri.cls}">${pri.text}</span>
                          ${t.rolledDays > 0
                            ? `<span class="badge badge-rollover">🔥 Chưa xong từ ${fmtDateShort(t.date)} (Cộng dồn +${t.rolledDays} ngày)</span>`
                            : ''}
                        </div>
                        ${t.note ? `<div class="item-desc">${esc(t.note)}</div>` : ''}
                      </div>
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn btn-outline btn-sm" data-action="edit-task" data-id="${t.id}">✎ Sửa</button>
                      <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-task" data-id="${t.id}">Xóa</button>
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

    const enriched = yd.studies
      .map((s) => ({ item: s, st: evaluateRangeItemStatus(s, activeDate) }))
      .filter(({ item }) => {
        if (filter === 'active') return !item.completed;
        if (filter === 'done') return item.completed;
        return true;
      })
      .sort((a, b) => {
        if (a.item.completed !== b.item.completed) return a.item.completed ? 1 : -1;
        if (a.st.rolloverDays !== b.st.rolloverDays) return b.st.rolloverDays - a.st.rolloverDays;
        return a.item.deadlineDate.localeCompare(b.item.deadlineDate);
      });

    return `
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🎓 Thêm Mục Tiêu Học Vấn (Có giới hạn ngày & Tự động cộng dồn)</div>
            <div class="card-sub">Đặt ngày bắt đầu và hạn hoàn thành. Nếu hết hạn chưa bấm Hoàn thành, hệ thống tự động cộng dồn tiếp vào các ngày sau cho đến khi xong!</div>
          </div>
        </div>

        <form id="formAddStudy" class="form-grid">
          <div class="field" style="grid-column: span 2">
            <label>Nội dung học tập / Kỹ năng / Môn học *</label>
            <input type="text" class="input" name="title" placeholder="VD: Học xong khóa Tiếng Anh giao tiếp / Ôn xong chương 3..." required />
          </div>
          <div class="field">
            <label>Từ ngày bắt đầu</label>
            <input type="date" class="input" name="startDate" value="${activeDate}" required />
          </div>
          <div class="field">
            <label>Giới hạn ngày hoàn thành *</label>
            <input type="date" class="input" name="deadlineDate" value="${defaultDeadline}" required />
          </div>
          <div class="field full">
            <label>Ghi chú / Link tài liệu học</label>
            <input type="text" class="input" name="note" placeholder="Ghi chú nguồn học hoặc yêu cầu đạt được..." />
          </div>
          <div class="field full" style="display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">+ Thêm việc học</button>
          </div>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📚 Danh Sách Học Vấn Năm ${y}</div>
            <div class="card-sub">Tính trạng thái cộng dồn theo ngày đang xem (${fmtDate(activeDate)})</div>
          </div>
          <div class="segmented">
            <button type="button" class="seg-btn ${filter === 'active' ? 'active' : ''}" data-action="set-study-filter" data-filter="active">Đang học & Cộng dồn</button>
            <button type="button" class="seg-btn ${filter === 'done' ? 'active' : ''}" data-action="set-study-filter" data-filter="done">Đã hoàn thành</button>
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
                      <button type="button" class="check-circle ${item.completed ? 'checked' : ''}" data-action="toggle-study" data-id="${item.id}">
                        ${item.completed ? '✓' : ''}
                      </button>
                      <div class="item-body">
                        <div class="item-title">${esc(item.title)}</div>
                        <div class="item-meta">
                          <span>📅 Kế hoạch gốc: ${fmtDate(item.startDate)} → ${fmtDate(item.deadlineDate)} (${origSpan} ngày)</span>
                          <span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span>
                        </div>
                        ${item.note ? `<div class="item-desc">${esc(item.note)}</div>` : ''}
                      </div>
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn ${item.completed ? 'btn-outline' : 'btn-success'} btn-sm" data-action="toggle-study" data-id="${item.id}">
                        ${item.completed ? 'Mở lại' : '✓ Hoàn thành'}
                      </button>
                      <button type="button" class="btn btn-outline btn-sm" data-action="edit-study" data-id="${item.id}">✎ Sửa</button>
                      <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-study" data-id="${item.id}">Xóa</button>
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
    const defaultBookEnd = addDays(activeDate, 4); // e.g. Hôm nay mùng 1 -> mùng 5 (5 ngày)

    const allWithStatus = yd.books.map((b) => ({ item: b, st: evaluateRangeItemStatus(b, activeDate) }));
    const doneCount = allWithStatus.filter((x) => x.item.completed).length;
    const rolloverCount = allWithStatus.filter((x) => x.st.isRollover).length;
    const readingCount = allWithStatus.filter((x) => !x.item.completed).length;

    const filtered = allWithStatus
      .filter(({ item }) => {
        if (filter === 'active') return !item.completed;
        if (filter === 'done') return item.completed;
        return true;
      })
      .sort((a, b) => {
        if (a.item.completed !== b.item.completed) return a.item.completed ? 1 : -1;
        if (a.st.rolloverDays !== b.st.rolloverDays) return b.st.rolloverDays - a.st.rolloverDays;
        return a.item.deadlineDate.localeCompare(b.item.deadlineDate);
      });

    return `
      <section class="grid-3">
        <div class="stat-card">
          <span class="stat-label">📖 Đang đọc / Chưa xong</span>
          <span class="stat-value primary">${readingCount} quyển</span>
          <span class="stat-note">Tự động theo dõi đến khi đọc xong</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">🔥 Đang bị cộng dồn quá hạn</span>
          <span class="stat-value ${rolloverCount > 0 ? 'danger' : ''}">${rolloverCount} quyển</span>
          <span class="stat-note">Tự động chuyển tiếp vào ngày hôm nay</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">✅ Đã đọc xong trong năm ${y}</span>
          <span class="stat-value money">${doneCount} quyển</span>
          <span class="stat-note">Tổng số sách trong năm: ${yd.books.length}</span>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">➕ Thêm Sách Mới & Khoảng Ngày Đọc</div>
            <div class="card-sub">Ví dụ: Từ hôm nay (${fmtDateShort(activeDate)}) đến ${fmtDateShort(defaultBookEnd)} đọc xong 1 quyển — nếu chưa hoàn thành sẽ tự động cộng dồn ngày!</div>
          </div>
        </div>

        <form id="formAddBook" class="form-grid">
          <div class="field" style="grid-column: span 2">
            <label>Tên quyển sách *</label>
            <input type="text" class="input" name="title" placeholder="VD: Nhà Giả Kim, Đắc Nhân Tâm, Atomic Habits..." required />
          </div>
          <div class="field">
            <label>Tác giả / Thể loại (tùy chọn)</label>
            <input type="text" class="input" name="author" placeholder="VD: James Clear" />
          </div>
          <div class="field">
            <label>Bắt đầu đọc từ ngày</label>
            <input type="date" class="input" name="startDate" value="${activeDate}" required />
          </div>
          <div class="field">
            <label>Đến ngày (Hạn hoàn thành) *</label>
            <input type="date" class="input" name="deadlineDate" value="${defaultBookEnd}" required />
          </div>
          <div class="field">
            <label>Ghi chú / Bài học tâm đắc</label>
            <input type="text" class="input" name="note" placeholder="Ý chính hoặc mục tiêu đọc cuốn này..." />
          </div>
          <div class="field full" style="display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">+ Thêm vào lịch đọc sách</button>
          </div>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📚 Tủ Sách Mục Tiêu Năm ${y}</div>
            <div class="card-sub">Trạng thái tính tới ngày ${fmtDate(activeDate)}</div>
          </div>
          <div class="segmented">
            <button type="button" class="seg-btn ${filter === 'active' ? 'active' : ''}" data-action="set-book-filter" data-filter="active">Đang đọc & Cộng dồn</button>
            <button type="button" class="seg-btn ${filter === 'done' ? 'active' : ''}" data-action="set-book-filter" data-filter="done">Đã đọc xong</button>
            <button type="button" class="seg-btn ${filter === 'all' ? 'active' : ''}" data-action="set-book-filter" data-filter="all">Tất cả</button>
          </div>
        </div>

        <div class="item-list">
          ${filtered.length === 0
            ? `<div class="empty-state">Chưa có quyển sách nào ở mục này. Hãy thêm quyển sách đầu tiên của bạn!</div>`
            : filtered.map(({ item, st }) => {
                const plannedDays = Math.max(1, diffDays(item.startDate, item.deadlineDate) + 1);
                return `
                  <div class="item-row ${item.completed ? 'is-completed' : ''} ${st.isRollover ? 'is-rollover' : ''}">
                    <div class="item-left">
                      <button type="button" class="check-circle ${item.completed ? 'checked' : ''}" data-action="toggle-book" data-id="${item.id}">
                        ${item.completed ? '✓' : ''}
                      </button>
                      <div class="item-body">
                        <div class="item-title">📖 ${esc(item.title)} ${item.author ? `<span style="font-weight:500;color:var(--text-muted)">— ${esc(item.author)}</span>` : ''}</div>
                        <div class="item-meta">
                          <span>📅 Lịch đọc: ${fmtDate(item.startDate)} → ${fmtDate(item.deadlineDate)} (${plannedDays} ngày)</span>
                          <span class="badge ${st.badgeClass}">${esc(st.badgeText)}</span>
                        </div>
                        ${item.note ? `<div class="item-desc">${esc(item.note)}</div>` : ''}
                      </div>
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn ${item.completed ? 'btn-outline' : 'btn-success'} btn-sm" data-action="toggle-book" data-id="${item.id}">
                        ${item.completed ? 'Đọc lại' : '✓ Đã đọc xong'}
                      </button>
                      <button type="button" class="btn btn-outline btn-sm" data-action="edit-book" data-id="${item.id}">✎ Sửa</button>
                      <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-book" data-id="${item.id}">Xóa</button>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      </section>
    `;
  }

  // ---------- VIEW 5: CÁC MỤC TIÊU KHÁC (WITH INVESTMENT COST!) ----------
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
      very_high: { label: '🔥 Rất cao', cls: 'badge-rollover', rank: 4 },
      high: { label: '⚡ Cao', cls: 'badge-warn', rank: 3 },
      medium: { label: '📌 Trung bình', cls: 'badge-active', rank: 2 },
      low: { label: '🌱 Thấp', cls: 'badge-done', rank: 1 }
    };

    const filtered = yd.otherGoals
      .filter((g) => {
        if (filter === 'active') return !g.completed;
        if (filter === 'done') return g.completed;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return String(a.deadlineDate).localeCompare(String(b.deadlineDate));
      });

    return `
      <section class="grid-4">
        <div class="stat-card">
          <span class="stat-label">🎯 Tổng mục tiêu năm ${y}</span>
          <span class="stat-value primary">${doneGoals} / ${totalGoals}</span>
          <span class="stat-note">Đã hoàn thành ${totalGoals > 0 ? Math.round((doneGoals / totalGoals) * 100) : 0}%</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">💰 Tổng tiền cần đầu tư (${y})</span>
          <span class="stat-value warn">${fmtVND(totalInvest)}</span>
          <span class="stat-note">Tổng vốn dự kiến cho mọi mục tiêu</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">📉 Vốn còn cần chuẩn bị thêm</span>
          <span class="stat-value ${openInvest > 0 ? 'danger' : 'money'}">${fmtVND(openInvest)}</span>
          <span class="stat-note">Cho các mục tiêu chưa hoàn thành</span>
        </div>
        <div class="stat-card" style="justify-content:center;align-items:stretch">
          <button type="button" class="btn btn-primary" style="height:100%;font-size:0.95rem" data-action="open-other-goal-modal">
            ➕ Bấm Thêm Mục Tiêu Mới
          </button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🏆 Danh Sách Các Mục Tiêu Khác — Năm ${y}</div>
            <div class="card-sub">Bao gồm thông tin chi tiết, mức độ ưu tiên, hạn hoàn thành và số tiền cần đầu tư</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <div class="segmented">
              <button type="button" class="seg-btn ${filter === 'all' ? 'active' : ''}" data-action="set-other-filter" data-filter="all">Tất cả</button>
              <button type="button" class="seg-btn ${filter === 'active' ? 'active' : ''}" data-action="set-other-filter" data-filter="active">Đang thực hiện</button>
              <button type="button" class="seg-btn ${filter === 'done' ? 'active' : ''}" data-action="set-other-filter" data-filter="done">Đã hoàn thành</button>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-other-goal-modal">+ Thêm mục tiêu</button>
          </div>
        </div>

        <div class="item-list">
          ${filtered.length === 0
            ? `<div class="empty-state">
                Chưa có mục tiêu nào trong danh sách này.<br/>
                <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" data-action="open-other-goal-modal">+ Thêm mục tiêu đầu tiên của năm ${y}</button>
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
                  <div class="item-row ${g.completed ? 'is-completed' : ''} ${isOverdue ? 'is-rollover' : ''}" style="flex-direction:column;align-items:stretch">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
                      <div class="item-left">
                        <button type="button" class="check-circle ${g.completed ? 'checked' : ''}" data-action="toggle-other-goal" data-id="${g.id}">
                          ${g.completed ? '✓' : ''}
                        </button>
                        <div class="item-body">
                          <div class="item-title" style="font-size:1.05rem">${esc(g.title)}</div>
                          <div class="item-meta">
                            <span class="badge badge-active">${esc(g.category || 'Khác')}</span>
                            <span class="badge ${pri.cls}">${pri.label}</span>
                            <span>📅 Hạn hoàn thành: <strong>${fmtDate(g.deadlineDate)}</strong></span>
                            ${g.completed
                              ? `<span class="badge badge-done">✅ Đã hoàn thành (${fmtDateShort(g.completedAt || activeDate)})</span>`
                              : isOverdue
                                ? `<span class="badge badge-rollover">🔥 Quá hạn +${overdueDays} ngày (Tự động nhắc đến khi xong)</span>`
                                : `<span class="badge badge-warn">⏳ Còn ${daysLeft} ngày</span>`
                            }
                          </div>
                        </div>
                      </div>

                      <div class="item-actions">
                        <button type="button" class="btn ${g.completed ? 'btn-outline' : 'btn-success'} btn-sm" data-action="toggle-other-goal" data-id="${g.id}">
                          ${g.completed ? 'Mở lại' : '✓ Hoàn thành'}
                        </button>
                        <button type="button" class="btn btn-outline btn-sm" data-action="edit-other-goal" data-id="${g.id}">✎ Sửa</button>
                        <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-other-goal" data-id="${g.id}">Xóa</button>
                      </div>
                    </div>

                    <div style="margin-top:10px;padding:10px 12px;background:var(--bg-card);border-radius:var(--radius-sm);border:1px solid var(--border-color);display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center">
                      <div style="font-size:0.86rem">
                        💰 <strong>Cần đầu tư:</strong> <span style="color:var(--warning);font-weight:800;font-size:0.98rem">${fmtVND(cost)}</span>
                        ${cost > 0 ? `<span style="color:var(--text-muted);margin-left:10px">• Đã chuẩn bị: <strong style="color:var(--success)">${fmtVND(prep)}</strong> (Còn cần: ${fmtVND(Math.max(0, cost - prep))})</span>` : ''}
                      </div>
                      ${cost > 0 ? `
                        <div style="min-width:140px;flex:0 1 220px">
                          <div class="progress-track">
                            <div class="progress-fill" style="width:${Math.min(100, Math.round((prep / cost) * 100))}%"></div>
                          </div>
                        </div>
                      ` : ''}
                    </div>

                    ${g.description ? `<div class="item-desc" style="padding-left:36px">${esc(g.description)}</div>` : ''}

                    ${subtasks.length > 0 ? `
                      <div class="subtask-list" style="padding-left:36px">
                        ${subtasks.map((st) => `
                          <label class="subtask-item checkbox-row">
                            <input type="checkbox" data-action="toggle-other-subtask" data-goal-id="${g.id}" data-sub-id="${st.id}" ${st.done ? 'checked' : ''} />
                            <span style="${st.done ? 'text-decoration:line-through;opacity:0.65' : ''}">${esc(st.text)}</span>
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

  // ---------- MODALS: EDIT FUND DAY, ADD/EDIT OTHER GOAL, SYNC & MOBILE QR ----------
  function openFundDayModal(month, day) {
    const y = Number(uiPrefs.selectedYear);
    const fm = computeFundMonthMetrics(y, month, day);
    const yd = ensureYear(y);
    const currentSaved = Number(yd.fund.months[String(month)].days[String(day)] || 0);
    const dateLabel = fmtDate(makeYMD(y, month, day));

    openModal(`
      <div class="modal-header">
        <h3>💰 Tích Quỹ Dự Phòng — Ngày ${dateLabel}</h3>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
      </div>
      <div class="guide-steps" style="margin-bottom:14px">
        <div>• Định mức gốc mỗi ngày trong Tháng ${month}: <strong>${fmtVND(fm.baseDaily)}</strong></div>
        <div>• Cộng dồn từ các ngày trước chưa tích: <strong style="color:var(--warning)">${fmtVND(fm.rolledOverFromPast)}</strong></div>
        <div>• Tổng mức cần tích tính đến hết ngày ${dateLabel}: <strong style="color:var(--success)">${fmtVND(fm.totalDueForDay)}</strong></div>
      </div>
      <form id="formSaveFundDay" data-month="${month}" data-day="${day}" style="display:flex;flex-direction:column;gap:12px">
        <div class="field">
          <label>Số tiền thực tế đã tích trong ngày ${dateLabel} (VNĐ)</label>
          <input type="text" inputmode="numeric" class="input money-input" id="inputFundDayVal"
            value="${currentSaved > 0 ? currentSaved.toLocaleString('vi-VN') : ''}"
            placeholder="Nhập 0 nếu hôm nay chưa tích (sẽ tự cộng dồn sang ngày mai)" autofocus />
          <div class="preset-chips">
            ${fm.totalDueForDay > 0 ? `<button type="button" class="chip-btn accent" data-action="fill-day-amt" data-val="${fm.totalDueForDay}">Đủ cả cộng dồn (${fmtVND(fm.totalDueForDay)})</button>` : ''}
            ${fm.baseDaily > 0 ? `<button type="button" class="chip-btn" data-action="fill-day-amt" data-val="${fm.baseDaily}">Mức 1 ngày (${fmtVND(fm.baseDaily)})</button>` : ''}
            <button type="button" class="chip-btn" data-action="fill-day-amt" data-val="0">Chưa tích (0 ₫ → Cộng dồn sang hôm sau)</button>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
          <button type="button" class="btn btn-outline" data-action="close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">💾 Lưu ngày ${day}/${month}</button>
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
        <h3>✎ Chỉnh Sửa Task Hàng Ngày</h3>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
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
          <label>Mức độ ưu tiên</label>
          <select class="select" name="priority">
            <option value="high" ${t.priority === 'high' ? 'selected' : ''}>🔥 Cao</option>
            <option value="medium" ${t.priority === 'medium' ? 'selected' : ''}>⚡ Trung bình</option>
            <option value="low" ${t.priority === 'low' ? 'selected' : ''}>🌱 Thấp</option>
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
          <button type="submit" class="btn btn-primary">💾 Lưu thay đổi</button>
        </div>
      </form>
    `);
  }

  function openEditStudyModal(studyId) {
    const yd = ensureYear(uiPrefs.selectedYear);
    const s = yd.studies.find((x) => x.id === studyId);
    if (!s) return;
    openModal(`
      <div class="modal-header">
        <h3>✎ Chỉnh Sửa Mục Tiêu Học Vấn</h3>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
      </div>
      <form id="formEditStudy" data-id="${s.id}" class="form-grid">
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
          <button type="submit" class="btn btn-primary">💾 Lưu thay đổi</button>
        </div>
      </form>
    `);
  }

  function openEditBookModal(bookId) {
    const yd = ensureYear(uiPrefs.selectedYear);
    const b = yd.books.find((x) => x.id === bookId);
    if (!b) return;
    openModal(`
      <div class="modal-header">
        <h3>✎ Chỉnh Sửa Kế Hoạch Đọc Sách</h3>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
      </div>
      <form id="formEditBook" data-id="${b.id}" class="form-grid">
        <div class="field full">
          <label>Tên quyển sách *</label>
          <input type="text" class="input" name="title" value="${esc(b.title)}" required />
        </div>
        <div class="field full">
          <label>Tác giả / Thể loại</label>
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
          <button type="submit" class="btn btn-primary">💾 Lưu thay đổi</button>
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
        <h3>${existing ? '✎ Chỉnh Sửa Mục Tiêu' : `🎯 Thêm Mục Tiêu Mới — Năm ${y}`}</h3>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
      </div>

      <form id="formSaveOtherGoal" data-id="${existing ? existing.id : ''}" class="form-grid">
        <div class="field full">
          <label>Tên mục tiêu cần đạt *</label>
          <input type="text" class="input" name="title" required
            value="${esc(existing ? existing.title : '')}"
            placeholder="VD: Mua xe / Mua laptop mới / Đạt IELTS 7.5 / Kinh doanh riêng..." />
        </div>

        <div class="field">
          <label>💰 Cần đầu tư bao nhiêu tiền? (VNĐ) *</label>
          <input type="text" inputmode="numeric" class="input money-input" name="investmentCost"
            value="${existing && existing.investmentCost > 0 ? Number(existing.investmentCost).toLocaleString('vi-VN') : ''}"
            placeholder="VD: 25.000.000 (Điền 0 nếu không tốn phí)" />
        </div>

        <div class="field">
          <label>💵 Đã chuẩn bị / Đã đầu tư được (VNĐ)</label>
          <input type="text" inputmode="numeric" class="input money-input" name="preparedAmount"
            value="${existing && existing.preparedAmount > 0 ? Number(existing.preparedAmount).toLocaleString('vi-VN') : ''}"
            placeholder="VD: 5.000.000 (Tùy chọn)" />
        </div>

        <div class="field">
          <label>📅 Hạn khi nào phải hoàn thành (Deadline) *</label>
          <input type="date" class="input" name="deadlineDate" required value="${esc(defaultDeadline)}" />
        </div>

        <div class="field">
          <label>🔥 Mức độ ưu tiên</label>
          <select class="select" name="priority">
            <option value="very_high" ${existing?.priority === 'very_high' ? 'selected' : ''}>🔥 Rất cao (Bắt buộc đạt)</option>
            <option value="high" ${!existing || existing?.priority === 'high' ? 'selected' : ''}>⚡ Cao</option>
            <option value="medium" ${existing?.priority === 'medium' ? 'selected' : ''}>📌 Trung bình</option>
            <option value="low" ${existing?.priority === 'low' ? 'selected' : ''}>🌱 Thấp</option>
          </select>
        </div>

        <div class="field full">
          <label>📂 Nhóm / Danh mục mục tiêu</label>
          <select class="select" name="category">
            ${['Tài chính & Tài sản', 'Sự nghiệp & Công việc', 'Học tập & Chứng chỉ', 'Sức khỏe & Thể hình', 'Mua sắm lớn', 'Gia đình & Du lịch', 'Khác'].map((cat) =>
              `<option value="${cat}" ${existing?.category === cat ? 'selected' : ''}>${cat}</option>`
            ).join('')}
          </select>
        </div>

        <div class="field full">
          <label>📝 Thông tin chi tiết & Kế hoạch thực hiện</label>
          <textarea class="textarea" name="description" placeholder="Ghi rõ lý do, tiêu chí hoàn thành, những thứ cần chuẩn bị...">${esc(existing ? existing.description : '')}</textarea>
        </div>

        <div class="field full">
          <label>✅ Các bước nhỏ cần làm (Mỗi dòng 1 bước — tùy chọn)</label>
          <textarea class="textarea" name="subtasksRaw" placeholder="Bước 1: Tìm hiểu thông tin&#10;Bước 2: Chuẩn bị đủ vốn&#10;Bước 3: Thực hiện...">${esc(subtasksText)}</textarea>
        </div>

        <div class="field full" style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
          <button type="button" class="btn btn-outline" data-action="close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">${existing ? '💾 Cập nhật mục tiêu' : '➕ Lưu mục tiêu'}</button>
        </div>
      </form>
    `);
  }

  function openSyncModal(activeSyncTab = 'cloud') {
    const pairUrl = buildPairingUrl();
    const lanUrl = serverInfo.lanUrl || window.location.origin;
    const qrTarget = activeSyncTab === 'wifi' ? lanUrl : pairUrl;
    const qrSvg = window.GoalQR ? window.GoalQR.renderQRSvg(qrTarget, 196) : '';

    openModal(`
      <div class="modal-header">
        <h3>📱 Liên Kết Điện Thoại (4G / Wi-Fi) & Màn Hình Chính</h3>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
      </div>

      <div class="segmented" style="margin-bottom:16px;width:100%">
        <button type="button" class="seg-btn ${activeSyncTab === 'cloud' ? 'active' : ''}" data-action="switch-sync-tab" data-tab="cloud">☁️ 1. Cloud 4G (Dùng khi tắt PC)</button>
        <button type="button" class="seg-btn ${activeSyncTab === 'wifi' ? 'active' : ''}" data-action="switch-sync-tab" data-tab="wifi">📶 2. Quét QR Wi-Fi nhanh</button>
        <button type="button" class="seg-btn ${activeSyncTab === 'desktop' ? 'active' : ''}" data-action="switch-sync-tab" data-tab="desktop">🖥️ 3. Màn hình chính & Sao lưu</button>
      </div>

      ${activeSyncTab === 'cloud' ? `
        <div class="guide-steps" style="margin-bottom:14px">
          <div><strong>Cách hoạt động để dùng trên Điện thoại bằng 4G ngay cả khi đã TẮT máy tính:</strong></div>
          <div>1️⃣ <strong>Database Cloud miễn phí:</strong> Tạo 1 Realtime Database miễn phí trên <a href="https://console.firebase.google.com/" target="_blank" rel="noopener" style="color:var(--info)">Firebase Console</a> (chọn <em>Realtime Database → Create Database → Test mode</em>) rồi dán đường link <code>https://...firebasedatabase.app</code> vào ô bên dưới (hoặc dùng Supabase).</div>
          <div>2️⃣ <strong>Link mở trên điện thoại khi tắt PC:</strong> Kéo thả thư mục <code>public</code> của ứng dụng này lên <a href="https://app.netlify.com/drop" target="_blank" rel="noopener" style="color:var(--info)">Netlify Drop</a> (miễn phí 15 giây, không cần code) để lấy 1 link <code>https://....netlify.app</code>, dán vào ô <em>Link Web Điện thoại</em> bên dưới.</div>
          <div>3️⃣ Dùng camera điện thoại <strong>quét Mã QR Ghép Đôi</strong> bên dưới → Điện thoại tự nhận chìa khóa Cloud → Bấm <strong>"Thêm vào Màn hình chính"</strong> trên điện thoại là đồng bộ 2 chiều trọn đời!</div>
        </div>

        <form id="formCloudConfig" class="form-grid">
          <div class="field">
            <label>Nền tảng Cloud miễn phí</label>
            <select class="select" name="provider" id="selectCloudProvider">
              <option value="firebase" ${cloudConfig.provider === 'firebase' ? 'selected' : ''}>🔥 Firebase Realtime Database (Dễ nhất)</option>
              <option value="supabase" ${cloudConfig.provider === 'supabase' ? 'selected' : ''}>⚡ Supabase Database</option>
            </select>
          </div>

          <div class="field">
            <label>Mã kênh đồng bộ riêng của bạn (Sync ID)</label>
            <input type="text" class="input" name="syncId" value="${esc(cloudConfig.syncId)}" placeholder="VD: muc-tieu-cua-toi-2027" required />
          </div>

          <div class="field full ${cloudConfig.provider !== 'firebase' ? 'hidden' : ''}" id="boxFirebaseFields">
            <label>Firebase Realtime Database URL *</label>
            <input type="url" class="input" name="firebaseUrl" value="${esc(cloudConfig.firebaseUrl)}"
              placeholder="https://ten-project-default-rtdb.asia-southeast1.firebasedatabase.app" />
            <label style="margin-top:8px">Database Secret / Auth Token (Tùy chọn — để trống nếu để Test Mode)</label>
            <input type="password" class="input" name="firebaseSecret" value="${esc(cloudConfig.firebaseSecret)}"
              placeholder="Tùy chọn bảo mật nâng cao" />
          </div>

          <div class="field full ${cloudConfig.provider !== 'supabase' ? 'hidden' : ''}" id="boxSupabaseFields">
            <label>Supabase Project URL *</label>
            <input type="url" class="input" name="supabaseUrl" value="${esc(cloudConfig.supabaseUrl)}" placeholder="https://xxxx.supabase.co" />
            <label style="margin-top:8px">Supabase Anon Public Key *</label>
            <input type="password" class="input" name="supabaseAnonKey" value="${esc(cloudConfig.supabaseAnonKey)}" placeholder="eyJhbGciOi..." />
            <div style="font-size:0.74rem;color:var(--text-muted);margin-top:6px">
              SQL tạo bảng trong Supabase: <code>create table if not exists goalos_sync (id text primary key, payload jsonb, updated_at bigint); alter table goalos_sync disable row level security;</code>
            </div>
          </div>

          <div class="field full">
            <label>Link Web HTTPS mở trên Điện thoại bằng 4G (Netlify / Vercel / GitHub Pages — tùy chọn)</label>
            <input type="url" class="input" name="mobileWebUrl" value="${esc(cloudConfig.mobileWebUrl)}"
              placeholder="VD: https://muc-tieu-2027.netlify.app (Nếu để trống sẽ dùng link Wi-Fi nội bộ)" />
          </div>

          <div class="field full" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
            <label class="checkbox-row">
              <input type="checkbox" name="enabled" ${cloudConfig.enabled ? 'checked' : ''} />
              <span><strong>Bật tự động đồng bộ Cloud 2 chiều</strong></span>
            </label>
            <div style="display:flex;gap:8px">
              <button type="button" class="btn btn-outline btn-sm" id="btnManualCloudPull">🔄 Tải từ Cloud ngay</button>
              <button type="submit" class="btn btn-primary">💾 Lưu & Kết nối Cloud</button>
            </div>
          </div>
        </form>

        ${cloudConfig.enabled ? `
          <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border-color);display:flex;flex-wrap:wrap;gap:16px;align-items:center">
            <div class="qr-box">${qrSvg}</div>
            <div style="flex:1;min-width:220px">
              <div style="font-weight:800;margin-bottom:4px">📲 Mã QR Ghép Đôi Điện Thoại Tự Động</div>
              <div style="font-size:0.81rem;color:var(--text-muted);margin-bottom:8px">
                Quét mã QR này bằng camera điện thoại để mở ứng dụng và <strong>tự động điền toàn bộ cấu hình Cloud</strong> (không cần gõ lại link hay mật khẩu trên điện thoại).
              </div>
              <button type="button" class="btn btn-outline btn-sm" data-action="copy-text" data-text="${esc(pairUrl)}">📋 Sao chép link ghép đôi</button>
            </div>
          </div>
        ` : ''}
      ` : ''}

      ${activeSyncTab === 'wifi' ? `
        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;padding:8px 0">
          <div class="qr-box">${qrSvg}</div>
          <div>
            <div style="font-size:1.05rem;font-weight:800">Kết nối trực tiếp qua Wi-Fi nội bộ</div>
            <div style="font-size:0.84rem;color:var(--text-muted);margin-top:4px">
              Khi điện thoại và máy tính bắt chung 1 mạng Wi-Fi, mở Camera điện thoại quét mã QR trên hoặc truy cập:
            </div>
            <div style="margin-top:8px;padding:8px 14px;background:var(--bg-input);border:1px solid var(--border-strong);border-radius:var(--radius-sm);font-weight:800;color:var(--info);display:inline-block">
              ${esc(lanUrl)}
            </div>
          </div>
          <div class="guide-steps" style="text-align:left;width:100%">
            <div>💡 <strong>Mẹo:</strong> Chế độ Wi-Fi dùng để mở ngay lập tức không cần tài khoản. Nếu muốn đi ra ngoài dùng <strong>4G khi đã tắt máy tính</strong>, hãy bật thêm tab <strong>"1. Cloud 4G"</strong> bên cạnh!</div>
          </div>
        </div>
      ` : ''}

      ${activeSyncTab === 'desktop' ? `
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="guide-steps">
            <div><strong>🖥️ 1. Đưa ra Màn hình chính Máy tính (Windows Desktop):</strong></div>
            <div>Bấm nút bên dưới để tạo ngay biểu tượng <strong>"Quản Lý Mục Tiêu 2027"</strong> ngoài màn hình Desktop. Mỗi lần bấm đúp vào biểu tượng đó, app sẽ tự chạy server ngầm và mở lên như phần mềm độc lập!</div>
            <div style="margin-top:6px">
              <button type="button" class="btn btn-primary btn-sm" data-action="create-shortcut">🖥️ Tạo biểu tượng ngoài Màn hình chính Windows ngay</button>
            </div>
          </div>

          <div class="guide-steps">
            <div><strong>📲 2. Đưa ra Màn hình chính Điện thoại (iPhone / Android):</strong></div>
            <div>• <strong>Trên iPhone (Safari):</strong> Mở link app → Bấm nút <strong>Chia sẻ (Share ⬆️)</strong> ở thanh dưới cùng → Chọn <strong>"Thêm vào MH chính" (Add to Home Screen)</strong>.</div>
            <div>• <strong>Trên Android (Chrome):</strong> Mở link app → Bấm menu <strong>⋮</strong> góc trên phải → Chọn <strong>"Cài đặt ứng dụng" / "Thêm vào màn hình chính"</strong>.</div>
          </div>

          <div class="guide-steps">
            <div><strong>💾 3. Sao lưu & Khôi phục file dữ liệu (.JSON):</strong></div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px">
              <button type="button" class="btn btn-outline btn-sm" data-action="export-json">⬇️ Tải file sao lưu (.json)</button>
              <label class="btn btn-outline btn-sm" style="cursor:pointer">
                ⬆️ Khôi phục từ file (.json)
                <input type="file" id="inputImportJson" accept=".json,application/json" class="hidden" />
              </label>
            </div>
          </div>
        </div>
      ` : ''}
    `);
  }

  // ---------- MAIN RENDER DISPATCH ----------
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

  function openMobileInstallGuideModal() {
    const plat = detectMobilePlatform();
    const pairLink = buildPairingUrl(false);
    const pairQueryLink = buildPairingUrl(true);
    const noProto = pairQueryLink.replace(/^https?:\/\//, '');
    const chromeIntentUrl = `intent://${noProto}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(pairQueryLink)};end`;

    openModal(`
      <div class="modal-header">
        <h3>📲 Cài Đặt Thành App Trên Điện Thoại</h3>
        <button type="button" class="icon-btn" data-action="close-modal">✕</button>
      </div>

      ${plat.isInAppWebView ? `
        <div class="guide-steps" style="border-color:var(--warning);margin-bottom:14px">
          <div><strong style="color:var(--warning)">⚠️ Phát hiện bạn vừa quét QR bằng Zalo / Trình duyệt phụ!</strong></div>
          <div>Trình duyệt bên trong Zalo / máy quét QR không cho phép cài App ra màn hình chính. Bạn chỉ cần làm 1 bước sau:</div>
          ${plat.isAndroid ? `
            <div style="margin-top:8px">
              <a href="${esc(chromeIntentUrl)}" class="btn btn-primary" style="width:100%;text-decoration:none">
                🚀 Bấm vào đây để nhảy sang Google Chrome & Cài App
              </a>
            </div>
          ` : ''}
          <div style="margin-top:6px">
            <button type="button" class="btn btn-success" style="width:100%" data-action="copy-text" data-text="${esc(pairLink)}">
              📋 Sao chép Link (đã kèm khóa Cloud) để dán vào ${plat.isIOS ? 'Safari' : 'Chrome'}
            </button>
          </div>
          <div style="font-size:0.77rem;margin-top:4px">Hoặc bấm dấu <strong>⋯ / ⋮</strong> ở góc trên bên phải màn hình → chọn <strong>"Mở bằng trình duyệt / Mở trong Safari / Chrome"</strong>.</div>
        </div>
      ` : ''}

      ${plat.isIOS ? `
        <div class="guide-steps" style="margin-bottom:14px">
          <div><strong>🍎 Cách đưa ra Màn hình chính iPhone / iPad (thành App độc lập full màn hình):</strong></div>
          <div>*(Lưu ý của Apple: iPhone bắt buộc bạn bấm 2 chạm trong trình duyệt **Safari**, không cho phép web tự cài ngầm)*</div>
          <div>1️⃣ Đảm bảo bạn đang mở trang này bằng <strong>Safari</strong> ${plat.isCriOS ? '(hiện bạn đang dùng Chrome trên iPhone — hãy bấm nút Chia sẻ ⬆️ ở góc trên bên phải thanh địa chỉ)' : '(bấm nút <strong>Chia sẻ ⬆️</strong> hình vuông có mũi tên hướng lên ở thanh công cụ dưới cùng)'}.</div>
          <div>2️⃣ Kéo menu xuống dưới một chút, bấm vào dòng <strong>"Thêm vào MH chính" (Add to Home Screen ➕)</strong>.</div>
          <div>3️⃣ Bấm chữ <strong>"Thêm" (Add)</strong> ở góc trên phải → Xong! Thoát ra màn hình chính điện thoại sẽ thấy App <strong>Mục Tiêu 2027</strong> mở full màn hình như App tải từ App Store!</div>
          <div style="margin-top:6px">
            <button type="button" class="btn btn-outline btn-sm" data-action="copy-text" data-text="${esc(pairLink)}">📋 Copy link ghép đôi (nếu cần dán sang Safari)</button>
          </div>
        </div>
      ` : `
        <div class="guide-steps">
          <div><strong>🤖 Cách cài thành App trên Android (Chrome / Samsung / Edge):</strong></div>
          <div>1️⃣ Bấm vào dấu <strong>3 chấm dọc (⋮)</strong> ở góc trên cùng bên phải trình duyệt Chrome.</div>
          <div>2️⃣ Chọn <strong>"Cài đặt ứng dụng" (Install app)</strong> hoặc <strong>"Thêm vào màn hình chính"</strong> → Bấm <strong>"Cài đặt"</strong>.</div>
          <div>3️⃣ Điện thoại sẽ tự đóng gói thành App độc lập ngoài Màn hình chính & Ngăn ứng dụng!</div>
        </div>
      `}
    `);
  }

  // ---------- DESKTOP SHORTCUT & MOBILE PWA INSTALL ----------
  async function handleCreateDesktopShortcut() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice.catch(() => null);
      deferredInstallPrompt = null;
      if (choice && choice.outcome === 'accepted') {
        document.getElementById('btnInstallPwa')?.classList.add('hidden');
        showToast('🎉 Đang cài đặt App ra màn hình chính điện thoại!', 'success');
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
      if (data.ok) {
        showToast('✅ Đã tạo biểu tượng "Quản Lý Mục Tiêu 2027" ngoài Màn hình chính (Desktop)!', 'success');
      } else {
        showToast('Không thể tạo shortcut: ' + (data.error || ''), 'error');
      }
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
    showToast('Đã tải xuống file sao lưu dữ liệu!', 'success');
  }

  // ---------- GLOBAL EVENT DELEGATION ----------
  function bindEvents() {
    // Sidebar & Bottom Nav tabs
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Year selectors
    document.getElementById('selectYear').addEventListener('change', (e) => setSelectedYear(e.target.value));
    document.getElementById('selectYearMobile').addEventListener('change', (e) => setSelectedYear(e.target.value));
    document.getElementById('btnPrevYear').addEventListener('click', () => setSelectedYear(Number(uiPrefs.selectedYear) - 1));
    document.getElementById('btnNextYear').addEventListener('click', () => setSelectedYear(Number(uiPrefs.selectedYear) + 1));
    document.getElementById('btnJumpCurrentYear').addEventListener('click', () => setSelectedYear(defaultYear));

    document.getElementById('btnGoCustomYear').addEventListener('click', () => {
      const val = Number(document.getElementById('inputCustomYear').value);
      if (val >= 2000 && val <= 2300) {
        setSelectedYear(val);
        document.getElementById('inputCustomYear').value = '';
      } else {
        showToast('Vui lòng nhập năm từ 2000 đến 2300', 'warn');
      }
    });

    // Active Date pickers
    document.getElementById('inputActiveDate').addEventListener('change', (e) => setActiveDate(e.target.value));
    document.getElementById('inputActiveDateMobile').addEventListener('change', (e) => setActiveDate(e.target.value));
    document.getElementById('btnResetToday').addEventListener('click', () => setActiveDate(realToday));

    // Theme, Sync & Shortcut buttons
    const toggleTheme = () => applyTheme(uiPrefs.theme === 'dark' ? 'light' : 'dark');
    document.getElementById('btnToggleTheme').addEventListener('click', toggleTheme);
    document.getElementById('btnToggleThemeMobile').addEventListener('click', toggleTheme);
    document.getElementById('btnOpenSyncModal').addEventListener('click', () => openSyncModal('cloud'));
    document.getElementById('btnOpenSyncTop').addEventListener('click', () => openSyncModal('cloud'));
    document.getElementById('btnDesktopShortcut').addEventListener('click', handleCreateDesktopShortcut);
    document.getElementById('btnInstallPwa').addEventListener('click', handleCreateDesktopShortcut);

    // Close modal when clicking backdrop
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

    // Live currency formatting
    document.addEventListener('input', (e) => {
      if (e.target.classList && e.target.classList.contains('money-input')) {
        formatMoneyInputLive(e.target);
      }
    });

    // Change events inside dynamic views
    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'chkCarryMonths') {
        const yd = ensureYear(uiPrefs.selectedYear);
        yd.fund.carryAcrossMonths = t.checked;
        commitChange('Đã cập nhật chế độ cộng dồn qua các tháng!');
      } else if (t.id === 'selectCloudProvider') {
        const isFb = t.value === 'firebase';
        document.getElementById('boxFirebaseFields')?.classList.toggle('hidden', !isFb);
        document.getElementById('boxSupabaseFields')?.classList.toggle('hidden', isFb);
      } else if (t.id === 'inputImportJson' && t.files && t.files[0]) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const imported = JSON.parse(reader.result);
            if (!imported || !imported.years) throw new Error('File không đúng định dạng GoalOS');
            appState = imported;
            commitChange('🎉 Đã khôi phục toàn bộ dữ liệu thành công!');
            populateYearSelectors();
            closeModal();
          } catch (err) {
            showToast('Lỗi đọc file JSON: ' + err.message, 'error');
          }
        };
        reader.readAsText(t.files[0]);
      } else if (t.dataset.action === 'toggle-other-subtask') {
        const yd = ensureYear(uiPrefs.selectedYear);
        const g = yd.otherGoals.find((x) => x.id === t.dataset.goalId);
        if (g && Array.isArray(g.subtasks)) {
          const st = g.subtasks.find((x) => x.id === t.dataset.subId);
          if (st) {
            st.done = t.checked;
            commitChange();
          }
        }
      }
    });

    // Click delegation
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
          for (let m = 1; m <= 12; m++) yd.fund.months[String(m)].target = val;
          commitChange(`Đã áp dụng mức ${fmtVND(val)}/tháng cho cả 12 tháng năm ${uiPrefs.selectedYear}!`);
        } else if (e.target.id === 'btnManualCloudPull') {
          await syncFromCloudIfNewer(false);
        }
        return;
      }

      const act = btn.dataset.action;
      const y = Number(uiPrefs.selectedYear);
      const yd = ensureYear(y);

      if (act === 'close-modal') closeModal();
      else if (act === 'open-sync') openSyncModal('cloud');
      else if (act === 'switch-sync-tab') openSyncModal(btn.dataset.tab);
      else if (act === 'create-shortcut') handleCreateDesktopShortcut();
      else if (act === 'export-json') exportJsonBackup();
      else if (act === 'copy-text') {
        navigator.clipboard?.writeText(btn.dataset.text || '');
        showToast('Đã sao chép đường dẫn liên kết!', 'success');
      } else if (act === 'select-fund-month') {
        uiPrefs.fundMonth = Number(btn.dataset.month);
        saveUiPrefs();
        renderAll();
      } else if (act === 'preset-fund') {
        const inp = document.getElementById('inputMonthTarget');
        if (inp) inp.value = Number(btn.dataset.val).toLocaleString('vi-VN');
      } else if (act === 'fund-pay-full-today') {
        const { m, d } = parseYMD(activeDate);
        const fm = computeFundMonthMetrics(y, m, d);
        const cur = Number(yd.fund.months[String(m)].days[String(d)] || 0);
        yd.fund.months[String(m)].days[String(d)] = cur + fm.remainingDueToday;
        commitChange(`🎉 Đã tích đủ ${fmtVND(fm.remainingDueToday)} cho ngày ${fmtDateShort(activeDate)}!`);
      } else if (act === 'fund-pay-refday') {
        const m = Number(btn.dataset.month);
        const d = Number(btn.dataset.day);
        const add = Number(btn.dataset.add || 0);
        const cur = Number(yd.fund.months[String(m)].days[String(d)] || 0);
        yd.fund.months[String(m)].days[String(d)] = cur + add;
        commitChange(`🎉 Đã ghi nhận tích quỹ ${fmtVND(add)} cho ngày ${d}/${m}/${y}!`);
      } else if (act === 'fund-edit-day') {
        openFundDayModal(Number(btn.dataset.month), Number(btn.dataset.day));
      } else if (act === 'fill-day-amt') {
        const inp = document.getElementById('inputFundDayVal');
        if (inp) {
          const v = Number(btn.dataset.val || 0);
          inp.value = v > 0 ? v.toLocaleString('vi-VN') : '';
        }
      } else if (act === 'set-work-sub') {
        uiPrefs.workSubTab = btn.dataset.sub;
        saveUiPrefs();
        renderAll();
      } else if (act === 'pick-date') {
        setActiveDate(btn.dataset.date);
      } else if (act === 'toggle-task') {
        const task = yd.dailyTasks.find((t) => t.id === btn.dataset.id);
        if (task) {
          task.completed = !task.completed;
          task.completedAt = task.completed ? activeDate : null;
          commitChange(task.completed ? '✓ Đã hoàn thành task!' : 'Đã mở lại task');
        }
      } else if (act === 'edit-task') {
        openEditTaskModal(btn.dataset.id);
      } else if (act === 'delete-task') {
        yd.dailyTasks = yd.dailyTasks.filter((t) => t.id !== btn.dataset.id);
        commitChange('Đã xóa task');
      } else if (act === 'set-study-filter') {
        uiPrefs.studyFilter = btn.dataset.filter;
        saveUiPrefs();
        renderAll();
      } else if (act === 'toggle-study') {
        const st = yd.studies.find((s) => s.id === btn.dataset.id);
        if (st) {
          st.completed = !st.completed;
          st.completedAt = st.completed ? activeDate : null;
          commitChange(st.completed ? '🎓 Chúc mừng bạn đã hoàn thành mục tiêu học tập!' : 'Đã mở lại mục học tập');
        }
      } else if (act === 'edit-study') {
        openEditStudyModal(btn.dataset.id);
      } else if (act === 'delete-study') {
        yd.studies = yd.studies.filter((s) => s.id !== btn.dataset.id);
        commitChange('Đã xóa mục học tập');
      } else if (act === 'set-book-filter') {
        uiPrefs.bookFilter = btn.dataset.filter;
        saveUiPrefs();
        renderAll();
      } else if (act === 'toggle-book') {
        const bk = yd.books.find((b) => b.id === btn.dataset.id);
        if (bk) {
          bk.completed = !bk.completed;
          bk.completedAt = bk.completed ? activeDate : null;
          commitChange(bk.completed ? `📚 Tuyệt vời! Đã hoàn thành cuốn "${bk.title}"` : 'Đã chuyển sách về trạng thái đang đọc');
        }
      } else if (act === 'edit-book') {
        openEditBookModal(btn.dataset.id);
      } else if (act === 'delete-book') {
        yd.books = yd.books.filter((b) => b.id !== btn.dataset.id);
        commitChange('Đã xóa sách khỏi danh sách');
      } else if (act === 'set-other-filter') {
        uiPrefs.otherFilter = btn.dataset.filter;
        saveUiPrefs();
        renderAll();
      } else if (act === 'open-other-goal-modal') {
        openOtherGoalModal(null);
      } else if (act === 'edit-other-goal') {
        openOtherGoalModal(btn.dataset.id);
      } else if (act === 'toggle-other-goal') {
        const g = yd.otherGoals.find((x) => x.id === btn.dataset.id);
        if (g) {
          g.completed = !g.completed;
          g.completedAt = g.completed ? activeDate : null;
          commitChange(g.completed ? `🏆 Chúc mừng hoàn thành mục tiêu "${g.title}"!` : 'Đã mở lại mục tiêu');
        }
      } else if (act === 'delete-other-goal') {
        yd.otherGoals = yd.otherGoals.filter((x) => x.id !== btn.dataset.id);
        commitChange('Đã xóa mục tiêu');
      }
    });

    // Form submissions delegation
    document.addEventListener('submit', async (e) => {
      const form = e.target;
      e.preventDefault();
      const y = Number(uiPrefs.selectedYear);
      const yd = ensureYear(y);

      if (form.id === 'formQuickTask') {
        const title = form.elements.title.value.trim();
        if (!title) return;
        yd.dailyTasks.push({
          id: uid(),
          title,
          date: activeDate,
          timeSlot: '',
          priority: 'medium',
          note: '',
          autoRollover: true,
          completed: false,
          completedAt: null
        });
        form.reset();
        commitChange('Đã thêm task vào hôm nay!');
      } else if (form.id === 'formMonthTarget') {
        const val = parseMoneyInput(document.getElementById('inputMonthTarget').value);
        const selM = Number(uiPrefs.fundMonth || 1);
        yd.fund.months[String(selM)].target = val;
        commitChange(`Đã lưu mục tiêu Tháng ${selM}/${y}: ${fmtVND(val)}`);
      } else if (form.id === 'formSaveFundDay') {
        const m = Number(form.dataset.month);
        const d = Number(form.dataset.day);
        const val = parseMoneyInput(document.getElementById('inputFundDayVal').value);
        if (val > 0) {
          yd.fund.months[String(m)].days[String(d)] = val;
        } else {
          delete yd.fund.months[String(m)].days[String(d)];
        }
        closeModal();
        commitChange(`Đã cập nhật tiền tích lũy ngày ${d}/${m}/${y}`);
      } else if (form.id === 'formAddTask') {
        const fd = new FormData(form);
        const taskDate = fd.get('date') || activeDate;
        const targetYear = parseYMD(taskDate).y;
        const targetYd = ensureYear(targetYear);
        targetYd.dailyTasks.push({
          id: uid(),
          title: String(fd.get('title') || '').trim(),
          date: taskDate,
          timeSlot: String(fd.get('timeSlot') || '').trim(),
          priority: fd.get('priority') || 'medium',
          note: String(fd.get('note') || '').trim(),
          autoRollover: form.elements.autoRollover.checked,
          completed: false,
          completedAt: null
        });
        commitChange('Đã thêm công việc vào lịch!');
      } else if (form.id === 'formAddStudy') {
        const fd = new FormData(form);
        const sDate = fd.get('startDate');
        const eDate = fd.get('deadlineDate');
        if (eDate < sDate) {
          showToast('Giới hạn ngày hoàn thành phải lớn hơn hoặc bằng ngày bắt đầu!', 'warn');
          return;
        }
        yd.studies.push({
          id: uid(),
          title: String(fd.get('title') || '').trim(),
          startDate: sDate,
          deadlineDate: eDate,
          note: String(fd.get('note') || '').trim(),
          completed: false,
          completedAt: null
        });
        commitChange('🎓 Đã thêm mục tiêu học vấn!');
      } else if (form.id === 'formAddBook') {
        const fd = new FormData(form);
        const sDate = fd.get('startDate');
        const eDate = fd.get('deadlineDate');
        if (eDate < sDate) {
          showToast('Ngày kết thúc đọc phải lớn hơn hoặc bằng ngày bắt đầu!', 'warn');
          return;
        }
        yd.books.push({
          id: uid(),
          title: String(fd.get('title') || '').trim(),
          author: String(fd.get('author') || '').trim(),
          startDate: sDate,
          deadlineDate: eDate,
          note: String(fd.get('note') || '').trim(),
          completed: false,
          completedAt: null
        });
        commitChange('📚 Đã thêm sách vào kế hoạch đọc!');
      } else if (form.id === 'formEditTask') {
        const fd = new FormData(form);
        const t = yd.dailyTasks.find((x) => x.id === form.dataset.id);
        if (t) {
          t.title = String(fd.get('title') || '').trim();
          t.date = fd.get('date') || t.date;
          t.timeSlot = String(fd.get('timeSlot') || '').trim();
          t.priority = fd.get('priority') || 'medium';
          t.note = String(fd.get('note') || '').trim();
          t.autoRollover = form.elements.autoRollover.checked;
          closeModal();
          commitChange('Đã cập nhật task!');
        }
      } else if (form.id === 'formEditStudy') {
        const fd = new FormData(form);
        const s = yd.studies.find((x) => x.id === form.dataset.id);
        if (s) {
          if (fd.get('deadlineDate') < fd.get('startDate')) {
            showToast('Hạn hoàn thành phải >= ngày bắt đầu!', 'warn');
            return;
          }
          s.title = String(fd.get('title') || '').trim();
          s.startDate = fd.get('startDate');
          s.deadlineDate = fd.get('deadlineDate');
          s.note = String(fd.get('note') || '').trim();
          closeModal();
          commitChange('Đã cập nhật mục tiêu học vấn!');
        }
      } else if (form.id === 'formEditBook') {
        const fd = new FormData(form);
        const b = yd.books.find((x) => x.id === form.dataset.id);
        if (b) {
          if (fd.get('deadlineDate') < fd.get('startDate')) {
            showToast('Ngày kết thúc phải >= ngày bắt đầu!', 'warn');
            return;
          }
          b.title = String(fd.get('title') || '').trim();
          b.author = String(fd.get('author') || '').trim();
          b.startDate = fd.get('startDate');
          b.deadlineDate = fd.get('deadlineDate');
          b.note = String(fd.get('note') || '').trim();
          closeModal();
          commitChange('Đã cập nhật kế hoạch đọc sách!');
        }
      } else if (form.id === 'formSaveOtherGoal') {
        const fd = new FormData(form);
        const existingId = form.dataset.id;
        const rawLines = String(fd.get('subtasksRaw') || '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);

        const prevGoal = existingId ? yd.otherGoals.find((g) => g.id === existingId) : null;
        const prevMap = new Map((prevGoal?.subtasks || []).map((s) => [s.text, s.done]));
        const subtasks = rawLines.map((line) => ({
          id: uid(),
          text: line,
          done: prevMap.get(line) || false
        }));

        const payload = {
          id: existingId || uid(),
          title: String(fd.get('title') || '').trim(),
          investmentCost: parseMoneyInput(fd.get('investmentCost')),
          preparedAmount: parseMoneyInput(fd.get('preparedAmount')),
          deadlineDate: fd.get('deadlineDate'),
          priority: fd.get('priority') || 'high',
          category: fd.get('category') || 'Khác',
          description: String(fd.get('description') || '').trim(),
          subtasks,
          completed: prevGoal ? prevGoal.completed : false,
          completedAt: prevGoal ? prevGoal.completedAt : null
        };

        if (existingId && prevGoal) {
          Object.assign(prevGoal, payload);
        } else {
          yd.otherGoals.push(payload);
        }
        closeModal();
        commitChange(existingId ? 'Đã cập nhật mục tiêu!' : '🎯 Đã thêm mục tiêu mới!');
      } else if (form.id === 'formCloudConfig') {
        const fd = new FormData(form);
        cloudConfig = {
          provider: fd.get('provider') || 'firebase',
          syncId: String(fd.get('syncId') || 'muc-tieu-2027').trim(),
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
        openSyncModal('cloud'); // Refresh modal to render Magic Pairing QR
      }
    });

    // PWA install prompt & online/focus sync listeners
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

  // ---------- INITIALIZATION ----------
  async function init() {
    loadUiPrefs();
    loadCloudConfig();
    loadLocalState();
    applyTheme(uiPrefs.theme || 'dark');

    const pairedFromQr = checkUrlPairingHash();

    ensureYear(uiPrefs.selectedYear);
    if (parseYMD(activeDate).y !== Number(uiPrefs.selectedYear)) {
      activeDate = Number(uiPrefs.selectedYear) === realYear ? realToday : `${uiPrefs.selectedYear}-01-01`;
    }

    populateYearSelectors();
    bindEvents();

    // Always show "📲 Cài App" button on mobile until installed in standalone mode
    const plat = detectMobilePlatform();
    if (plat.isMobile && !isStandaloneApp()) {
      document.getElementById('btnInstallPwa')?.classList.remove('hidden');
    }

    renderAll();

    // Register Service Worker for offline PWA support on Phone & Desktop
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Probe local Python server (/api/info & /api/state)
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

    // Initial Cloud sync & background polling (every 10s when tab visible)
    if (cloudConfig.enabled) {
      await syncFromCloudIfNewer(!pairedFromQr);
    }
    updateSyncIndicators();

    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (cloudConfig.enabled) {
        syncFromCloudIfNewer(true);
      } else if (serverInfo.available) {
        pullFromLocalServerIfNewer();
      }
    }, 10000);
  }

  init();
})();
