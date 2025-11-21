(function(){
  'use strict';
  window.App = window.App || {};

  // State and configuration
  const DEFAULT_SORT = { key: 'market_cap_rank', dir: 'asc' };

  const getPrefs = () => window.AppUtils.storage.get('prefs', { currency: 'usd', refreshInterval: 30000 });
  const getWatchlist = () => new Set(window.AppUtils.storage.get('watchlist', []));
  const getSort = () => window.AppUtils.storage.get('sort', DEFAULT_SORT);

  window.App.State = {
    items: [],
    filtered: [],
    loading: false,
    lastUpdated: 0,
    prefs: getPrefs(),
    watchlist: getWatchlist(),
    sort: getSort(),
    searchQuery: '',
    onlyWatchlist: false,
    refreshTimer: null,
  };

  function buildRowHTML(it, currency){
    const sym = window.AppUtils.currencySymbol(currency);
    const p1h = it.price_change_percentage_1h_in_currency;
    const p24 = it.price_change_percentage_24h_in_currency;
    const p7d = it.price_change_percentage_7d_in_currency;
    const cls1h = p1h >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]';
    const cls24 = p24 >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]';
    const cls7 = p7d >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]';
    const arrowUp = '<svg class="inline -mt-[2px]" width="10" height="10" viewBox="0 0 24 24" fill="none"><path d="M12 5l7 7H5l7-7z" fill="currentColor"/></svg>';
    const arrowDown = '<svg class="inline -mt-[2px]" width="10" height="10" viewBox="0 0 24 24" fill="none"><path d="M12 19l-7-7h14l-7 7z" fill="currentColor"/></svg>';
    const starFilled = '<svg width="18" height="18" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>';
    const starOutline = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27z" stroke-width="1.5" fill="none"/></svg>';
    const watched = window.App.State.watchlist.has(it.id);
    const spark = (it.sparkline_in_7d && Array.isArray(it.sparkline_in_7d.price)) ? window.AppUtils.drawSparklineSVG(it.sparkline_in_7d.price.slice(-60), 120, 40) : '';

    return `
      <tr class="table-row-hover fade-in-up">
        <td class="py-3 px-3 text-black/60">${it.market_cap_rank || ''}</td>
        <td class="py-3 px-3">
          <div class="flex items-center gap-3">
            <img src="${it.image}" alt="${it.symbol.toUpperCase()}" class="token-avatar" loading="lazy">
            <div class="min-w-0">
              <div class="font-medium truncate">${it.name}</div>
              <div class="text-xs text-black/50 uppercase">${it.symbol}</div>
            </div>
          </div>
        </td>
        <td class="py-3 px-3 font-medium">${window.AppUtils.formatCurrency(it.current_price, currency)}</td>
        <td class="py-3 px-3 ${cls1h}">${p1h >= 0 ? arrowUp : arrowDown} ${window.AppUtils.formatPercent(p1h)}</td>
        <td class="py-3 px-3 ${cls24}">${p24 >= 0 ? arrowUp : arrowDown} ${window.AppUtils.formatPercent(p24)}</td>
        <td class="py-3 px-3 ${cls7}">${p7d >= 0 ? arrowUp : arrowDown} ${window.AppUtils.formatPercent(p7d)}</td>
        <td class="py-3 px-3">${window.AppUtils.formatCurrency(it.market_cap, currency)}</td>
        <td class="py-3 px-3">${sym}${window.AppUtils.formatNumber(it.total_volume)}</td>
        <td class="py-3 px-3">
          <div class="w-[120px] h-[40px]">${spark}</div>
        </td>
        <td class="py-3 px-3 text-right">
          <button class="watch-btn inline-flex items-center justify-center rounded-md border border-black/10 px-2.5 py-1.5 hover:bg-black/5" data-watch-id="${it.id}" aria-pressed="${watched ? 'true' : 'false'}" title="Toggle watchlist">
            ${watched ? starFilled : starOutline}
          </button>
        </td>
      </tr>
    `;
  }

  function applyFilters(){
    const S = window.App.State;
    const q = (S.searchQuery || '').trim().toLowerCase();
    let arr = S.items.slice();
    if (q) {
      arr = arr.filter(x => (x.name && x.name.toLowerCase().includes(q)) || (x.symbol && String(x.symbol).toLowerCase().includes(q)));
    }
    if (S.onlyWatchlist) {
      arr = arr.filter(x => S.watchlist.has(x.id));
    }
    // Sort
    const { key, dir } = S.sort || { key: 'market_cap_rank', dir: 'asc' };
    arr.sort((a,b) => {
      const va = a[key]; const vb = b[key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'string' && typeof vb === 'string') {
        return dir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return dir === 'asc' ? (va - vb) : (vb - va);
    });
    S.filtered = arr;
  }

  function renderTable(){
    const S = window.App.State;
    const $tbody = $('#table-body');
    const currency = S.prefs.currency || 'usd';

    if (S.loading && S.items.length === 0) {
      // skeleton rows
      const skeleton = Array.from({length: 10}).map(() => `
        <tr>
          <td class="py-3 px-3 text-black/30">-</td>
          <td class="py-3 px-3"><div class="flex items-center gap-3"><div class="token-avatar skeleton"></div><div class="w-32 h-3 rounded skeleton"></div></div></td>
          <td class="py-3 px-3"><div class="w-20 h-3 rounded skeleton"></div></td>
          <td class="py-3 px-3"><div class="w-12 h-3 rounded skeleton"></div></td>
          <td class="py-3 px-3"><div class="w-12 h-3 rounded skeleton"></div></td>
          <td class="py-3 px-3"><div class="w-12 h-3 rounded skeleton"></div></td>
          <td class="py-3 px-3"><div class="w-24 h-3 rounded skeleton"></div></td>
          <td class="py-3 px-3"><div class="w-24 h-3 rounded skeleton"></div></td>
          <td class="py-3 px-3"><div class="w-[120px] h-[40px] rounded skeleton"></div></td>
          <td class="py-3 px-3 text-right"><div class="w-8 h-7 rounded skeleton ml-auto"></div></td>
        </tr>
      `).join('');
      $tbody.html(skeleton);
      return;
    }

    applyFilters();
    const rows = (S.filtered || []).map(it => buildRowHTML(it, currency)).join('');
    $tbody.html(rows || `<tr><td colspan="10" class="py-6 px-3 text-center text-black/60">No assets match your filters</td></tr>`);

    // KPIs
    $('#kpi-assets').text(S.items.length);
    $('#kpi-matching').text(S.filtered.length);
    $('#kpi-status').text(S.loading ? 'Updating' : 'Live');

    // Last updated
    const $lu = $('#last-updated-bar');
    const ago = window.AppUtils.timeAgo(S.lastUpdated);
    $lu.text(S.lastUpdated ? ('Last updated ' + ago) : 'Loading...');
  }

  async function loadData(){
    const S = window.App.State;
    const currency = S.prefs.currency || 'usd';
    const url = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=' + encodeURIComponent(currency) + '&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=1h,24h,7d';

    S.loading = true; renderTable();
    $('#error-banner').addClass('hidden').text('');
    try {
      const data = await window.AppUtils.fetchJSON(url, { timeout: 15000 });
      if (!Array.isArray(data)) throw new Error('Unexpected response');
      S.items = data;
      S.lastUpdated = Date.now();
    } catch (e) {
      $('#error-banner').removeClass('hidden').text('Failed to load market data. Please try again. (' + (e && e.message ? e.message : 'error') + ')');
    } finally {
      S.loading = false; renderTable();
    }
  }

  function setAutoRefresh(ms){
    const S = window.App.State;
    if (S.refreshTimer) { clearInterval(S.refreshTimer); S.refreshTimer = null; }
    if (ms && ms > 0) {
      S.refreshTimer = setInterval(() => {
        loadData();
      }, ms);
    }
  }

  function bindEvents(){
    const S = window.App.State;

    // Search
    $('#search').on('input', window.AppUtils.debounce(function(){
      S.searchQuery = $(this).val();
      renderTable();
    }, 200));

    // Currency
    $('#currency').val(S.prefs.currency);
    $('#currency').on('change', function(){
      S.prefs.currency = $(this).val();
      window.AppUtils.storage.set('prefs', S.prefs);
      loadData();
    });

    // Refresh interval
    $('#refreshInterval').val(String(S.prefs.refreshInterval));
    $('#refreshInterval').on('change', function(){
      const v = parseInt($(this).val(), 10) || 0;
      S.prefs.refreshInterval = v;
      window.AppUtils.storage.set('prefs', S.prefs);
      setAutoRefresh(v);
    });

    // Manual refresh
    $('#btn-refresh').on('click', function(){
      $('#kpi-status').text('Updating');
      loadData();
    });

    // Watchlist toggle filter
    $('#btn-watchlist-toggle').on('click', function(){
      S.onlyWatchlist = !S.onlyWatchlist;
      $(this).attr('aria-pressed', String(S.onlyWatchlist));
      $(this).toggleClass('ring-1 ring-[#0EA5E9]/30');
      renderTable();
    });

    // Sort headers
    $('thead').on('click', 'th[data-sort-key]', function(){
      const key = $(this).data('sort-key');
      if (!key) return;
      if (S.sort && S.sort.key === key) {
        S.sort.dir = S.sort.dir === 'asc' ? 'desc' : 'asc';
      } else {
        S.sort = { key: String(key), dir: 'desc' };
      }
      window.AppUtils.storage.set('sort', S.sort);
      renderTable();
    });

    // Watchlist star
    $('#table-body').on('click', 'button[data-watch-id]', function(){
      const id = $(this).data('watch-id');
      if (!id) return;
      if (S.watchlist.has(id)) S.watchlist.delete(id); else S.watchlist.add(id);
      window.AppUtils.storage.set('watchlist', Array.from(S.watchlist));
      renderTable();
    });

    // Periodic last-updated refresher text
    setInterval(() => { renderTable(); }, 10000);
  }

  window.App.init = function(){
    // Initial control values
    $('#currency').val(window.App.State.prefs.currency);
    $('#refreshInterval').val(String(window.App.State.prefs.refreshInterval));

    bindEvents();
    setAutoRefresh(window.App.State.prefs.refreshInterval);
    loadData();
  };

  window.App.render = function(){
    // Initial render, table body filled in loadData
    renderTable();
  };
})();
