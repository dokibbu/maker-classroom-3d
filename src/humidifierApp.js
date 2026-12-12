import {
  HUMIDIFIER_BOM,
  HUMIDIFIER_FLOWCHART_EDGES,
  HUMIDIFIER_FLOWCHART_NODES,
  HUMIDIFIER_LESSONS,
  HUMIDIFIER_PARTS,
  HUMIDIFIER_SKETCHES,
  HUMIDIFIER_TOOLS,
  HUMIDIFIER_TROUBLESHOOTING,
  HUMIDIFIER_WIRING,
} from './data/humidifierCourse.js';
import { COURSE_CATALOG } from './data/modulesCatalog.js';
import { HumidifierSceneController } from './three/HumidifierScene.js';

const state = {
  step: 1,
  board: 'esp32',
  exploded: false,
  animPlaying: true,
  animSpeed: 1,
  timelinePhase: 'done',
  activeActIndex: -1,
  isAnimDone: true,
  soundEnabled: true,
  inspectedPartId: null,
  hoveredPartIds: [],
  panelGhostPartIds: [],
  hoveredWireId: null,
  canvasHoveredWireId: null,
  checkedItems: new Set(),
  quizAnswers: {},
  selectedSketchIdx: 0,
  selectedFlowNodeId: 'check_water',
  flowExpanded: false,
  showCatalogModal: false,
  showSettingsModal: false,
  speaking: false,
  teacherSubtitle: '',
  floatingLabels: [],
  stepThumbs: {},
  sim: {
    waterPct: 78,
    currentRH: 44.0,
    targetRH: 55,
    tempC: 24.2,
    mode: 3, // 0:待机, 1:持续强雾, 2:间歇轻雾, 3:智能恒湿
    mistActive: true,
    lowWaterAlarm: false,
    sensorMisplaced: false,
    activeFlowNodeId: 'auto_on',
  },
  serialLogs: [],
};

let sceneCtrl = null;
let audioCtx = null;
let lastTeleLogMs = 0;
let lastAlarmBeepMs = 0;

/** 单趟无冲突 6 色 C++ 语法高亮分词器 */
const CPP_TOKEN_RE =
  /(\/\/.*$)|(^\s*#\w+)|("(?:[^"\\]|\\.)*")|\b(if|else|return|const|true|false|for|while)\b|\b(void|int|float|long|unsigned|bool|String|DHT|Adafruit_SSD1306|Adafruit_NeoPixel|WebSocketsServer)\b|\b(\d+(?:\.\d+)?)\b/gm;

function highlightCppLine(raw) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let out = '';
  let last = 0;
  CPP_TOKEN_RE.lastIndex = 0;
  let m;
  while ((m = CPP_TOKEN_RE.exec(raw)) !== null) {
    if (m.index > last) out += esc(raw.slice(last, m.index));
    const tok = esc(m[0]);
    if (m[1]) out += `<span class="c-com">${tok}</span>`;
    else if (m[2]) out += `<span class="c-pre">${tok}</span>`;
    else if (m[3]) out += `<span class="c-str">${tok}</span>`;
    else if (m[4]) out += `<span class="c-kw">${tok}</span>`;
    else if (m[5]) out += `<span class="c-typ">${tok}</span>`;
    else if (m[6]) out += `<span class="c-num">${tok}</span>`;
    last = m.index + m[0].length;
  }
  if (last < raw.length) out += esc(raw.slice(last));
  return out;
}

/** 生成 11 节点横向正交 90° 圆角折线 + 金色判断菱形 SVG 流程图 (SOP Gate #23) */
function buildHorizontalFlowchartSvg({ activeId, showText = true, isLive = false }) {
  const edgesSvg = HUMIDIFIER_FLOWCHART_EDGES.map((e) => {
    const isRel = e.from === activeId || e.to === activeId;
    const stroke = isRel ? (e.yes && isLive ? '#1f9a78' : '#1e3a5c') : '#98a1b0';
    const sw = isRel ? 2.2 : 1.6;
    const marker = isRel ? 'url(#humTipActive)' : 'url(#humTip)';
    const lbl =
      showText && e.txt
        ? `<text x="${e.lx}" y="${e.ly}" font-size="11.5" font-weight="700" fill="${
            e.yes ? '#1f9a78' : '#5d6272'
          }">${e.txt}</text>`
        : '';
    return `<path d="${e.d}" fill="none" stroke="${stroke}" stroke-width="${sw}" marker-end="${marker}" />${lbl}`;
  }).join('');

  const nodesSvg = HUMIDIFIER_FLOWCHART_NODES.map((n) => {
    const isOn = n.id === activeId;
    let shapeHtml = '';
    let textColor = '#1a2440';

    if (n.type === 'start') {
      const fill = isOn && isLive ? '#fdd062' : 'url(#humNavyGrad)';
      const stroke = isOn ? '#0e1932' : '#1e3a5c';
      textColor = isOn && isLive ? '#1a2440' : '#ffffff';
      shapeHtml = `<rect x="${n.cx - 48}" y="${n.cy - 24}" width="96" height="48" rx="24" fill="${fill}" stroke="${stroke}" stroke-width="${
        isOn ? 3 : 1.6
      }" />`;
    } else if (n.type === 'ask') {
      const pts = `${n.cx},${n.cy - 39} ${n.cx + 54},${n.cy} ${n.cx},${n.cy + 39} ${n.cx - 54},${n.cy}`;
      const stroke = isOn ? '#1e3a5c' : '#d9a92c';
      const sw = isOn ? 4.2 : 1.8;
      textColor = '#2b2611';
      shapeHtml = `<polygon points="${pts}" fill="url(#humGoldGrad)" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`;
    } else {
      const isAlarm = n.id === 'dry_alarm';
      const fill = isOn && isLive ? (isAlarm ? '#fecaca' : '#fdd062') : '#fffdf7';
      const stroke = isOn ? (isAlarm ? '#dc2626' : '#1e3a5c') : '#cfc8b6';
      const sw = isOn ? 2.8 : 1.5;
      shapeHtml = `<rect x="${n.cx - 49}" y="${n.cy - 24}" width="98" height="48" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
    }

    let labelSvg = '';
    if (showText) {
      const lines = n.label.split('\n');
      if (lines.length === 1) {
        labelSvg = `<text x="${n.cx}" y="${n.cy + 4.5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${textColor}">${lines[0]}</text>`;
      } else {
        labelSvg = `
          <text x="${n.cx}" y="${n.cy - 3}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${textColor}">${lines[0]}</text>
          <text x="${n.cx}" y="${n.cy + 12}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${textColor}">${lines[1]}</text>
        `;
      }
    }

    return `
      <g class="svg-fnode" data-action="select-flow-node" data-node-id="${n.id}" style="cursor:pointer">
        ${shapeHtml}
        ${labelSvg}
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 1120 318" width="100%" style="display:block;user-select:none">
      <defs>
        <linearGradient id="humNavyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#284a70" />
          <stop offset="100%" stop-color="#1e3a5c" />
        </linearGradient>
        <linearGradient id="humGoldGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffd977" />
          <stop offset="100%" stop-color="#f6c047" />
        </linearGradient>
        <marker id="humTip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#98a1b0" />
        </marker>
        <marker id="humTipActive" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#1e3a5c" />
        </marker>
      </defs>
      ${edgesSvg}
      ${nodesSvg}
    </svg>
  `;
}

function addSerialLog(msg) {
  const ts = new Date().toTimeString().slice(0, 8);
  state.serialLogs.push(`[${ts}] ${msg}`);
  if (state.serialLogs.length > 70) state.serialLogs.shift();
  const box = document.getElementById('serial-log-box');
  if (box) {
    box.textContent = state.serialLogs.join('\n');
    box.scrollTop = box.scrollHeight;
  }
}

function playBuzzerBeep(freq = 2300, dur = 0.085) {
  if (!state.soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (_) {}
}

function getStepByHash() {
  const h = window.location.hash;
  const found = HUMIDIFIER_LESSONS.find((l) => l.hash === h);
  return found ? found.stepNumber : 1;
}

function stopTeacherSpeech() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  state.speaking = false;
  state.teacherSubtitle = '';
}

function startTeacherSpeech() {
  const lesson = HUMIDIFIER_LESSONS[state.step - 1];
  if (!lesson?.teacherScript?.length) return;
  if (state.speaking) {
    stopTeacherSpeech();
    syncScene();
    renderUI();
    return;
  }
  state.speaking = true;
  let idx = 0;
  const speakNext = () => {
    if (!state.speaking || idx >= lesson.teacherScript.length) {
      stopTeacherSpeech();
      syncScene();
      renderUI();
      return;
    }
    const line = lesson.teacherScript[idx++];
    state.teacherSubtitle = `🎙️ AI 老师：${line.text}`;
    state.hoveredPartIds = line.focusPartIds || [];
    syncScene();
    renderUI();

    if ('speechSynthesis' in window) {
      const utt = new SpeechSynthesisUtterance(line.text);
      utt.lang = 'zh-CN';
      utt.rate = 1.04;
      utt.onend = speakNext;
      utt.onerror = speakNext;
      window.speechSynthesis.speak(utt);
    } else {
      setTimeout(speakNext, 3600);
    }
  };
  speakNext();
}

function syncScene() {
  if (!sceneCtrl) return;
  const fromPanel = state.panelGhostPartIds.length > 0;
  if (state.hoveredWireId) {
    sceneCtrl.setHighlightWire(state.hoveredWireId, true);
  } else {
    sceneCtrl.setHighlightWire(null, false);
    const ids = state.inspectedPartId
      ? [state.inspectedPartId]
      : fromPanel
        ? state.panelGhostPartIds
        : state.hoveredPartIds;
    sceneCtrl.setHighlightParts(ids, fromPanel);
  }
  sceneCtrl.setExploded(state.exploded);
  sceneCtrl.setSpeed(state.animSpeed);
  sceneCtrl.updateSimState(state.sim);
}

function setStep(nextStep) {
  stopTeacherSpeech();
  const clamped = Math.max(1, Math.min(10, nextStep));
  state.step = clamped;
  state.inspectedPartId = null;
  state.hoveredPartIds = [];
  state.panelGhostPartIds = [];
  state.hoveredWireId = null;
  state.flowExpanded = false;
  if (clamped === 1 || clamped >= 9) state.exploded = false;

  if (clamped === 10 && state.serialLogs.length === 0) {
    addSerialLog('Smart Humidifier Lab — ONLINE');
    addSerialLog(
      state.board === 'esp32'
        ? 'ESP32-WROOM-32 @ 240 MHz · AP "MakerClass-Humidifier"'
        : 'Arduino UNO · ATmega328P @ 16 MHz · Serial @ 115200'
    );
    addSerialLog('DHT22 ready · SSD1306(0x3C) ready · MOSFET OFF->AUTO');
  }

  const lesson = HUMIDIFIER_LESSONS[clamped - 1];
  if (lesson && window.location.hash !== lesson.hash) {
    history.replaceState(null, '', lesson.hash);
  }
  sceneCtrl?.setStep(clamped);
  syncScene();
  renderUI();
}

/** 第 10 步实时闭环恒湿物理仿真引擎（含 1:1 固件逻辑、防干烧报警与“传感器装错位置”振荡复现！） */
function startHumidifierPhysicsLoop() {
  let prev = performance.now();
  let lastFlowId = '';

  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.08, (now - prev) / 1000);
    prev = now;
    if (state.step !== 10 || !sceneCtrl) return;

    const s = state.sim;
    // 1. 最高优先级：水位防干烧判断 (< 15%)
    if (s.waterPct < 15) {
      s.lowWaterAlarm = true;
      s.mistActive = false;
      s.activeFlowNodeId = 'dry_alarm';
      if (now - lastAlarmBeepMs > 780) {
        lastAlarmBeepMs = now;
        playBuzzerBeep(2350, 0.09);
      }
    } else {
      s.lowWaterAlarm = false;
      // 2. 按工作模式执行与第 9 步代码 1:1 一致的决策状态机
      if (s.mode === 0) {
        s.mistActive = false;
        s.activeFlowNodeId = 'check_mode';
      } else if (s.mode === 1) {
        s.mistActive = true;
        s.activeFlowNodeId = 'mode_cont';
      } else if (s.mode === 2) {
        s.mistActive = (now % 5000) < 3000;
        s.activeFlowNodeId = 'mode_inter';
      } else {
        // 模式 3: 智能恒湿（施密特迟滞 ±3%）
        const lowTh = s.targetRH - 3;
        const highTh = s.targetRH + 3;
        if (s.currentRH < lowTh) {
          s.mistActive = true;
          s.activeFlowNodeId = 'auto_on';
        } else if (s.currentRH > highTh) {
          s.mistActive = false;
          s.activeFlowNodeId = 'auto_standby';
        } else {
          s.activeFlowNodeId = s.mistActive ? 'auto_on' : 'auto_standby';
        }
      }
    }

    // 3. 物理湿度与水量演化
    if (s.mistActive && !s.lowWaterAlarm) {
      // 经典故障实验：传感器装在喷雾口正上方时，冷雾直吹让传感器读数以 9× 极速飙升！
      const rhRate = s.sensorMisplaced ? 9.5 : 1.15;
      s.currentRH = Math.min(94.0, s.currentRH + rhRate * dt);
      s.waterPct = Math.max(0, s.waterPct - 0.55 * dt);
    } else {
      // 停雾后，若在喷雾口上方残雾极快散去回落，导致 2 秒后又立刻重新开机振荡（经典“打嗝”故障！）
      const dryRate = s.sensorMisplaced ? 6.8 : 0.48;
      s.currentRH = Math.max(26.0, s.currentRH - dryRate * dt);
    }

    sceneCtrl.updateSimState(s);

    if (now - lastTeleLogMs > 1250) {
      lastTeleLogMs = now;
      const modeName = ['待机', '强雾', '间歇', `恒湿(${s.targetRH}%)`][s.mode];
      if (s.lowWaterAlarm) {
        addSerialLog(`[ALARM] 水箱缺水(${Math.round(s.waterPct)}%)! MOSFET=OFF 防干烧断电`);
      } else {
        addSerialLog(
          `RH=${s.currentRH.toFixed(1)}% | 水位=${Math.round(s.waterPct)}% | ${modeName} | 雾化=${
            s.mistActive ? 'ON' : 'IDLE'
          }${s.sensorMisplaced ? ' [⚠雾口直吹!]' : ''}`
        );
      }
    }

    if (s.activeFlowNodeId !== lastFlowId) {
      lastFlowId = s.activeFlowNodeId;
      const miniSvgWrap = document.getElementById('flow-mini-svg-wrap');
      if (miniSvgWrap) {
        miniSvgWrap.innerHTML = buildHorizontalFlowchartSvg({
          activeId: s.activeFlowNodeId,
          showText: false,
          isLive: true,
        });
      }
    }

    updateLabTelemetryDom();
  };
  requestAnimationFrame(tick);
}

function updateLabTelemetryDom() {
  const s = state.sim;
  const rhEl = document.getElementById('tele-rh');
  const watEl = document.getElementById('tele-water');
  const watCard = document.getElementById('tele-water-card');
  const modeEl = document.getElementById('tele-mode');
  const mistEl = document.getElementById('tele-mist');

  if (rhEl) rhEl.textContent = `${s.currentRH.toFixed(1)} %`;
  if (watEl) watEl.textContent = `${Math.round(s.waterPct)}% (${Math.round(s.waterPct * 3.5)}mL)`;
  if (watCard) watCard.className = `tele-card ${s.lowWaterAlarm ? 'danger' : ''}`;
  const modeLabels = ['待机休眠', '持续强雾', '间歇轻雾', `恒湿 ${s.targetRH}%`];
  if (modeEl) modeEl.textContent = modeLabels[s.mode] || '智能恒湿';
  if (mistEl) {
    mistEl.textContent = s.lowWaterAlarm ? '⚠ 缺水断电' : s.mistActive ? '💨 雾化喷雾中' : '✓ 达标静默';
  }

  const wSlider = document.querySelector('[data-action="water-slider"]');
  if (wSlider && document.activeElement !== wSlider) {
    wSlider.value = String(Math.round(s.waterPct));
  }
  const wLabel = document.getElementById('water-slider-val');
  if (wLabel) wLabel.textContent = `${Math.round(s.waterPct)} %`;

  const statusEl = document.getElementById('flow-mini-status');
  const subEl = document.getElementById('flow-mini-sub');
  if (statusEl && subEl) {
    const node = HUMIDIFIER_FLOWCHART_NODES.find((n) => n.id === s.activeFlowNodeId);
    statusEl.textContent = node ? node.label.replace('\n', ' ') : '闭环运行中';
    subEl.textContent = node ? node.explanation.slice(0, 32) + '…' : '';
  }
}

function renderFloatingLabelsDom(labels) {
  state.floatingLabels = labels;
  const layer = document.getElementById('floating-labels-layer');
  if (!layer) return;
  if (state.step === 9 || state.step === 10) {
    if (layer.childElementCount > 0) layer.innerHTML = '';
    return;
  }

  const wanted = new Set(labels.map((lb) => lb.id));
  Array.from(layer.children).forEach((el) => {
    if (!wanted.has(el.getAttribute('data-part-id'))) el.remove();
  });

  for (const lb of labels) {
    let btn = layer.querySelector(`[data-part-id="${lb.id}"]`);
    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'part-float-tag';
      btn.setAttribute('data-part-id', lb.id);
      btn.textContent = lb.text;
      layer.appendChild(btn);
    }
    btn.classList.toggle('hi', state.hoveredPartIds.includes(lb.id));
    btn.classList.toggle('kit-now', Boolean(lb.isNeeded));
    btn.style.left = `${lb.x.toFixed(1)}px`;
    btn.style.top = `${lb.y.toFixed(1)}px`;
  }
}

function renderFlowchartWidget() {
  if (state.step !== 9 && state.step !== 10) return '';
  const isLive = state.step === 10;
  const activeId = isLive ? state.sim.activeFlowNodeId : state.selectedFlowNodeId;
  const activeSpec = HUMIDIFIER_FLOWCHART_NODES.find((n) => n.id === activeId) || HUMIDIFIER_FLOWCHART_NODES[1];

  const avail = HUMIDIFIER_SKETCHES.filter((sk) => sk.board === state.board);
  const mainSketch = avail[avail.length - 1];
  const [hiStart, hiEnd] = state.board === 'esp32' ? activeSpec.esp32Lines : activeSpec.unoLines;

  if (state.flowExpanded) {
    const allLines = mainSketch.code.split('\n');
    const ctxFrom = Math.max(1, hiStart - 3);
    const ctxTo = Math.min(allLines.length, hiEnd + 6);
    let excerptHtml = '';
    for (let ln = ctxFrom; ln <= ctxTo; ln++) {
      const marked = ln >= hiStart && ln <= hiEnd;
      excerptHtml += `<div class="fl-row ${marked ? 'is-marked' : ''}"><span class="fl-num">${ln}</span><span class="lc">${highlightCppLine(
        allLines[ln - 1]
      )}</span></div>`;
    }

    return `
      <div class="flow-modal-overlay">
        <div class="flow-modal-card">
          <div class="flow-head">
            <div class="flow-head-left">
              <span class="flow-head-title">家电闭环状态机如何决策</span>
              <span class="flow-head-file">防干烧优先 · 施密特迟滞恒湿 · ${mainSketch.filename}</span>
            </div>
            <div class="flow-head-right">
              <span>点击任意方块/菱形查看对应源码</span>
              <button class="sq-btn" style="width:30px;height:30px" data-action="toggle-flow-expand" title="关闭">✕</button>
            </div>
          </div>

          <div class="flow-chart-stage">
            ${buildHorizontalFlowchartSvg({ activeId, showText: true, isLive })}
          </div>

          <div class="flow-detail-grid">
            <div class="flow-about-box">
              <span class="flow-cat-pill ${activeSpec.type}">${
      activeSpec.type === 'start' ? '传感器采集' : activeSpec.type === 'ask' ? '逻辑判断' : '执行器控制'
    }</span>
              <h3 style="font-size:17.5px;font-weight:900;color:#0e1932;margin-bottom:7px">${activeSpec.label.replace(
                '\n',
                ' '
              )}</h3>
              <p style="font-size:13.5px;color:#2b3346;line-height:1.6">${activeSpec.explanation}</p>
            </div>

            <div class="flow-code-excerpt">
              <div class="flow-code-head">${mainSketch.filename} · 第 ${hiStart}–${hiEnd} 行</div>
              <div class="flow-code-body">${excerptHtml}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="flow-mini-card">
      <div class="flow-mini-svg-wrap" id="flow-mini-svg-wrap" data-action="toggle-flow-expand" title="点击展开完整 11 节点闭环状态机流程图">
        ${buildHorizontalFlowchartSvg({ activeId, showText: false, isLive })}
      </div>
      ${
        state.step === 10
          ? `
        <div class="flow-mini-meta">
          <div class="flow-mini-status" id="flow-mini-status">${activeSpec.label.replace('\n', ' ')}</div>
          <div class="flow-mini-sub" id="flow-mini-sub">${activeSpec.explanation.slice(0, 32)}…</div>
        </div>
      `
          : ''
      }
      <div class="flow-mini-bar">
        <span style="font-size:11.5px;font-weight:700;color:#667085">恒湿闭环状态机</span>
        <button class="sq-btn" style="width:28px;height:28px;font-size:12px" data-action="toggle-flow-expand" title="展开流程图">⤢</button>
      </div>
    </div>
  `;
}

function renderRightPanelContent() {
  const lesson = HUMIDIFIER_LESSONS[state.step - 1];

  if (state.inspectedPartId) {
    const part = HUMIDIFIER_PARTS.find((p) => p.id === state.inspectedPartId);
    if (part) {
      return `
        <div>
          <button class="mini-btn" data-action="close-inspector" style="margin-bottom:12px">← 返回第 ${
            state.step
          } 步 · ${lesson.shortTitle} (Esc)</button>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
            <span class="qty-badge">${part.category}</span>
            <span style="font-size:12px;color:var(--ink-muted);font-family:monospace">${part.enTag}</span>
          </div>
          <h2 style="font-size:18px;font-weight:900;margin-bottom:8px">${part.name}</h2>
          <p class="intro-p" style="margin-bottom:10px">${part.summary}</p>
          <div class="caution-row" style="margin-top:0;margin-bottom:12px;padding-top:0;border-top:none">
            <span class="caution-tag" style="background:#b45309">比喻</span>
            <span>${part.classroomAnalogy}</span>
          </div>
          <div class="section-label">核心参数</div>
          <table class="tools-table">
            <tbody>
              ${part.params.map((pr) => `<tr><td>${pr.label}</td><td>${pr.value}</td></tr>`).join('')}
            </tbody>
          </table>
          ${
            part.reusableInCourses?.length
              ? `
            <div class="section-label">模块化复用课程</div>
            <div style="margin-bottom:16px">
              ${part.reusableInCourses.map((c) => `<span class="tag-chip">${c}</span>`).join('')}
            </div>
          `
              : ''
          }
          <button class="nav-btn primary" style="width:100%" data-action="goto-step" data-step="${
            part.installStep
          }">
            在 第 ${part.installStep} 步 · ${part.installStepTitle} 中安装 →
          </button>
        </div>
      `;
    }
  }

  const titleText = state.board === 'esp32' && lesson.esp32Title ? lesson.esp32Title : lesson.title;
  const introText = state.board === 'esp32' && lesson.esp32Intro ? lesson.esp32Intro : lesson.intro;
  const cautionText =
    state.board === 'esp32' && lesson.esp32CautionNote ? lesson.esp32CautionNote : lesson.cautionNote;

  let bodyHtml = '';

  if (state.step === 1) {
    const doneCount = HUMIDIFIER_BOM.filter((b) => state.checkedItems.has(b.id)).length;
    bodyHtml += `
      <div class="section-label">
        <span>物料清单 · 点击勾选 & 悬停定位</span>
        <span>${doneCount} / ${HUMIDIFIER_BOM.length}</span>
      </div>
      ${HUMIDIFIER_BOM.map((b) => {
        const txt = state.board === 'esp32' && b.esp32Text ? b.esp32Text : b.unoText;
        const checked = state.checkedItems.has(b.id);
        return `
          <div class="checklist-item ${checked ? 'checked' : ''}" data-action="toggle-check" data-id="${
          b.id
        }" data-focus="${b.focusPartIds.join(',')}">
            <input type="checkbox" ${checked ? 'checked' : ''} style="margin-top:3px" />
            <span class="qty-badge">${b.qty}</span>
            <span style="font-size:12.5px;line-height:1.45">${txt}</span>
          </div>
        `;
      }).join('')}
      <div class="section-label">工具准备</div>
      <table class="tools-table">
        <tbody>
          ${HUMIDIFIER_TOOLS.map((t) => `<tr><td>${t.name}</td><td>${t.purpose}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  if (lesson.neededItems) {
    const list =
      state.board === 'esp32' && lesson.neededItems.esp32
        ? lesson.neededItems.esp32
        : lesson.neededItems.uno;
    const isIntro = state.timelinePhase === 'intro' && state.step >= 2 && state.step <= 7;
    bodyHtml += `
      <div class="section-label">
        <span>本步你需要</span>
        ${
          state.step >= 2 && state.step <= 7
            ? `<button class="mini-btn" data-action="replay-intro" title="在大切割垫上用黄圈标出本步所需散件">垫上黄圈定位 ↺</button>`
            : ''
        }
      </div>
      ${list
        .map(
          (it) =>
            `<div class="needed-row ${isIntro ? 'is-intro' : ''}" data-focus="${(it.focusPartIds || []).join(
              ','
            )}" data-ghost="1"><span class="qty-badge">${it.qty}</span><span>${it.text}</span></div>`
        )
        .join('')}
    `;
  }

  const visibleActions = (lesson.actions || []).filter((a) => !a.boardOnly || a.boardOnly === state.board);
  if (visibleActions.length) {
    const doneAct = visibleActions.filter((a) => state.checkedItems.has(a.id)).length;
    bodyHtml += `
      <div class="section-label">
        <span>操作步骤 · 悬停透视 / 点 ▸ 单步重播</span>
        <span>${doneAct} / ${visibleActions.length}</span>
      </div>
      ${visibleActions
        .map((act, idx) => {
          const txt = state.board === 'esp32' && act.esp32Text ? act.esp32Text : act.text;
          const checked = state.checkedItems.has(act.id);
          const isNow = state.timelinePhase === 'act' && state.activeActIndex === idx;
          return `
            <div class="op-step-row ${checked ? 'checked' : ''} ${
            isNow ? 'is-now' : ''
          }" data-step-act-idx="${idx}" data-action="toggle-check" data-id="${
            act.id
          }" data-focus="${(act.focusPartIds || []).join(',')}" data-ghost="1">
              <span class="op-circle">${idx + 1}</span>
              <span style="font-size:12.5px;line-height:1.55;flex:1">${txt}</span>
              ${
                state.step <= 8
                  ? `<span class="op-arrow" data-action="play-act" data-act-idx="${idx}" title="单独演示此步骤">▸</span>`
                  : ''
              }
            </div>
          `;
        })
        .join('')}
    `;
  }

  if (state.step === 8) {
    bodyHtml += `
      <div class="section-label">
        <span>引脚图 · ${state.board === 'esp32' ? 'ESP32' : 'Arduino UNO'}</span>
        <span>悬停 14% 透视 · 点 ▸ 单步插线</span>
      </div>
      ${HUMIDIFIER_WIRING.map((row, idx) => {
        const pin = state.board === 'esp32' ? row.esp32Pin : row.unoPin;
        const active =
          state.hoveredWireId === row.id ||
          state.canvasHoveredWireId === row.id ||
          (state.timelinePhase === 'act' && state.activeActIndex === idx);
        return `
          <div class="pin-row ${active ? 'active' : ''}" data-pin-act-idx="${idx}" data-action="inspect-wire" data-inspect-part="${
          row.wirePartId
        }" data-wire-id="${row.id}" data-focus="${row.focusPartIds.join(',')}">
            <div class="pin-row-top">
              <span><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${
                row.wireHex
              };margin-right:6px"></span>${row.moduleName}</span>
              <span class="pin-row-actions">
                <span class="pin-chip">${pin}</span>
                <button class="pin-play-btn" type="button" data-action="play-act" data-act-idx="${idx}" title="在工作台上单独演示此路插线">▸</button>
              </span>
            </div>
            <div style="font-size:11.5px;color:var(--ink-sub);margin-top:4px;line-height:1.45">
              ${row.wireColorLabel} — ${row.whyNote}
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  if (state.step === 9) {
    const avail = HUMIDIFIER_SKETCHES.filter((sk) => sk.board === state.board);
    const cur = avail[Math.min(state.selectedSketchIdx, avail.length - 1)];
    const activeNode = HUMIDIFIER_FLOWCHART_NODES.find((n) => n.id === state.selectedFlowNodeId);
    const [hiStart, hiEnd] =
      activeNode && cur.id !== 'uno-test'
        ? state.board === 'esp32'
          ? activeNode.esp32Lines
          : activeNode.unoLines
        : [-1, -1];

    const lines = cur.code.split('\n');
    bodyHtml += `
      <div class="code-viewer">
        ${
          avail.length > 1
            ? `
          <div class="code-dark-tabs">
            ${avail
              .map(
                (sk, idx) =>
                  `<button class="code-dark-tab ${sk.id === cur.id ? 'active' : ''}" data-action="select-sketch" data-idx="${idx}">${sk.tabTitle}</button>`
              )
              .join('')}
          </div>
        `
            : ''
        }
        <div class="code-toolbar">
          <span>${cur.filename}</span>
          <div style="display:flex;gap:6px">
            <button class="code-act-btn" data-action="copy-code">复制</button>
            <button class="code-act-btn" data-action="download-code">下载</button>
          </div>
        </div>
        <div class="code-lines">
          ${lines
            .map((ln, i) => {
              const num = i + 1;
              const isHi = num >= hiStart && num <= hiEnd;
              return `<div class="code-line ${isHi ? 'hi' : ''}" id="cline-${num}"><span class="ln">${num}</span><span class="lc">${highlightCppLine(
                ln
              )}</span></div>`;
            })
            .join('')}
        </div>
      </div>

      <div class="section-label" style="margin-top:18px">如果出了问题 · 常见排错</div>
      <div class="fixes-list">
        ${HUMIDIFIER_TROUBLESHOOTING.filter((t) => !t.boardOnly || t.boardOnly === state.board)
          .map(
            (t) => `
            <div class="fix-row">
              <div class="fix-dt">${t.symptom}</div>
              <div class="fix-dd">${t.causeAndFix}</div>
            </div>
          `
          )
          .join('')}
      </div>
    `;
  }

  if (state.step === 10) {
    const s = state.sim;
    bodyHtml += `
      <div class="section-label">工作模式按键（支持键盘 0–3 切换）</div>
      <div class="hum-mode-grid">
        <button class="hum-mode-btn ${s.mode === 3 ? 'active' : ''}" data-action="set-hum-mode" data-mode="3">
          <strong>🤖 智能恒湿 [3]</strong>
          <span>低于目标-3%开 · 高于+3%停</span>
        </button>
        <button class="hum-mode-btn ${s.mode === 1 ? 'active' : ''}" data-action="set-hum-mode" data-mode="1">
          <strong>💨 持续强雾 [1]</strong>
          <span>100% 功率连续加湿</span>
        </button>
        <button class="hum-mode-btn ${s.mode === 2 ? 'active' : ''}" data-action="set-hum-mode" data-mode="2">
          <strong>🌙 间歇轻雾 [2]</strong>
          <span>喷 3 秒 · 停 2 秒静音睡眠</span>
        </button>
        <button class="hum-mode-btn ${s.mode === 0 ? 'active' : ''}" data-action="set-hum-mode" data-mode="0">
          <strong>⏸ 待机休眠 [0]</strong>
          <span>关闭雾化，仅监测温湿度</span>
        </button>
      </div>

      <div class="slider-row" style="margin-top:10px">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
          <span>🎯 恒湿目标设定（迟滞带 ${s.targetRH - 3}%–${s.targetRH + 3}%）</span>
          <span>${s.targetRH} % RH</span>
        </div>
        <input type="range" min="35" max="75" value="${s.targetRH}" data-action="target-rh-slider" />
      </div>

      <div class="slider-row">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
          <span>💧 水箱水量调节（&lt;15% 触发红灯蜂鸣防干烧）</span>
          <span id="water-slider-val">${Math.round(s.waterPct)} %</span>
        </div>
        <input type="range" min="0" max="100" value="${Math.round(s.waterPct)}" data-action="water-slider" />
      </div>

      <div class="section-label">
        <span>串口监视器 (SERIAL @ 115200)</span>
        <button class="mini-btn" data-action="clear-serial">清空</button>
      </div>
      <div class="serial-box" id="serial-log-box">${state.serialLogs.join('\n')}</div>
    `;
  }

  if (lesson.quiz && state.step === 1) {
    const picked = state.quizAnswers[state.step];
    bodyHtml += `
      <div class="hum-quiz-box">
        <div style="font-size:12.5px;font-weight:800;margin-bottom:8px;color:var(--ink)">${lesson.quiz.question}</div>
        ${lesson.quiz.options
          .map((opt, idx) => {
            const cls =
              picked === undefined
                ? ''
                : idx === lesson.quiz.correctIndex
                  ? 'correct'
                  : picked === idx
                    ? 'wrong'
                    : '';
            return `<button class="hum-quiz-opt ${cls}" data-action="answer-quiz" data-idx="${idx}">${String.fromCharCode(
              65 + idx
            )}. ${opt}</button>`;
          })
          .join('')}
        ${
          picked !== undefined
            ? `<div style="font-size:12px;margin-top:8px;color:#065f46;line-height:1.5">💡 ${lesson.quiz.explanation}</div>`
            : ''
        }
      </div>
    `;
  }

  if (cautionText && state.step !== 10) {
    bodyHtml += `
      <div class="caution-row" style="border-top:1.5px dashed #d9d2bf">
        <span class="caution-tag">注意</span>
        <span>${cautionText}</span>
      </div>
    `;
  }

  return `
    <div>
      <div class="step-header">
        <div class="step-header-left">
          <div class="step-num-circle">${String(state.step).padStart(2, '0')}</div>
          <div>
            <div class="step-phase">${lesson.phaseLabel}</div>
            <div class="step-title">${titleText}</div>
          </div>
        </div>
        <button class="teacher-pill ${state.speaking ? 'speaking' : ''}" data-action="toggle-teacher">
          ${state.speaking ? '⏹ 停止' : '🔊 讲解'}
        </button>
      </div>
      <p class="intro-p">${introText}</p>
      ${bodyHtml}
    </div>
  `;
}

function renderCatalogModal() {
  if (!state.showCatalogModal) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="width:min(680px,94vw);max-height:86vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div>
            <h3 style="font-size:17px;font-weight:900">智造课堂 · 模块化 3D 开源硬件课程矩阵</h3>
            <div style="font-size:12px;color:var(--ink-muted)">零买硬件入门 · 一套 SOP v5.0 积木复用裂变全系列智能硬件课</div>
          </div>
          <button class="sq-btn" data-action="close-modals">✕</button>
        </div>
        ${COURSE_CATALOG.map((c) => {
          const isHum = c.id === 'smart-humidifier';
          const linkBtn = isHum
            ? `<span class="qty-badge" style="background:#0f766e">当前实训中</span>`
            : c.href
              ? `<a href="${c.href}" class="nav-btn primary" style="text-decoration:none;padding:5px 12px;font-size:12px">进入本课 →</a>`
              : `<span class="tag-chip">${c.reuseRate}</span>`;
          return `
            <div class="checklist-item" style="flex-direction:column;gap:6px;cursor:default">
              <div style="display:flex;justify-content:space-between;align-items:center;width:100%">
                <div>
                  <span style="font-size:11px;font-weight:800;color:#b45309">${c.numberLabel}</span>
                  <div style="font-size:15px;font-weight:900;color:var(--ink)">${c.title}</div>
                </div>
                ${linkBtn}
              </div>
              <div style="font-size:12.5px;color:var(--ink-sub)">${c.subtitle}</div>
              <div style="display:flex;flex-wrap:wrap;gap:4px">
                ${c.reusedModules.slice(0, 6).map((m) => `<span class="tag-chip">${m}</span>`).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderSettingsModal() {
  if (!state.showSettingsModal) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="width:min(420px,92vw)">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <h3 style="font-size:16px;font-weight:900">实训设置</h3>
          <button class="sq-btn" data-action="close-modals">✕</button>
        </div>
        <label class="checklist-item" data-action="toggle-sound">
          <input type="checkbox" ${state.soundEnabled ? 'checked' : ''} />
          <span>开启防干烧蜂鸣器声音反馈 (WebAudio)</span>
        </label>
        <div style="font-size:12px;color:var(--ink-muted);margin-top:10px;line-height:1.6">
          本课严格按 <strong>SOP v5.0</strong> 构建：NeutralToneMapping 柔影光组、1:1 毫米级同轴 CAD、平行输运形变排线、右侧悬停 14% X-Ray 透视与实时冷雾物理引擎。
        </div>
      </div>
    </div>
  `;
}

function renderUI() {
  const lesson = HUMIDIFIER_LESSONS[state.step - 1];
  const nextLesson = HUMIDIFIER_LESSONS[state.step];

  const headerEl = document.getElementById('top-header');
  if (headerEl) {
    headerEl.innerHTML = `
      <div class="brand-area">
        <div class="brand-logo" data-action="goto-step" data-step="1">
          <span class="brand-badge">💧</span>
          <span>智造课堂 · 家用智能恒湿加湿器</span>
        </div>
        <div class="course-nav-pills">
          <span class="course-pill active">💧 第 01 课 · 加湿器</span>
          <a class="course-pill" href="./windmill.html">🌬 第 02 课 · 风力风车</a>
          <a class="course-pill" href="./index.html">🚗 基准课 · 避障车</a>
          <button class="course-pill" data-action="open-catalog">📚 课表</button>
        </div>
      </div>
      <div class="header-controls">
        <div class="seg-group" role="radiogroup" aria-label="主板">
          <span class="seg-label">主板</span>
          <button class="seg-btn ${state.board === 'uno' ? 'active' : ''}" data-action="set-board" data-board="uno">Arduino UNO</button>
          <button class="seg-btn ${state.board === 'esp32' ? 'active' : ''}" data-action="set-board" data-board="esp32">ESP32</button>
        </div>
        <button class="sq-btn" data-action="open-settings" title="设置">⚙</button>
      </div>
    `;
  }

  const overlayEl = document.getElementById('stage-overlays');
  if (overlayEl) {
    const s = state.sim;
    overlayEl.innerHTML = `
      <div class="stage-corner-title">
        <div class="corner-icon">${state.step === 10 ? '💨' : '🔧'}</div>
        <div>
          <div class="corner-h1">${
            state.step === 10
              ? '通电实测实验室 <span style="font-size:11.5px;background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;margin-left:6px">● 实时物理仿真</span>'
              : '3D 创客工作台'
          }</div>
          <div class="corner-sub">${
            state.step === 10
              ? '按 0–3 切模式 · 拖水位测试防干烧 · 开启左下角经典故障实验'
              : `第 ${state.step} 步 · ${
                  state.board === 'esp32' && lesson.esp32Title ? lesson.esp32Title : lesson.title
                }`
          }</div>
        </div>
      </div>

      ${state.teacherSubtitle ? `<div class="voice-subtitle-toast">${state.teacherSubtitle}</div>` : ''}

      ${
        state.step === 10
          ? `
        <div class="telemetry-bar">
          <div class="tele-card">
            <div class="tele-label">当前房间湿度</div>
            <div class="tele-val" id="tele-rh">${s.currentRH.toFixed(1)} %</div>
          </div>
          <div class="tele-card ${s.lowWaterAlarm ? 'danger' : ''}" id="tele-water-card">
            <div class="tele-label">水箱剩余水量</div>
            <div class="tele-val" id="tele-water">${Math.round(s.waterPct)}% (${Math.round(s.waterPct * 3.5)}mL)</div>
          </div>
          <div class="tele-card">
            <div class="tele-label">工作模式</div>
            <div class="tele-val" id="tele-mode">${
              ['待机休眠', '持续强雾', '间歇轻雾', `恒湿 ${s.targetRH}%`][s.mode]
            }</div>
          </div>
          <div class="tele-card">
            <div class="tele-label">雾化器状态</div>
            <div class="tele-val" id="tele-mist">${
              s.lowWaterAlarm ? '⚠ 缺水断电' : s.mistActive ? '💨 雾化喷雾中' : '✓ 达标静默'
            }</div>
          </div>
        </div>

        <div class="hum-env-card">
          <div class="hum-env-head">
            <span>🧪 房间环境与故障实验台</span>
            <span style="color:#0f766e;font-weight:800">● 闭环运行</span>
          </div>
          <div class="hum-env-btns">
            <button class="mini-btn" data-action="env-refill">💧 注满水箱</button>
            <button class="mini-btn danger" data-action="env-drain">⚠ 抽干测防干烧</button>
            <button class="mini-btn" data-action="env-dry-air">🌬 吹干空气 (36%)</button>
          </div>
          <label class="hum-fault-toggle ${s.sensorMisplaced ? 'active' : ''}" data-action="toggle-fault">
            <input type="checkbox" ${s.sensorMisplaced ? 'checked' : ''} />
            <span><strong>经典故障实验：</strong>将 DHT22 移至喷雾口正上方（观摩 3 根柔性导线实时跟随 + 湿雾直吹导致反复启停打嗝！）</span>
          </label>
        </div>
      `
          : ''
      }

      <div class="canvas-toolbar">
        ${
          state.step >= 2 && state.step <= 8
            ? `
            <button class="sq-btn amber" id="btn-toggle-anim" data-action="toggle-anim" title="播放/暂停/重播">${
              state.animPlaying && !state.isAnimDone ? '⏸' : '▶'
            }</button>
            <button class="sq-btn" data-action="cycle-speed" title="倍速">${state.animSpeed}×</button>
          `
            : ''
        }
        <div class="zoom-stack">
          <button data-action="zoom-in" title="放大">+</button>
          <button data-action="zoom-out" title="缩小">−</button>
        </div>
        ${
          state.step >= 2 && state.step <= 10
            ? `<button class="sq-btn ${
                state.exploded ? 'active' : ''
              }" data-action="toggle-explode" title="爆炸拆解视图 (E)">❖</button>`
            : ''
        }
      </div>

      ${renderFlowchartWidget()}
    `;
  }

  const panelScroll = document.getElementById('panel-scroll');
  if (panelScroll) panelScroll.innerHTML = renderRightPanelContent();

  const panelFooter = document.getElementById('panel-footer');
  if (panelFooter) {
    panelFooter.innerHTML = `
      <button class="nav-btn" data-action="prev-step" ${state.step === 1 ? 'disabled style="opacity:0.4"' : ''}>← 返回</button>
      <span style="font-size:11.5px;color:var(--ink-muted)">← → 步骤</span>
      ${
        nextLesson
          ? `<button class="nav-btn primary" data-action="next-step">下一步：${nextLesson.shortTitle} →</button>`
          : `<button class="nav-btn primary" data-action="goto-step" data-step="1">重新开始第 1 步 ↺</button>`
      }
    `;
  }

  const stripEl = document.getElementById('bottom-strip');
  if (stripEl) {
    stripEl.innerHTML = HUMIDIFIER_LESSONS.map((ls) => {
      const thumbSrc = state.stepThumbs[ls.stepNumber] || '';
      return `
        <button class="step-card ${ls.stepNumber === state.step ? 'active' : ''}" data-action="goto-step" data-step="${
        ls.stepNumber
      }">
          ${thumbSrc ? `<img class="step-thumb" src="${thumbSrc}" alt="${ls.shortTitle}" />` : ''}
          <div class="step-meta">
            <span class="step-card-num">${String(ls.stepNumber).padStart(2, '0')}</span>
            <div class="step-card-title">${ls.shortTitle}</div>
          </div>
        </button>
      `;
    }).join('');
  }

  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) {
    modalRoot.innerHTML = renderCatalogModal() + renderSettingsModal();
  }

  renderFloatingLabelsDom(state.floatingLabels);
}

function mountApp() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="classroom-shell">
      <header class="top-header" id="top-header"></header>
      <main class="main-workspace">
        <section class="stage-card">
          <div class="three-mount" id="three-mount"></div>
          <div class="floating-labels-layer" id="floating-labels-layer"></div>
          <div class="part-hover-tooltip" id="part-hover-tooltip" style="display:none"></div>
          <div id="stage-overlays"></div>
        </section>
        <aside class="lesson-panel">
          <div class="panel-scroll" id="panel-scroll"></div>
          <footer class="panel-footer" id="panel-footer"></footer>
        </aside>
      </main>
      <nav class="bottom-strip" id="bottom-strip" aria-label="教程步骤"></nav>
    </div>
    <div id="modal-root"></div>
  `;

  state.step = getStepByHash();

  const updateHoverTooltipDom = (partId, lx = 0, ly = 0) => {
    const tipEl = document.getElementById('part-hover-tooltip');
    if (!tipEl) return;
    if (!partId || state.step === 9) {
      tipEl.style.display = 'none';
      return;
    }
    const spec = HUMIDIFIER_PARTS.find((p) => p.id === partId);
    if (!spec) {
      tipEl.style.display = 'none';
      return;
    }
    if (tipEl.getAttribute('data-pid') !== partId) {
      tipEl.setAttribute('data-pid', partId);
      tipEl.innerHTML = `<div class="hover-tip-title">${spec.name}</div><div class="hover-tip-sub">点击查看课堂器材卡</div>`;
    }
    tipEl.style.display = 'block';
    tipEl.style.left = `${Math.round(lx + 14)}px`;
    tipEl.style.top = `${Math.round(ly - 16)}px`;
  };

  const mountEl = document.getElementById('three-mount');
  sceneCtrl = new HumidifierSceneController(mountEl, {
    onPartClick: (partId) => {
      state.inspectedPartId = partId;
      state.hoveredWireId = null;
      state.panelGhostPartIds = [];
      syncScene();
      renderUI();
    },
    onPartHover: (partId, lx = 0, ly = 0, wireRowId = null) => {
      updateHoverTooltipDom(partId, lx, ly);
      if (state.canvasHoveredWireId !== wireRowId) {
        state.canvasHoveredWireId = wireRowId;
        document.querySelectorAll('[data-pin-act-idx]').forEach((el) => {
          const idx = Number(el.getAttribute('data-pin-act-idx'));
          const wid = el.getAttribute('data-wire-id');
          el.classList.toggle(
            'active',
            state.hoveredWireId === wid ||
              state.canvasHoveredWireId === wid ||
              (state.timelinePhase === 'act' && idx === state.activeActIndex)
          );
        });
      }
      if (state.speaking) return;
      const next = partId ? [partId] : [];
      if (JSON.stringify(next) !== JSON.stringify(state.hoveredPartIds)) {
        state.hoveredPartIds = next;
        syncScene();
        renderFloatingLabelsDom(state.floatingLabels);
      }
    },
    onLabelsUpdate: (labels) => renderFloatingLabelsDom(labels),
    onTimelineChange: ({ phase, activeActIndex, isDone, playing }) => {
      state.timelinePhase = phase;
      state.activeActIndex = activeActIndex;
      state.isAnimDone = isDone;
      state.animPlaying = playing;

      const animBtn = document.getElementById('btn-toggle-anim');
      if (animBtn) animBtn.textContent = playing && !isDone ? '⏸' : '▶';

      const isIntro = phase === 'intro' && state.step >= 2 && state.step <= 7;
      document.querySelectorAll('.needed-row').forEach((el) => el.classList.toggle('is-intro', isIntro));
      document.querySelectorAll('[data-step-act-idx]').forEach((el) => {
        const idx = Number(el.getAttribute('data-step-act-idx'));
        el.classList.toggle('is-now', phase === 'act' && idx === activeActIndex);
      });
      document.querySelectorAll('[data-pin-act-idx]').forEach((el) => {
        const idx = Number(el.getAttribute('data-pin-act-idx'));
        const wid = el.getAttribute('data-wire-id');
        el.classList.toggle('active', state.hoveredWireId === wid || (phase === 'act' && idx === activeActIndex));
      });
    },
  });

  sceneCtrl.setBoard(state.board);
  sceneCtrl.setStep(state.step);
  state.stepThumbs = sceneCtrl.captureStepThumbnails();
  syncScene();
  renderUI();
  startHumidifierPhysicsLoop();

  // 全局委托交互事件
  document.addEventListener('click', (e) => {
    const floatTag = e.target.closest('.part-float-tag');
    if (floatTag) {
      const pid = floatTag.getAttribute('data-part-id');
      if (pid) {
        state.inspectedPartId = pid;
        syncScene();
        renderUI();
      }
      return;
    }

    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');

    switch (action) {
      case 'goto-step':
        setStep(Number(btn.getAttribute('data-step')));
        break;
      case 'prev-step':
        setStep(state.step - 1);
        break;
      case 'next-step':
        setStep(state.step + 1);
        break;
      case 'set-board': {
        const bd = btn.getAttribute('data-board');
        state.board = bd;
        state.selectedSketchIdx = bd === 'uno' ? 1 : 0;
        sceneCtrl.setBoard(bd);
        state.stepThumbs = sceneCtrl.captureStepThumbnails();
        syncScene();
        renderUI();
        break;
      }
      case 'open-catalog':
        state.showCatalogModal = true;
        renderUI();
        break;
      case 'open-settings':
        state.showSettingsModal = true;
        renderUI();
        break;
      case 'close-modals':
        state.showCatalogModal = false;
        state.showSettingsModal = false;
        renderUI();
        break;
      case 'toggle-sound':
        state.soundEnabled = !state.soundEnabled;
        renderUI();
        break;
      case 'close-inspector':
        state.inspectedPartId = null;
        syncScene();
        renderUI();
        break;
      case 'toggle-teacher':
        startTeacherSpeech();
        break;
      case 'zoom-in':
        sceneCtrl?.zoom(0.84);
        break;
      case 'zoom-out':
        sceneCtrl?.zoom(1.18);
        break;
      case 'toggle-explode':
        state.exploded = !state.exploded;
        syncScene();
        renderUI();
        break;
      case 'toggle-anim':
        sceneCtrl?.setPlaying(!(state.animPlaying && !state.isAnimDone));
        break;
      case 'replay-intro':
        sceneCtrl?.replayIntro();
        break;
      case 'play-act': {
        e.stopPropagation();
        const actIdx = Number(btn.getAttribute('data-act-idx') || 0);
        sceneCtrl?.playSingleAct(actIdx);
        break;
      }
      case 'inspect-wire': {
        const pid = btn.getAttribute('data-inspect-part');
        if (pid) {
          state.inspectedPartId = pid;
          state.hoveredWireId = null;
          state.panelGhostPartIds = [];
          syncScene();
          renderUI();
        }
        break;
      }
      case 'cycle-speed':
        state.animSpeed = state.animSpeed === 1 ? 2 : state.animSpeed === 2 ? 0.5 : 1;
        syncScene();
        renderUI();
        break;
      case 'toggle-check': {
        const id = btn.getAttribute('data-id');
        if (state.checkedItems.has(id)) state.checkedItems.delete(id);
        else state.checkedItems.add(id);
        renderUI();
        break;
      }
      case 'answer-quiz':
        state.quizAnswers[state.step] = Number(btn.getAttribute('data-idx'));
        renderUI();
        break;
      case 'select-sketch':
        state.selectedSketchIdx = Number(btn.getAttribute('data-idx'));
        renderUI();
        break;
      case 'select-flow-node': {
        state.selectedFlowNodeId = btn.getAttribute('data-node-id');
        if (state.board === 'uno' && state.selectedSketchIdx === 0) state.selectedSketchIdx = 1;
        renderUI();
        const node = HUMIDIFIER_FLOWCHART_NODES.find((n) => n.id === state.selectedFlowNodeId);
        if (node && state.step === 9) {
          const ln = state.board === 'esp32' ? node.esp32Lines[0] : node.unoLines[0];
          document.getElementById(`cline-${ln}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        break;
      }
      case 'toggle-flow-expand':
        state.flowExpanded = !state.flowExpanded;
        renderUI();
        break;
      case 'copy-code': {
        const avail = HUMIDIFIER_SKETCHES.filter((s) => s.board === state.board);
        const sk = avail[Math.min(state.selectedSketchIdx, avail.length - 1)];
        navigator.clipboard?.writeText(sk.code);
        btn.textContent = '已复制 ✓';
        setTimeout(() => (btn.textContent = '复制'), 1400);
        break;
      }
      case 'download-code': {
        const avail = HUMIDIFIER_SKETCHES.filter((s) => s.board === state.board);
        const sk = avail[Math.min(state.selectedSketchIdx, avail.length - 1)];
        const blob = new Blob([sk.code], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = sk.filename;
        a.click();
        break;
      }
      case 'set-hum-mode':
        state.sim.mode = Number(btn.getAttribute('data-mode'));
        addSerialLog(`MODE -> ${['待机', '持续强雾', '间歇轻雾', '智能恒湿'][state.sim.mode]}`);
        syncScene();
        renderUI();
        break;
      case 'env-refill':
        state.sim.waterPct = 95;
        state.sim.lowWaterAlarm = false;
        addSerialLog('[ENV] 水箱已加满至 95% (332 mL)');
        syncScene();
        renderUI();
        break;
      case 'env-drain':
        state.sim.waterPct = 8;
        addSerialLog('[ENV] 抽干水箱至 8% — 触发防干烧保护测试!');
        syncScene();
        renderUI();
        break;
      case 'env-dry-air':
        state.sim.currentRH = 36.0;
        addSerialLog('[ENV] 空调除湿吹干室内空气至 36.0% RH');
        syncScene();
        renderUI();
        break;
      case 'toggle-fault':
        e.preventDefault();
        state.sim.sensorMisplaced = !state.sim.sensorMisplaced;
        addSerialLog(
          state.sim.sensorMisplaced
            ? '[FAULT] 传感器已移至喷雾口正上方 — 观察柔性排线实时跟随与湿雾直吹振荡！'
            : '[FIXED] 传感器已复位右侧背风采样臂，读数恢复平稳'
        );
        syncScene();
        renderUI();
        break;
      case 'clear-serial':
        state.serialLogs = [];
        renderUI();
        break;
    }
  });

  document.addEventListener('input', (e) => {
    const act = e.target.getAttribute('data-action');
    if (act === 'target-rh-slider') {
      state.sim.targetRH = Number(e.target.value);
      syncScene();
      renderUI();
    } else if (act === 'water-slider') {
      state.sim.waterPct = Number(e.target.value);
      syncScene();
      updateLabTelemetryDom();
    }
  });

  // 右侧行悬停专属 14% X-Ray 透视隔离 (SOP Gate #20)
  document.addEventListener('mouseover', (e) => {
    const pinRow = e.target.closest('.pin-row');
    if (pinRow) {
      const wid = pinRow.getAttribute('data-wire-id');
      const ids = (pinRow.getAttribute('data-focus') || '').split(',').filter(Boolean);
      if (state.hoveredWireId !== wid) {
        state.hoveredWireId = wid;
        state.hoveredPartIds = ids;
        state.panelGhostPartIds = ids;
        syncScene();
      }
      return;
    }
    const row = e.target.closest('[data-focus]');
    if (row && !state.speaking) {
      const ids = (row.getAttribute('data-focus') || '').split(',').filter(Boolean);
      const useXray = row.getAttribute('data-ghost') === '1' && state.step >= 2 && state.step <= 8;
      state.hoveredPartIds = ids;
      state.panelGhostPartIds = useXray ? ids : [];
      syncScene();
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (e.target.closest('.pin-row') && !e.relatedTarget?.closest('.pin-row')) {
      state.hoveredWireId = null;
      state.hoveredPartIds = [];
      state.panelGhostPartIds = [];
      syncScene();
      return;
    }
    const fromRow = e.target.closest('[data-focus]');
    if (fromRow && !e.relatedTarget?.closest('[data-focus]') && !state.speaking) {
      state.hoveredPartIds = [];
      state.panelGhostPartIds = [];
      syncScene();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (state.step === 10 && ['0', '1', '2', '3'].includes(k)) {
      state.sim.mode = Number(k);
      syncScene();
      renderUI();
    } else if (e.key === 'Escape') {
      state.inspectedPartId = null;
      state.flowExpanded = false;
      state.showCatalogModal = false;
      state.showSettingsModal = false;
      syncScene();
      renderUI();
    } else if (k === 'e' && state.step >= 2 && state.step <= 10) {
      state.exploded = !state.exploded;
      syncScene();
      renderUI();
    } else if (e.key === 'ArrowRight' && state.step < 10) {
      setStep(state.step + 1);
    } else if (e.key === 'ArrowLeft' && state.step > 1) {
      setStep(state.step - 1);
    }
  });
}

mountApp();
