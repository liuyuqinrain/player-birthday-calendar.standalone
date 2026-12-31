/* 选手生日日历 — 交互逻辑 */
(function () {
  'use strict';

  let DATA = window.__PLAYERS_DATA__;
  if (!DATA || !Array.isArray(DATA.players)) {
    console.error('players-data.js 未加载');
    return;
  }

  let PLAYERS = DATA.players;
  let dataOrigin = 'embedded';
  const LEAGUES = [
    { id: 'PEL', name: 'PEL', slug: 'pel' },
    { id: 'LPL', name: 'LPL', slug: 'lpl' },
    { id: 'LCK', name: 'LCK', slug: 'lck' },
    { id: 'VCT CN', name: 'VCT CN', slug: 'vct' },
    { id: 'KPL', name: 'KPL', slug: 'kpl' },
    { id: 'IVL', name: 'IVL', slug: 'ivl' },
    { id: 'WRL', name: 'WRL', slug: 'wrl' },
    { id: 'CFPL', name: 'CFPL', slug: 'cfpl' },
    { id: 'NBPL', name: 'NBPL', slug: 'nbpl' }
  ];
  const LEAGUE_ORDER = {
    PEL: 0, LPL: 1, LCK: 2, 'VCT CN': 3, KPL: 4,
    IVL: 5, WRL: 6, CFPL: 7, NBPL: 8
  };
  const SLUG = {
    PEL: 'pel', LPL: 'lpl', LCK: 'lck', 'VCT CN': 'vct', KPL: 'kpl',
    IVL: 'ivl', WRL: 'wrl', CFPL: 'cfpl', NBPL: 'nbpl'
  };
  const STATUS_OPTIONS = [
    { id: 'all', label: '全部' },
    { id: 'active', label: '现役' },
    { id: 'retired', label: '退役·转教练/非现役' },
    { id: 'freeAgent', label: '自由人' }
  ];

  const now = new Date();
  const TODAY = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  const TODAY_LABEL = TODAY.y + '.' + (TODAY.m < 10 ? '0' + TODAY.m : TODAY.m) +
    '.' + (TODAY.d < 10 ? '0' + TODAY.d : TODAY.d);

  const state = {
    year: TODAY.y,
    month: TODAY.m,
    selectedDay: TODAY.d,
    leagues: new Set(LEAGUES.map((item) => item.id)),
    status: 'all',
    search: ''
  };

  const $ = (id) => document.getElementById(id);
  const leagueFilters = $('leagueFilters');
  const statusFilters = $('statusFilters');
  const filtersPanel = $('filtersPanel');
  const calendarGrid = $('calendarGrid');
  const searchInput = $('searchInput');
  const searchClear = $('searchClear');
  const emptyBanner = $('emptyBanner');

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  function slug(league) {
    return SLUG[league] || 'muted';
  }

  function statusGroup(player) {
    if (player.active) return 'active';
    const label = player.statusLabel || '';
    if (player.status === 'retired' || player.status === 'former' || label.indexOf('退役') !== -1 || label.indexOf('教练') !== -1) {
      return 'retired';
    }
    return 'freeAgent';
  }

  function statusText(player) {
    const group = statusGroup(player);
    const label = player.statusLabel || '';
    if (group === 'active') {
      if (label && label !== '现役' && label !== '现役（档案）') return '现役 · ' + label;
      return '现役';
    }
    if (group === 'retired') {
      if (label === '选手转教练/解说') return '转教练/解说';
      if (label === '教练/非现役') return '教练';
      return label || '退役';
    }
    if (label) return label;
    return '自由人';
  }

  function ageOf(player) {
    if (!player.year) return null;
    let age = TODAY.y - player.year;
    if (TODAY.m < player.month || (TODAY.m === player.month && TODAY.d < player.day)) age -= 1;
    return age;
  }

  function comparePlayers(a, b) {
    const leagueDiff = (LEAGUE_ORDER[a.league] == null ? 99 : LEAGUE_ORDER[a.league]) -
      (LEAGUE_ORDER[b.league] == null ? 99 : LEAGUE_ORDER[b.league]);
    if (leagueDiff !== 0) return leagueDiff;
    return a.name.localeCompare(b.name, 'zh-Hans-CN');
  }

  function haystack(player) {
    return [player.name, player.realName, player.alias, player.team, player.league].join(' ').toLowerCase();
  }

  function searchMatched() {
    const query = state.search.trim().toLowerCase();
    if (!query) return PLAYERS;
    return PLAYERS.filter((player) => haystack(player).indexOf(query) !== -1);
  }

  function basePlayers() {
    const matched = searchMatched();
    return matched.filter((player) => state.leagues.has(player.league));
  }

  function visiblePlayers() {
    const base = basePlayers();
    if (state.status === 'all') return base;
    return base.filter((player) => statusGroup(player) === state.status);
  }

  function buildLeagueButtons() {
    leagueFilters.innerHTML = LEAGUES.map((league) => {
      const count = PLAYERS.filter((player) => player.league === league.id).length;
      return '<button class="league-btn league-' + league.slug + '" type="button" data-league="' + esc(league.id) +
        '" aria-pressed="true"><span class="league-btn-name">' + esc(league.name) +
        '</span><span class="league-btn-count">' + count + '</span></button>';
    }).join('');
  }

  function buildStatusButtons() {
    statusFilters.innerHTML = STATUS_OPTIONS.map((option) => {
      return '<button class="status-btn" type="button" data-status="' + esc(option.id) +
        '" aria-pressed="' + (option.id === state.status ? 'true' : 'false') +
        '"><span class="status-btn-label">' + esc(option.label) +
        '</span><span class="status-btn-count">0</span></button>';
    }).join('');
  }

  function refreshCounts(visible) {
    const matched = searchMatched();
    const statusMatched = state.status === 'all'
      ? matched
      : matched.filter((player) => statusGroup(player) === state.status);
    leagueFilters.querySelectorAll('[data-league]').forEach((button) => {
      const id = button.getAttribute('data-league');
      button.setAttribute('aria-pressed', state.leagues.has(id) ? 'true' : 'false');
      const count = statusMatched.filter((player) => player.league === id).length;
      const countEl = button.querySelector('.league-btn-count');
      if (countEl) countEl.textContent = String(count);
    });

    const base = basePlayers();
    const counts = { all: base.length, active: 0, retired: 0, freeAgent: 0 };
    base.forEach((player) => {
      counts[statusGroup(player)] += 1;
    });

    statusFilters.querySelectorAll('[data-status]').forEach((button) => {
      const id = button.getAttribute('data-status');
      button.setAttribute('aria-pressed', id === state.status ? 'true' : 'false');
      const countEl = button.querySelector('.status-btn-count');
      if (countEl) countEl.textContent = String(counts[id] || 0);
    });

    $('visibleCount').textContent = visible.length.toLocaleString('en-US');
    $('filterToggleCount').textContent = visible.length.toLocaleString('en-US') + ' 位';
    const monthTotal = visible.filter((player) => player.month === state.month).length;
    $('monthCount').textContent = '本月 ' + monthTotal + ' 位生日';
    emptyBanner.hidden = visible.length > 0;
  }

  function renderToday() {
    $('todayMonth').textContent = String(TODAY.m);
    $('todayDay').textContent = String(TODAY.d);
    $('todayLabelDate').textContent = TODAY_LABEL;
    const list = PLAYERS
      .filter((player) => player.month === TODAY.m && player.day === TODAY.d)
      .sort(comparePlayers);
    const copy = $('todayCopy');
    const names = $('todayNames');
    if (!list.length) {
      copy.textContent = '今天没有收录到生日';
      names.innerHTML = '<span class="today-name">换个日期看看</span>';
      return;
    }
    copy.textContent = '今天有 ' + list.length + ' 位选手生日';
    names.innerHTML = list.map((player) => {
      const real = player.realName ? '<span class="real-name">' + esc(player.realName) + '</span>' : '';
      return '<span class="today-name"><span class="league-pill league-' + slug(player.league) + '">' +
        esc(player.league) + '</span>' + esc(player.name) + real + '</span>';
    }).join('');
  }

  function renderCoverage() {
    const list = Array.isArray(DATA.coverage) ? DATA.coverage : [];
    $('coverageList').innerHTML = list.map((item) => {
      return '<li><strong>' + esc(item.league) + '</strong>' + esc(item.text) + '</li>';
    }).join('');
  }

  function updateMasthead() {
    const generated = (DATA.generatedAt || '2026-12-31').replace(/-/g, '.');
    const sourceLabel = dataOrigin === 'remote' ? ' · 联网数据' : ' · 内嵌数据';
    $('mastheadNote').textContent = '数据截至 ' + generated +
      ' · 共 ' + PLAYERS.length.toLocaleString('en-US') + ' 条可确认生日记录' + sourceLabel;
    $('detailFoot').textContent = '年龄按 ' + TODAY_LABEL + ' 计算；在役状态截至 ' +
      generated + '；只显示已收录出生月日的选手。';
  }

  function setRefreshStatus(message, isError) {
    const statusEl = $('refreshStatus');
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.classList.toggle('is-error', Boolean(isError));
  }

  function remoteDataUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get('data') || window.__PLAYERS_DATA_URL__ || './players.json';
  }

  function applyData(nextData) {
    DATA = nextData;
    PLAYERS = DATA.players;
    buildLeagueButtons();
    buildStatusButtons();
    renderToday();
    renderCoverage();
    updateMasthead();
    renderAll();
  }

  let lastRemoteFetch = 0;

  async function refreshFromRemote(manual) {
    const button = $('refreshData');
    if (button) button.disabled = true;
    if (manual) setRefreshStatus('正在刷新…', false);

    const url = remoteDataUrl();
    const separator = url.indexOf('?') === -1 ? '?' : '&';
    try {
      const response = await fetch(url + separator + 't=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const nextData = await response.json();
      if (!nextData || !Array.isArray(nextData.players)) throw new Error('数据格式不正确');
      dataOrigin = 'remote';
      applyData(nextData);
      setRefreshStatus('已刷新 · ' + (nextData.generatedAt || '最新'), false);
      return true;
    } catch (error) {
      if (manual) setRefreshStatus('当前无法联网，继续使用内嵌数据', true);
      return false;
    } finally {
      lastRemoteFetch = Date.now();
      if (button) button.disabled = false;
    }
  }

  function maybeRefreshFromRemote() {
    if (Date.now() - lastRemoteFetch < 60000) return;
    refreshFromRemote(false);
  }

  function renderCalendar(visible, animateMonth) {
    const year = state.year;
    const month = state.month;
    $('calYear').textContent = String(year);
    $('calMonth').textContent = month + '月';
    calendarGrid.setAttribute('aria-label', year + '年' + month + '月日历');

    const firstDay = new Date(year, month - 1, 1);
    const startPad = (firstDay.getDay() + 6) % 7;
    const byDay = new Map();
    visible.forEach((player) => {
      if (player.month !== month) return;
      if (!byDay.has(player.day)) byDay.set(player.day, []);
      byDay.get(player.day).push(player);
    });
    byDay.forEach((list) => list.sort(comparePlayers));

    let html = '';
    for (let index = 0; index < 42; index += 1) {
      if (index % 7 === 0) html += '<div class="calendar-row" role="row">';
      const date = new Date(year, month - 1, 1 + (index - startPad));
      const y = date.getFullYear();
      const m = date.getMonth() + 1;
      const d = date.getDate();
      const inMonth = y === year && m === month;
      const isToday = y === TODAY.y && m === TODAY.m && d === TODAY.d;
      const isSelected = inMonth && d === state.selectedDay;
      const weekday = (date.getDay() + 6) % 7;
      const isWeekend = weekday >= 5;
      const birthdays = inMonth ? (byDay.get(d) || []) : [];

      let chips = '';
      let more = '';
      let moreMobile = '';
      if (birthdays.length) {
        chips = birthdays.slice(0, 3).map((player) => {
          const title = player.name + ' · ' + player.league +
            (player.realName ? ' · ' + player.realName : '') +
            (player.team ? ' · ' + player.team : '') +
            ' · ' + player.month + '月' + player.day + '日';
          return '<span class="chip league-' + slug(player.league) + '" title="' + esc(title) +
            '"><span class="chip-name">' + esc(player.name) + '</span></span>';
        }).join('');
        if (birthdays.length > 3) more = '<span class="more">+' + (birthdays.length - 3) + '</span>';
        if (birthdays.length > 1) moreMobile = '<span class="more-mobile">+' + (birthdays.length - 1) + '</span>';
      }

      let label;
      if (!inMonth) {
        label = m + '月' + d + '日，点击切换到该月份';
      } else if (!birthdays.length) {
        label = m + '月' + d + '日，没有收录生日';
      } else {
        label = m + '月' + d + '日，' + birthdays.length + ' 位选手生日：' +
          birthdays.slice(0, 5).map((player) => player.name).join('、') +
          (birthdays.length > 5 ? ' 等' : '');
      }
      if (isToday) label = '今天，' + label;

      const classes = ['cell'];
      if (!inMonth) classes.push('is-out');
      if (isWeekend) classes.push('weekend');
      if (isToday) classes.push('is-today');
      if (isSelected) classes.push('is-selected');

      html += '<div class="' + classes.join(' ') + '" role="gridcell" tabindex="' + (inMonth ? '0' : '-1') +
        '" data-date="' + y + '-' + m + '-' + d + '" aria-label="' + esc(label) +
        '" aria-selected="' + (isSelected ? 'true' : 'false') + '">' +
        '<div class="day-head"><span class="day-num">' + d + '</span>' +
        (isToday ? '<span class="today-flag">TODAY</span>' : '') + '</div>' +
        '<div class="chip-list">' + chips + more + moreMobile + '</div></div>';
      if (index % 7 === 6) html += '</div>';
    }

    calendarGrid.classList.remove('month-enter');
    if (animateMonth) {
      // 重新触发月份切换动画
      void calendarGrid.offsetWidth;
      calendarGrid.classList.add('month-enter');
    }
    calendarGrid.innerHTML = html;
  }

  function renderDetail(visible) {
    const list = visible
      .filter((player) => player.month === state.month && player.day === state.selectedDay)
      .sort(comparePlayers);
    $('detailDate').textContent = state.month + '月' + state.selectedDay + '日';
    $('detailCount').textContent = list.length + ' 位选手生日';

    if (!list.length) {
      $('detailList').innerHTML = '<div class="detail-empty"><strong>—</strong>这一天暂时没有收录生日。可以切换到其他日期，或放宽筛选。</div>';
      return;
    }

    $('detailList').innerHTML = list.map((player) => {
      const group = statusGroup(player);
      const tags = '<span class="league-pill league-' + slug(player.league) + '">' + esc(player.league) + '</span>' +
        '<span class="status-badge is-' + group + '">' + esc(statusText(player)) + '</span>' +
        (player.lunar ? '<span class="status-badge">农历</span>' : '');

      const meta = [];
      if (player.team) meta.push(player.team);
      if (player.role) meta.push(player.role);
      if (!meta.length) meta.push('队伍 / 位置未记录');

      const age = ageOf(player);
      const birth = player.year
        ? player.year + '年' + player.month + '月' + player.day + '日' + (age == null ? '' : ' · ' + age + ' 岁')
        : player.month + '月' + player.day + '日 · 年份未收录';
      const real = player.realName ? '<span class="real-name">' + esc(player.realName) + '</span>' : '';
      const note = player.note ? '<p class="detail-note">' + esc(player.note) + '</p>' : '';

      return '<article class="detail-item"><div class="detail-tags">' + tags +
        '</div><h3 class="detail-name">' + esc(player.name) + real +
        '</h3><p class="detail-meta">' + esc(meta.join(' · ')) +
        '</p><p class="detail-birth">' + esc(birth) + '</p>' + note + '</article>';
    }).join('');
  }

  function renderAll(options) {
    const opts = options || {};
    const visible = visiblePlayers();
    refreshCounts(visible);
    renderCalendar(visible, Boolean(opts.animateMonth));
    renderDetail(visible);
  }

  function setMonth(year, month) {
    state.year = year;
    state.month = month;
    state.selectedDay = (year === TODAY.y && month === TODAY.m) ? TODAY.d : 1;
    renderAll({ animateMonth: true });
  }

  function goToToday() {
    state.year = TODAY.y;
    state.month = TODAY.m;
    state.selectedDay = TODAY.d;
    renderAll({ animateMonth: true });
  }

  function onCalendarClick(event) {
    const cell = event.target.closest('.cell');
    if (!cell) return;
    const parts = cell.getAttribute('data-date').split('-').map(Number);
    const y = parts[0];
    const m = parts[1];
    const d = parts[2];
    if (y !== state.year || m !== state.month) {
      state.year = y;
      state.month = m;
      state.selectedDay = d;
      renderAll({ animateMonth: true });
      return;
    }
    state.selectedDay = d;
    renderAll();
  }

  function onCalendarKeydown(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const cell = event.target.closest('.cell');
    if (!cell) return;
    event.preventDefault();
    onCalendarClick({ target: cell });
  }

  let searchTimer = null;
  function onSearchInput() {
    searchClear.hidden = !searchInput.value;
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      state.search = searchInput.value;
      renderAll();
    }, 90);
  }

  const mobileQuery = window.matchMedia('(max-width: 900px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function syncFiltersPanel() {
    filtersPanel.open = !mobileQuery.matches;
  }

  function init() {
    buildLeagueButtons();
    buildStatusButtons();
    renderToday();
    renderCoverage();
    syncFiltersPanel();
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', syncFiltersPanel);
    else if (mobileQuery.addListener) mobileQuery.addListener(syncFiltersPanel);

    updateMasthead();

    leagueFilters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-league]');
      if (!button) return;
      const id = button.getAttribute('data-league');
      if (state.leagues.has(id)) state.leagues.delete(id);
      else state.leagues.add(id);
      renderAll();
    });

    $('leagueAll').addEventListener('click', () => {
      state.leagues = new Set(LEAGUES.map((league) => league.id));
      renderAll();
    });

    $('leagueNone').addEventListener('click', () => {
      state.leagues = new Set();
      renderAll();
    });

    statusFilters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-status]');
      if (!button) return;
      state.status = button.getAttribute('data-status');
      renderAll();
    });

    searchInput.addEventListener('input', onSearchInput);
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      state.search = '';
      searchClear.hidden = true;
      searchInput.focus();
      renderAll();
    });

    $('prevMonth').addEventListener('click', () => {
      let year = state.year;
      let month = state.month - 1;
      if (month < 1) {
        month = 12;
        year -= 1;
      }
      setMonth(year, month);
    });

    $('nextMonth').addEventListener('click', () => {
      let year = state.year;
      let month = state.month + 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
      setMonth(year, month);
    });

    $('todayBtn').addEventListener('click', goToToday);
    $('todayAction').addEventListener('click', function () {
      goToToday();
      $('calendar').scrollIntoView({
        behavior: reduceMotion.matches ? 'auto' : 'smooth',
        block: 'start'
      });
    });

    calendarGrid.addEventListener('click', onCalendarClick);
    calendarGrid.addEventListener('keydown', onCalendarKeydown);
    calendarGrid.addEventListener('animationend', () => calendarGrid.classList.remove('month-enter'));

    renderAll();

    if ($('refreshData')) {
      $('refreshData').addEventListener('click', () => refreshFromRemote(true));
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) maybeRefreshFromRemote();
    });

    refreshFromRemote(false);
  }

  init();
})();
