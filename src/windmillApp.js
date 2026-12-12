import {
  WINDMILL_BOM,
  WINDMILL_FLOWCHART_EDGES,
  WINDMILL_FLOWCHART_NODES,
  WINDMILL_LESSONS,
  WINDMILL_PARTS,
  WINDMILL_SKETCHES,
  WINDMILL_TOOLS,
  WINDMILL_TROUBLESHOOTING,
  WINDMILL_WIRING,
} from './data/windmillCourse.js';
import { COURSE_CATALOG } from './data/modulesCatalog.js';
import { WindmillSceneController } from './three/WindmillScene.js';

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
  selectedFlowNodeId: 'check_overspeed',
  flowExpanded: false,
  showCatalogModal: false,
  showSettingsModal: false,
  speaking: false,
  teacherSubtitle: '',
  floatingLabels: [],
  stepThumbs: {},
  sim: {
    windMs: 7.2,
    rpm: 510,
    genV: 5.8,
    powerMw: 420,
    capPct: 68,
    mode: 1, // 0:纯储能, 1:自动并网路灯, 2:满载亮灯, 3:手动电子刹车
    lampLevel: 0.9,
    brakeAlarm: false,
    pitchFault: false,
    activeFlowNodeId: 'lamp_on',
  },
  serialLogs: [],
};

let sceneCtrl = null;
let audioCtx = null;
let lastTeleLogMs = 0;
let lastAlarmBeepMs = 0;

const CPP_TOKEN_RE =
  /(\/\/.*$)|(^\s*#\w+)|("(?:[^"\\]|\\.)*")|\b(if|else|return|const|true|false|for|while|volatile)\b|\b(void|int|float|long|unsigned|bool|String|Adafruit_SSD1306|Adafruit_NeoPixel|WebSocketsServer|IRAM_ATTR)\b|\b(\d+(?:\.\d+)?)\b/gm;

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

function buildHorizontalFlowchartSvg({ activeId, showText = true, isLive = false }) {
  const edgesSvg = WINDMILL_FLOWCHART_EDGES.map((e) => {
    const isRel = e.from === activeId || e.to === activeId;
    const stroke = isRel ? (e.yes && isLive ? '#1f9a78' : '#1e3a5c') : '#98a1b0';
    const sw = isRel ? 2.2 : 1.6;
    const marker = isRel ? 'url(#wmTipActive)' : 'url(#wmTip)';
    const lbl =
      showText && e.txt
        ? `<text x="${e.lx}" y="${e.ly}" font-size="11.5" font-weight="700" fill="${e.yes ? '#1f9a78' : '#5d6272'}">${e.txt}</text>`
        : '';
    return `<path d="${e.d}" fill="none" stroke="${stroke}" stroke-width="${sw}" marker-end="${marker}" />${lbl}`;
  }).join('');

  const nodesSvg = WINDMILL_FLOWCHART_NODES.map((n) => {
    const isOn = n.id === activeId;
    let shapeHtml = '';
    let textColor = '#1a2440';

    if (n.type === 'start') {
      const fill = isOn && isLive ? '#fdd062' : 'url(#wmNavyGrad)';
      const stroke = isOn ? '#0e1932' : '#1e3a5c';
      textColor = isOn && isLive ? '#1a2440' : '#ffffff';
      shapeHtml = `<rect x="${n.cx - 48}" y="${n.cy - 24}" width="96" height="48" rx="24" fill="${fill}" stroke="${stroke}" stroke-width="${isOn ? 3 : 1.6}" />`;
    } else if (n.type === 'ask') {
      const pts = `${n.cx},${n.cy - 39} ${n.cx + 54},${n.cy} ${n.cx},${n.cy + 39} ${n.cx - 54},${n.cy}`;
      const stroke = isOn ? '#1e3a5c' : '#d9a92c';
      textColor = '#2b2611';
      shapeHtml = `<polygon points="${pts}" fill="url(#wmGoldGrad)" stroke="${stroke}" stroke-width="${isOn ? 4.2 : 1.8}" stroke-linejoin="round" />`;
    } else {
      const isAlarm = n.id === 'brake_alarm';
      const fill = isOn && isLive ? (isAlarm ? '#fecaca' : '#fdd062') : '#fffdf7';
      const stroke = isOn ? (isAlarm ? '#dc2626' : '#1e3a5c') : '#cfc8b6';
      shapeHtml = `<rect x="${n.cx - 49}" y="${n.cy - 24}" width="98" height="48" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${isOn ? 2.8 : 1.5}" />`;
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

    return `<g class="svg-fnode" data-action="select-flow-node" data-node-id="${n.id}" style="cursor:pointer">${shapeHtml}${labelSvg}</g>`;
  }).join('');

  return `
    <svg viewBox="0 0 1120 318" width="100%" style="display:block;user-select:none">
      <defs>
        <linearGradient id="wmNavyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#284a70" /><stop offset="100%" stop-color="#1e3a5c" />
        </linearGradient>
        <linearGradient id="wmGoldGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffd977" /><stop offset="100%" stop-color="#f6c047" />
        </linearGradient>
        <marker id="wmTip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#98a1b0" />
        </marker>
        <marker id="wmTipActive" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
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

function playBuzzerBeep(freq = 2500, dur = 0.08) {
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
  const found = WINDMILL_LESSONS.find((l) => l.hash === window.location.hash);
  return found ? found.stepNumber : 1;
}

function stopTeacherSpeech() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  state.speaking = false;
  state.teacherSubtitle = '';
}

function startTeacherSpeech() {
  const lesson = WINDMILL_LESSONS[state.step - 1];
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
    addSerialLog('Wind Turbine Lab — ONLINE');
    addSerialLog(
      state.board === 'esp32'
        ? 'ESP32-WROOM-32 @ 240 MHz · AP "MakerClass-WindFarm"'
        : 'Arduino UNO · ATmega328P @ 16 MHz · Serial @ 115200'
    );
    addSerialLog('Hall RPM ready · 0-25V ADC ready · 8.0F Supercap OK');
  }

  const lesson = WINDMILL_LESSONS[clamped - 1];
  if (lesson && window.location.hash !== lesson.hash) {
    history.replaceState(null, '', lesson.hash);
  }
  sceneCtrl?.setStep(clamped);
  syncScene();
  renderUI();
}

/** 第 10 步风洞气动 + 电磁阻尼 + 8.0F 法拉电容储能物理闭环引擎 */
function startWindTunnelPhysicsLoop() {
  let prev = performance.now();
  let lastFlowId = '';

  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.08, (now - prev) / 1000);
    prev = now;
    if (state.step !== 10 || !sceneCtrl) return;

    const s = state.sim;
    // 1. 空气动力学捕风目标转速 (叶片攻角失速 65° 时升力骤降 78%!)
    const aeroEff = s.pitchFault ? 0.22 : 1.0;
    const cutIn = s.windMs > 1.8 ? s.windMs - 1.4 : 0;
    const rawFreeRpm = cutIn * 92 * aeroEff;

    // 2. 楞次定律电磁阻尼：负载/手动电子刹车/台风自动过速刹车越大，叶轮受阻尼降速越明显！
    const isOverspeed = rawFreeRpm > 910 && !s.pitchFault;
    s.brakeAlarm = isOverspeed;

    const brakeDrag = s.brakeAlarm ? 0.54 : s.mode === 3 ? 0.42 : s.mode === 2 ? 0.84 : s.mode === 1 ? 0.90 : 1.0;
    const targetRpm = rawFreeRpm * brakeDrag;
    s.rpm += (targetRpm - s.rpm) * Math.min(1, dt * 3.2);

    // 3. 永磁电机反电动势 (V) 与实时发电功率 (mW, 近似随风速立方增长)
    s.genV = Math.min(13.2, (s.rpm / 90.0) * (s.pitchFault ? 0.72 : 1.0));
    s.powerMw = s.genV > 0.4 ? Math.min(680, (s.genV * s.genV / 65.0) * 1000.0) : 0;

    // 4. 严格执行第 9 步固件状态机决策路灯 PWM 与超级电容充放电！
    let lampLvl = 0;
    if (s.brakeAlarm) {
      lampLvl = 1.0; // 泄荷通道全开吸收狂风能量！
      s.activeFlowNodeId = 'brake_alarm';
      if (now - lastAlarmBeepMs > 560) {
        lastAlarmBeepMs = now;
        playBuzzerBeep(2500, 0.085);
      }
    } else if (s.mode === 0) {
      lampLvl = 0;
      s.activeFlowNodeId = 'mode_store';
    } else if (s.mode === 3) {
      lampLvl = s.capPct > 5 || s.genV > 1.8 ? 0.95 : 0;
      s.activeFlowNodeId = 'mode_brake_manual';
    } else if (s.mode === 1) {
      if (s.capPct < 20) {
        lampLvl = 0;
        s.activeFlowNodeId = 'lamp_low_save';
      } else {
        lampLvl = s.genV > 2.2 ? 0.94 : 0.56;
        s.activeFlowNodeId = 'lamp_on';
      }
    } else {
      lampLvl = s.capPct > 5 ? 1.0 : 0;
      s.activeFlowNodeId = 'lamp_on';
    }
    s.lampLevel = lampLvl;

    // 5. 8.0F 法拉超级电容能量守恒积分（充电速率 vs 路灯耗电速率）
    const chargeRate = s.genV > 2.0 ? (s.powerMw / 120.0) : 0;
    const drainRate = lampLvl * 2.4 + 0.12;
    s.capPct = Math.max(0, Math.min(100, s.capPct + (chargeRate - drainRate) * dt));

    sceneCtrl.updateSimState(s);

    if (now - lastTeleLogMs > 1200) {
      lastTeleLogMs = now;
      if (s.brakeAlarm) {
        addSerialLog(`[BRAKE!] 风速=${s.windMs.toFixed(1)}m/s 超速! 电磁泄荷刹车启动 RPM=${Math.round(s.rpm)}`);
      } else {
        addSerialLog(
          `Wind=${s.windMs.toFixed(1)}m/s | RPM=${Math.round(s.rpm)} | ${s.genV.toFixed(1)}V | ${Math.round(s.powerMw)}mW | Cap=${Math.round(s.capPct)}%${
            s.pitchFault ? ' [⚠65°攻角失速!]' : ''
          }`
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
  const pwrEl = document.getElementById('tele-pwr');
  const rpmEl = document.getElementById('tele-rpm');
  const rpmCard = document.getElementById('tele-rpm-card');
  const capEl = document.getElementById('tele-cap');
  const lampEl = document.getElementById('tele-lamp');

  if (pwrEl) pwrEl.textContent = `${Math.round(s.powerMw)} mW`;
  if (rpmEl) rpmEl.textContent = `${Math.round(s.rpm)} RPM (${s.genV.toFixed(1)}V)`;
  if (rpmCard) rpmCard.className = `tele-card ${s.brakeAlarm ? 'danger' : ''}`;
  if (capEl) capEl.textContent = `${Math.round(s.capPct)} % (8.0F)`;
  if (lampEl) {
    lampEl.textContent = s.brakeAlarm
      ? '⚠ 过速电磁刹车'
      : s.lampLevel > 0.7
        ? '💡 路灯高亮并网'
        : s.lampLevel > 0.1
          ? '🌙 电容柔光续航'
          : '🔋 纯蓄电休眠';
  }

  const statusEl = document.getElementById('flow-mini-status');
  const subEl = document.getElementById('flow-mini-sub');
  if (statusEl && subEl) {
    const node = WINDMILL_FLOWCHART_NODES.find((n) => n.id === s.activeFlowNodeId);
    statusEl.textContent = node ? node.label.replace('\n', ' ') : '风电并网运行';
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
  const activeSpec = WINDMILL_FLOWCHART_NODES.find((n) => n.id === activeId) || WINDMILL_FLOWCHART_NODES[1];
  const avail = WINDMILL_SKETCHES.filter((sk) => sk.board === state.board);
  const mainSketch = avail[avail.length - 1];
  const [hiStart, hiEnd] = state.board === 'esp32' ? activeSpec.esp32Lines : activeSpec.unoLines;

  if (state.flowExpanded) {
    const allLines = mainSketch.code.split('\n');
    const ctxFrom = Math.max(1, hiStart - 3);
    const ctxTo = Math.min(allLines.length, hiEnd + 6);
    let excerptHtml = '';
    for (let ln = ctxFrom; ln <= ctxTo; ln++) {
      const marked = ln >= hiStart && ln <= hiEnd;
      excerptHtml += `<div class="fl-row ${marked ? 'is-marked' : ''}"><span class="fl-num">${ln}</span><span class="lc">${highlightCppLine(allLines[ln - 1])}</span></div>`;
    }

    return `
      <div class="flow-modal-overlay">
        <div class="flow-modal-card">
          <div class="flow-head">
            <div class="flow-head-left">
              <span class="flow-head-title">风力发电站如何智能调度与刹车</span>
              <span class="flow-head-file">过速刹车优先 · 超级电容并网 · ${mainSketch.filename}</span>
            </div>
            <div class="flow-head-right">
              <span>点击任意方块/菱形查看对应源码</span>
              <button class="sq-btn" style="width:30px;height:30px" data-action="toggle-flow-expand">✕</button>
            </div>
          </div>
          <div class="flow-chart-stage">${buildHorizontalFlowchartSvg({ activeId, showText: true, isLive })}</div>
          <div class="flow-detail-grid">
            <div class="flow-about-box">
              <span class="flow-cat-pill ${activeSpec.type}">${activeSpec.type === 'start' ? '发电传感' : activeSpec.type === 'ask' ? '安全/能量判断' : '执行器控制'}</span>
              <h3 style="font-size:17.5px;font-weight:900;color:#0e1932;margin-bottom:7px">${activeSpec.label.replace('\n', ' ')}</h3>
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
      <div class="flow-mini-svg-wrap" id="flow-mini-svg-wrap" data-action="toggle-flow-expand" title="展开完整 11 节点风电调度流程图">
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
        <span style="font-size:11.5px;font-weight:700;color:#667085">风电并网状态机</span>
        <button class="sq-btn" style="width:28px;height:28px;font-size:12px" data-action="toggle-flow-expand" title="展开流程图">⤢</button>
      </div>
    </div>
  `;
}

function renderRightPanelContent() {
  const lesson = WINDMILL_LESSONS[state.step - 1];

  if (state.inspectedPartId) {
    const part = WINDMILL_PARTS.find((p) => p.id === state.inspectedPartId);
    if (part) {
      return `
        <div>
          <button class="mini-btn" data-action="close-inspector" style="margin-bottom:12px">← 返回第 ${state.step} 步 · ${lesson.shortTitle} (Esc)</button>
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
            <tbody>${part.params.map((pr) => `<tr><td>${pr.label}</td><td>${pr.value}</td></tr>`).join('')}</tbody>
          </table>
          ${
            part.reusableInCourses?.length
              ? `<div class="section-label">模块化复用课程</div><div style="margin-bottom:16px">${part.reusableInCourses.map((c) => `<span class="tag-chip">${c}</span>`).join('')}</div>`
              : ''
          }
          <button class="nav-btn primary" style="width:100%" data-action="goto-step" data-step="${part.installStep}">
            在 第 ${part.installStep} 步 · ${part.installStepTitle} 中安装 →
          </button>
        </div>
      `;
    }
  }

  const titleText = state.board === 'esp32' && lesson.esp32Title ? lesson.esp32Title : lesson.title;
  const introText = state.board === 'esp32' && lesson.esp32Intro ? lesson.esp32Intro : lesson.intro;
  const cautionText = state.board === 'esp32' && lesson.esp32CautionNote ? lesson.esp32CautionNote : lesson.cautionNote;

  let bodyHtml = '';

  if (state.step === 1) {
    const doneCount = WINDMILL_BOM.filter((b) => state.checkedItems.has(b.id)).length;
    bodyHtml += `
      <div class="section-label"><span>物料清单 · 70% 积木复用第 01 课</span><span>${doneCount} / ${WINDMILL_BOM.length}</span></div>
      ${WINDMILL_BOM.map((b) => {
        const txt = state.board === 'esp32' && b.esp32Text ? b.esp32Text : b.unoText;
        const checked = state.checkedItems.has(b.id);
        return `
          <div class="checklist-item ${checked ? 'checked' : ''}" data-action="toggle-check" data-id="${b.id}" data-focus="${b.focusPartIds.join(',')}">
            <input type="checkbox" ${checked ? 'checked' : ''} style="margin-top:3px" />
            <span class="qty-badge">${b.qty}</span>
            <span style="font-size:12.5px;line-height:1.45">${txt}</span>
          </div>
        `;
      }).join('')}
      <div class="section-label">工具准备</div>
      <table class="tools-table"><tbody>${WINDMILL_TOOLS.map((t) => `<tr><td>${t.name}</td><td>${t.purpose}</td></tr>`).join('')}</tbody></table>
    `;
  }

  if (lesson.neededItems) {
    const list = state.board === 'esp32' && lesson.neededItems.esp32 ? lesson.neededItems.esp32 : lesson.neededItems.uno;
    const isIntro = state.timelinePhase === 'intro' && state.step >= 2 && state.step <= 7;
    bodyHtml += `
      <div class="section-label">
        <span>本步你需要</span>
        ${state.step >= 2 && state.step <= 7 ? `<button class="mini-btn" data-action="replay-intro">垫上黄圈定位 ↺</button>` : ''}
      </div>
      ${list
        .map((it) => `<div class="needed-row ${isIntro ? 'is-intro' : ''}" data-focus="${(it.focusPartIds || []).join(',')}" data-ghost="1"><span class="qty-badge">${it.qty}</span><span>${it.text}</span></div>`)
        .join('')}
    `;
  }

  const visibleActions = (lesson.actions || []).filter((a) => !a.boardOnly || a.boardOnly === state.board);
  if (visibleActions.length) {
    const doneAct = visibleActions.filter((a) => state.checkedItems.has(a.id)).length;
    bodyHtml += `
      <div class="section-label"><span>操作步骤 · 悬停透视 / 点 ▸ 单步重播</span><span>${doneAct} / ${visibleActions.length}</span></div>
      ${visibleActions
        .map((act, idx) => {
          const txt = state.board === 'esp32' && act.esp32Text ? act.esp32Text : act.text;
          const checked = state.checkedItems.has(act.id);
          const isNow = state.timelinePhase === 'act' && state.activeActIndex === idx;
          return `
            <div class="op-step-row ${checked ? 'checked' : ''} ${isNow ? 'is-now' : ''}" data-step-act-idx="${idx}" data-action="toggle-check" data-id="${act.id}" data-focus="${(act.focusPartIds || []).join(',')}" data-ghost="1">
              <span class="op-circle">${idx + 1}</span>
              <span style="font-size:12.5px;line-height:1.55;flex:1">${txt}</span>
              ${state.step <= 8 ? `<span class="op-arrow" data-action="play-act" data-act-idx="${idx}" title="单独演示此步骤">▸</span>` : ''}
            </div>
          `;
        })
        .join('')}
    `;
  }

  if (state.step === 8) {
    bodyHtml += `
      <div class="section-label"><span>引脚图 · ${state.board === 'esp32' ? 'ESP32' : 'Arduino UNO'}</span><span>悬停 14% 透视 · 点 ▸ 单步插线</span></div>
      ${WINDMILL_WIRING.map((row, idx) => {
        const pin = state.board === 'esp32' ? row.esp32Pin : row.unoPin;
        const active = state.hoveredWireId === row.id || state.canvasHoveredWireId === row.id || (state.timelinePhase === 'act' && state.activeActIndex === idx);
        return `
          <div class="pin-row ${active ? 'active' : ''}" data-pin-act-idx="${idx}" data-action="inspect-wire" data-inspect-part="${row.wirePartId}" data-wire-id="${row.id}" data-focus="${row.focusPartIds.join(',')}">
            <div class="pin-row-top">
              <span><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${row.wireHex};margin-right:6px"></span>${row.moduleName}</span>
              <span class="pin-row-actions">
                <span class="pin-chip">${pin}</span>
                <button class="pin-play-btn" type="button" data-action="play-act" data-act-idx="${idx}" title="单独演示此路插线">▸</button>
              </span>
            </div>
            <div style="font-size:11.5px;color:var(--ink-sub);margin-top:4px;line-height:1.45">${row.wireColorLabel} — ${row.whyNote}</div>
          </div>
        `;
      }).join('')}
    `;
  }

  if (state.step === 9) {
    const avail = WINDMILL_SKETCHES.filter((sk) => sk.board === state.board);
    const cur = avail[Math.min(state.selectedSketchIdx, avail.length - 1)];
    const activeNode = WINDMILL_FLOWCHART_NODES.find((n) => n.id === state.selectedFlowNodeId);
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
            ? `<div class="code-dark-tabs">${avail.map((sk, idx) => `<button class="code-dark-tab ${sk.id === cur.id ? 'active' : ''}" data-action="select-sketch" data-idx="${idx}">${sk.tabTitle}</button>`).join('')}</div>`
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
              return `<div class="code-line ${isHi ? 'hi' : ''}" id="cline-${num}"><span class="ln">${num}</span><span class="lc">${highlightCppLine(ln)}</span></div>`;
            })
            .join('')}
        </div>
      </div>

      <div class="section-label" style="margin-top:18px">如果出了问题 · 风电排错手册</div>
      <div class="fixes-list">
        ${WINDMILL_TROUBLESHOOTING.filter((t) => !t.boardOnly || t.boardOnly === state.board)
          .map((t) => `<div class="fix-row"><div class="fix-dt">${t.symptom}</div><div class="fix-dd">${t.causeAndFix}</div></div>`)
          .join('')}
      </div>
    `;
  }

  if (state.step === 10) {
    const s = state.sim;
    bodyHtml += `
      <div class="section-label">并网与刹车模式（支持键盘 0–3 切换）</div>
      <div class="hum-mode-grid">
        <button class="hum-mode-btn ${s.mode === 1 ? 'active' : ''}" data-action="set-wm-mode" data-mode="1">
          <strong>💡 自动并网路灯 [1]</strong>
          <span>≥20% 电容智能亮灯续航</span>
        </button>
        <button class="hum-mode-btn ${s.mode === 0 ? 'active' : ''}" data-action="set-wm-mode" data-mode="0">
          <strong>🔋 纯储能快充 [0]</strong>
          <span>关灯将风能 100% 存入电容</span>
        </button>
        <button class="hum-mode-btn ${s.mode === 2 ? 'active' : ''}" data-action="set-wm-mode" data-mode="2">
          <strong>⚡ 满载亮灯 [2]</strong>
          <span>全功率点亮并体验电磁阻力</span>
        </button>
        <button class="hum-mode-btn ${s.mode === 3 ? 'active' : ''}" data-action="set-wm-mode" data-mode="3">
          <strong>🛑 手动电子刹车 [3]</strong>
          <span>接通泄荷电磁阻尼减速</span>
        </button>
      </div>

      <div class="slider-row" style="margin-top:10px">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
          <span>🌬️ 风洞风速调节（&gt;11.5 m/s 触发过速急刹）</span>
          <span id="wind-slider-val">${s.windMs.toFixed(1)} m/s</span>
        </div>
        <input type="range" min="0" max="15.5" step="0.5" value="${s.windMs}" data-action="wind-slider" />
      </div>

      <div class="section-label">
        <span>串口测功遥测 (SERIAL @ 115200)</span>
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
            const cls = picked === undefined ? '' : idx === lesson.quiz.correctIndex ? 'correct' : picked === idx ? 'wrong' : '';
            return `<button class="hum-quiz-opt ${cls}" data-action="answer-quiz" data-idx="${idx}">${String.fromCharCode(65 + idx)}. ${opt}</button>`;
          })
          .join('')}
        ${picked !== undefined ? `<div style="font-size:12px;margin-top:8px;color:#065f46;line-height:1.5">💡 ${lesson.quiz.explanation}</div>` : ''}
      </div>
    `;
  }

  if (cautionText && state.step !== 10) {
    bodyHtml += `<div class="caution-row" style="border-top:1.5px dashed #d9d2bf"><span class="caution-tag">注意</span><span>${cautionText}</span></div>`;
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
        <button class="teacher-pill ${state.speaking ? 'speaking' : ''}" data-action="toggle-teacher">${state.speaking ? '⏹ 停止' : '🔊 讲解'}</button>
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
          const isHere = c.id === 'smart-windmill';
          const linkBtn = isHere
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
              <div style="display:flex;flex-wrap:wrap;gap:4px">${c.reusedModules.slice(0, 6).map((m) => `<span class="tag-chip">${m}</span>`).join('')}</div>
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
          <span>开启狂风过速刹车蜂鸣警报 (WebAudio)</span>
        </label>
        <div style="font-size:12px;color:var(--ink-muted);margin-top:10px;line-height:1.6">
          本课严格执行 <strong>SOP v5.0</strong> 标准：三叶 NACA 扭转风轮实时旋转与变桨距攻角、全链路穿塔连续主电缆、8.0F 法拉电容并网物理与 14% X-Ray 透视排线。
        </div>
      </div>
    </div>
  `;
}

function renderUI() {
  const lesson = WINDMILL_LESSONS[state.step - 1];
  const nextLesson = WINDMILL_LESSONS[state.step];

  const headerEl = document.getElementById('top-header');
  if (headerEl) {
    headerEl.innerHTML = `
      <div class="brand-area">
        <div class="brand-logo" data-action="goto-step" data-step="1">
          <span class="brand-badge">🌬</span>
          <span>智造课堂 · 智能风力发电风车</span>
        </div>
        <div class="course-nav-pills">
          <a class="course-pill" href="./humidifier.html">💧 第 01 课 · 加湿器</a>
          <span class="course-pill active">🌬 第 02 课 · 风力风车</span>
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
        <div class="corner-icon">${state.step === 10 ? '🌬' : '🔧'}</div>
        <div>
          <div class="corner-h1">${
            state.step === 10
              ? '风洞实测实验室 <span style="font-size:11.5px;background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;margin-left:6px">● 实时气动储能仿真</span>'
              : '3D 创客工作台'
          }</div>
          <div class="corner-sub">${
            state.step === 10
              ? '调风速看叶轮狂飙点亮路灯 · 测试停风电容续航与台风刹车'
              : `第 ${state.step} 步 · ${state.board === 'esp32' && lesson.esp32Title ? lesson.esp32Title : lesson.title}`
          }</div>
        </div>
      </div>

      ${state.teacherSubtitle ? `<div class="voice-subtitle-toast">${state.teacherSubtitle}</div>` : ''}

      ${
        state.step === 10
          ? `
        <div class="telemetry-bar">
          <div class="tele-card">
            <div class="tele-label">实时发电功率</div>
            <div class="tele-val" id="tele-pwr">${Math.round(s.powerMw)} mW</div>
          </div>
          <div class="tele-card ${s.brakeAlarm ? 'danger' : ''}" id="tele-rpm-card">
            <div class="tele-label">叶轮转速 / 电压</div>
            <div class="tele-val" id="tele-rpm">${Math.round(s.rpm)} RPM (${s.genV.toFixed(1)}V)</div>
          </div>
          <div class="tele-card">
            <div class="tele-label">法拉电容储能</div>
            <div class="tele-val" id="tele-cap">${Math.round(s.capPct)} % (8.0F)</div>
          </div>
          <div class="tele-card">
            <div class="tele-label">并网与路灯状态</div>
            <div class="tele-val" id="tele-lamp">${s.brakeAlarm ? '⚠ 过速电磁刹车' : '💡 路灯高亮并网'}</div>
          </div>
        </div>

        <div class="hum-env-card">
          <div class="hum-env-head">
            <span>🌪️ 人工风洞与气动故障实验台</span>
            <span style="color:#0f766e;font-weight:800">● 闭环测功</span>
          </div>
          <div class="hum-env-btns">
            <button class="mini-btn" data-action="env-breeze">🍃 舒适海风 (7m/s)</button>
            <button class="mini-btn" data-action="env-calm">🌑 停风测电容续航</button>
            <button class="mini-btn danger" data-action="env-typhoon">🌪 台风过速刹车 (14.5m/s)</button>
          </div>
          <label class="hum-fault-toggle ${s.pitchFault ? 'active' : ''}" data-action="toggle-pitch-fault">
            <input type="checkbox" ${s.pitchFault ? 'checked' : ''} />
            <span><strong>经典故障实验：</strong>将 3 片叶轮攻角扭偏至 65° 失速位（观摩叶片 3D 扭转 + 高风速下发电功率暴跌 90%！）</span>
          </label>
        </div>
      `
          : ''
      }

      <div class="canvas-toolbar">
        ${
          state.step >= 2 && state.step <= 8
            ? `
            <button class="sq-btn amber" id="btn-toggle-anim" data-action="toggle-anim" title="播放/暂停/重播">${state.animPlaying && !state.isAnimDone ? '⏸' : '▶'}</button>
            <button class="sq-btn" data-action="cycle-speed" title="倍速">${state.animSpeed}×</button>
          `
            : ''
        }
        <div class="zoom-stack">
          <button data-action="zoom-in" title="放大">+</button>
          <button data-action="zoom-out" title="缩小">−</button>
        </div>
        ${state.step >= 2 && state.step <= 10 ? `<button class="sq-btn ${state.exploded ? 'active' : ''}" data-action="toggle-explode" title="爆炸视图 (E)">❖</button>` : ''}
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
    stripEl.innerHTML = WINDMILL_LESSONS.map((ls) => {
      const thumbSrc = state.stepThumbs[ls.stepNumber] || '';
      return `
        <button class="step-card ${ls.stepNumber === state.step ? 'active' : ''}" data-action="goto-step" data-step="${ls.stepNumber}">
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
  if (modalRoot) modalRoot.innerHTML = renderCatalogModal() + renderSettingsModal();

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
    const spec = WINDMILL_PARTS.find((p) => p.id === partId);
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

  sceneCtrl = new WindmillSceneController(document.getElementById('three-mount'), {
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
          el.classList.toggle('active', state.hoveredWireId === wid || state.canvasHoveredWireId === wid || (state.timelinePhase === 'act' && idx === state.activeActIndex));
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
        el.classList.toggle('is-now', phase === 'act' && Number(el.getAttribute('data-step-act-idx')) === activeActIndex);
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
  startWindTunnelPhysicsLoop();

  document.addEventListener('click', (e) => {
    const floatTag = e.target.closest('.part-float-tag');
    if (floatTag) {
      const pid = floatTag.getAttribute('data-part-id');
      if (pid) { state.inspectedPartId = pid; syncScene(); renderUI(); }
      return;
    }

    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');

    switch (action) {
      case 'goto-step': setStep(Number(btn.getAttribute('data-step'))); break;
      case 'prev-step': setStep(state.step - 1); break;
      case 'next-step': setStep(state.step + 1); break;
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
      case 'open-catalog': state.showCatalogModal = true; renderUI(); break;
      case 'open-settings': state.showSettingsModal = true; renderUI(); break;
      case 'close-modals': state.showCatalogModal = false; state.showSettingsModal = false; renderUI(); break;
      case 'toggle-sound': state.soundEnabled = !state.soundEnabled; renderUI(); break;
      case 'close-inspector': state.inspectedPartId = null; syncScene(); renderUI(); break;
      case 'toggle-teacher': startTeacherSpeech(); break;
      case 'zoom-in': sceneCtrl?.zoom(0.84); break;
      case 'zoom-out': sceneCtrl?.zoom(1.18); break;
      case 'toggle-explode': state.exploded = !state.exploded; syncScene(); renderUI(); break;
      case 'toggle-anim': sceneCtrl?.setPlaying(!(state.animPlaying && !state.isAnimDone)); break;
      case 'replay-intro': sceneCtrl?.replayIntro(); break;
      case 'play-act': {
        e.stopPropagation();
        sceneCtrl?.playSingleAct(Number(btn.getAttribute('data-act-idx') || 0));
        break;
      }
      case 'inspect-wire': {
        const pid = btn.getAttribute('data-inspect-part');
        if (pid) { state.inspectedPartId = pid; state.hoveredWireId = null; state.panelGhostPartIds = []; syncScene(); renderUI(); }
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
      case 'answer-quiz': state.quizAnswers[state.step] = Number(btn.getAttribute('data-idx')); renderUI(); break;
      case 'select-sketch': state.selectedSketchIdx = Number(btn.getAttribute('data-idx')); renderUI(); break;
      case 'select-flow-node': {
        state.selectedFlowNodeId = btn.getAttribute('data-node-id');
        if (state.board === 'uno' && state.selectedSketchIdx === 0) state.selectedSketchIdx = 1;
        renderUI();
        const node = WINDMILL_FLOWCHART_NODES.find((n) => n.id === state.selectedFlowNodeId);
        if (node && state.step === 9) {
          const ln = state.board === 'esp32' ? node.esp32Lines[0] : node.unoLines[0];
          document.getElementById(`cline-${ln}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        break;
      }
      case 'toggle-flow-expand': state.flowExpanded = !state.flowExpanded; renderUI(); break;
      case 'copy-code': {
        const avail = WINDMILL_SKETCHES.filter((s) => s.board === state.board);
        navigator.clipboard?.writeText(avail[Math.min(state.selectedSketchIdx, avail.length - 1)].code);
        btn.textContent = '已复制 ✓';
        setTimeout(() => (btn.textContent = '复制'), 1400);
        break;
      }
      case 'download-code': {
        const avail = WINDMILL_SKETCHES.filter((s) => s.board === state.board);
        const sk = avail[Math.min(state.selectedSketchIdx, avail.length - 1)];
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([sk.code], { type: 'text/plain;charset=utf-8' }));
        a.download = sk.filename;
        a.click();
        break;
      }
      case 'set-wm-mode':
        state.sim.mode = Number(btn.getAttribute('data-mode'));
        addSerialLog(`MODE -> ${['纯储能', '自动并网路灯', '满载亮灯', '手动电子刹车'][state.sim.mode]}`);
        syncScene();
        renderUI();
        break;
      case 'env-breeze':
        state.sim.windMs = 7.0;
        addSerialLog('[WIND] 设定舒适海风 7.0 m/s');
        renderUI();
        break;
      case 'env-calm':
        state.sim.windMs = 0.0;
        addSerialLog('[WIND] 停止吹风 (0.0 m/s) — 观察 8.0F 法拉电容平稳续航亮灯！');
        renderUI();
        break;
      case 'env-typhoon':
        state.sim.windMs = 14.5;
        state.sim.pitchFault = false;
        addSerialLog('[WIND] 🌪 台风级狂风 14.5 m/s 袭来 — 准备触发过速电磁刹车！');
        renderUI();
        break;
      case 'toggle-pitch-fault':
        e.preventDefault();
        state.sim.pitchFault = !state.sim.pitchFault;
        addSerialLog(
          state.sim.pitchFault
            ? '[FAULT] 3 片叶轮已扭偏至 65° 气动失速攻角 — 功率急剧暴跌！'
            : '[FIXED] 叶轮攻角已恢复 18° 最佳空气动力升力倾角'
        );
        syncScene();
        renderUI();
        break;
      case 'clear-serial': state.serialLogs = []; renderUI(); break;
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.getAttribute('data-action') === 'wind-slider') {
      state.sim.windMs = Number(e.target.value);
      const lbl = document.getElementById('wind-slider-val');
      if (lbl) lbl.textContent = `${state.sim.windMs.toFixed(1)} m/s`;
    }
  });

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
