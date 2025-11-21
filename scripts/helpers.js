(function(){
  'use strict';
  // Utilities and helper functions
  window.AppUtils = window.AppUtils || {};

  // Local storage helpers with namespace
  const NS = 'cryptoDash';
  function nsKey(key){ return NS + '.' + key; }

  window.AppUtils.storage = {
    get(key, fallback){
      try {
        const raw = localStorage.getItem(nsKey(key));
        return raw ? JSON.parse(raw) : (fallback === undefined ? null : fallback);
      } catch(e){ return fallback === undefined ? null : fallback; }
    },
    set(key, value){
      try { localStorage.setItem(nsKey(key), JSON.stringify(value)); } catch(e) {}
    },
    remove(key){
      try { localStorage.removeItem(nsKey(key)); } catch(e) {}
    }
  };

  // Number and currency formatting
  const CURRENCY_SYMBOLS = { usd: '$', eur: '€', gbp: '£' };
  window.AppUtils.currencySymbol = function(code){ return CURRENCY_SYMBOLS[code] || '$'; };

  window.AppUtils.formatCurrency = function(value, code){
    const symbol = window.AppUtils.currencySymbol(code || 'usd');
    if (value === null || value === undefined || isNaN(value)) return symbol + '0';
    let abs = Math.abs(value);
    let formatted;
    if (abs >= 1e12) formatted = (value/1e12).toFixed(2) + 'T';
    else if (abs >= 1e9) formatted = (value/1e9).toFixed(2) + 'B';
    else if (abs >= 1e6) formatted = (value/1e6).toFixed(2) + 'M';
    else if (abs >= 1e3) formatted = (value/1e3).toFixed(2) + 'K';
    else formatted = value.toFixed(value < 1 ? 6 : 2);
    return symbol + formatted;
  };

  window.AppUtils.formatNumber = function(value){
    if (value === null || value === undefined || isNaN(value)) return '0';
    const abs = Math.abs(value);
    if (abs >= 1e12) return (value/1e12).toFixed(2) + 'T';
    if (abs >= 1e9) return (value/1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return (value/1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return (value/1e3).toFixed(2) + 'K';
    return String(value);
  };

  window.AppUtils.formatPercent = function(value){
    if (value === null || value === undefined || isNaN(value)) return '0%';
    const sign = value > 0 ? '+' : '';
    return sign + value.toFixed(2) + '%';
  };

  window.AppUtils.timeAgo = function(date){
    if (!date) return '';
    const now = Date.now();
    const diff = Math.max(0, now - date);
    const s = Math.floor(diff/1000);
    if (s < 60) return s + 's ago';
    const m = Math.floor(s/60);
    if (m < 60) return m + 'm ago';
    const h = Math.floor(m/60);
    return h + 'h ago';
  };

  // Fetch with timeout and JSON parsing
  window.AppUtils.fetchJSON = async function(url, opts){
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), (opts && opts.timeout) || 12000);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: (opts && opts.headers) || {} });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      return data;
    } finally {
      clearTimeout(timeout);
    }
  };

  // Sparkline SVG generator from array of prices
  window.AppUtils.drawSparklineSVG = function(values, width, height){
    const w = width || 120; const h = height || 40; const pad = 2;
    if (!Array.isArray(values) || values.length < 2) {
      return '<svg width="' + w + '" height="' + h + '"></svg>';
    }
    const min = Math.min.apply(null, values);
    const max = Math.max.apply(null, values);
    const range = (max - min) || 1;
    const stepX = (w - pad*2) / (values.length - 1);
    const pts = values.map((v, i) => {
      const x = pad + i * stepX;
      const y = pad + (h - pad*2) - ((v - min) / range) * (h - pad*2);
      return [x, y];
    });
    let d = 'M' + pts[0][0].toFixed(2) + ',' + pts[0][1].toFixed(2);
    for (let i = 1; i < pts.length; i++) {
      d += ' L' + pts[i][0].toFixed(2) + ',' + pts[i][1].toFixed(2);
    }
    const trendUp = values[values.length - 1] >= values[0];
    const stroke = trendUp ? 'var(--green)' : 'var(--red)';
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="7 day sparkline"><path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="1.8" stroke-linecap="round"/></svg>';
  };

  // Debounce and throttle
  window.AppUtils.debounce = function(fn, wait){
    let t; return function(){ const ctx=this, args=arguments; clearTimeout(t); t=setTimeout(() => fn.apply(ctx, args), wait); };
  };
  window.AppUtils.throttle = function(fn, wait){
    let inThrottle=false, lastArgs=null, lastCtx=null; return function(){
      if (inThrottle){ lastArgs=arguments; lastCtx=this; return; }
      fn.apply(this, arguments); inThrottle=true;
      setTimeout(() => { inThrottle=false; if (lastArgs){ fn.apply(lastCtx, lastArgs); lastArgs=null; lastCtx=null; } }, wait);
    };
  };
})();
