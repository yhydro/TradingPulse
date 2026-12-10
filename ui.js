/**
 * ============================================================================
 * TRADEPULSE XETRA ULTRA – UI, MULTI-CHARTS, ZEICHENTOOLS & INTERAKTIONEN
 * ============================================================================
 */

// --- ZEICHENWERKZEUG-ZUSTAND ---
let drawingsByPane = { 0: [], 1: [], 2: [], 3: [] };
let activeTool = 'crosshair';
let draftDraw = null;
let activeRightTab = 'watchlist';

// --- TRADINGVIEW LIGHTWEIGHT-CHARTS INSTANZEN ---
const paneCharts = [null, null, null, null];
let rsiChart = null;
let rsiLine = null;
let macdChart = null;
let macdHist = null;
let macdMain = null;
let macdSig = null;
let lastPaneIndicatorUpdate = 0;

function getChartTheme() {
  const light = state?.theme === 'light';
  return {
    background: light ? '#f8fafc' : '#131722',
    text: light ? '#475569' : '#e2e8f0',
    grid: light ? '#e2e8f0' : '#1b202e',
    border: light ? '#cbd5e1' : '#2a2e39',
    crosshair: light ? '#64748b' : '#848e9c'
  };
}

function applyChartTheme() {
  const colors = getChartTheme();
  const options = {
    layout: { background: { type: 'solid', color: colors.background }, textColor: colors.text },
    grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
    rightPriceScale: { borderColor: colors.border },
    timeScale: { borderColor: colors.border },
    crosshair: {
      vertLine: { color: colors.crosshair },
      horzLine: { color: colors.crosshair }
    }
  };

  paneCharts.forEach((pane) => pane?.chart.applyOptions(options));
  rsiChart?.applyOptions(options);
  macdChart?.applyOptions(options);
}

function applyTheme(theme = 'dark') {
  const light = theme === 'light';
  document.documentElement.classList.toggle('dark', !light);
  document.body.classList.toggle('theme-light', light);

  const button = document.getElementById('btnToggleTheme');
  if (button) {
    button.setAttribute('aria-pressed', String(light));
    button.title = light ? 'Zum dunklen Stil wechseln' : 'Zum hellen Stil wechseln';
    button.setAttribute('aria-label', button.title);
    document.getElementById('themeIcon').textContent = light ? '🌙' : '☀️';
  }
  applyChartTheme();
}

function initChartPane(paneIdx) {
  const container = document.getElementById(`paneCanvasWrap-${paneIdx}`);
  if (!container || typeof LightweightCharts === 'undefined') return;
  container.innerHTML = '';
  const colors = getChartTheme();

  const chart = LightweightCharts.createChart(container, {
    layout: {
      background: { type: 'solid', color: colors.background },
      textColor: colors.text,
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 10
    },
    grid: {
      vertLines: { color: colors.grid },
      horzLines: { color: colors.grid }
    },
    crosshair: {
      mode: LightweightCharts.CrosshairMode.Normal,
      vertLine: { color: colors.crosshair, width: 1, style: 2, labelBackgroundColor: '#2962ff' },
      horzLine: { color: colors.crosshair, width: 1, style: 2, labelBackgroundColor: '#2962ff' }
    },
    rightPriceScale: { borderColor: colors.border, scaleMargins: { top: 0.14, bottom: 0.2 } },
    timeScale: { borderColor: colors.border, timeVisible: true, secondsVisible: false }
  });

  const volSeries = chart.addHistogramSeries({ priceFormat: { type: 'volume' }, priceScaleId: 'vol' });
  chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

  const ema20 = chart.addLineSeries({ color: '#2962ff', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false });
  const ema50 = chart.addLineSeries({ color: '#f59e0b', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false });
  const sma200 = chart.addLineSeries({ color: '#ec4899', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false });
  const bbUp = chart.addLineSeries({ color: 'rgba(41, 98, 255, 0.45)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false });
  const bbLow = chart.addLineSeries({ color: 'rgba(41, 98, 255, 0.45)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false });
  const vwap = chart.addLineSeries({ color: '#a855f7', lineWidth: 1.5, lineStyle: 1, priceLineVisible: false, lastValueVisible: false });

  paneCharts[paneIdx] = {
    chart,
    mainSeries: null,
    volSeries,
    ema20,
    ema50,
    sma200,
    bbUp,
    bbLow,
    vwap,
    priceLines: []
  };

  rebuildPaneMainSeries(paneIdx);

  chart.subscribeCrosshairMove((param) => {
    const sym = state.paneSymbols[paneIdx];
    const md = ensureMarketSymbol(sym);
    const candles = md.candlesByTf[state.timeframe] || [];
    if (!candles.length) return;
    const found = param && param.time ? candles.find((c) => c.time === param.time) : candles[candles.length - 1];
    if (found) updatePaneLegend(paneIdx, found);
  });

  chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
    if (paneIdx === state.activePane && range) {
      if (rsiChart && state.indicators.rsi) rsiChart.timeScale().setVisibleLogicalRange(range);
      if (macdChart && state.indicators.macd) macdChart.timeScale().setVisibleLogicalRange(range);
    }
    redrawPaneCanvas(paneIdx);
  });

  const ro = new ResizeObserver(() => {
    if (container.clientWidth > 0 && container.clientHeight > 0) {
      chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
      resizePaneDrawCanvas(paneIdx);
    }
  });
  ro.observe(container);
}

function rebuildPaneMainSeries(paneIdx) {
  const pObj = paneCharts[paneIdx];
  if (!pObj) return;
  if (pObj.mainSeries) {
    try {
      pObj.chart.removeSeries(pObj.mainSeries);
    } catch (e) {}
    pObj.mainSeries = null;
  }
  pObj.priceLines = [];
  const ct = state.chartType;

  if (ct === 'candles' || ct === 'heikin') {
    pObj.mainSeries = pObj.chart.addCandlestickSeries({
      upColor: '#089981',
      downColor: '#f23645',
      borderUpColor: '#089981',
      borderDownColor: '#f23645',
      wickUpColor: '#089981',
      wickDownColor: '#f23645'
    });
  } else if (ct === 'hollow') {
    pObj.mainSeries = pObj.chart.addCandlestickSeries({
      upColor: 'rgba(8, 153, 129, 0.05)',
      downColor: '#f23645',
      borderUpColor: '#089981',
      borderDownColor: '#f23645',
      wickUpColor: '#089981',
      wickDownColor: '#f23645'
    });
  } else if (ct === 'bars') {
    pObj.mainSeries = pObj.chart.addBarSeries({
      upColor: '#089981',
      downColor: '#f23645',
      thinBars: false
    });
  } else if (ct === 'line') {
    pObj.mainSeries = pObj.chart.addLineSeries({ color: '#2962ff', lineWidth: 2 });
  } else if (ct === 'area') {
    pObj.mainSeries = pObj.chart.addAreaSeries({
      lineColor: '#2962ff',
      topColor: 'rgba(41, 98, 255, 0.35)',
      bottomColor: 'rgba(41, 98, 255, 0.0)',
      lineWidth: 2
    });
  }
}

function initSubCharts() {
  if (typeof LightweightCharts === 'undefined') return;
  const colors = getChartTheme();
  const rsiDiv = document.getElementById('rsiChartDiv');
  rsiChart = LightweightCharts.createChart(rsiDiv, {
    layout: { background: { type: 'solid', color: colors.background }, textColor: colors.text, fontSize: 10 },
    grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
    rightPriceScale: { borderColor: colors.border },
    timeScale: { borderColor: colors.border, visible: false }
  });
  rsiLine = rsiChart.addLineSeries({ color: '#b39ddb', lineWidth: 1.5, priceLineVisible: false });
  rsiLine.createPriceLine({ price: 70, color: 'rgba(242,54,69,0.45)', lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
  rsiLine.createPriceLine({ price: 30, color: 'rgba(8,153,129,0.45)', lineWidth: 1, lineStyle: 2, axisLabelVisible: false });

  const macdDiv = document.getElementById('macdChartDiv');
  macdChart = LightweightCharts.createChart(macdDiv, {
    layout: { background: { type: 'solid', color: colors.background }, textColor: colors.text, fontSize: 10 },
    grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
    rightPriceScale: { borderColor: colors.border },
    timeScale: { borderColor: colors.border, visible: false }
  });
  macdHist = macdChart.addHistogramSeries({ priceLineVisible: false });
  macdMain = macdChart.addLineSeries({ color: '#2962ff', lineWidth: 1.4, priceLineVisible: false });
  macdSig = macdChart.addLineSeries({ color: '#f59e0b', lineWidth: 1.4, priceLineVisible: false });

  new ResizeObserver(() => {
    if (rsiDiv.clientWidth > 0) rsiChart.applyOptions({ width: rsiDiv.clientWidth, height: rsiDiv.clientHeight });
  }).observe(rsiDiv);
  new ResizeObserver(() => {
    if (macdDiv.clientWidth > 0) macdChart.applyOptions({ width: macdDiv.clientWidth, height: macdDiv.clientHeight });
  }).observe(macdDiv);
}

function updatePaneLiveIndicators(paneIdx, candles, liveOnly = false) {
  const pObj = paneCharts[paneIdx];
  if (!pObj || !candles.length) return;

  if (state.indicators.ema20) {
    pObj.ema20.setData(calcEMA(candles, 20));
  } else if (!liveOnly) {
    pObj.ema20.setData([]);
  }

  if (state.indicators.ema50) {
    pObj.ema50.setData(calcEMA(candles, 50));
  } else if (!liveOnly) {
    pObj.ema50.setData([]);
  }

  if (state.indicators.sma200) {
    pObj.sma200.setData(calcSMA(candles, 200));
  } else if (!liveOnly) {
    pObj.sma200.setData([]);
  }

  if (state.indicators.vwap) {
    pObj.vwap.setData(calcVWAP(candles));
  } else if (!liveOnly) {
    pObj.vwap.setData([]);
  }

  if (state.indicators.bb) {
    const bb = calcBB(candles, 20, 2);
    pObj.bbUp.setData(bb.upper);
    pObj.bbLow.setData(bb.lower);
  } else if (!liveOnly) {
    pObj.bbUp.setData([]);
    pObj.bbLow.setData([]);
  }

  // Sub-Charts (RSI & MACD) für aktives Pane live mitziehen
  if (paneIdx === state.activePane) {
    const rsiPane = document.getElementById('rsiSubPane');
    if (state.indicators.rsi && rsiLine) {
      if (!liveOnly) rsiPane.classList.remove('hidden');
      const rData = calcRSI(candles, 14);
      rsiLine.setData(rData);
      if (rData.length) {
        document.getElementById('rsiValTag').textContent = rData[rData.length - 1].value.toFixed(2);
      }
      if (!liveOnly) {
        const d = document.getElementById('rsiChartDiv');
        rsiChart.applyOptions({ width: d.clientWidth, height: d.clientHeight });
      }
    } else if (!liveOnly) {
      rsiPane.classList.add('hidden');
    }

    const macdPane = document.getElementById('macdSubPane');
    if (state.indicators.macd && macdMain) {
      if (!liveOnly) macdPane.classList.remove('hidden');
      const mData = calcMACD(candles);
      macdHist.setData(mData.hist);
      macdMain.setData(mData.macdLine);
      macdSig.setData(mData.signalLine);
      if (mData.macdLine.length) {
        document.getElementById('macdValTag').textContent = mData.macdLine[mData.macdLine.length - 1].value.toFixed(2);
      }
      if (!liveOnly) {
        const d = document.getElementById('macdChartDiv');
        macdChart.applyOptions({ width: d.clientWidth, height: d.clientHeight });
      }
    } else if (!liveOnly) {
      macdPane.classList.add('hidden');
    }
  }
}

function renderPaneData(paneIdx) {
  const pObj = paneCharts[paneIdx];
  if (!pObj || !pObj.mainSeries) return;
  const sym = state.paneSymbols[paneIdx];
  const md = ensureMarketSymbol(sym);
  const candles = md.candlesByTf[state.timeframe] || [];
  if (!candles.length) return;

  const ct = state.chartType;
  if (ct === 'line' || ct === 'area') {
    pObj.mainSeries.setData(candles.map((c) => ({ time: c.time, value: c.close })));
  } else if (ct === 'heikin') {
    pObj.mainSeries.setData(calcHeikinAshi(candles));
  } else {
    pObj.mainSeries.setData(candles);
  }

  pObj.volSeries.setData(
    state.indicators.vol
      ? candles.map((c) => ({
          time: c.time,
          value: c.volume,
          color: c.close >= c.open ? 'rgba(8, 153, 129, 0.35)' : 'rgba(242, 54, 69, 0.35)'
        }))
      : []
  );

  updatePaneLiveIndicators(paneIdx, candles, false);
  syncPanePriceLines(paneIdx);
  updatePaneLegend(paneIdx, candles[candles.length - 1]);
  redrawPaneCanvas(paneIdx);
}

function syncPanePriceLines(paneIdx) {
  const pObj = paneCharts[paneIdx];
  if (!pObj || !pObj.mainSeries) return;
  pObj.priceLines.forEach((l) => {
    try {
      pObj.mainSeries.removePriceLine(l);
    } catch (e) {}
  });
  pObj.priceLines = [];

  const sym = state.paneSymbols[paneIdx];
  const curP = ensureMarketSymbol(sym).price;

  state.positions
    .filter((p) => p.symbol === sym)
    .forEach((pos) => {
      const pnl =
        pos.side === 'long'
          ? (curP - pos.entryPrice) * pos.units
          : (pos.entryPrice - curP) * pos.units;
      pObj.priceLines.push(
        pObj.mainSeries.createPriceLine({
          price: pos.entryPrice,
          color: pos.side === 'long' ? '#00e676' : '#f23645',
          lineWidth: 1.5,
          lineStyle: 0,
          axisLabelVisible: true,
          title: `${pos.side.toUpperCase()} ${pos.leverage}x (${fmtSignedEur(pnl)})`
        })
      );
      if (pos.tp) {
        pObj.priceLines.push(
          pObj.mainSeries.createPriceLine({
            price: pos.tp,
            color: '#00e676',
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: true,
            title: 'TP'
          })
        );
      }
      if (pos.sl) {
        pObj.priceLines.push(
          pObj.mainSeries.createPriceLine({
            price: pos.sl,
            color: '#f23645',
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: true,
            title: 'SL'
          })
        );
      }
    });

  state.orders
    .filter((o) => o.symbol === sym)
    .forEach((ord) => {
      pObj.priceLines.push(
        pObj.mainSeries.createPriceLine({
          price: ord.triggerPrice,
          color: '#2962ff',
          lineWidth: 1,
          lineStyle: 3,
          axisLabelVisible: true,
          title: `${ord.type.toUpperCase()} ${ord.side.toUpperCase()}`
        })
      );
    });
}

function updatePaneLegend(paneIdx, c) {
  const el = document.getElementById(`paneLegend-${paneIdx}`);
  if (!el || !c) return;
  const sym = state.paneSymbols[paneIdx];
  const meta = getAssetMeta(sym);
  const bull = c.close >= c.open;
  el.innerHTML = `
    <strong class="text-white">${sym}</strong>
    <span class="text-[#848e9c]">${meta.index}</span>
    <span class="text-[#848e9c]">O <b class="tabular-nums text-[#e2e8f0]">${c.open.toFixed(2)}</b></span>
    <span class="text-[#848e9c]">H <b class="tabular-nums text-[#e2e8f0]">${c.high.toFixed(2)}</b></span>
    <span class="text-[#848e9c]">L <b class="tabular-nums text-[#e2e8f0]">${c.low.toFixed(2)}</b></span>
    <span class="text-[#848e9c]">C <b class="tabular-nums ${bull ? 'text-[#00e676]' : 'text-[#f23645]'}">${c.close.toFixed(2)}</b></span>
  `;
}

// --- ZEICHENWERKZEUGE PRO PANE (IPAD / APPLE PENCIL & MAUS VIA POINTER EVENTS) ---
function resizePaneDrawCanvas(paneIdx) {
  const wrap = document.getElementById(`paneCanvasWrap-${paneIdx}`);
  const cvs = document.getElementById(`paneDrawCanvas-${paneIdx}`);
  if (!wrap || !cvs) return;
  const dpr = window.devicePixelRatio || 1;
  cvs.width = wrap.clientWidth * dpr;
  cvs.height = wrap.clientHeight * dpr;
  cvs.style.width = wrap.clientWidth + 'px';
  cvs.style.height = wrap.clientHeight + 'px';
  redrawPaneCanvas(paneIdx);
}

function redrawPaneCanvas(paneIdx) {
  const cvs = document.getElementById(`paneDrawCanvas-${paneIdx}`);
  const pObj = paneCharts[paneIdx];
  if (!cvs || !pObj || !pObj.mainSeries) return;
  const dpr = window.devicePixelRatio || 1;
  const ctx = cvs.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cvs.width / dpr, cvs.height / dpr);

  const list = [...(drawingsByPane[paneIdx] || [])];
  if (draftDraw && draftDraw.paneIdx === paneIdx) list.push(draftDraw);

  list.forEach((d) => {
    const y1 = d.p1.price != null ? pObj.mainSeries.priceToCoordinate(d.p1.price) : d.p1.y;
    const x1 = d.p1.time != null ? pObj.chart.timeScale().timeToCoordinate(d.p1.time) : d.p1.x;
    const y2 = d.p2 && d.p2.price != null ? pObj.mainSeries.priceToCoordinate(d.p2.price) : (d.p2?.y ?? y1);
    const x2 = d.p2 && d.p2.time != null ? pObj.chart.timeScale().timeToCoordinate(d.p2.time) : (d.p2?.x ?? x1);
    if (y1 == null) return;
    const px1 = x1 ?? d.p1.x;
    const px2 = x2 ?? d.p2?.x ?? px1;

    if (d.type === 'hline') {
      ctx.strokeStyle = '#2962ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y1);
      ctx.lineTo(cvs.width / dpr, y1);
      ctx.stroke();
      if (d.p1.price != null) {
        ctx.fillStyle = '#2962ff';
        ctx.fillRect(6, y1 - 14, 66, 14);
        ctx.fillStyle = '#fff';
        ctx.font = '10px JetBrains Mono';
        ctx.fillText(d.p1.price.toFixed(2) + ' €', 10, y1 - 4);
      }
    } else if (d.type === 'trendline') {
      ctx.strokeStyle = '#2962ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px1, y1);
      ctx.lineTo(px2, y2);
      ctx.stroke();
    } else if (d.type === 'ruler') {
      const left = Math.min(px1, px2);
      const top = Math.min(y1, y2);
      const w = Math.abs(px2 - px1);
      const h = Math.abs(y2 - y1);
      const diff = (d.p2?.price || d.p1.price) - d.p1.price;
      const pct = d.p1.price ? (diff / d.p1.price) * 100 : 0;
      const up = diff >= 0;
      ctx.fillStyle = up ? 'rgba(8,153,129,0.22)' : 'rgba(242,54,69,0.22)';
      ctx.strokeStyle = up ? '#00e676' : '#f23645';
      ctx.fillRect(left, top, w, h);
      ctx.strokeRect(left, top, w, h);
      ctx.fillStyle = up ? '#089981' : '#f23645';
      ctx.fillRect(left, top - 16, 130, 16);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px JetBrains Mono';
      ctx.fillText(`${fmtSignedEur(diff)} (${fmtSignedPct(pct)})`, left + 4, top - 5);
    } else if (d.type === 'fib') {
      const lvls = [0, 0.236, 0.382, 0.5, 0.618, 1];
      const cols = ['#848e9c', '#f23645', '#f59e0b', '#00e676', '#2962ff', '#848e9c'];
      const minX = Math.min(px1, px2);
      const maxX = Math.max(px1, px2, minX + 110);
      lvls.forEach((l, idx) => {
        const ly = y1 + (y2 - y1) * l;
        ctx.strokeStyle = cols[idx];
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(minX, ly);
        ctx.lineTo(maxX, ly);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = cols[idx];
        ctx.font = '9px JetBrains Mono';
        ctx.fillText(`${(l * 100).toFixed(1)}%`, minX + 3, ly - 2);
      });
    } else if (d.type === 'rrbox') {
      const left = Math.min(px1, px2);
      const w = Math.max(60, Math.abs(px2 - px1));
      const h = Math.max(24, Math.abs(y2 - y1));
      ctx.fillStyle = 'rgba(8,153,129,0.25)';
      ctx.fillRect(left, y1 - h, w, h);
      ctx.fillStyle = 'rgba(242,54,69,0.25)';
      ctx.fillRect(left, y1, w, h * 0.5);
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(left, y1);
      ctx.lineTo(left + w, y1);
      ctx.stroke();
    }
  });
  ctx.restore();
}

// --- SCHNELLE TOP-BAR, HUD & ACTIVE-CHART UPDATES (IM TICK) ---
function updateTopHudAndBar() {
  const sym = getActiveSymbol();
  const meta = getAssetMeta(sym);
  const md = ensureMarketSymbol(sym);
  const chgPct = md.prevClose ? ((md.price - md.prevClose) / md.prevClose) * 100 : 0;
  const up = chgPct >= 0;

  document.getElementById('barTicker').textContent = sym;
  document.getElementById('barIndexBadge').textContent = meta.index;
  const bp = document.getElementById('barPrice');
  bp.textContent = fmtEur(md.price);
  bp.className = `tabular-nums font-bold text-xs ${up ? 'text-[#00e676]' : 'text-[#f23645]'}`;
  const bc = document.getElementById('barChangePct');
  bc.textContent = fmtSignedPct(chgPct);
  bc.className = `tabular-nums text-[10px] font-semibold ${up ? 'text-[#00e676]' : 'text-[#f23645]'}`;

  const stats = calcPortfolioStats();
  document.getElementById('hudEquity').textContent = fmtEur(stats.equity);
  document.getElementById('hudCash').textContent = fmtEur(state.cash);
  const hu = document.getElementById('hudUnrealized');
  hu.textContent = fmtSignedEur(stats.unreal);
  hu.className = `tabular-nums ${stats.unreal >= 0 ? 'text-[#00e676]' : 'text-[#f23645]'}`;

  const rank = getRankInfo(state.xp);
  document.getElementById('hudRankTitle').textContent = `Lvl ${rank.level} • ${rank.title}`;
  document.getElementById('hudXpText').textContent = `${rank.curLevelXp}/${rank.nextXp} XP`;
  document.getElementById('hudXpBar').style.width = `${rank.pct}%`;

  document.getElementById('cntPos').textContent = state.positions.length;
  document.getElementById('cntOrd').textContent = state.orders.length;
  document.getElementById('cntAch').textContent = `${state.unlockedAch.length}/${ACHIEVEMENTS.length}`;

  renderHeaderIndices();
}

function handleTickChartsUpdate(hasNewCandle) {
  const now = Date.now();
  const updateIndicators = hasNewCandle || now - lastPaneIndicatorUpdate >= 1000;
  const visibleCount = state.layout;
  for (let i = 0; i < visibleCount; i++) {
    const pObj = paneCharts[i];
    if (!pObj || !pObj.mainSeries) continue;
    const sym = state.paneSymbols[i];
    const md = ensureMarketSymbol(sym);
    const candles = md.candlesByTf[state.timeframe];
    if (!candles || !candles.length) continue;
    const last = candles[candles.length - 1];
    const ct = state.chartType;

    if (ct === 'line' || ct === 'area') {
      pObj.mainSeries.update({ time: last.time, value: last.close });
    } else if (ct === 'heikin') {
      const ha = calcHeikinAshi(candles.slice(-3));
      pObj.mainSeries.update(ha[ha.length - 1]);
    } else {
      pObj.mainSeries.update(last);
    }

    if (state.indicators.vol) {
      pObj.volSeries.update({
        time: last.time,
        value: last.volume,
        color: last.close >= last.open ? 'rgba(8, 153, 129, 0.35)' : 'rgba(242, 54, 69, 0.35)'
      });
    }

    if (updateIndicators) updatePaneLiveIndicators(i, candles, true);
    if (i === state.activePane) updatePaneLegend(i, last);
  }

  if (updateIndicators) lastPaneIndicatorUpdate = now;
  updateTopHudAndBar();
}

// --- UI KOMPONENTEN RENDERING ---
function renderHeaderIndices() {
  const el = document.getElementById('indexTickerBar');
  if (!el) return;
  el.innerHTML = headerIndexState
    .map((idx) => {
      const up = idx.chgPct >= 0;
      const formattedVal = idx.base.toLocaleString('de-DE', {
        minimumFractionDigits: idx.id === 'FX' ? 4 : 2,
        maximumFractionDigits: idx.id === 'FX' ? 4 : 2
      });
      return `
        <button data-target="${idx.targetSym}" class="idx-pill px-2 py-0.5 rounded bg-[#0b0e14]/90 hover:bg-[#232838] border border-[#2a2e39] flex items-center gap-1.5 text-[10px] transition">
          <span class="font-bold text-[#848e9c]">${idx.label}</span>
          <span class="tabular-nums font-bold text-white">${formattedVal}${idx.unit}</span>
          <span class="tabular-nums font-semibold ${up ? 'text-[#00e676]' : 'text-[#f23645]'}">${fmtSignedPct(idx.chgPct)}</span>
        </button>
      `;
    })
    .join('');
}

function renderNewsMarquee() {
  const track = document.getElementById('newsMarqueeTrack');
  if (!track) return;
  const items = [...state.newsFeed, ...state.newsFeed];
  const availableSymbols = new Set(getAllAssets().map((asset) => asset.symbol));
  track.innerHTML = items
    .map((news) => {
      const targetExists = availableSymbols.has(news.sym);
      const impact = Number.isFinite(news.impact) && news.impact !== 0;
      const impactColor = news.impact > 0 ? 'text-[#00e676]' : 'text-[#f23645]';
      const impactLabel = impact
        ? `<span class="tabular-nums font-bold ${impactColor}">${news.impact > 0 ? '▲' : '▼'} ${fmtSignedPct(
            news.impact * 100
          )}</span>`
        : '';
      return `
        <button type="button" ${
          targetExists ? `data-news-symbol="${news.sym}" title="Chart für ${news.sym} öffnen"` : ''
        } class="flex items-center gap-1.5 whitespace-nowrap text-left ${
          targetExists ? 'cursor-pointer hover:opacity-75' : 'cursor-default'
        }">
          <span class="tabular-nums font-bold text-[10px] px-1.5 py-0.2 rounded bg-[#2962ff]/20 text-[#2962ff]">${news.sym}</span>
          ${impactLabel}
          <span class="text-[#e2e8f0]">${news.text}</span>
        </button>
      `;
    })
    .join('');
}

function renderWatchlist() {
  const box = document.getElementById('watchlistItemsContainer');
  if (!box) return;
  const search = document.getElementById('wlSearchInput').value.trim().toLowerCase();
  const sector = document.getElementById('wlSectorSelect').value;
  const sort = document.getElementById('wlSortSelect').value;
  const idxFilter = state.wlIndexFilter;
  const activeSym = getActiveSymbol();

  let list = getAllAssets().filter((a) => {
    if (idxFilter === 'FAV' && !state.favorites.includes(a.symbol)) return false;
    if (idxFilter !== 'ALL' && idxFilter !== 'FAV' && a.index !== idxFilter) return false;
    if (sector !== 'ALL' && a.sector !== sector) return false;
    if (
      search &&
      !a.symbol.toLowerCase().includes(search) &&
      !a.name.toLowerCase().includes(search) &&
      !(a.isin || '').toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  list = list.map((a) => {
    const md = ensureMarketSymbol(a.symbol);
    const chgPct = md.prevClose ? ((md.price - md.prevClose) / md.prevClose) * 100 : 0;
    return { ...a, curPrice: md.price, chgPct };
  });

  if (sort === 'chgDesc') list.sort((a, b) => b.chgPct - a.chgPct);
  else if (sort === 'chgAsc') list.sort((a, b) => a.chgPct - b.chgPct);
  else if (sort === 'priceDesc') list.sort((a, b) => b.curPrice - a.curPrice);
  else if (sort === 'nameAsc') list.sort((a, b) => a.name.localeCompare(b.name));

  box.innerHTML = list
    .map((item) => {
      const up = item.chgPct >= 0;
      const isFav = state.favorites.includes(item.symbol);
      const isSelected = item.symbol === activeSym;
      const barW = Math.min(100, Math.max(12, Math.abs(item.chgPct) * 28));
      return `
        <div data-sym="${item.symbol}" class="wl-item px-2 py-1.5 flex items-center justify-between cursor-pointer transition ${
        isSelected ? 'bg-[#232838] border-l-2 border-l-[#2962ff]' : 'hover:bg-[#232838]/50'
      }">
          <div class="flex items-center gap-1.5 min-w-0 pr-1">
            <button data-fav="${item.symbol}" class="fav-btn text-xs ${
        isFav ? 'text-[#f59e0b]' : 'text-[#848e9c]/40 hover:text-[#f59e0b]'
      }">★</button>
            <div class="min-w-0">
              <div class="flex items-center gap-1">
                <span class="tabular-nums font-bold text-[11px] text-white">${item.symbol}</span>
                <span class="text-[8px] px-1 rounded bg-[#0b0e14] text-[#848e9c]">${item.index}</span>
              </div>
              <div class="text-[10px] text-[#848e9c] truncate">${item.name}</div>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <div class="w-10 h-1.5 bg-[#0b0e14] rounded-full overflow-hidden hidden sm:block">
              <div class="h-full ${up ? 'bg-[#00e676]' : 'bg-[#f23645]'}" style="width:${barW}%"></div>
            </div>
            <div class="text-right">
              <div class="tabular-nums text-[11px] font-bold text-white">${fmtEur(item.curPrice)}</div>
              <div class="tabular-nums text-[10px] font-semibold ${
        up ? 'text-[#00e676]' : 'text-[#f23645]'
      }">${fmtSignedPct(item.chgPct)}</div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderOrderbook() {
  const sym = getActiveSymbol();
  const md = ensureMarketSymbol(sym);
  const p = md.price;
  const spread = Math.max(0.01, r2(p * 0.0003));
  const spreadPct = r2((spread / p) * 100);

  document.getElementById('domSpreadBadge').textContent = `Spread: ${fmtEur(spread)} (${spreadPct}%)`;
  document.getElementById('domLastPrice').textContent = fmtEur(p);

  const asks = [];
  const bids = [];
  for (let i = 5; i >= 1; i--) {
    const ap = r2(p + spread * 0.5 + (i - 1) * spread);
    const aq = Math.floor(80 + Math.random() * 1400);
    asks.push({ price: ap, qty: aq, pct: Math.min(100, Math.round(aq / 15)) });
  }
  for (let i = 1; i <= 5; i++) {
    const bp = Math.max(0.1, r2(p - spread * 0.5 - (i - 1) * spread));
    const bq = Math.floor(80 + Math.random() * 1400);
    bids.push({ price: bp, qty: bq, pct: Math.min(100, Math.round(bq / 15)) });
  }

  document.getElementById('domAsksContainer').innerHTML = asks
    .map(
      (a) => `
      <div data-domp="${a.price}" class="dom-price-row relative flex justify-between px-1.5 py-0.5 rounded cursor-pointer hover:bg-[#232838] overflow-hidden">
        <div class="absolute right-0 top-0 bottom-0 bg-[#f23645]/15" style="width:${a.pct}%"></div>
        <span class="tabular-nums text-[#f23645] font-semibold z-10">${fmtEur(a.price)}</span>
        <span class="tabular-nums text-[#848e9c] z-10">${a.qty}</span>
      </div>
    `
    )
    .join('');

  document.getElementById('domBidsContainer').innerHTML = bids
    .map(
      (b) => `
      <div data-domp="${b.price}" class="dom-price-row relative flex justify-between px-1.5 py-0.5 rounded cursor-pointer hover:bg-[#232838] overflow-hidden">
        <div class="absolute right-0 top-0 bottom-0 bg-[#089981]/15" style="width:${b.pct}%"></div>
        <span class="tabular-nums text-[#00e676] font-semibold z-10">${fmtEur(b.price)}</span>
        <span class="tabular-nums text-[#848e9c] z-10">${b.qty}</span>
      </div>
    `
    )
    .join('');

  document.getElementById('timeAndSalesList').innerHTML = timeAndSales
    .map(
      (t) => `
      <div class="flex justify-between px-1">
        <span class="text-[#848e9c]">${t.time}</span>
        <span class="${t.side === 'buy' ? 'text-[#00e676]' : 'text-[#f23645]'} font-bold">${fmtEur(t.price)}</span>
        <span class="text-[#e2e8f0]">${t.qty}</span>
      </div>
    `
    )
    .join('');
}

function renderScanner() {
  const sym = getActiveSymbol();
  const md = ensureMarketSymbol(sym);
  const candles = md.candlesByTf[state.timeframe] || [];
  const rsiArr = calcRSI(candles, 14);
  const curRsi = rsiArr.length ? rsiArr[rsiArr.length - 1].value : 50;
  const e20 = calcEMA(candles, 20);
  const e50 = calcEMA(candles, 50);
  const emaBull = e20.length && e50.length && e20[e20.length - 1].value >= e50[e50.length - 1].value;
  const macdObj = calcMACD(candles);
  const curMacd = macdObj.macdLine.length ? macdObj.macdLine[macdObj.macdLine.length - 1].value : 0;

  let score =
    50 +
    (emaBull ? 16 : -16) +
    (curMacd >= 0 ? 12 : -12) +
    (curRsi < 35 ? 15 : curRsi > 70 ? -15 : 4);
  score = Math.max(5, Math.min(95, score));

  document.getElementById('aiRatingSym').textContent = sym;
  document.getElementById('aiGaugeNeedle').style.left = `calc(${score}% - 6px)`;
  const badge = document.getElementById('aiRatingBadge');
  if (score >= 70) {
    badge.textContent = 'STARK KAUFEN';
    badge.className = 'text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#089981]/25 text-[#00e676]';
  } else if (score >= 55) {
    badge.textContent = 'KAUFEN';
    badge.className = 'text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#089981]/15 text-[#00e676]';
  } else if (score <= 30) {
    badge.textContent = 'STARK VERKAUFEN';
    badge.className = 'text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#f23645]/25 text-[#f23645]';
  } else if (score <= 45) {
    badge.textContent = 'VERKAUFEN';
    badge.className = 'text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#f23645]/15 text-[#f23645]';
  } else {
    badge.textContent = 'NEUTRAL';
    badge.className = 'text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#232838] text-[#848e9c]';
  }

  document.getElementById('aiIndRsi').textContent = curRsi.toFixed(0);
  document.getElementById('aiIndEma').textContent = emaBull ? 'Bull' : 'Bear';
  document.getElementById('aiIndEma').className = emaBull ? 'text-[#00e676]' : 'text-[#f23645]';
  document.getElementById('aiIndMacd').textContent = (curMacd >= 0 ? '+' : '') + curMacd.toFixed(2);
  document.getElementById('aiIndMacd').className = curMacd >= 0 ? 'text-[#00e676]' : 'text-[#f23645]';

  const movers = getAllAssets()
    .map((a) => {
      const m = ensureMarketSymbol(a.symbol);
      const pct = m.prevClose ? ((m.price - m.prevClose) / m.prevClose) * 100 : 0;
      return { ...a, price: m.price, pct };
    })
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
    .slice(0, 10);

  document.getElementById('xetraScreenerList').innerHTML = movers
    .map(
      (m) => `
      <div data-sym="${m.symbol}" class="screener-row p-1.5 rounded bg-[#0b0e14] hover:bg-[#232838] border border-[#2a2e39] flex items-center justify-between cursor-pointer">
        <div>
          <span class="tabular-nums font-bold text-white">${m.symbol}</span>
          <span class="text-[9px] text-[#848e9c] ml-1">${m.index} • ${m.sector}</span>
        </div>
        <span class="tabular-nums font-bold ${m.pct >= 0 ? 'text-[#00e676]' : 'text-[#f23645]'}">${fmtSignedPct(m.pct)}</span>
      </div>
    `
    )
    .join('');
}

function renderActiveRightSidebarPanel() {
  if (activeRightTab === 'watchlist') renderWatchlist();
  else if (activeRightTab === 'orderbook') renderOrderbook();
  else if (activeRightTab === 'scanner') renderScanner();
}

function updateOrderTicketUI() {
  const sym = getActiveSymbol();
  const curP = ensureMarketSymbol(sym).price;
  const { side, type, leverage } = state.orderForm;
  const margin = Math.max(0, Number(document.getElementById('inpMargin').value) || 0);
  const refP =
    type !== 'market' && Number(document.getElementById('inpTriggerPrice').value) > 0
      ? Number(document.getElementById('inpTriggerPrice').value)
      : curP;
  const notional = r2(margin * leverage);
  const units = refP > 0 ? notional / refP : 0;
  const fee = r2(notional * 0.001);
  const liq = calcLiq(side, refP, leverage);

  const tp = Number(document.getElementById('inpTp').value) || 0;
  const sl = Number(document.getElementById('inpSl').value) || 0;
  let tpGain = 0;
  let slLoss = 0;
  let crvStr = '—';

  if (tp > 0 && units > 0) {
    tpGain = r2((side === 'long' ? tp - refP : refP - tp) * units);
    document.getElementById('lblTpProfit').textContent = fmtSignedEur(tpGain);
  } else {
    document.getElementById('lblTpProfit').textContent = '';
  }

  if (sl > 0 && units > 0) {
    slLoss = r2((side === 'long' ? sl - refP : refP - sl) * units);
    document.getElementById('lblSlLoss').textContent = fmtSignedEur(slLoss);
  } else {
    document.getElementById('lblSlLoss').textContent = '';
  }

  if (tpGain > 0 && slLoss < 0) {
    crvStr = `1 : ${(tpGain / Math.abs(slLoss)).toFixed(2)}`;
  }

  document.getElementById('lblFreeCash').textContent = `Frei: ${fmtEur(state.cash)}`;
  document.getElementById('sumLev').textContent = `${leverage}x`;
  document.getElementById('sumNotional').textContent = fmtEur(notional);
  document.getElementById('sumUnitsFee').textContent = `${units.toFixed(2)} Stk. • ${fmtEur(fee)}`;
  document.getElementById('sumLiqCrv').textContent = `${liq ? fmtEur(liq) : 'Keine'} • CRV ${crvStr}`;

  const subBtn = document.getElementById('btnSubmitOrder');
  subBtn.textContent = `${sym} ${side === 'long' ? 'Kaufen / Long' : 'Verkaufen / Short'} (${type.toUpperCase()})`;
  subBtn.className = `w-full py-2.5 rounded text-white font-extrabold text-xs tracking-wide shadow-lg transition ${
    side === 'long' ? 'bg-[#089981] shadow-[#089981]/20' : 'bg-[#f23645] shadow-[#f23645]/20'
  }`;
}

function renderDock() {
  const box = document.getElementById('dockContentArea');
  if (!box) return;
  const tab = state.dockTab;

  if (tab === 'positions') {
    if (!state.positions.length) {
      box.innerHTML = `<div class="h-full flex items-center justify-center text-[#848e9c]">Keine offenen Positionen. Wähle rechts eine XETRA-Aktie und platziere deine Order.</div>`;
      return;
    }
    box.innerHTML = `
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="text-[#848e9c] border-b border-[#2a2e39] text-[10px] uppercase">
            <th class="py-1.5 px-2">Aktie</th>
            <th class="py-1.5 px-2">Seite / Hebel</th>
            <th class="py-1.5 px-2 text-right">Volumen</th>
            <th class="py-1.5 px-2 text-right">Entry</th>
            <th class="py-1.5 px-2 text-right">Live-Kurs</th>
            <th class="py-1.5 px-2 text-right">Liq.-Kurs</th>
            <th class="py-1.5 px-2 text-right">TP / SL</th>
            <th class="py-1.5 px-2 text-right">Live G&V (ROE)</th>
            <th class="py-1.5 px-2 text-right">Aktion</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#2a2e39]/50">
          ${state.positions
            .map((p) => {
              const cur = ensureMarketSymbol(p.symbol).price;
              const pnl =
                p.side === 'long'
                  ? (cur - p.entryPrice) * p.units
                  : (p.entryPrice - cur) * p.units;
              const roe = (pnl / p.margin) * 100;
              const up = pnl >= 0;
              return `
                <tr class="hover:bg-[#181c27]/70">
                  <td class="py-1.5 px-2 tabular-nums font-bold text-white cursor-pointer jump-sym" data-sym="${p.symbol}">${p.symbol}</td>
                  <td class="py-1.5 px-2"><span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${
                p.side === 'long' ? 'bg-[#089981]/20 text-[#00e676]' : 'bg-[#f23645]/20 text-[#f23645]'
              }">${p.side.toUpperCase()} ${p.leverage}x</span></td>
                  <td class="py-1.5 px-2 tabular-nums text-right">${fmtEur(p.notional)}</td>
                  <td class="py-1.5 px-2 tabular-nums text-right">${fmtEur(p.entryPrice)}</td>
                  <td class="py-1.5 px-2 tabular-nums text-right font-bold text-white">${fmtEur(cur)}</td>
                  <td class="py-1.5 px-2 tabular-nums text-right text-[#f23645]">${p.liqPrice ? fmtEur(p.liqPrice) : '—'}</td>
                  <td class="py-1.5 px-2 tabular-nums text-right text-[10px]">
                    ${p.tp ? `<span class="text-[#00e676]">${p.tp.toFixed(2)}</span>` : '—'} /
                    ${p.sl ? `<span class="text-[#f23645]">${p.sl.toFixed(2)}${p.trailing ? ' (T)' : ''}</span>` : '—'}
                  </td>
                  <td class="py-1.5 px-2 tabular-nums text-right font-bold ${
                up ? 'text-[#00e676]' : 'text-[#f23645]'
              }">${fmtSignedEur(pnl)} (${fmtSignedPct(roe)})</td>
                  <td class="py-1.5 px-2 text-right">
                    <button data-closepos="${p.id}" class="btn-close-pos px-2 py-0.5 rounded bg-[#232838] hover:bg-[#f23645] text-white text-[10px] font-bold transition">Schließen</button>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    `;
  } else if (tab === 'orders') {
    if (!state.orders.length) {
      box.innerHTML = `<div class="h-full flex items-center justify-center text-[#848e9c]">Keine offenen Limit- oder Stop-Orders vorhanden.</div>`;
      return;
    }
    box.innerHTML = `
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="text-[#848e9c] border-b border-[#2a2e39] text-[10px] uppercase">
            <th class="py-1.5 px-2">Symbol</th>
            <th class="py-1.5 px-2">Typ</th>
            <th class="py-1.5 px-2 text-right">Margin</th>
            <th class="py-1.5 px-2 text-right">Trigger-Kurs</th>
            <th class="py-1.5 px-2 text-right">Aktuell</th>
            <th class="py-1.5 px-2 text-right">Aktion</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#2a2e39]/50">
          ${state.orders
            .map(
              (o) => `
              <tr>
                <td class="py-1.5 px-2 tabular-nums font-bold text-white">${o.symbol}</td>
                <td class="py-1.5 px-2 font-bold ${
                o.side === 'long' ? 'text-[#00e676]' : 'text-[#f23645]'
              }">${o.type.toUpperCase()} ${o.side.toUpperCase()} ${o.leverage}x</td>
                <td class="py-1.5 px-2 tabular-nums text-right">${fmtEur(o.margin)}</td>
                <td class="py-1.5 px-2 tabular-nums text-right font-bold text-[#2962ff]">${fmtEur(o.triggerPrice)}</td>
                <td class="py-1.5 px-2 tabular-nums text-right">${fmtEur(ensureMarketSymbol(o.symbol).price)}</td>
                <td class="py-1.5 px-2 text-right"><button data-cancelord="${o.id}" class="btn-cancel-ord px-2 py-0.5 rounded bg-[#232838] hover:bg-[#f23645] text-white text-[10px]">Stornieren</button></td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    `;
  } else if (tab === 'history') {
    if (!state.history.length) {
      box.innerHTML = `<div class="h-full flex items-center justify-center text-[#848e9c]">Noch keine abgeschlossenen Trades.</div>`;
      return;
    }
    box.innerHTML = `
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="text-[#848e9c] border-b border-[#2a2e39] text-[10px] uppercase">
            <th class="py-1.5 px-2">Zeit</th>
            <th class="py-1.5 px-2">Aktie</th>
            <th class="py-1.5 px-2">Seite</th>
            <th class="py-1.5 px-2 text-right">Entry</th>
            <th class="py-1.5 px-2 text-right">Exit</th>
            <th class="py-1.5 px-2">Grund</th>
            <th class="py-1.5 px-2 text-right">Real. G&V</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#2a2e39]/50">
          ${state.history
            .map(
              (h) => `
              <tr>
                <td class="py-1.5 px-2 tabular-nums text-[#848e9c]">${h.time}</td>
                <td class="py-1.5 px-2 tabular-nums font-bold text-white">${h.symbol}</td>
                <td class="py-1.5 px-2 font-bold ${
                h.side === 'LONG' ? 'text-[#00e676]' : 'text-[#f23645]'
              }">${h.side} ${h.lev}</td>
                <td class="py-1.5 px-2 tabular-nums text-right">${fmtEur(h.entry)}</td>
                <td class="py-1.5 px-2 tabular-nums text-right">${fmtEur(h.exit)}</td>
                <td class="py-1.5 px-2 text-[#848e9c]">${h.reason}</td>
                <td class="py-1.5 px-2 tabular-nums text-right font-bold ${
                h.pnl >= 0 ? 'text-[#00e676]' : 'text-[#f23645]'
              }">${fmtSignedEur(h.pnl)}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    `;
  } else if (tab === 'analytics') {
    const stats = calcPortfolioStats();
    const curve = state.equityCurve;
    const minE = Math.min(...curve.map((c) => c.equity));
    const maxE = Math.max(...curve.map((c) => c.equity));
    const span = Math.max(100, maxE - minE);
    const pts = curve
      .map((c, idx) => {
        const x = curve.length > 1 ? (idx / (curve.length - 1)) * 380 + 10 : 200;
        const y = 95 - ((c.equity - minE) / span) * 80;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    const sectorMap = {};
    state.positions.forEach((p) => {
      const sec = getAssetMeta(p.symbol).sector;
      sectorMap[sec] = (sectorMap[sec] || 0) + p.notional;
    });
    const totalExp = Object.values(sectorMap).reduce((a, b) => a + b, 0);

    box.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 h-full">
        <div class="bg-[#181c27] border border-[#2a2e39] rounded p-2.5 flex flex-col justify-between">
          <div class="text-[10px] font-bold uppercase text-[#848e9c]">Performance-Kennzahlen</div>
          <div class="grid grid-cols-2 gap-2 text-xs my-1">
            <div><span class="text-[#848e9c] text-[10px] block">Realisierter G&V</span><strong class="tabular-nums ${
              stats.realized >= 0 ? 'text-[#00e676]' : 'text-[#f23645]'
            }">${fmtSignedEur(stats.realized)}</strong></div>
            <div><span class="text-[#848e9c] text-[10px] block">Win-Rate</span><strong class="tabular-nums text-[#2962ff]">${
              stats.winRate
            } %</strong></div>
            <div><span class="text-[#848e9c] text-[10px] block">Profit-Factor</span><strong class="tabular-nums text-white">${
              stats.profitFactor
            }</strong></div>
            <div><span class="text-[#848e9c] text-[10px] block">Gewinnserie</span><strong class="tabular-nums text-[#f59e0b]">${
              state.winStreak
            } 🔥</strong></div>
          </div>
        </div>
        <div class="bg-[#181c27] border border-[#2a2e39] rounded p-2.5 flex flex-col">
          <div class="text-[10px] font-bold uppercase text-[#848e9c] mb-1">Equity-Kurve (Vermögensverlauf)</div>
          <svg viewBox="0 0 400 105" class="w-full h-full">
            <polyline fill="none" stroke="#2962ff" stroke-width="2.5" points="${pts}" />
          </svg>
        </div>
        <div class="bg-[#181c27] border border-[#2a2e39] rounded p-2.5 overflow-y-auto">
          <div class="text-[10px] font-bold uppercase text-[#848e9c] mb-1.5">Aktive Sektor-Allokation</div>
          ${
            totalExp === 0
              ? '<div class="text-[#848e9c] text-[11px]">Keine offenen Positionen.</div>'
              : Object.entries(sectorMap)
                  .map(([sec, val]) => {
                    const pct = Math.round((val / totalExp) * 100);
                    return `<div class="mb-1.5"><div class="flex justify-between text-[10px]"><span>${sec}</span><span class="tabular-nums">${pct}% (${fmtEur(
                      val
                    )})</span></div><div class="w-full h-1.5 bg-[#0b0e14] rounded-full overflow-hidden"><div class="h-full bg-[#089981]" style="width:${pct}%"></div></div></div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  } else if (tab === 'missions') {
    const mTrades = Math.min(3, state.dailyMissionProgress.tradesToday);
    const mProfit = Math.min(1000, Math.max(0, state.dailyMissionProgress.profitToday));
    box.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-4 gap-2">
        <div class="bg-[#181c27] border border-[#f59e0b]/40 rounded p-2.5">
          <div class="text-[10px] font-bold text-[#f59e0b] uppercase mb-1">📅 Tages-Missionen</div>
          <div class="mb-2">
            <div class="flex justify-between text-[10px]"><span>3 XETRA-Trades ausführen</span><span class="tabular-nums">${mTrades}/3</span></div>
            <div class="w-full h-1.5 bg-[#0b0e14] rounded-full mt-1"><div class="h-full bg-[#f59e0b]" style="width:${
              (mTrades / 3) * 100
            }%"></div></div>
          </div>
          <div>
            <div class="flex justify-between text-[10px]"><span>1.000 € Tagesgewinn</span><span class="tabular-nums">${Math.round(
              mProfit
            )}/1000 €</span></div>
            <div class="w-full h-1.5 bg-[#0b0e14] rounded-full mt-1"><div class="h-full bg-[#00e676]" style="width:${
              (mProfit / 1000) * 100
            }%"></div></div>
          </div>
        </div>
        <div class="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          ${ACHIEVEMENTS.map((a) => {
            const ok = state.unlockedAch.includes(a.id);
            return `
              <div class="p-2 rounded border flex items-center gap-2 ${
                ok ? 'bg-[#2962ff]/15 border-[#2962ff]/50' : 'bg-[#181c27] border-[#2a2e39] opacity-55'
              }">
                <span class="text-lg">${a.icon}</span>
                <div class="min-w-0">
                  <div class="text-[11px] font-bold text-white truncate">${a.title} <span class="text-[#f59e0b]">+${
              a.xp
            }XP</span></div>
                  <div class="text-[10px] text-[#848e9c] truncate">${a.desc}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }
}

function showToast(title, msg, type = 'info') {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const cols = {
    success: 'border-[#089981] text-[#00e676]',
    error: 'border-[#f23645] text-[#f23645]',
    gold: 'border-[#f59e0b] text-[#f59e0b]',
    info: 'border-[#2962ff] text-[#2962ff]'
  };
  const div = document.createElement('div');
  div.className = `toast-enter pointer-events-auto glass-panel border border-[#2a2e39] border-l-4 ${
    cols[type] || cols.info
  } rounded-lg p-2.5 shadow-2xl`;
  div.innerHTML = `<div class="text-xs font-extrabold">${title}</div><div class="text-[11px] text-[#e2e8f0] mt-0.5">${msg}</div>`;
  requestAnimationFrame(() => {
    stack.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s';
      setTimeout(() => div.remove(), 260);
    }, 3400);
  });
}

// --- MULTI-CHART LAYOUT, SYMBOL-WECHSEL & TOOLBAR-SYNC ---
function syncToolbarVisualState() {
  document.querySelectorAll('.layout-btn').forEach((b) => {
    b.className =
      Number(b.dataset.layout) === state.layout
        ? 'layout-btn px-2 py-1 rounded text-[10px] font-bold bg-[#2962ff] text-white transition'
        : 'layout-btn px-2 py-1 rounded text-[10px] font-bold text-[#848e9c] hover:text-white transition';
  });

  document.querySelectorAll('.tf-btn').forEach((b) => {
    b.className =
      b.dataset.tf === state.timeframe
        ? 'tf-btn px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#2962ff] text-white'
        : 'tf-btn px-1.5 py-0.5 rounded text-[10px] font-semibold text-[#848e9c] hover:text-white';
  });

  document.getElementById('selectChartType').value = state.chartType;

  document.querySelectorAll('.ind-toggle').forEach((btn) => {
    const k = btn.dataset.ind;
    const active = !!state.indicators[k];
    btn.className = active
      ? 'ind-toggle px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#2962ff]/20 text-white border border-[#2962ff]/50'
      : 'ind-toggle px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#0b0e14] text-[#848e9c] border border-[#2a2e39]';
  });

  document.querySelectorAll('.speed-btn').forEach((b) => {
    b.className =
      Number(b.dataset.speed) === state.speed
        ? 'speed-btn px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#2962ff] text-white'
        : 'speed-btn px-1.5 py-0.5 rounded text-[10px] font-bold text-[#848e9c] hover:text-white';
  });

  const dock = document.getElementById('terminalDock');
  const body = document.getElementById('dockContentArea');
  const chev = document.getElementById('dockChevron');
  dock.style.height = state.dockCollapsed ? '36px' : '235px';
  body.classList.toggle('hidden', state.dockCollapsed);
  chev.style.transform = state.dockCollapsed ? 'rotate(180deg)' : 'rotate(0deg)';
}

function applyLayout(count) {
  state.layout = count;
  if (count > 1) {
    state.usedMultiChart = true;
    evaluateAchievements();
  }
  if (state.activePane >= count) state.activePane = 0;

  const grid = document.getElementById('multiChartGrid');
  grid.className =
    count === 1
      ? 'flex-1 grid grid-cols-1 grid-rows-1 gap-[2px] bg-[#2a2e39] min-h-0'
      : count === 2
      ? 'flex-1 grid grid-cols-1 md:grid-cols-2 grid-rows-1 gap-[2px] bg-[#2a2e39] min-h-0'
      : 'flex-1 grid grid-cols-1 md:grid-cols-2 grid-rows-2 gap-[2px] bg-[#2a2e39] min-h-0';

  for (let i = 0; i < 4; i++) {
    const paneEl = document.getElementById(`chartPane-${i}`);
    if (i < count) {
      paneEl.classList.remove('hidden');
      if (!paneCharts[i]) initChartPane(i);
      fetchYahooLiveCandles(state.paneSymbols[i], state.timeframe).then(() => renderPaneData(i));
      renderPaneData(i);
    } else {
      paneEl.classList.add('hidden');
    }
    paneEl.classList.toggle('active-pane-ring', i === state.activePane);
  }
  saveState();
}

async function selectSymbolForActivePane(sym) {
  state.paneSymbols[state.activePane] = sym;
  ensureMarketSymbol(sym);
  renderPaneData(state.activePane);
  updateTopHudAndBar();
  renderActiveRightSidebarPanel();
  updateOrderTicketUI();
  saveState();

  const fetched = await fetchYahooLiveCandles(sym, state.timeframe);
  if (fetched) {
    renderPaneData(state.activePane);
    updateTopHudAndBar();
    renderActiveRightSidebarPanel();
  }
}

function updateXetraClockStatus() {
  const now = new Date();
  const day = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  const isXetraOpen = day >= 1 && day <= 5 && mins >= 9 * 60 && mins <= 17 * 60 + 30;
  const txt = document.getElementById('xetraSessionText');
  if (txt) txt.textContent = isXetraOpen ? 'XETRA LIVE (09:00–17:30)' : 'NACHBÖRSE L&S LIVE';
}

// --- ENGINE-EVENTS VERKNÜPFEN ---
function wireEngineEvents() {
  EngineEvents.onToast = (title, msg, type) => showToast(title, msg, type);
  EngineEvents.onNewsUpdate = () => renderNewsMarquee();
  EngineEvents.onFeedStatus = (isLive) => {
    const badge = document.getElementById('yahooFeedBadge');
    if (!badge) return;
    if (isLive) {
      badge.textContent = '● Yahoo Live + Tick';
      badge.className =
        'text-[10px] font-bold px-2 py-0.5 rounded bg-[#089981]/15 border border-[#089981]/40 text-[#00e676]';
    }
  };
  EngineEvents.onTickChartUpdate = (hasNewCandle) => handleTickChartsUpdate(hasNewCandle);
  EngineEvents.onPanelsTick = () => {
    renderActiveRightSidebarPanel();
    updateOrderTicketUI();
    if (!state.dockCollapsed && (state.dockTab === 'positions' || state.dockTab === 'orders')) {
      renderDock();
    }
  };
  EngineEvents.onPriceLinesChanged = () => {
    for (let i = 0; i < state.layout; i++) syncPanePriceLines(i);
  };
  EngineEvents.onStateChanged = () => {
    updateTopHudAndBar();
    updateOrderTicketUI();
    if (!state.dockCollapsed) renderDock();
  };
}

// --- ALLE DOM-EVENT-LISTENER BINDEN ---
function bindAllEvents() {
  document.addEventListener('pointerdown', () => sfx.unlock(), { once: true });

  document.getElementById('newsMarqueeTrack').addEventListener('click', (event) => {
    const newsButton = event.target.closest('[data-news-symbol]');
    if (newsButton) selectSymbolForActivePane(newsButton.dataset.newsSymbol);
  });

  // Sektor-Dropdown füllen
  const sectors = [...new Set(XETRA_CATALOG.map((a) => a.sector))].sort();
  const secSel = document.getElementById('wlSectorSelect');
  sectors.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    secSel.appendChild(opt);
  });

  // Header Index Pills Klick
  document.getElementById('indexTickerBar').addEventListener('click', (e) => {
    const btn = e.target.closest('.idx-pill');
    if (btn) selectSymbolForActivePane(btn.dataset.target);
  });

  // Split-Screen Layout Buttons
  document.querySelectorAll('.layout-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const l = Number(btn.dataset.layout);
      applyLayout(l);
      syncToolbarVisualState();
    });
  });

  // Pane Fokus bei Klick/Tap
  for (let i = 0; i < 4; i++) {
    document.getElementById(`chartPane-${i}`).addEventListener('pointerdown', () => {
      state.activePane = i;
      for (let j = 0; j < 4; j++) {
        document.getElementById(`chartPane-${j}`).classList.toggle('active-pane-ring', j === i);
      }
      renderPaneData(i);
      updateTopHudAndBar();
      renderActiveRightSidebarPanel();
      updateOrderTicketUI();
    });
  }

  // Timeframes
  document.querySelectorAll('.tf-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.timeframe = btn.dataset.tf;
      syncToolbarVisualState();
      for (let i = 0; i < state.layout; i++) {
        fetchYahooLiveCandles(state.paneSymbols[i], state.timeframe).then(() => renderPaneData(i));
        renderPaneData(i);
      }
      saveState();
    });
  });

  // Chart-Typ
  document.getElementById('selectChartType').addEventListener('change', (e) => {
    state.chartType = e.target.value;
    for (let i = 0; i < state.layout; i++) {
      rebuildPaneMainSeries(i);
      renderPaneData(i);
    }
    saveState();
  });

  // Indikatoren
  document.querySelectorAll('.ind-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.ind;
      state.indicators[k] = !state.indicators[k];
      syncToolbarVisualState();
      for (let i = 0; i < state.layout; i++) renderPaneData(i);
      saveState();
    });
  });

  // Speed
  document.querySelectorAll('.speed-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.speed = Number(btn.dataset.speed);
      syncToolbarVisualState();
      restartTickLoop();
      saveState();
    });
  });

  // Sound Toggle
  document.getElementById('btnToggleSound').addEventListener('click', () => {
    sfx.enabled = !sfx.enabled;
    state.sound = sfx.enabled;
    document.getElementById('soundIcon').textContent = sfx.enabled ? '🔊' : '🔇';
    if (sfx.enabled) sfx.buy();
    saveState();
  });

  document.getElementById('btnToggleTheme').addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme(state.theme);
    saveState();
  });

  // Zeichenwerkzeuge (Toolbar)
  document.querySelectorAll('.draw-tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTool = btn.dataset.tool;
      document.querySelectorAll('.draw-tool-btn').forEach((b) => {
        b.className =
          b.dataset.tool === activeTool
            ? 'draw-tool-btn w-8 h-8 rounded flex items-center justify-center bg-[#2962ff]/20 text-[#2962ff]'
            : 'draw-tool-btn w-8 h-8 rounded flex items-center justify-center text-[#848e9c] hover:text-white hover:bg-[#232838]';
      });
      for (let i = 0; i < 4; i++) {
        const c = document.getElementById(`paneDrawCanvas-${i}`);
        c.style.pointerEvents = activeTool !== 'crosshair' ? 'auto' : 'none';
        c.style.cursor = activeTool !== 'crosshair' ? 'crosshair' : 'default';
      }
    });
  });

  // Zeichenwerkzeuge auf Canvas (Pointer Events für Maus, Touch & Apple Pencil)
  for (let i = 0; i < 4; i++) {
    const cvs = document.getElementById(`paneDrawCanvas-${i}`);

    cvs.addEventListener('pointerdown', (e) => {
      if (activeTool === 'crosshair') return;
      e.preventDefault();
      if (cvs.setPointerCapture) {
        try {
          cvs.setPointerCapture(e.pointerId);
        } catch (err) {}
      }
      const rect = cvs.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const pObj = paneCharts[i];
      const price = pObj?.mainSeries ? pObj.mainSeries.coordinateToPrice(y) : null;
      const time = pObj?.chart ? pObj.chart.timeScale().coordinateToTime(x) : null;
      const pt = { x, y, price, time };

      if (activeTool === 'hline') {
        drawingsByPane[i].push({ type: 'hline', p1: pt });
        redrawPaneCanvas(i);
        return;
      }
      draftDraw = { paneIdx: i, type: activeTool, p1: pt, p2: pt, pointerId: e.pointerId };
    });

    cvs.addEventListener('pointermove', (e) => {
      if (!draftDraw || draftDraw.paneIdx !== i) return;
      e.preventDefault();
      const rect = cvs.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const pObj = paneCharts[i];
      draftDraw.p2 = {
        x,
        y,
        price: pObj?.mainSeries ? pObj.mainSeries.coordinateToPrice(y) : null,
        time: pObj?.chart ? pObj.chart.timeScale().coordinateToTime(x) : null
      };
      redrawPaneCanvas(i);
    });

    const finishPointerDraw = (e) => {
      if (!draftDraw || draftDraw.paneIdx !== i) return;
      if (cvs.releasePointerCapture && e.pointerId != null) {
        try {
          cvs.releasePointerCapture(e.pointerId);
        } catch (err) {}
      }
      drawingsByPane[i].push(draftDraw);
      draftDraw = null;
      redrawPaneCanvas(i);
    };

    cvs.addEventListener('pointerup', finishPointerDraw);
    cvs.addEventListener('pointercancel', finishPointerDraw);
  }

  document.getElementById('btnClearDrawings').addEventListener('click', () => {
    drawingsByPane[state.activePane] = [];
    redrawPaneCanvas(state.activePane);
    showToast('Zeichnungen entfernt', 'Aktiver Chart bereinigt.', 'info');
  });

  // Right Sidebar Mode Tabs (Watchlist | Level-2 DOM | KI-Scanner)
  document.querySelectorAll('.rtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRightTab = btn.dataset.rtab;
      document.querySelectorAll('.rtab-btn').forEach((b) => {
        b.className =
          b.dataset.rtab === activeRightTab
            ? 'rtab-btn py-2 border-b-2 border-[#2962ff] text-white'
            : 'rtab-btn py-2 border-b-2 border-transparent text-[#848e9c] hover:text-white';
      });
      ['watchlist', 'orderbook', 'scanner'].forEach((p) => {
        document.getElementById(`rightPanel-${p}`).classList.toggle('hidden', p !== activeRightTab);
      });
      renderActiveRightSidebarPanel();
    });
  });

  // Index Filter Tabs
  document.querySelectorAll('.idx-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.wlIndexFilter = btn.dataset.idx;
      document.querySelectorAll('.idx-filter').forEach((b) => {
        b.className =
          b.dataset.idx === state.wlIndexFilter
            ? 'idx-filter px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#2962ff] text-white whitespace-nowrap'
            : 'idx-filter px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#0b0e14] text-[#848e9c] hover:text-white whitespace-nowrap';
      });
      renderWatchlist();
    });
  });

  ['wlSearchInput', 'wlSectorSelect', 'wlSortSelect'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderWatchlist);
  });

  document.getElementById('watchlistItemsContainer').addEventListener('click', (e) => {
    const favBtn = e.target.closest('.fav-btn');
    if (favBtn) {
      e.stopPropagation();
      const sym = favBtn.dataset.fav;
      if (state.favorites.includes(sym)) state.favorites = state.favorites.filter((s) => s !== sym);
      else state.favorites.push(sym);
      saveState();
      renderWatchlist();
      return;
    }
    const row = e.target.closest('.wl-item');
    if (row) selectSymbolForActivePane(row.dataset.sym);
  });

  // Level-2 DOM Klick -> Limit-Kurs übernehmen
  document.getElementById('rightPanel-orderbook').addEventListener('click', (e) => {
    const row = e.target.closest('.dom-price-row');
    if (!row) return;
    state.orderForm.type = 'limit';
    document.querySelectorAll('.otype-btn').forEach((b) => {
      b.className =
        b.dataset.otype === 'limit'
          ? 'otype-btn py-0.5 rounded bg-[#232838] text-white'
          : 'otype-btn py-0.5 rounded text-[#848e9c] hover:text-white';
    });
    document.getElementById('triggerPriceBox').classList.remove('hidden');
    document.getElementById('inpTriggerPrice').value = Number(row.dataset.domp).toFixed(2);
    updateOrderTicketUI();
    showToast('DOM-Preis übernommen', `Limit-Kurs auf ${fmtEur(Number(row.dataset.domp))} gesetzt.`, 'info');
  });

  // KI-Scanner Klick
  document.getElementById('xetraScreenerList').addEventListener('click', (e) => {
    const r = e.target.closest('.screener-row');
    if (r) selectSymbolForActivePane(r.dataset.sym);
  });

  // Order-Ticket Events
  document.getElementById('ordBtnLong').addEventListener('click', () => {
    state.orderForm.side = 'long';
    document.getElementById('ordBtnLong').className =
      'py-1.5 rounded text-xs font-extrabold bg-[#089981] text-white transition';
    document.getElementById('ordBtnShort').className =
      'py-1.5 rounded text-xs font-extrabold text-[#848e9c] hover:text-white transition';
    updateOrderTicketUI();
  });

  document.getElementById('ordBtnShort').addEventListener('click', () => {
    state.orderForm.side = 'short';
    document.getElementById('ordBtnShort').className =
      'py-1.5 rounded text-xs font-extrabold bg-[#f23645] text-white transition';
    document.getElementById('ordBtnLong').className =
      'py-1.5 rounded text-xs font-extrabold text-[#848e9c] hover:text-white transition';
    updateOrderTicketUI();
  });

  document.querySelectorAll('.otype-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.orderForm.type = btn.dataset.otype;
      document.querySelectorAll('.otype-btn').forEach((b) => {
        b.className =
          b.dataset.otype === state.orderForm.type
            ? 'otype-btn py-0.5 rounded bg-[#232838] text-white'
            : 'otype-btn py-0.5 rounded text-[#848e9c] hover:text-white';
      });
      const box = document.getElementById('triggerPriceBox');
      if (state.orderForm.type === 'market') box.classList.add('hidden');
      else {
        box.classList.remove('hidden');
        document.getElementById('triggerPriceLabel').textContent =
          state.orderForm.type === 'limit' ? 'Limit-Kurs (€)' : 'Stop-Trigger-Kurs (€)';
        document.getElementById('inpTriggerPrice').value = ensureMarketSymbol(getActiveSymbol()).price.toFixed(2);
      }
      updateOrderTicketUI();
    });
  });

  document.getElementById('btnUseCurrentPrice').addEventListener('click', () => {
    document.getElementById('inpTriggerPrice').value = ensureMarketSymbol(getActiveSymbol()).price.toFixed(2);
    updateOrderTicketUI();
  });

  document.querySelectorAll('.lev-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.orderForm.leverage = Number(btn.dataset.lev);
      document.querySelectorAll('.lev-btn').forEach((b) => {
        b.className =
          Number(b.dataset.lev) === state.orderForm.leverage
            ? 'lev-btn py-0.5 rounded bg-[#2962ff] text-white'
            : 'lev-btn py-0.5 rounded text-[#848e9c] hover:text-white';
      });
      updateOrderTicketUI();
    });
  });

  document.querySelectorAll('.pct-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pct = Number(btn.dataset.pct);
      const maxM = Math.floor(state.cash / (1 + 0.001 * state.orderForm.leverage));
      document.getElementById('inpMargin').value = Math.max(10, Math.floor(maxM * pct));
      updateOrderTicketUI();
    });
  });

  ['inpMargin', 'inpTriggerPrice', 'inpTp', 'inpSl'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateOrderTicketUI);
  });

  document.getElementById('btnSubmitOrder').addEventListener('click', () => {
    submitOrder({
      margin: document.getElementById('inpMargin').value,
      triggerPrice: document.getElementById('inpTriggerPrice').value,
      tp: document.getElementById('inpTp').value,
      sl: document.getElementById('inpSl').value,
      trailing: document.getElementById('chkTrailingStop').checked
    });
  });

  // Dock Tabs & Collapse
  document.querySelectorAll('.dtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.dockTab = btn.dataset.dtab;
      document.querySelectorAll('.dtab-btn').forEach((b) => {
        b.className =
          b.dataset.dtab === state.dockTab
            ? 'dtab-btn px-2.5 py-1.5 text-[11px] font-bold border-b-2 border-[#2962ff] text-white whitespace-nowrap'
            : 'dtab-btn px-2.5 py-1.5 text-[11px] font-semibold border-b-2 border-transparent text-[#848e9c] hover:text-white whitespace-nowrap';
      });
      saveState();
      renderDock();
    });
  });

  document.getElementById('btnCollapseDock').addEventListener('click', () => {
    state.dockCollapsed = !state.dockCollapsed;
    syncToolbarVisualState();
    if (!state.dockCollapsed) renderDock();
    saveState();
  });

  document.getElementById('dockContentArea').addEventListener('click', (e) => {
    const closeBtn = e.target.closest('.btn-close-pos');
    if (closeBtn) {
      closePosition(closeBtn.dataset.closepos, 'Manuell');
      return;
    }
    const cancelBtn = e.target.closest('.btn-cancel-ord');
    if (cancelBtn) {
      cancelOrder(cancelBtn.dataset.cancelord);
      return;
    }
    const jump = e.target.closest('.jump-sym');
    if (jump) selectSymbolForActivePane(jump.dataset.sym);
  });

  // Modals: Command Palette (Ctrl+K)
  function openCommandPalette() {
    const m = document.getElementById('modalCmd');
    m.classList.remove('hidden');
    m.classList.add('flex');
    const inp = document.getElementById('cmdSearchInput');
    inp.value = '';
    renderCommandResults('');
    setTimeout(() => inp.focus(), 40);
  }

  function renderCommandResults(q) {
    const box = document.getElementById('cmdResultsList');
    const query = q.trim().toLowerCase();
    const matches = getAllAssets()
      .filter(
        (a) =>
          !query ||
          a.symbol.toLowerCase().includes(query) ||
          a.name.toLowerCase().includes(query) ||
          (a.isin || '').toLowerCase().includes(query)
      )
      .slice(0, 20);

    let html = matches
      .map((m) => {
        const p = ensureMarketSymbol(m.symbol).price;
        return `
          <div data-cmdsym="${m.symbol}" class="cmd-row px-3.5 py-2.5 flex items-center justify-between hover:bg-[#232838] cursor-pointer">
            <div>
              <span class="tabular-nums font-bold text-xs text-white">${m.symbol}</span>
              <span class="text-[10px] px-1.5 py-0.2 rounded bg-[#2962ff]/20 text-[#2962ff] ml-1.5">${m.index}</span>
              <span class="text-xs text-[#848e9c] ml-2">${m.name}</span>
            </div>
            <span class="tabular-nums text-xs font-bold text-white">${fmtEur(p)}</span>
          </div>
        `;
      })
      .join('');

    if (query && !matches.some((m) => m.symbol.toLowerCase() === query)) {
      const rawSym = q.trim().toUpperCase();
      html += `
        <div data-addsym="${rawSym}" class="cmd-add-row px-3.5 py-2.5 flex items-center justify-between bg-[#2962ff]/15 hover:bg-[#2962ff]/25 cursor-pointer">
          <span class="text-xs font-bold text-[#2962ff]">+ Live-Ticker „${rawSym}“ von Yahoo Finance hinzufügen</span>
          <span class="text-[10px] text-[#848e9c]">Enter ↵</span>
        </div>
      `;
    }
    box.innerHTML = html;
  }

  document.getElementById('btnCmdPalette').addEventListener('click', openCommandPalette);
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    } else if (e.key === 'Escape') {
      ['modalCmd', 'modalHeatmap', 'modalStats', 'modalReset'].forEach((id) => {
        const m = document.getElementById(id);
        m.classList.add('hidden');
        m.classList.remove('flex');
      });
    }
  });

  document.getElementById('cmdSearchInput').addEventListener('input', (e) => renderCommandResults(e.target.value));
  document.getElementById('cmdResultsList').addEventListener('click', (e) => {
    const row = e.target.closest('.cmd-row');
    if (row) {
      selectSymbolForActivePane(row.dataset.cmdsym);
      document.getElementById('modalCmd').classList.add('hidden');
      document.getElementById('modalCmd').classList.remove('flex');
      return;
    }
    const addRow = e.target.closest('.cmd-add-row');
    if (addRow) {
      const sym = addRow.dataset.addsym;
      state.customAssets.push({ symbol: sym, name: sym, isin: 'LIVE', index: 'GLOBAL', sector: 'Custom', price: 100 });
      selectSymbolForActivePane(sym);
      document.getElementById('modalCmd').classList.add('hidden');
      document.getElementById('modalCmd').classList.remove('flex');
      showToast('Ticker hinzugefügt', `Lade Live-Daten für ${sym}...`, 'info');
    }
  });

  // Modal: XETRA Heatmap
  function renderHeatmap(idxFilter = 'ALL') {
    const grid = document.getElementById('heatmapGridContainer');
    const list = getAllAssets().filter(
      (a) => a.symbol.endsWith('.DE') && (idxFilter === 'ALL' || a.index === idxFilter)
    );
    grid.innerHTML = list
      .map((a) => {
        const md = ensureMarketSymbol(a.symbol);
        const pct = md.prevClose ? ((md.price - md.prevClose) / md.prevClose) * 100 : 0;
        const bg =
          pct >= 1.5
            ? 'bg-[#089981]'
            : pct >= 0
            ? 'bg-[#089981]/55'
            : pct <= -1.5
            ? 'bg-[#f23645]'
            : 'bg-[#f23645]/55';
        return `
          <div data-hmsym="${a.symbol}" class="hm-tile ${bg} hover:opacity-90 rounded p-2 flex flex-col justify-between cursor-pointer transition border border-white/10">
            <div class="flex justify-between items-start">
              <span class="tabular-nums font-extrabold text-xs text-white">${a.symbol.replace('.DE', '')}</span>
              <span class="text-[8px] px-1 rounded bg-black/30 text-white/80">${a.index}</span>
            </div>
            <div class="text-[9px] text-white/90 truncate my-0.5">${a.name}</div>
            <div class="tabular-nums font-bold text-xs text-white">${fmtSignedPct(pct)}</div>
          </div>
        `;
      })
      .join('');
  }

  document.getElementById('btnOpenHeatmap').addEventListener('click', () => {
    renderHeatmap('ALL');
    const m = document.getElementById('modalHeatmap');
    m.classList.remove('hidden');
    m.classList.add('flex');
  });

  document.querySelectorAll('.hm-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.hm-filter').forEach((b) => {
        b.className =
          b === btn
            ? 'hm-filter px-2 py-0.5 rounded text-[11px] font-bold bg-[#2962ff] text-white'
            : 'hm-filter px-2 py-0.5 rounded text-[11px] font-semibold bg-[#0b0e14] text-[#848e9c] hover:text-white';
      });
      renderHeatmap(btn.dataset.hm);
    });
  });

  document.getElementById('heatmapGridContainer').addEventListener('click', (e) => {
    const tile = e.target.closest('.hm-tile');
    if (!tile) return;
    selectSymbolForActivePane(tile.dataset.hmsym);
    document.getElementById('modalHeatmap').classList.add('hidden');
    document.getElementById('modalHeatmap').classList.remove('flex');
  });

  // Modal: Stats & Ränge
  document.getElementById('btnOpenStatsModal').addEventListener('click', () => {
    const stats = calcPortfolioStats();
    const rank = getRankInfo(state.xp);
    document.getElementById('statsModalBody').innerHTML = `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div class="bg-[#0b0e14] border border-[#2a2e39] rounded p-2.5"><span class="text-[#848e9c] text-[10px] block">Trader-Rang</span><strong class="text-[#f59e0b]">Lvl ${rank.level} • ${rank.title}</strong></div>
        <div class="bg-[#0b0e14] border border-[#2a2e39] rounded p-2.5"><span class="text-[#848e9c] text-[10px] block">Gesamtkapital</span><strong class="tabular-nums text-white">${fmtEur(stats.equity)}</strong></div>
        <div class="bg-[#0b0e14] border border-[#2a2e39] rounded p-2.5"><span class="text-[#848e9c] text-[10px] block">Win-Rate</span><strong class="tabular-nums text-[#00e676]">${stats.winRate} %</strong></div>
        <div class="bg-[#0b0e14] border border-[#2a2e39] rounded p-2.5"><span class="text-[#848e9c] text-[10px] block">Erfolge</span><strong class="tabular-nums text-[#2962ff]">${state.unlockedAch.length} / ${ACHIEVEMENTS.length}</strong></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto pt-1">
        ${ACHIEVEMENTS.map((a) => {
          const ok = state.unlockedAch.includes(a.id);
          return `<div class="p-2 rounded border flex items-center gap-2 ${
            ok ? 'bg-[#2962ff]/15 border-[#2962ff]/50' : 'bg-[#0b0e14] border-[#2a2e39] opacity-50'
          }"><span>${a.icon}</span><div><div class="font-bold text-white">${a.title} (+${a.xp} XP)</div><div class="text-[10px] text-[#848e9c]">${a.desc}</div></div></div>`;
        }).join('')}
      </div>
    `;
    const m = document.getElementById('modalStats');
    m.classList.remove('hidden');
    m.classList.add('flex');
  });

  // Modal: Reset
  document.getElementById('btnOpenReset').addEventListener('click', () => {
    const m = document.getElementById('modalReset');
    m.classList.remove('hidden');
    m.classList.add('flex');
  });

  document.getElementById('btnConfirmReset').addEventListener('click', () => {
    resetAccountState();
    applyTheme(state.theme);
    document.getElementById('modalReset').classList.add('hidden');
    document.getElementById('modalReset').classList.remove('flex');
    syncToolbarVisualState();
    applyLayout(1);
    renderDock();
    updateTopHudAndBar();
    renderActiveRightSidebarPanel();
    updateOrderTicketUI();
    showToast('Konto zurückgesetzt', 'Startkapital 100.000,00 € wiederhergestellt.', 'info');
  });

  document.querySelectorAll('.close-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      ['modalCmd', 'modalHeatmap', 'modalStats', 'modalReset'].forEach((id) => {
        const m = document.getElementById(id);
        m.classList.add('hidden');
        m.classList.remove('flex');
      });
    });
  });
}

// --- BOOTSTRAP ---
window.onload = async function () {
  state = loadState();
  applyTheme(state.theme);
  document.getElementById('soundIcon').textContent = sfx.enabled ? '🔊' : '🔇';

  // Alle Assets initialisieren
  getAllAssets().forEach((a) => ensureMarketSymbol(a.symbol));

  wireEngineEvents();
  initSubCharts();
  bindAllEvents();
  syncToolbarVisualState();
  renderNewsMarquee();
  applyLayout(state.layout || 1);
  renderDock();
  updateTopHudAndBar();
  renderActiveRightSidebarPanel();
  updateOrderTicketUI();
  updateXetraClockStatus();

  // Echte Live-Kurse für aktives Chart-Symbol abrufen
  await fetchYahooLiveCandles(getActiveSymbol(), state.timeframe);
  renderPaneData(state.activePane);
  updateTopHudAndBar();
  renderActiveRightSidebarPanel();

  // Echtzeit-Tick-Engine, entkoppelter 250ms-UI-Takt & Yahoo-Sync starten
  restartTickLoop();
  startUiRefreshLoop();

  setInterval(() => {
    updateXetraClockStatus();
    fetchYahooLiveCandles(getActiveSymbol(), state.timeframe).then((ok) => {
      if (ok) renderPaneData(state.activePane);
    });
  }, 12000);
};
