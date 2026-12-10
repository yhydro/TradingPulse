/**
 * ============================================================================
 * TRADEPULSE XETRA ULTRA – STATE, INDIKATOREN, TICK- & TRADING-ENGINE
 * ============================================================================
 */

// --- FORMATIERUNG & HELFER ---
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const fmtEur = (n) =>
  (Number.isFinite(n) ? n : 0).toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + ' €';

const fmtSignedEur = (n) => {
  const v = r2(n);
  return (v > 0 ? '+' : '') + v.toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + ' €';
};

const fmtSignedPct = (n) => {
  const v = r2(n);
  return (v > 0 ? '+' : '') + v.toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + '%';
};

// --- WEB AUDIO SOUND ENGINE ---
class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  unlock() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (e) {}
  }

  tone(freq, type = 'sine', dur = 0.1, vol = 0.05, delay = 0) {
    if (!this.enabled) return;
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
      g.gain.setValueAtTime(vol, this.ctx.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + delay + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(this.ctx.currentTime + delay);
      o.stop(this.ctx.currentTime + delay + dur);
    } catch (e) {}
  }

  buy() {
    this.tone(587.33, 'sine', 0.09, 0.05, 0);
    this.tone(880, 'sine', 0.14, 0.06, 0.06);
  }

  closeWin() {
    this.tone(659.25, 'triangle', 0.1, 0.06, 0);
    this.tone(987.77, 'triangle', 0.16, 0.06, 0.07);
  }

  closeLoss() {
    this.tone(330, 'sawtooth', 0.12, 0.04, 0);
    this.tone(246.94, 'sawtooth', 0.16, 0.04, 0.08);
  }

  levelUp() {
    this.tone(523.25, 'sine', 0.1, 0.06, 0);
    this.tone(659.25, 'sine', 0.1, 0.06, 0.07);
    this.tone(783.99, 'sine', 0.1, 0.06, 0.14);
    this.tone(1046.5, 'sine', 0.25, 0.08, 0.21);
  }

  err() {
    this.tone(180, 'sawtooth', 0.15, 0.05, 0);
  }
}

window.sfx = new SoundFX();

// --- EVENT-BRIDGE ZUR UI-SCHICHT ---
window.EngineEvents = {
  onToast: () => {},
  onNewsUpdate: () => {},
  onFeedStatus: () => {},
  onTickChartUpdate: () => {},
  onPanelsTick: () => {},
  onPriceLinesChanged: () => {},
  onStateChanged: () => {}
};

// --- GLOBALER ENGINE-ZUSTAND ---
window.state = null;
window.market = {}; // { [symbol]: { price, prevClose, anchor, candlesByTf: {}, isYahoo: false } }
window.headerIndexState = HEADER_INDICES.map((i) => ({ ...i }));
window.timeAndSales = [];

function defaultState() {
  return {
    cash: START_CAPITAL,
    xp: 0,
    winStreak: 0,
    tradedDaxSymbols: [],
    tradedMdaxCount: 0,
    usedMultiChart: false,
    layout: 1,
    activePane: 0,
    paneSymbols: ['SAP.DE', 'RHM.DE', 'NVDA', 'SIE.DE'],
    timeframe: '5m',
    chartType: 'candles',
    speed: 1,
    sound: true,
    theme: 'dark',
    indicators: {
      ema20: true,
      ema50: true,
      sma200: false,
      bb: false,
      vwap: false,
      vol: true,
      rsi: false,
      macd: false
    },
    wlIndexFilter: 'ALL',
    favorites: ['SAP.DE', 'RHM.DE', 'ALV.DE', 'SIE.DE', 'NVDA'],
    customAssets: [],
    orderForm: { side: 'long', type: 'market', leverage: 1 },
    dockTab: 'positions',
    dockCollapsed: false,
    positions: [],
    orders: [],
    history: [],
    equityCurve: [
      {
        time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
        equity: START_CAPITAL
      }
    ],
    unlockedAch: [],
    dailyMissionProgress: { tradesToday: 0, profitToday: 0 },
    newsFeed: [
      { sym: 'XETRA', text: 'Handelssystem verbunden: 124 DAX, MDAX, TecDAX & SDAX Aktien live handelbar.' },
      { sym: 'SAP.DE', text: 'SAP SE führt DAX-40-Umsätze zum Handelsstart an.' },
      { sym: 'RHM.DE', text: 'Rheinmetall AG bleibt im Fokus institutioneller Momentum-Trader.' }
    ]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.cash !== 'number') return defaultState();
    sfx.enabled = parsed.sound !== false;
    return { ...defaultState(), ...parsed };
  } catch (e) {
    return defaultState();
  }
}

let saveStateTimer = null;
function saveState() {
  clearTimeout(saveStateTimer);
  saveStateTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }, 0);
}

function resetAccountState() {
  localStorage.removeItem(STORAGE_KEY);
  state = defaultState();
  saveState();
}

function getAllAssets() {
  return [...XETRA_CATALOG, ...(state?.customAssets || [])];
}

function getAssetMeta(sym) {
  return (
    getAllAssets().find((a) => a.symbol === sym) || {
      symbol: sym,
      name: sym,
      isin: 'N/A',
      index: 'GLOBAL',
      sector: 'Sonstige',
      price: 100
    }
  );
}

function getActiveSymbol() {
  return (state && state.paneSymbols[state.activePane]) || 'SAP.DE';
}

// --- INDIKATOR-MATHEMATIK ---
function calcEMA(candles, period) {
  if (!candles.length) return [];
  const k = 2 / (period + 1);
  let ema = candles[0].close;
  return candles.map((c, i) => {
    if (i > 0) ema = c.close * k + ema * (1 - k);
    return { time: c.time, value: r2(ema) };
  });
}

function calcSMA(candles, period) {
  const out = [];
  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) sum += candles[i - j].close;
    out.push({ time: candles[i].time, value: r2(sum / period) });
  }
  return out;
}

function calcBB(candles, period = 20, mult = 2) {
  const upper = [];
  const mid = [];
  const lower = [];
  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) sum += candles[i - j].close;
    const mean = sum / period;
    let sq = 0;
    for (let j = 0; j < period; j++) sq += Math.pow(candles[i - j].close - mean, 2);
    const std = Math.sqrt(sq / period);
    upper.push({ time: candles[i].time, value: r2(mean + mult * std) });
    mid.push({ time: candles[i].time, value: r2(mean) });
    lower.push({ time: candles[i].time, value: r2(mean - mult * std) });
  }
  return { upper, mid, lower };
}

function calcVWAP(candles) {
  let cumPV = 0;
  let cumVol = 0;
  return candles.map((c) => {
    const tp = (c.high + c.low + c.close) / 3;
    const vol = c.volume || 1000;
    cumPV += tp * vol;
    cumVol += vol;
    return { time: c.time, value: r2(cumPV / cumVol) };
  });
}

function calcHeikinAshi(candles) {
  const ha = [];
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const haClose = r2((c.open + c.high + c.low + c.close) / 4);
    const haOpen =
      i === 0
        ? r2((c.open + c.close) / 2)
        : r2((ha[i - 1].open + ha[i - 1].close) / 2);
    const haHigh = r2(Math.max(c.high, haOpen, haClose));
    const haLow = r2(Math.min(c.low, haOpen, haClose));
    ha.push({ time: c.time, open: haOpen, high: haHigh, low: haLow, close: haClose });
  }
  return ha;
}

function calcRSI(candles, period = 14) {
  if (candles.length <= period) return [];
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const d = candles[i].close - candles[i - 1].close;
    if (d >= 0) gains += d;
    else losses -= d;
  }
  let avgG = gains / period;
  let avgL = losses / period;
  const res = [];
  for (let i = period + 1; i < candles.length; i++) {
    const d = candles[i].close - candles[i - 1].close;
    avgG = (avgG * (period - 1) + (d > 0 ? d : 0)) / period;
    avgL = (avgL * (period - 1) + (d < 0 ? -d : 0)) / period;
    const rs = avgL === 0 ? 100 : avgG / avgL;
    res.push({ time: candles[i].time, value: r2(100 - 100 / (1 + rs)) });
  }
  return res;
}

function calcATR(candles, period = 14) {
  if (!Number.isInteger(period) || period < 1) {
    throw new RangeError('ATR period must be a positive integer.');
  }
  if (candles.length < period) return [];

  const trueRanges = candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    return Math.max(
      c.high - c.low,
      Math.abs(c.high - candles[i - 1].close),
      Math.abs(c.low - candles[i - 1].close)
    );
  });

  let atr = trueRanges.slice(0, period).reduce((sum, range) => sum + range, 0) / period;
  const result = [{ time: candles[period - 1].time, value: r2(atr) }];
  for (let i = period; i < candles.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period;
    result.push({ time: candles[i].time, value: r2(atr) });
  }
  return result;
}

function calcStochastic(candles, period = 14, smoothK = 3, smoothD = 3) {
  if (![period, smoothK, smoothD].every((value) => Number.isInteger(value) && value > 0)) {
    throw new RangeError('Stochastic periods must be positive integers.');
  }
  if (candles.length < period + smoothK + smoothD - 2) return { k: [], d: [] };

  const rawK = [];
  for (let i = period - 1; i < candles.length; i++) {
    const window = candles.slice(i - period + 1, i + 1);
    const highestHigh = Math.max(...window.map((c) => c.high));
    const lowestLow = Math.min(...window.map((c) => c.low));
    const range = highestHigh - lowestLow;
    const value = range === 0 ? 50 : ((candles[i].close - lowestLow) / range) * 100;
    rawK.push({ time: candles[i].time, value: r2(value) });
  }

  const k = [];
  for (let i = smoothK - 1; i < rawK.length; i++) {
    const window = rawK.slice(i - smoothK + 1, i + 1);
    k.push({
      time: rawK[i].time,
      value: r2(window.reduce((sum, point) => sum + point.value, 0) / smoothK)
    });
  }

  const d = [];
  for (let i = smoothD - 1; i < k.length; i++) {
    const window = k.slice(i - smoothD + 1, i + 1);
    d.push({
      time: k[i].time,
      value: r2(window.reduce((sum, point) => sum + point.value, 0) / smoothD)
    });
  }
  return { k, d };
}

function calcMACD(candles) {
  if (candles.length < 30) return { macdLine: [], signalLine: [], hist: [] };
  const ema12 = calcEMA(candles, 12);
  const ema26 = calcEMA(candles, 26);
  const macdRaw = candles.map((c, i) => ({
    time: c.time,
    close: r2(ema12[i].value - ema26[i].value)
  }));
  const sigRaw = calcEMA(macdRaw, 9);
  const macdLine = macdRaw.map((m) => ({ time: m.time, value: m.close }));
  const signalLine = sigRaw;
  const hist = macdRaw.map((m, i) => {
    const diff = r2(m.close - sigRaw[i].value);
    return {
      time: m.time,
      value: diff,
      color: diff >= 0 ? 'rgba(8, 153, 129, 0.7)' : 'rgba(242, 54, 69, 0.7)'
    };
  });
  return { macdLine, signalLine, hist };
}

// --- HISTORISCHE KERZEN (240+ FÜR SMA 200) & ECHTE YAHOO FINANCE API ---
function generateSyntheticCandles(basePrice, tfKey, count = 240) {
  const step = TF_CONFIG[tfKey]?.sec || 300;
  const nowSec = Math.floor(Date.now() / 1000);
  const aligned = nowSec - (nowSec % step);
  const arr = [];
  let p = basePrice * (0.985 + Math.random() * 0.03);
  for (let i = count; i >= 0; i--) {
    const t = aligned - i * step;
    const open = r2(p);
    const volFactor = tfKey === '1D' || tfKey === '1W' ? 0.016 : 0.0042;
    const close = Math.max(0.2, r2(open + (Math.random() - 0.495) * volFactor * open));
    const high = r2(Math.max(open, close) + Math.random() * volFactor * 0.45 * open);
    const low = Math.max(0.2, r2(Math.min(open, close) - Math.random() * volFactor * 0.45 * open));
    const volume = Math.floor(12000 + Math.random() * 140000);
    arr.push({ time: t, open, high, low, close, volume });
    p = close;
  }
  return arr;
}

function ensureMarketSymbol(sym, tfKey = null) {
  const targetTf = tfKey || (state && state.timeframe) || '5m';
  if (!market[sym]) {
    const meta = getAssetMeta(sym);
    const initCandles = generateSyntheticCandles(meta.price, targetTf, 240);
    const lastP = initCandles[initCandles.length - 1].close;
    market[sym] = {
      price: lastP,
      prevClose: initCandles[0].open,
      anchor: lastP,
      candlesByTf: { [targetTf]: initCandles },
      isYahoo: false
    };
  }
  if (!market[sym].candlesByTf[targetTf]) {
    market[sym].candlesByTf[targetTf] = generateSyntheticCandles(market[sym].price, targetTf, 240);
  }
  return market[sym];
}

async function fetchYahooLiveCandles(sym, tfKey) {
  const cfg = TF_CONFIG[tfKey] || TF_CONFIG['5m'];
  const target = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${cfg.interval}&range=${cfg.range}&includePrePost=false`;

  for (const makeProxy of CORS_PROXIES) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch(makeProxy(target), { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) continue;

      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if (!result || !result.timestamp || !result.indicators?.quote?.[0]) continue;

      const meta = result.meta || {};
      const ts = result.timestamp;
      const q = result.indicators.quote[0];
      const candles = [];
      let lastT = 0;

      for (let i = 0; i < ts.length; i++) {
        const t = ts[i];
        const o = q.open?.[i];
        const h = q.high?.[i];
        const l = q.low?.[i];
        const c = q.close?.[i];
        if (t && o != null && h != null && l != null && c != null && t > lastT) {
          candles.push({
            time: t,
            open: r2(o),
            high: r2(h),
            low: r2(l),
            close: r2(c),
            volume: Math.floor(q.volume?.[i] || 10000)
          });
          lastT = t;
        }
      }

      if (candles.length > 5) {
        const livePrice = r2(meta.regularMarketPrice || candles[candles.length - 1].close);
        const prevClose = r2(meta.chartPreviousClose || meta.previousClose || candles[0].open);
        const md = ensureMarketSymbol(sym, tfKey);
        md.candlesByTf[tfKey] = candles;
        md.price = livePrice;
        md.prevClose = prevClose;
        md.anchor = livePrice;
        md.isYahoo = true;

        const lastC = candles[candles.length - 1];
        lastC.close = livePrice;
        lastC.high = Math.max(lastC.high, livePrice);
        lastC.low = Math.min(lastC.low, livePrice);

        EngineEvents.onFeedStatus(true);
        return true;
      }
    } catch (e) {}
  }
  return false;
}

// --- ECHTZEIT MICRO-TICK ENGINE & ENTKOPPELTER UI-TAKT ---
let tickTimer = null;
let uiPanelTimer = null;
let nextMarketNewsAt = Date.now() + 15000 + Math.random() * 15000;

function restartTickLoop() {
  if (tickTimer) clearInterval(tickTimer);
  const intervalMs = Math.max(90, Math.round(950 / (state?.speed || 1)));
  tickTimer = setInterval(tickMarket, intervalMs);
}

function startUiRefreshLoop() {
  if (uiPanelTimer) clearInterval(uiPanelTimer);
  // Entkoppeltes 250ms-Intervall für Tabellen, Watchlist & DOM -> kein Flackern bei 20x Speed
  uiPanelTimer = setInterval(() => {
    EngineEvents.onPanelsTick();
  }, 250);
}

function tickMarket() {
  if (!state) return;
  const visibleCount = state.layout;
  const activePanesSymbols = new Set(state.paneSymbols.slice(0, visibleCount));
  let hasNewCandle = false;

  // Alle Assets sanft aktualisieren
  getAllAssets().forEach((asset) => {
    const md = ensureMarketSymbol(asset.symbol);
    const pull = (md.anchor - md.price) * 0.03;
    const vol = asset.index === 'GLOBAL' ? 0.0018 : 0.0011;
    md.price = Math.max(0.15, r2(md.price + pull + (Math.random() - 0.5) * vol * md.price));

    if (activePanesSymbols.has(asset.symbol)) {
      const candles = md.candlesByTf[state.timeframe];
      const stepSec = TF_CONFIG[state.timeframe]?.sec || 300;
      const nowSec = Math.floor(Date.now() / 1000);
      const bucket = nowSec - (nowSec % stepSec);
      const last = candles[candles.length - 1];

      if (bucket > last.time) {
        hasNewCandle = true;
        candles.push({
          time: bucket,
          open: last.close,
          high: Math.max(last.close, md.price),
          low: Math.min(last.close, md.price),
          close: md.price,
          volume: Math.floor(500 + Math.random() * 5000)
        });
        if (candles.length > 320) candles.shift();
      } else {
        last.close = md.price;
        last.high = Math.max(last.high, md.price);
        last.low = Math.min(last.low, md.price);
        last.volume += Math.floor(50 + Math.random() * 400);
      }
    }
  });

  // Header Indizes tickend halten
  headerIndexState.forEach((idx) => {
    const delta = (Math.random() - 0.5) * 0.0005 * idx.base;
    idx.base = r2(idx.base + delta);
    idx.chgPct = r2(idx.chgPct + (Math.random() - 0.5) * 0.02);
  });

  // Time & Sales Tape für aktives Symbol füttern
  const actSym = getActiveSymbol();
  const actPrice = ensureMarketSymbol(actSym).price;
  timeAndSales.unshift({
    time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    price: actPrice,
    qty: Math.floor(15 + Math.random() * 480),
    side: Math.random() > 0.48 ? 'buy' : 'sell'
  });
  if (timeAndSales.length > 18) timeAndSales.pop();

  if (Date.now() >= nextMarketNewsAt) {
    publishRandomMarketNews();
    nextMarketNewsAt = Date.now() + 25000 + Math.random() * 35000;
  }

  processOrdersAndRisk();

  // Nur aktive Charts + Indikatoren & Top-HUD im Tick aktualisieren
  EngineEvents.onTickChartUpdate(hasNewCandle);
}

function publishRandomMarketNews() {
  const templates = SECTOR_NEWS_TEMPLATES.filter(
    (item) => Number.isFinite(item.impact) && item.impact !== 0
  );
  if (!templates.length) return;

  const template = templates[Math.floor(Math.random() * templates.length)];
  const affectedAssets = getAllAssets().filter((asset) => asset.sector === template.sector);
  if (!affectedAssets.length) return;

  affectedAssets.forEach((asset) => {
    const md = ensureMarketSymbol(asset.symbol);
    md.price = Math.max(0.15, r2(md.price * (1 + template.impact)));
    md.anchor = md.price;

    Object.values(md.candlesByTf).forEach((candles) => {
      const last = candles[candles.length - 1];
      if (!last) return;
      last.close = md.price;
      last.high = Math.max(last.high, md.price);
      last.low = Math.min(last.low, md.price);
    });
  });

  state.newsFeed.unshift({
    sym: template.sym,
    text: template.text,
    impact: template.impact
  });
  if (state.newsFeed.length > 24) state.newsFeed.pop();
  EngineEvents.onNewsUpdate();
  EngineEvents.onToast(
    template.impact > 0 ? '▲ Simulierter Marktimpuls' : '▼ Simulierter Marktimpuls',
    template.text,
    template.impact > 0 ? 'success' : 'error'
  );
  saveState();
}

function processOrdersAndRisk() {
  let dirty = false;

  // 1) Limit & Stop Orders prüfen
  for (let i = state.orders.length - 1; i >= 0; i--) {
    const o = state.orders[i];
    const p = ensureMarketSymbol(o.symbol).price;
    let hit = false;
    if (o.type === 'limit') {
      hit = o.side === 'long' ? p <= o.triggerPrice : p >= o.triggerPrice;
    } else if (o.type === 'stop') {
      hit = o.side === 'long' ? p >= o.triggerPrice : p <= o.triggerPrice;
    }
    if (hit) {
      state.orders.splice(i, 1);
      openPosition({
        symbol: o.symbol,
        side: o.side,
        margin: o.margin,
        leverage: o.leverage,
        execPrice: p,
        tp: o.tp,
        sl: o.sl,
        trailing: o.trailing,
        prePaid: true
      });
      EngineEvents.onToast(
        'Order ausgeführt',
        `${o.symbol} ${o.type.toUpperCase()} ${o.side.toUpperCase()} @ ${fmtEur(p)}`,
        'success'
      );
      dirty = true;
    }
  }

  // 2) Offene Positionen: Trailing-Stop, TP, SL, Liquidation
  for (let i = state.positions.length - 1; i >= 0; i--) {
    const pos = state.positions[i];
    const p = ensureMarketSymbol(pos.symbol).price;

    if (pos.trailing && pos.sl && pos.trailDist) {
      if (pos.side === 'long') {
        const candidateSl = r2(p - pos.trailDist);
        if (candidateSl > pos.sl) pos.sl = candidateSl;
      } else {
        const candidateSl = r2(p + pos.trailDist);
        if (candidateSl < pos.sl) pos.sl = candidateSl;
      }
    }

    let closeReason = null;
    if (pos.side === 'long') {
      if (pos.liqPrice && p <= pos.liqPrice) closeReason = 'Liquidation';
      else if (pos.sl && p <= pos.sl) closeReason = pos.trailing ? 'Trailing-Stop' : 'Stop-Loss';
      else if (pos.tp && p >= pos.tp) closeReason = 'Take-Profit';
    } else {
      if (pos.liqPrice && p >= pos.liqPrice) closeReason = 'Liquidation';
      else if (pos.sl && p >= pos.sl) closeReason = pos.trailing ? 'Trailing-Stop' : 'Stop-Loss';
      else if (pos.tp && p <= pos.tp) closeReason = 'Take-Profit';
    }

    if (closeReason) {
      closePosition(pos.id, closeReason);
      dirty = true;
    }
  }

  if (dirty) {
    EngineEvents.onPriceLinesChanged();
    saveState();
  }
}

// --- TRADING & PORTFOLIO LOGIK ---
function calcLiq(side, entry, lev) {
  if (lev <= 1) return null;
  const dist = 0.90 / lev;
  return side === 'long' ? r2(entry * (1 - dist)) : r2(entry * (1 + dist));
}

function openPosition({ symbol, side, margin, leverage, execPrice, tp, sl, trailing, prePaid = false }) {
  const notional = r2(margin * leverage);
  const fee = r2(notional * 0.001);
  const units = +(notional / execPrice).toFixed(4);
  const liqPrice = calcLiq(side, execPrice, leverage);
  const trailDist = trailing && sl ? Math.abs(execPrice - sl) : null;

  if (!prePaid) {
    state.cash = r2(state.cash - margin - fee);
  }

  state.positions.unshift({
    id: 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    symbol,
    side,
    margin,
    leverage,
    notional,
    units,
    entryPrice: execPrice,
    tp: tp || null,
    sl: sl || null,
    trailing: !!trailing,
    trailDist,
    liqPrice
  });

  const meta = getAssetMeta(symbol);
  if (meta.index === 'DAX' && !state.tradedDaxSymbols.includes(symbol)) {
    state.tradedDaxSymbols.push(symbol);
  }
  if (meta.index === 'MDAX') {
    state.tradedMdaxCount++;
  }
  state.dailyMissionProgress.tradesToday++;
  addXP(40);
  sfx.buy();

  evaluateAchievements();
  saveState();
  EngineEvents.onPriceLinesChanged();
  EngineEvents.onStateChanged();
}

function closePosition(posId, reason = 'Manuell') {
  const idx = state.positions.findIndex((p) => p.id === posId);
  if (idx === -1) return;
  const pos = state.positions[idx];
  const exitPrice = ensureMarketSymbol(pos.symbol).price;
  const gross =
    pos.side === 'long'
      ? (exitPrice - pos.entryPrice) * pos.units
      : (pos.entryPrice - exitPrice) * pos.units;
  const exitFee = r2(pos.notional * 0.001);
  let net = r2(gross - exitFee);
  if (reason === 'Liquidation') net = -pos.margin;

  state.cash = r2(state.cash + Math.max(0, pos.margin + net));
  state.positions.splice(idx, 1);

  state.history.unshift({
    time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    symbol: pos.symbol,
    side: pos.side.toUpperCase(),
    lev: pos.leverage + 'x',
    entry: pos.entryPrice,
    exit: exitPrice,
    reason,
    pnl: net
  });
  if (state.history.length > 100) state.history.pop();

  const stats = calcPortfolioStats();
  state.equityCurve.push({
    time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    equity: stats.equity
  });
  if (state.equityCurve.length > 60) state.equityCurve.shift();

  if (net > 0) {
    state.winStreak++;
    state.dailyMissionProgress.profitToday = r2(state.dailyMissionProgress.profitToday + net);
    addXP(Math.min(300, Math.max(50, Math.round(net / 10))));
    sfx.closeWin();
  } else {
    state.winStreak = 0;
    sfx.closeLoss();
  }

  EngineEvents.onToast(
    `Position geschlossen (${reason})`,
    `${pos.symbol} ${pos.side.toUpperCase()}: ${fmtSignedEur(net)}`,
    net >= 0 ? 'success' : 'error'
  );
  evaluateAchievements();
  saveState();
  EngineEvents.onPriceLinesChanged();
  EngineEvents.onStateChanged();
}

function cancelOrder(orderId) {
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return;
  const ord = state.orders[idx];
  state.cash = r2(state.cash + ord.margin + ord.fee);
  state.orders.splice(idx, 1);
  EngineEvents.onToast('Order storniert', `${ord.symbol} Margin zurückgebucht.`, 'info');
  saveState();
  EngineEvents.onPriceLinesChanged();
  EngineEvents.onStateChanged();
}

function submitOrder({ margin, triggerPrice, tp, sl, trailing }) {
  const sym = getActiveSymbol();
  const curP = ensureMarketSymbol(sym).price;
  const { side, type, leverage } = state.orderForm;
  const cleanMargin = r2(Number(margin) || 0);
  const cleanTrigger = r2(Number(triggerPrice) || 0);
  const cleanTp = r2(Number(tp) || 0);
  const cleanSl = r2(Number(sl) || 0);

  if (cleanMargin < 10) {
    sfx.err();
    EngineEvents.onToast('Fehler', 'Mindesteinsatz beträgt 10,00 €.', 'error');
    return;
  }

  const fee = r2(cleanMargin * leverage * 0.001);
  const required = r2(cleanMargin + fee);
  if (state.cash < required) {
    sfx.err();
    EngineEvents.onToast('Nicht genug Cash', `Benötigt: ${fmtEur(required)} (inkl. Gebühr).`, 'error');
    return;
  }

  if (type !== 'market') {
    if (cleanTrigger <= 0) {
      sfx.err();
      EngineEvents.onToast('Preis fehlt', 'Bitte einen gültigen Limit/Stop-Kurs eingeben.', 'error');
      return;
    }
    state.cash = r2(state.cash - required);
    state.orders.unshift({
      id: 'o_' + Date.now(),
      symbol: sym,
      side,
      type,
      margin: cleanMargin,
      leverage,
      triggerPrice: cleanTrigger,
      fee,
      tp: cleanTp > 0 ? cleanTp : null,
      sl: cleanSl > 0 ? cleanSl : null,
      trailing: !!trailing
    });
    sfx.buy();
    EngineEvents.onToast(
      `${type.toUpperCase()}-Order platziert`,
      `${sym} ${side.toUpperCase()} @ ${fmtEur(cleanTrigger)}`,
      'info'
    );
    saveState();
    EngineEvents.onPriceLinesChanged();
    EngineEvents.onStateChanged();
    return;
  }

  openPosition({
    symbol: sym,
    side,
    margin: cleanMargin,
    leverage,
    execPrice: curP,
    tp: cleanTp > 0 ? cleanTp : null,
    sl: cleanSl > 0 ? cleanSl : null,
    trailing: !!trailing,
    prePaid: false
  });
  EngineEvents.onToast(
    'Market-Order ausgeführt',
    `${sym} ${side.toUpperCase()} (${leverage}x) @ ${fmtEur(curP)}`,
    'success'
  );
}

// --- XP, RÄNGE & ERFOLGE ---
function getRankInfo(xp) {
  const level = Math.floor(xp / 500) + 1;
  const title = RANK_TITLES[Math.min(RANK_TITLES.length - 1, level - 1)];
  const curLevelXp = xp % 500;
  return {
    level,
    title,
    curLevelXp,
    nextXp: 500,
    pct: Math.round((curLevelXp / 500) * 100)
  };
}

function addXP(pts) {
  const oldLvl = getRankInfo(state.xp).level;
  state.xp += pts;
  const newInfo = getRankInfo(state.xp);
  if (newInfo.level > oldLvl) {
    sfx.levelUp();
    EngineEvents.onToast(`🎉 Level Up! Level ${newInfo.level}`, `Neuer Rang: ${newInfo.title}`, 'gold');
  }
}

function evaluateAchievements() {
  const stats = calcPortfolioStats();
  const map = {
    first_trade: state.positions.length + state.history.length >= 1,
    dax_trader: state.tradedDaxSymbols.length >= 3,
    mdax_hunter: state.tradedMdaxCount >= 1,
    high_lev: state.positions.some((p) => p.leverage >= 10),
    short_win: state.history.some((h) => h.side === 'SHORT' && h.pnl > 0),
    risk_mgr: state.positions.some((p) => p.tp && p.sl),
    multi_chart: state.usedMultiChart,
    portfolio_5: state.positions.length >= 5,
    green_streak: state.winStreak >= 3,
    profit_10k: stats.equity >= 110000,
    profit_50k: stats.equity >= 150000,
    quarter_mil: stats.equity >= 250000
  };

  ACHIEVEMENTS.forEach((a) => {
    if (!state.unlockedAch.includes(a.id) && map[a.id]) {
      state.unlockedAch.push(a.id);
      addXP(a.xp);
      EngineEvents.onToast(`${a.icon} Erfolg: ${a.title} (+${a.xp} XP)`, a.desc, 'gold');
    }
  });
}

function calcPortfolioStats() {
  let locked = 0;
  let unreal = 0;
  state.positions.forEach((p) => {
    const cur = ensureMarketSymbol(p.symbol).price;
    const pnl =
      p.side === 'long'
        ? (cur - p.entryPrice) * p.units
        : (p.entryPrice - cur) * p.units;
    locked += p.margin;
    unreal += pnl;
  });
  state.orders.forEach((o) => {
    locked += o.margin;
  });
  const equity = r2(state.cash + locked + unreal);
  const realized = r2(state.history.reduce((s, h) => s + h.pnl, 0));
  const wins = state.history.filter((h) => h.pnl > 0);
  const losses = state.history.filter((h) => h.pnl < 0);
  const winRate = state.history.length ? Math.round((wins.length / state.history.length) * 100) : 0;
  const grossWin = wins.reduce((s, h) => s + h.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, h) => s + h.pnl, 0));
  const profitFactor = grossLoss > 0 ? (grossWin / grossLoss).toFixed(2) : grossWin > 0 ? '∞' : '0.00';
  return { equity, unreal: r2(unreal), realized, winRate, profitFactor };
}
