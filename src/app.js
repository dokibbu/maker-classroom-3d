import {
  INITIAL_ARENA_OBSTACLES,
  ROVER_BOM,
  ROVER_FLOWCHART_NODES,
  ROVER_LESSONS,
  ROVER_PARTS,
  ROVER_SKETCHES,
  ROVER_TOOLS,
  ROVER_TROUBLESHOOTING,
  ROVER_WIRING,
} from './data/roverCourse.js';
import { RoverSceneController } from './three/RoverScene.js';

const state = {
  step: 1,
  board: 'esp32',
  exploded: false,
  cameraFollow: true,
  chaseCam: false,
  animPlaying: true,
  animSpeed: 1,
  timelinePhase: 'done',
  activeActIndex: -1,
  isAnimDone: true,
  showBeam: true,
  soundEnabled: true,
  inspectedPartId: null,
  hoveredPartIds: [],
  panelGhostPartIds: [],
  hoveredWireId: null,
  canvasHoveredWireId: null,
  checkedItems: new Set(),
  selectedSketchIdx: 1,
  selectedFlowNodeId: 'n2',
  flowExpanded: false,
  showSettingsModal: false,
  showArenaEditorModal: false,
  selectedObstacleIdx: 0,
  connectTarget: 'sim',
  wsAddress: 'ws://192.168.4.1:81/',
  speaking: false,
  teacherSubtitle: '',
  floatingLabels: [],
  stepThumbs: {},
  obstacles: JSON.parse(JSON.stringify(INITIAL_ARENA_OBSTACLES)),
  drive: {
    mode: 'manual',
    speedPct: 70,
    servoDeg: 90,
    ledOn: false,
    buzzerOn: false,
    distanceCm: 19.2,
    keys: new Set(),
    dpadCmd: null,
    activeFlowNodeId: 'n2',
    autoPhase: 'cruise',
    phaseUntilMs: 0,
    rightCm: 100,
    leftCm: 100,
    lastTurnMs: 0,
    lastTurnDir: 1,
    stuckRefCm: 200,
    stuckRefMs: 0,
  },
  serialLogs: [],
};

let sceneCtrl = null;
let audioCtx = null;
let lastTeleLogMs = 0;

/** 单趟无冲突 C++ 语法高亮分词器 */
const CPP_TOKEN_RE =
  /(\/\/.*$)|(^\s*#\w+)|("(?:[^"\\]|\\.)*")|\b(if|else|return|const|true|false|for|while)\b|\b(void|int|float|long|unsigned|bool|String|Servo|WebSocketsServer)\b|\b(\d+(?:\.\d+)?)\b/gm;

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

/** 17 条 9px 圆角正交 90° 折线连接器定义 (viewBox="0 0 1120 318") */
const ORTHO_FLOW_EDGES = [
  { from: 'n1', to: 'n2', d: 'M 124 152 L 138 152' },
  { from: 'n2', to: 'n3', d: 'M 196 113 L 196 78', yes: true, lx: 205, ly: 99, txt: '是' },
  { from: 'n3', to: 'n1', d: 'M 147 50 L 85 50 Q 76 50 76 59 L 76 124' },
  { from: 'n2', to: 'n4', d: 'M 250 152 L 265 152', lx: 253, ly: 143, txt: '否' },
  { from: 'n4', to: 'n5', d: 'M 367 152 L 380 152' },
  { from: 'n5', to: 'n6', d: 'M 438 191 L 438 226', yes: true, lx: 446, ly: 213, txt: '是' },
  { from: 'n5', to: 'n7', d: 'M 492 152 L 509 152', lx: 495, ly: 143, txt: '否' },
  { from: 'n6', to: 'n7', d: 'M 487 254 L 537 254 Q 546 254 546 245 L 546 180' },
  { from: 'n7', to: 'n8', d: 'M 611 152 L 628 152' },
  { from: 'n8', to: 'n9', d: 'M 686 191 L 686 226', lx: 694, ly: 213, txt: '否' },
  { from: 'n9', to: 'n7', d: 'M 637 254 L 587 254 Q 578 254 578 245 L 578 180' },
  { from: 'n8', to: 'n10', d: 'M 740 152 L 752 152', yes: true, lx: 741, ly: 143, txt: '是' },
  { from: 'n10', to: 'n11', d: 'M 810 113 L 810 59 Q 810 50 819 50 L 877 50', yes: true, lx: 818, ly: 96, txt: '是' },
  { from: 'n10', to: 'n12', d: 'M 864 152 L 877 152', lx: 865, ly: 143, txt: '否' },
  { from: 'n11', to: 'n13', d: 'M 979 50 L 1039 50 Q 1048 50 1048 59 L 1048 124' },
  { from: 'n12', to: 'n13', d: 'M 979 152 L 995 152' },
  { from: 'n13', to: 'n1', d: 'M 1048 176 L 1048 291 Q 1048 300 1039 300 L 85 300 Q 76 300 76 291 L 76 180' },
];

/** 生成矢量正交 13 节点横向流程图 SVG（微缩预览与展开大窗同源渲染，零文字重叠） */
function buildHorizontalFlowchartSvg({ activeId, showText = true, isLiveAuto = false }) {
  const edgesSvg = ORTHO_FLOW_EDGES.map((e) => {
    const isRel = e.from === activeId || e.to === activeId;
    const stroke = isRel ? (e.yes && isLiveAuto ? '#1f9a78' : '#1e3a5c') : '#98a1b0';
    const sw = isRel ? 2.2 : 1.6;
    const marker = isRel ? 'url(#flowTipActive)' : 'url(#flowTip)';
    const lbl =
      showText && e.txt
        ? `<text x="${e.lx}" y="${e.ly}" font-size="11.5" font-weight="700" fill="${
            e.yes ? '#1f9a78' : '#5d6272'
          }">${e.txt}</text>`
        : '';
    return `<path d="${e.d}" fill="none" stroke="${stroke}" stroke-width="${sw}" marker-end="${marker}" />${lbl}`;
  }).join('');

  const nodesSvg = ROVER_FLOWCHART_NODES.map((n) => {
    const isOn = n.id === activeId;
    let shapeHtml = '';
    let textColor = '#1a2440';

    if (n.type === 'start') {
      const fill = isOn && isLiveAuto ? '#fdd062' : 'url(#navyPillGrad)';
      const stroke = isOn ? '#0e1932' : '#1e3a5c';
      textColor = isOn && isLiveAuto ? '#1a2440' : '#ffffff';
      shapeHtml = `<rect x="${n.cx - 48}" y="${n.cy - 24}" width="96" height="48" rx="24" fill="${fill}" stroke="${stroke}" stroke-width="${
        isOn ? 3 : 1.6
      }" />`;
    } else if (n.type === 'ask') {
      const pts = `${n.cx},${n.cy - 39} ${n.cx + 54},${n.cy} ${n.cx},${n.cy + 39} ${n.cx - 54},${n.cy}`;
      const stroke = isOn ? '#1e3a5c' : '#d9a92c';
      const sw = isOn ? 4.2 : 1.8;
      textColor = '#2b2611';
      shapeHtml = `<polygon points="${pts}" fill="url(#goldDiaGrad)" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`;
    } else {
      const fill = isOn && isLiveAuto ? '#fdd062' : '#fffdf7';
      const stroke = isOn ? '#1e3a5c' : '#cfc8b6';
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
        <linearGradient id="navyPillGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#284a70" />
          <stop offset="100%" stop-color="#1e3a5c" />
        </linearGradient>
        <linearGradient id="goldDiaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffd977" />
          <stop offset="100%" stop-color="#f6c047" />
        </linearGradient>
        <marker id="flowTip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#98a1b0" />
        </marker>
        <marker id="flowTipActive" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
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
  state.serialLogs.push(`[${ts}]   ${msg}`);
  if (state.serialLogs.length > 70) state.serialLogs.shift();
  const box = document.getElementById('serial-log-box');
  if (box) {
    box.textContent = state.serialLogs.join('\n');
    box.scrollTop = box.scrollHeight;
  }
}

function playBuzzerBeep(freq = 2200, dur = 0.085) {
  if (!state.soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.value = 0.045;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (_) {}
}

function getStepByHash() {
  const h = window.location.hash;
  const found = ROVER_LESSONS.find((l) => l.hash === h);
  return found ? found.stepNumber : 1;
}

function stopTeacherSpeech() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  state.speaking = false;
  state.teacherSubtitle = '';
}

function startTeacherSpeech() {
  const lesson = ROVER_LESSONS[state.step - 1];
  if (!lesson?.teacherScript?.length) return;
  if (state.speaking) {
    stopTeacherSpeech();
    syncScene();
    renderUI();
    return;
  }
  stopTeacherSpeech();
  state.speaking = true;
  let idx = 0;
  const playNext = () => {
    if (!state.speaking || idx >= lesson.teacherScript.length) {
      state.speaking = false;
      state.teacherSubtitle = '';
      state.hoveredPartIds = [];
      syncScene();
      renderUI();
      return;
    }
    const seg = lesson.teacherScript[idx++];
    state.teacherSubtitle = `👩‍🏫 ${seg.text}`;
    state.hoveredPartIds = seg.focusPartIds || [];
    syncScene();
    if (sceneCtrl && seg.focusPartIds?.length) sceneCtrl.focusOnParts(seg.focusPartIds);
    renderUI();
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(seg.text);
      u.lang = 'zh-CN';
      u.rate = 1.06;
      u.onend = () => playNext();
      u.onerror = () => playNext();
      window.speechSynthesis.speak(u);
    } else {
      setTimeout(playNext, 4000);
    }
  };
  playNext();
}

/** 根据「你需要」条目文本智能映射关联的 3D partIds（支持悬停 X-Ray 透视聚焦与点击检视！） */
function inferNeededPartIds(rawText, board) {
  const s = rawText.toLowerCase();
  const out = [];
  if (s.includes('底板') && !s.includes('扩展')) out.push('bottom-deck');
  if (s.includes('中层板')) out.push('middle-deck');
  if (s.includes('顶板')) out.push('top-deck');
  if (s.includes('tt') || s.includes('电机') && !s.includes('驱动') && !s.includes('支架')) out.push('tt-motors');
  if (s.includes('电机支架')) out.push('motor-brackets');
  if (s.includes('车轮')) out.push('wheels-65');
  if (s.includes('铜柱')) out.push('m3-standoffs');
  if (s.includes('螺栓') || s.includes('螺丝')) out.push('m3-fasteners');
  if (s.includes('l9110s') || s.includes('驱动模块')) out.push('l9110s-driver');
  if (s.includes('泡棉')) out.push('foam-pad');
  if (s.includes('uno r3')) out.push('uno-board');
  if (s.includes('sensor shield')) out.push('uno-shield');
  if (s.includes('devkit')) out.push('esp32-devkit');
  if (s.includes('esp32 扩展')) out.push('esp32-shield');
  if (s.includes('sg90') || s.includes('微型舵机')) out.push('sg90-servo', 'servo-horn');
  if (s.includes('云台支架') || s.includes('舵机支架')) out.push('sensor-bracket');
  if (s.includes('超声波')) out.push('hc-sr04');
  if (s.includes('电池盒')) out.push('battery-holder', 'batteries-18650');
  if (s.includes('拨动开关')) out.push('power-switch');
  if (s.includes('dc 圆形插头')) out.push('dc-plug');
  if (s.includes('led')) out.push('red-led-10mm', 'resistor-220');
  if (s.includes('蜂鸣器')) {
    out.push('active-buzzer');
    if (board === 'esp32') out.push('esp32-npn');
  }
  if (s.includes('杜邦线')) out.push('dupont-wires-20');
  if (s.includes('连接线') || s.includes('电机引线')) out.push('hookup-wires', 'motor-leads');
  return [...new Set(out)];
}

function syncScene() {
  if (!sceneCtrl) return;
  const ids = [...state.hoveredPartIds];
  if (state.inspectedPartId) ids.push(state.inspectedPartId);
  sceneCtrl.roverPose.servoDeg = state.drive.servoDeg;
  sceneCtrl.roverPose.ledOn = state.drive.ledOn;
  sceneCtrl.setState({
    step: state.step,
    board: state.board,
    exploded: state.exploded,
    cameraFollow: state.cameraFollow,
    chaseCam: state.chaseCam,
    showBeam: state.showBeam,
    animPlaying: state.animPlaying,
    animSpeed: state.animSpeed,
    highlightedPartIds: ids,
    panelFocusPartIds: state.panelGhostPartIds,
    highlightedWireId: state.hoveredWireId,
  });
}

function setStep(num) {
  const clamped = Math.max(1, Math.min(10, num));
  stopTeacherSpeech();
  state.step = clamped;
  state.inspectedPartId = null;
  state.hoveredPartIds = [];
  state.panelGhostPartIds = [];
  state.hoveredWireId = null;
  if (clamped !== 9 && clamped !== 10) state.flowExpanded = false;

  if (clamped === 10 && state.serialLogs.length === 0) {
    addSerialLog('Rover car — simulated');
    addSerialLog(
      state.board === 'esp32'
        ? 'ESP32-WROOM-32 @ 240 MHz · Wi-Fi AP "RoverClass-AP"'
        : 'Arduino UNO · ATmega328P @ 16 MHz · Serial @ 115200'
    );
    addSerialLog('HC-SR04 ready · SG90 centred · L9110S ready');
  }
  const lesson = ROVER_LESSONS[clamped - 1];
  if (lesson && window.location.hash !== lesson.hash) {
    history.replaceState(null, '', lesson.hash);
  }
  syncScene();
  renderUI();
}

function clampVal(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function startDriveLoop() {
  let prev = performance.now();
  let lastRenderedFlowNode = '';

  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (state.step !== 10 || state.showArenaEditorModal || !sceneCtrl) return;

    const d = state.drive;
    const dist = sceneCtrl.computeUltrasonicDistanceCm();
    d.distanceCm = dist;
    const vScale = d.speedPct / 100;

    if (d.mode === 'manual') {
      let l = 0;
      let r = 0;
      const fwd = d.keys.has('w') || d.keys.has('arrowup') || d.dpadCmd === 'fwd';
      const back = d.keys.has('s') || d.keys.has('arrowdown') || d.dpadCmd === 'back';
      const left = d.keys.has('a') || d.keys.has('arrowleft') || d.dpadCmd === 'left';
      const right = d.keys.has('d') || d.keys.has('arrowright') || d.dpadCmd === 'right';

      if (fwd) { l += vScale; r += vScale; }
      if (back) { l -= vScale; r -= vScale; }
      if (left) { l -= vScale * 0.82; r += vScale * 0.82; }
      if (right) { l += vScale * 0.82; r -= vScale * 0.82; }
      if (l !== 0 || r !== 0) {
        sceneCtrl.driveStep(clampVal(l, -1, 1), clampVal(r, -1, 1), dt);
      }
      d.activeFlowNodeId = 'n1';
    } else if (d.mode === 'auto') {
      if (Math.abs(dist - d.stuckRefCm) > 2.0) {
        d.stuckRefCm = dist;
        d.stuckRefMs = now;
      }

      if (d.autoPhase === 'cruise') {
        d.servoDeg = 90;
        if (dist < 22.0) {
          d.autoPhase = 'halt';
          d.phaseUntilMs = now + 240;
          d.ledOn = true;
          playBuzzerBeep(2200, 0.08);
          d.activeFlowNodeId = 'n4';
          addSerialLog(`Obstacle at ${dist.toFixed(1)} cm — scanning`);
        } else if (now - d.stuckRefMs > 1600) {
          d.autoPhase = 'reverse';
          d.phaseUntilMs = now + 600;
          d.activeFlowNodeId = 'n6';
          addSerialLog('Stuck detected — reversing');
        } else {
          d.ledOn = false;
          sceneCtrl.driveStep(vScale, vScale, dt);
          d.activeFlowNodeId = 'n3';
        }
      } else if (d.autoPhase === 'halt') {
        if (now >= d.phaseUntilMs) {
          d.autoPhase = 'look_r';
          d.servoDeg = 20;
          d.phaseUntilMs = now + 360;
          d.activeFlowNodeId = 'n7';
        }
      } else if (d.autoPhase === 'look_r') {
        if (now >= d.phaseUntilMs) {
          d.rightCm = sceneCtrl.computeUltrasonicDistanceCm();
          d.autoPhase = 'look_l';
          d.servoDeg = 160;
          d.phaseUntilMs = now + 400;
          d.activeFlowNodeId = 'n7';
        }
      } else if (d.autoPhase === 'look_l') {
        if (now >= d.phaseUntilMs) {
          d.leftCm = sceneCtrl.computeUltrasonicDistanceCm();
          d.autoPhase = 'centre';
          d.servoDeg = 90;
          d.phaseUntilMs = now + 240;
          d.activeFlowNodeId = 'n8';
        }
      } else if (d.autoPhase === 'centre') {
        if (now >= d.phaseUntilMs) {
          if (d.rightCm < 18.0 && d.leftCm < 18.0) {
            d.autoPhase = 'reverse';
            d.phaseUntilMs = now + 620;
            d.activeFlowNodeId = 'n9';
          } else {
            if (now - d.lastTurnMs < 2500) {
              d.activeFlowNodeId = 'n11';
            } else {
              d.lastTurnDir = d.rightCm >= d.leftCm ? 1 : -1;
              d.activeFlowNodeId = 'n12';
            }
            d.autoPhase = 'turn';
            d.phaseUntilMs = now + 440;
          }
        }
      } else if (d.autoPhase === 'reverse') {
        sceneCtrl.driveStep(-vScale * 0.85, -vScale * 0.85, dt);
        if (now >= d.phaseUntilMs) {
          d.autoPhase = 'look_r';
          d.servoDeg = 20;
          d.phaseUntilMs = now + 350;
          d.stuckRefMs = now;
        }
      } else if (d.autoPhase === 'turn') {
        d.activeFlowNodeId = 'n13';
        const spin = vScale * 0.85;
        sceneCtrl.driveStep(d.lastTurnDir * spin, -d.lastTurnDir * spin, dt);
        if (now >= d.phaseUntilMs) {
          d.lastTurnMs = now;
          d.stuckRefMs = now;
          d.ledOn = false;
          d.autoPhase = 'cruise';
        }
      }
    }

    sceneCtrl.roverPose.servoDeg = d.servoDeg;
    sceneCtrl.roverPose.ledOn = d.ledOn;

    if (now - lastTeleLogMs > 950) {
      lastTeleLogMs = now;
      addSerialLog(`Distance: ${dist.toFixed(1)} cm`);
    }

    // 当自动模式切换了状态节点时，同步刷新微缩/展开流程图高亮与说明文字！
    if (d.activeFlowNodeId !== lastRenderedFlowNode) {
      lastRenderedFlowNode = d.activeFlowNodeId;
      const miniSvgWrap = document.getElementById('flow-mini-svg-wrap');
      if (miniSvgWrap) {
        miniSvgWrap.innerHTML = buildHorizontalFlowchartSvg({
          activeId: d.activeFlowNodeId,
          showText: false,
          isLiveAuto: d.mode === 'auto',
        });
      }
    }

    updateDriveTelemetryDom();
    drawMiniMapCanvas();
  };
  requestAnimationFrame(tick);
}

function updateDriveTelemetryDom() {
  const d = state.drive;
  const distEl = document.getElementById('tele-dist');
  const distCard = document.getElementById('tele-dist-card');
  const spdEl = document.getElementById('tele-speed');
  const mdEl = document.getElementById('tele-mode');
  const svEl = document.getElementById('tele-servo');

  if (distEl) distEl.textContent = `${d.distanceCm.toFixed(1)} cm`;
  if (distCard) distCard.className = `tele-card ${d.distanceCm < 22 ? 'danger' : ''}`;
  if (spdEl) spdEl.textContent = `${d.speedPct} %`;
  if (mdEl) mdEl.textContent = d.mode === 'auto' ? '自动' : d.mode === 'stop' ? '停止' : '手动';
  if (svEl) svEl.textContent = `${Math.round(d.servoDeg)}°`;

  const statusEl = document.getElementById('flow-mini-status');
  const subEl = document.getElementById('flow-mini-sub');
  if (statusEl && subEl) {
    if (d.mode === 'auto') {
      const node = ROVER_FLOWCHART_NODES.find((n) => n.id === d.activeFlowNodeId);
      statusEl.textContent = `读数 ${d.distanceCm.toFixed(1)} cm · ${node ? node.fullTitle : '自动巡航'}`;
      subEl.textContent = node ? node.explanation.slice(0, 34) + '…' : '';
    } else {
      statusEl.textContent = '自动模式已关闭';
      subEl.textContent = '切换到自动模式，观看小车做决定';
    }
  }

  const ledPill = document.querySelector('[data-action="toggle-led"] .pill-switch');
  if (ledPill) ledPill.classList.toggle('on', Boolean(d.ledOn));
  const servoSlider = document.querySelector('[data-action="servo-slider"]');
  if (servoSlider && document.activeElement !== servoSlider) {
    servoSlider.value = String(Math.round(d.servoDeg));
  }
}

function drawMiniMapCanvas() {
  const c = document.getElementById('minimap-canvas');
  if (!c || !sceneCtrl) return;
  const ctx = c.getContext('2d');
  const W = c.width;
  const H = c.height;
  ctx.fillStyle = '#F8F5EC';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#E5DFD2';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const p = (W / 6) * i;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(W, p); ctx.stroke();
  }

  const toPx = (mVal) => ((mVal + 1.5) / 3.0) * W;

  for (const ob of state.obstacles) {
    ctx.save();
    ctx.translate(toPx(ob.x), toPx(ob.z));
    ctx.rotate(-(ob.rotDeg || 0) * (Math.PI / 180));
    ctx.fillStyle = ob.color || '#D8B382';
    if (ob.kind === 'can' || ob.kind === 'pot') {
      ctx.beginPath();
      ctx.arc(0, 0, ((ob.r || 0.1) / 3.0) * W, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const pw = ((ob.w || 0.28) / 3.0) * W;
      const pd = ((ob.d || 0.22) / 3.0) * H;
      ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
    }
    ctx.restore();
  }

  const hp = sceneCtrl.roverPose.hitPoint;
  if (hp && state.showBeam) {
    const isClose = sceneCtrl.roverPose.distanceCm < 35;
    ctx.strokeStyle = isClose ? 'rgba(239, 68, 68, 0.8)' : 'rgba(16, 185, 129, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toPx(hp.sensorX / 10), toPx(hp.sensorZ / 10));
    ctx.lineTo(toPx(hp.x / 10), toPx(hp.z / 10));
    ctx.stroke();
    ctx.fillStyle = isClose ? '#EF4444' : '#10B981';
    ctx.beginPath();
    ctx.arc(toPx(hp.x / 10), toPx(hp.z / 10), 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(toPx(sceneCtrl.roverPose.x / 10), toPx(sceneCtrl.roverPose.z / 10));
  ctx.rotate(-sceneCtrl.roverPose.yaw);
  ctx.fillStyle = '#1E3A5C';
  ctx.fillRect(-4.5, -7, 9, 14);
  ctx.fillStyle = '#F5B83D';
  ctx.fillRect(-3.5, -7, 7, 3.5);
  ctx.restore();
}

function renderFloatingLabelsDom(labels) {
  state.floatingLabels = labels;
  const layer = document.getElementById('floating-labels-layer');
  if (!layer) return;
  if (state.step === 9 || state.step === 10) {
    if (layer.childElementCount > 0) layer.innerHTML = '';
    return;
  }

  const wanted = new Set(labels.map((lb) => lb.partId));
  Array.from(layer.children).forEach((el) => {
    if (!wanted.has(el.getAttribute('data-part-id'))) el.remove();
  });

  for (const lb of labels) {
    let btn = layer.querySelector(`[data-part-id="${lb.partId}"]`);
    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'part-float-tag';
      btn.setAttribute('data-part-id', lb.partId);
      btn.textContent = lb.name;
      layer.appendChild(btn);
    }
    btn.classList.toggle('hi', Boolean(lb.highlighted));
    btn.classList.toggle('kit-now', Boolean(lb.kitNow));
    btn.style.left = `${lb.x.toFixed(1)}px`;
    btn.style.top = `${lb.y.toFixed(1)}px`;
  }
}

/** 渲染第 9/10 步的微缩正交流程图卡 或 展开态双栏教学弹窗（1:1 对标原版布局） */
function renderFlowchartWidget() {
  if (state.step !== 9 && state.step !== 10) return '';
  const isLiveAuto = state.step === 10 && state.drive.mode === 'auto';
  const activeId = isLiveAuto ? state.drive.activeFlowNodeId : state.selectedFlowNodeId;
  const activeSpec = ROVER_FLOWCHART_NODES.find((n) => n.id === activeId) || ROVER_FLOWCHART_NODES[1];

  const avail = ROVER_SKETCHES.filter((sk) => sk.board === state.board);
  const mainSketch = avail[avail.length - 1];
  const [hiStart, hiEnd] = state.board === 'esp32' ? activeSpec.esp32Lines : activeSpec.unoLines;

  // 1. 展开态居中大流程图模态卡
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
              <span class="flow-head-title">程序如何做决定</span>
              <span class="flow-head-file">自动模式 · ${mainSketch.filename}</span>
            </div>
            <div class="flow-head-right">
              <span>选择一个方框查看它的代码</span>
              <button class="sq-btn" style="width:30px;height:30px" data-action="toggle-flow-expand" title="关闭">✕</button>
            </div>
          </div>

          <div class="flow-chart-stage">
            ${buildHorizontalFlowchartSvg({ activeId, showText: true, isLiveAuto })}
          </div>

          <div class="flow-detail-grid">
            <div class="flow-about-box">
              <span class="flow-cat-pill ${activeSpec.type}">${activeSpec.cat}</span>
              <h3 style="font-size:17.5px;font-weight:900;color:#0e1932;margin-bottom:7px">${activeSpec.fullTitle}</h3>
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

  // 2. 右下角紧凑微缩横向 SVG 预览卡（无任何文字拥挤裁切！）
  return `
    <div class="flow-mini-card">
      <div class="flow-mini-svg-wrap" id="flow-mini-svg-wrap" data-action="toggle-flow-expand" title="点击展开完整程序流程图">
        ${buildHorizontalFlowchartSvg({ activeId, showText: false, isLiveAuto })}
      </div>
      ${
        state.step === 10
          ? `
        <div class="flow-mini-meta">
          <div class="flow-mini-status" id="flow-mini-status">${
            isLiveAuto ? `读数 ${state.drive.distanceCm.toFixed(1)} cm · ${activeSpec.fullTitle}` : '自动模式已关闭'
          }</div>
          <div class="flow-mini-sub" id="flow-mini-sub">${
            isLiveAuto ? activeSpec.explanation.slice(0, 32) + '…' : '切换到自动模式，观看小车做决定'
          }</div>
        </div>
      `
          : ''
      }
      <div class="flow-mini-bar">
        <span style="font-size:11.5px;font-weight:700;color:#667085">程序流程</span>
        <div style="display:flex;gap:6px;align-items:center">
          ${
            state.step === 10
              ? `<button class="flow-auto-btn ${isLiveAuto ? 'on' : ''}" data-action="toggle-auto-quick">${
                  isLiveAuto ? '⏸ 自动中' : '▶ 自动'
                }</button>`
              : ''
          }
          <button class="sq-btn" style="width:28px;height:28px;font-size:12px" data-action="toggle-flow-expand" title="程序如何做决定：打开流程图">⤢</button>
        </div>
      </div>
    </div>
  `;
}

function renderRightPanelContent() {
  const lesson = ROVER_LESSONS[state.step - 1];

  if (state.inspectedPartId) {
    const part = ROVER_PARTS.find((p) => p.id === state.inspectedPartId);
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
            <span class="caution-tag" style="background:#b45309">原理</span>
            <span>${part.classroomAnalogy}</span>
          </div>
          <div class="section-label">参数</div>
          <table class="tools-table">
            <tbody>
              ${part.params.map((pr) => `<tr><td>${pr.label}</td><td>${pr.value}</td></tr>`).join('')}
            </tbody>
          </table>
          <div class="section-label">模块化复用课程</div>
          <div style="margin-bottom:16px">
            ${part.reusableInCourses.map((c) => `<span class="tag-chip">${c}</span>`).join('')}
          </div>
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
    const doneCount = ROVER_BOM.filter((b) => state.checkedItems.has(b.id)).length;
    bodyHtml += `
      <div class="section-label">
        <span>物料清单</span>
        <span>${doneCount} / ${ROVER_BOM.length}</span>
      </div>
      ${ROVER_BOM.map((b) => {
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
      <div class="section-label">工具</div>
      <table class="tools-table">
        <tbody>
          ${ROVER_TOOLS.map((t) => `<tr><td>${t.name}</td><td>${t.purpose}</td></tr>`).join('')}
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
        <span>你需要</span>
        ${
          state.step >= 2 && state.step <= 7
            ? `<button class="mini-btn" data-action="replay-intro" title="在大切割垫上用黄圈标出本步所需散件">垫上黄圈定位 ↺</button>`
            : ''
        }
      </div>
      ${list
        .map((it) => {
          const [qty, ...rest] = it.split(' ');
          const labelTxt = rest.join(' ');
          const fIds = inferNeededPartIds(labelTxt, state.board);
          return `<div class="needed-row ${isIntro ? 'is-intro' : ''}" data-action="focus-parts" data-focus="${fIds.join(
            ','
          )}" data-ghost="1"><span class="qty-badge">${qty}</span><span>${labelTxt}</span></div>`;
        })
        .join('')}
    `;
  }

  const visibleActions = (lesson.actions || []).filter(
    (a) => !a.boardOnly || a.boardOnly === state.board
  );
  if (visibleActions.length) {
    const doneAct = visibleActions.filter((a) => state.checkedItems.has(a.id)).length;
    bodyHtml += `
      <div class="section-label">
        <span>操作步骤</span>
        <span>${doneAct} / ${visibleActions.length}</span>
      </div>
      ${visibleActions
        .map((act, idx) => {
          const txt = state.board === 'esp32' && act.esp32Text ? act.esp32Text : act.text;
          const checked = state.checkedItems.has(act.id);
          const isNow = state.timelinePhase === 'build' && state.activeActIndex === idx;
          return `
            <div class="op-step-row ${checked ? 'checked' : ''} ${
            isNow ? 'is-now' : ''
          }" data-step-act-idx="${idx}" data-action="toggle-check" data-id="${
            act.id
          }" data-focus="${act.focusPartIds.join(',')}" data-ghost="1">
              <span class="op-circle">${idx + 1}</span>
              <span style="font-size:12.5px;line-height:1.55;flex:1">${txt}</span>
              <span class="op-arrow" data-action="play-act" data-act-idx="${idx}" data-focus="${act.focusPartIds.join(
                ','
              )}" title="在工作台上播放此步骤">▸</span>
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
        <span>悬停透视 · 点 ▸ 单步插线</span>
      </div>
      ${ROVER_WIRING.map((row, idx) => {
        const pin = state.board === 'esp32' ? row.esp32Pin : row.unoPin;
        const inspectPid =
          row.id === 'rw-echo' && state.board === 'uno'
            ? 'wire-sonar'
            : row.inspectPartId || 'wire-sonar';
        const active =
          state.hoveredWireId === row.id ||
          state.canvasHoveredWireId === row.id ||
          (state.timelinePhase === 'build' && state.activeActIndex === idx);
        return `
          <div class="pin-row ${active ? 'active' : ''}" data-pin-act-idx="${idx}" data-action="inspect-wire" data-inspect-part="${inspectPid}" data-wire-id="${
          row.id
        }" data-focus="${row.focusPartIds.join(',')}">
            <div class="pin-row-top">
              <span><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${
                row.wireHex
              };margin-right:6px"></span>${row.moduleName}</span>
              <span class="pin-row-actions">
                <span class="pin-chip">${pin}</span>
                <button class="pin-play-btn" type="button" data-action="play-act" data-act-idx="${idx}" title="在工作台上单独演示此路插线过程">▸</button>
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

  // 第 9 步：全高度无内嵌纵滚动条的 C++ 语法高亮深蓝终端 + 平铺排错列表（1:1 对标原版！）
  if (state.step === 9) {
    const avail = ROVER_SKETCHES.filter((sk) => sk.board === state.board);
    const cur = avail[Math.min(state.selectedSketchIdx, avail.length - 1)];
    const activeNode = ROVER_FLOWCHART_NODES.find((n) => n.id === state.selectedFlowNodeId);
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

      <div class="section-label" style="margin-top:18px">如果出了问题</div>
      <div class="fixes-list">
        ${ROVER_TROUBLESHOOTING.filter((t) => !t.boardOnly || t.boardOnly === state.board)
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
    const d = state.drive;
    bodyHtml += `
      <div class="section-label">驾驶</div>
      <div class="drive-ctrl-grid">
        <div class="dpad">
          <div></div>
          <button class="dpad-btn" data-dpad="fwd" title="前进 (W)">▲</button>
          <div></div>
          <button class="dpad-btn" data-dpad="left" title="左转 (A)">◀</button>
          <button class="dpad-btn" data-action="stop-rover" title="停止 (空格)">■</button>
          <button class="dpad-btn" data-dpad="right" title="右转 (D)">▶</button>
          <div></div>
          <button class="dpad-btn" data-dpad="back" title="后退 (S)">▼</button>
          <div></div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:4px">
            <span>速度</span>
            <span>${d.speedPct} %</span>
          </div>
          <input type="range" min="0" max="100" value="${d.speedPct}" data-action="speed-slider" style="width:100%;margin-bottom:10px" />
          <div style="font-size:12px;font-weight:800;margin-bottom:5px">模式</div>
          <div class="seg-group" style="width:100%;display:grid;grid-template-columns:repeat(3,1fr)">
            <button class="seg-btn ${d.mode === 'manual' ? 'active' : ''}" data-action="set-drive-mode" data-mode="manual">手动</button>
            <button class="seg-btn ${d.mode === 'auto' ? 'active' : ''}" data-action="set-drive-mode" data-mode="auto">自动</button>
            <button class="seg-btn ${d.mode === 'stop' ? 'active' : ''}" data-action="set-drive-mode" data-mode="stop">停止</button>
          </div>
        </div>
      </div>

      <div class="section-label">执行器</div>
      <div class="actuator-row">
        <button class="switch-card" data-action="toggle-led">
          <span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#ef4444;margin-right:6px"></span>LED</span>
          <span class="pill-switch ${d.ledOn ? 'on' : ''}"></span>
        </button>
        <button class="switch-card" data-action="toggle-buzzer">
          <span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#1e293b;margin-right:6px"></span>蜂鸣器</span>
          <span class="pill-switch ${d.buzzerOn ? 'on' : ''}"></span>
        </button>
      </div>
      <div class="slider-row">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
          <span>舵机</span>
          <span>${Math.round(d.servoDeg)}°</span>
        </div>
        <input type="range" min="0" max="180" value="${Math.round(d.servoDeg)}" data-action="servo-slider" />
      </div>

      <div class="kbd-legend">
        <span class="kbd-chip">WASD</span> 驾驶 · <span class="kbd-chip">空格</span> 停止 · <span class="kbd-chip">1–3</span> 模式 · <span class="kbd-chip">L</span> LED · <span class="kbd-chip">B</span> 蜂鸣器 · <span class="kbd-chip">C</span> 追随
      </div>

      <div class="section-label">
        <span>串口监视器</span>
        <button class="mini-btn" data-action="clear-serial">清空</button>
      </div>
      <div class="serial-box" id="serial-log-box">${state.serialLogs.join('\n')}</div>
    `;
  } else {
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

function renderArenaEditorModal() {
  if (!state.showArenaEditorModal) return '';
  const ob = state.obstacles[state.selectedObstacleIdx] || state.obstacles[0];
  const isRound = ob.kind === 'can' || ob.kind === 'pot';

  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="width:min(680px,94vw)">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <div>
            <h3 style="font-size:16px;font-weight:900">自定义场地（3 × 3 m 障碍物编辑器）</h3>
            <span style="font-size:12px;color:var(--ink-muted)">模拟已暂停 · 点击画布或拖动滑块调整障碍物布局</span>
          </div>
          <button class="sq-btn" data-action="close-modals">✕</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 240px;gap:16px">
          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
              ${state.obstacles
                .map(
                  (it, idx) =>
                    `<button class="mini-btn" style="${
                      idx === state.selectedObstacleIdx ? 'background:#1e293b;color:#fff' : ''
                    }" data-action="pick-obstacle" data-idx="${idx}">${it.name}</button>`
                )
                .join('')}
            </div>
            <div style="background:#f8f5ec;border:1px solid var(--border);border-radius:10px;padding:10px;text-align:center">
              <canvas id="editor-arena-canvas" width="320" height="320" style="border:1px solid #d4cbb8;border-radius:6px;cursor:pointer"></canvas>
            </div>
          </div>

          <div>
            <div class="section-label">选中的障碍物：${ob.name}</div>
            <div class="slider-row">
              <div style="display:flex;justify-content:space-between;font-size:12px"><span>向右 (cm)</span><span>${Math.round(
                ob.x * 100
              )}</span></div>
              <input type="range" min="-1.3" max="1.3" step="0.05" value="${ob.x}" data-obs-prop="x" />
            </div>
            <div class="slider-row">
              <div style="display:flex;justify-content:space-between;font-size:12px"><span>前后 (cm)</span><span>${Math.round(
                ob.z * 100
              )}</span></div>
              <input type="range" min="-1.3" max="1.3" step="0.05" value="${ob.z}" data-obs-prop="z" />
            </div>
            ${
              isRound
                ? `
              <div class="slider-row">
                <div style="display:flex;justify-content:space-between;font-size:12px"><span>直径 (cm)</span><span>${Math.round(
                  (ob.r || 0.1) * 200
                )}</span></div>
                <input type="range" min="0.06" max="0.25" step="0.01" value="${ob.r || 0.1}" data-obs-prop="r" />
              </div>
            `
                : `
              <div class="slider-row">
                <div style="display:flex;justify-content:space-between;font-size:12px"><span>长度 (cm)</span><span>${Math.round(
                  (ob.w || 0.28) * 100
                )}</span></div>
                <input type="range" min="0.12" max="0.7" step="0.02" value="${ob.w || 0.28}" data-obs-prop="w" />
              </div>
              <div class="slider-row">
                <div style="display:flex;justify-content:space-between;font-size:12px"><span>旋转 (°)</span><span>${
                  ob.rotDeg || 0
                }°</span></div>
                <input type="range" min="-90" max="90" step="5" value="${ob.rotDeg || 0}" data-obs-prop="rotDeg" />
              </div>
            `
            }
            <div style="display:flex;gap:8px;margin-top:16px">
              <button class="nav-btn" style="flex:1" data-action="reset-obstacles">重置</button>
              <button class="nav-btn primary" style="flex:1" data-action="close-modals">保存</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function drawEditorCanvas() {
  const c = document.getElementById('editor-arena-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width;
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, W, W);
  ctx.strokeStyle = '#E5DFD2';
  for (let i = 1; i < 6; i++) {
    const p = (W / 6) * i;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, W); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(W, p); ctx.stroke();
  }
  const toPx = (m) => ((m + 1.5) / 3.0) * W;
  state.obstacles.forEach((ob, idx) => {
    ctx.save();
    ctx.translate(toPx(ob.x), toPx(ob.z));
    ctx.rotate(-(ob.rotDeg || 0) * (Math.PI / 180));
    ctx.fillStyle = ob.color;
    ctx.strokeStyle = idx === state.selectedObstacleIdx ? '#1e3a5c' : 'transparent';
    ctx.lineWidth = 2.5;
    if (ob.kind === 'can' || ob.kind === 'pot') {
      const r = ((ob.r || 0.1) / 3.0) * W;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      if (idx === state.selectedObstacleIdx) ctx.stroke();
    } else {
      const pw = ((ob.w || 0.28) / 3.0) * W;
      const pd = ((ob.d || 0.22) / 3.0) * W;
      ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
      if (idx === state.selectedObstacleIdx) ctx.strokeRect(-pw / 2, -pd / 2, pw, pd);
    }
    ctx.restore();
  });
}

function renderSettingsModal() {
  if (!state.showSettingsModal) return '';
  const isHttps = window.location.protocol === 'https:';
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="width:min(460px,92vw)">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <h3 style="font-size:16px;font-weight:900">设置</h3>
          <button class="sq-btn" data-action="close-modals">✕</button>
        </div>
        <div class="section-label">驾驶步骤连接到</div>
        <label class="checklist-item" data-action="set-connect-target" data-target="sim">
          <input type="radio" name="conn" ${state.connectTarget === 'sim' ? 'checked' : ''} />
          <div>
            <div style="font-weight:800">模拟器</div>
            <div style="font-size:12px;color:var(--ink-muted)">在测试场地中驾驶一辆模拟小车 — 无需硬件。</div>
          </div>
        </label>
        <label class="checklist-item" data-action="set-connect-target" data-target="esp32_ws">
          <input type="radio" name="conn" ${state.connectTarget === 'esp32_ws' ? 'checked' : ''} />
          <div style="width:100%">
            <div style="font-weight:800">真实小车（ESP32 Wi-Fi）</div>
            <input type="text" value="${
              state.wsAddress
            }" style="width:100%;margin-top:6px;padding:5px 8px;border:1px solid var(--border);border-radius:6px;font-family:monospace" readonly />
            ${
              isHttps
                ? `<div style="color:var(--danger);font-size:11.5px;margin-top:5px">HTTPS 页面下需本地运行 http://127.0.0.1:5188 才能向小车打开明文 ws:// 连接。</div>`
                : ''
            }
          </div>
        </label>
        <div class="section-label">显示与声音</div>
        <label class="checklist-item" data-action="toggle-sound">
          <input type="checkbox" ${state.soundEnabled ? 'checked' : ''} />
          <span>通过扬声器播放蜂鸣器声音</span>
        </label>
        <label class="checklist-item" data-action="toggle-beam">
          <input type="checkbox" ${state.showBeam ? 'checked' : ''} />
          <span>显示超声波波束</span>
        </label>
        <label class="checklist-item" data-action="toggle-follow">
          <input type="checkbox" ${state.cameraFollow ? 'checked' : ''} />
          <span>摄像机跟随小车</span>
        </label>
      </div>
    </div>
  `;
}

function renderUI() {
  const lesson = ROVER_LESSONS[state.step - 1];
  const nextLesson = ROVER_LESSONS[state.step];

  const headerEl = document.getElementById('top-header');
  if (headerEl) {
    headerEl.innerHTML = `
      <div class="brand-area">
        <div class="brand-logo" data-action="goto-step" data-step="1">
          <span class="brand-badge">🛞</span>
          <span>ROVER LAB · 四驱避障车基准实训</span>
        </div>
        <div class="course-nav-pills">
          <a class="course-pill" href="./humidifier.html">💧 第 01 课 · 加湿器</a>
          <a class="course-pill" href="./windmill.html">🌬 第 02 课 · 风力风车</a>
          <span class="course-pill active">🚗 基准课 · 避障车</span>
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
    overlayEl.innerHTML = `
      <div class="stage-corner-title">
        <div class="corner-icon">${state.step === 10 ? '🛞' : '🔧'}</div>
        <div>
          <div class="corner-h1">${
            state.step === 10
              ? '测试场地 <span style="font-size:11.5px;background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;margin-left:6px">● 模拟器</span>'
              : '工作台'
          }</div>
          <div class="corner-sub">${
            state.step === 10
              ? '用 W A S D 或右侧的控件驾驶'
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
          <div class="tele-card ${state.drive.distanceCm < 22 ? 'danger' : ''}" id="tele-dist-card">
            <div class="tele-label">距离</div>
            <div class="tele-val" id="tele-dist">${state.drive.distanceCm.toFixed(1)} cm</div>
          </div>
          <div class="tele-card">
            <div class="tele-label">速度</div>
            <div class="tele-val" id="tele-speed">${state.drive.speedPct} %</div>
          </div>
          <div class="tele-card">
            <div class="tele-label">模式</div>
            <div class="tele-val" id="tele-mode">${
              state.drive.mode === 'auto' ? '自动' : state.drive.mode === 'stop' ? '停止' : '手动'
            }</div>
          </div>
          <div class="tele-card">
            <div class="tele-label">舵机</div>
            <div class="tele-val" id="tele-servo">${Math.round(state.drive.servoDeg)}°</div>
          </div>
        </div>

        <div class="minimap-card">
          <canvas id="minimap-canvas" class="minimap-canvas" width="174" height="174"></canvas>
          <div class="minimap-footer">
            <span>场地 · 3 × 3 M</span>
            <button class="mini-btn" data-action="open-arena-editor" title="自定义场地">✎</button>
          </div>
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
          state.step >= 2 && state.step <= 9
            ? `<button class="sq-btn ${
                state.exploded ? 'active' : ''
              }" data-action="toggle-explode" title="爆炸视图 (E)">❖</button>`
            : ''
        }
        ${
          state.step === 10
            ? `<button class="sq-btn ${
                state.chaseCam ? 'active' : ''
              }" data-action="toggle-chase" title="追随视角：从后方跟随小车 (C)">🎥</button>`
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
          : `<button class="nav-btn primary" data-action="reset-rover">重新开始 ↺</button>`
      }
    `;
  }

  const stripEl = document.getElementById('bottom-strip');
  if (stripEl) {
    stripEl.innerHTML = ROVER_LESSONS.map((ls) => {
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
    modalRoot.innerHTML = renderArenaEditorModal() + renderSettingsModal();
    if (state.showArenaEditorModal) drawEditorCanvas();
  }

  if (state.step === 10) drawMiniMapCanvas();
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
    if (!partId || state.step >= 9) {
      tipEl.style.display = 'none';
      return;
    }
    const spec = ROVER_PARTS.find((p) => p.id === partId);
    if (!spec) {
      tipEl.style.display = 'none';
      return;
    }
    const title = spec.hoverTag || spec.shortTag || spec.name;
    if (tipEl.getAttribute('data-pid') !== partId) {
      tipEl.setAttribute('data-pid', partId);
      tipEl.innerHTML = `<div class="hover-tip-title">${title}</div><div class="hover-tip-sub">点击查看</div>`;
    }
    tipEl.style.display = 'block';
    tipEl.style.left = `${Math.round(lx + 14)}px`;
    tipEl.style.top = `${Math.round(ly - 16)}px`;
  };

  const mountEl = document.getElementById('three-mount');
  sceneCtrl = new RoverSceneController(mountEl, {
    onPartClick: (partId) => {
      state.inspectedPartId = partId;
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
              (state.timelinePhase === 'build' && idx === state.activeActIndex)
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
    onTimelineChange: ({ phase, actIndex, isDone, animPlaying }) => {
      state.timelinePhase = phase;
      state.activeActIndex = actIndex;
      state.isAnimDone = isDone;
      state.animPlaying = animPlaying;

      // 轻量原地同步右侧「你需要」导览黄底、「操作步骤 ①②③」当前黄圆圈及右上角 ▶/⏸ 图标，绝不打断鼠标悬停！
      const animBtn = document.getElementById('btn-toggle-anim');
      if (animBtn) {
        animBtn.textContent = animPlaying && !isDone ? '⏸' : '▶';
      }
      const isIntro = phase === 'intro' && state.step >= 2 && state.step <= 7;
      document.querySelectorAll('.needed-row').forEach((el) => {
        el.classList.toggle('is-intro', isIntro);
      });
      document.querySelectorAll('[data-step-act-idx]').forEach((el) => {
        const idx = Number(el.getAttribute('data-step-act-idx'));
        el.classList.toggle('is-now', phase === 'build' && idx === actIndex);
      });
      document.querySelectorAll('[data-pin-act-idx]').forEach((el) => {
        const idx = Number(el.getAttribute('data-pin-act-idx'));
        const wid = el.getAttribute('data-wire-id');
        el.classList.toggle(
          'active',
          state.hoveredWireId === wid || (phase === 'build' && idx === actIndex)
        );
      });
    },
  });

  sceneCtrl.setObstacles(state.obstacles);
  sceneCtrl.setState({ board: state.board, step: state.step });
  state.stepThumbs = sceneCtrl.generateStepThumbnails();
  syncScene();
  renderUI();
  startDriveLoop();

  document.addEventListener('pointerdown', (e) => {
    const dp = e.target.closest('[data-dpad]');
    if (dp) {
      state.drive.mode = 'manual';
      state.drive.dpadCmd = dp.getAttribute('data-dpad');
      renderUI();
    }
  });
  window.addEventListener('pointerup', () => {
    if (state.drive.dpadCmd) state.drive.dpadCmd = null;
  });

  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) {
      state.showSettingsModal = false;
      state.showArenaEditorModal = false;
      renderUI();
      return;
    }

    if (e.target.id === 'editor-arena-canvas') {
      const rect = e.target.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * 3.0 - 1.5;
      const mz = ((e.clientY - rect.top) / rect.height) * 3.0 - 1.5;
      const ob = state.obstacles[state.selectedObstacleIdx];
      if (ob) {
        ob.x = Math.round(mx * 20) / 20;
        ob.z = Math.round(mz * 20) / 20;
        sceneCtrl.setObstacles(state.obstacles);
        renderUI();
      }
      return;
    }

    const floatTag = e.target.closest('.part-float-tag');
    if (floatTag) {
      state.inspectedPartId = floatTag.getAttribute('data-part-id');
      syncScene();
      renderUI();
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
      case 'reset-rover':
        sceneCtrl.resetRoverPose();
        state.drive.mode = 'manual';
        state.drive.servoDeg = 90;
        state.drive.ledOn = false;
        syncScene();
        sceneCtrl.applySceneState({ moveCamera: true });
        addSerialLog('Reset to starting point');
        renderUI();
        break;
      case 'set-board':
        state.board = btn.getAttribute('data-board');
        state.selectedSketchIdx = state.board === 'uno' ? 1 : 0;
        sceneCtrl.setState({ board: state.board });
        state.stepThumbs = sceneCtrl.generateStepThumbnails();
        syncScene();
        renderUI();
        break;
      case 'open-settings':
        state.showSettingsModal = true;
        renderUI();
        break;
      case 'open-arena-editor':
        state.showArenaEditorModal = true;
        renderUI();
        break;
      case 'pick-obstacle':
        state.selectedObstacleIdx = Number(btn.getAttribute('data-idx'));
        renderUI();
        break;
      case 'reset-obstacles':
        state.obstacles = JSON.parse(JSON.stringify(INITIAL_ARENA_OBSTACLES));
        sceneCtrl.setObstacles(state.obstacles);
        renderUI();
        break;
      case 'close-modals':
        state.showSettingsModal = false;
        state.showArenaEditorModal = false;
        renderUI();
        break;
      case 'set-connect-target':
        state.connectTarget = btn.getAttribute('data-target');
        renderUI();
        break;
      case 'toggle-sound':
        state.soundEnabled = !state.soundEnabled;
        renderUI();
        break;
      case 'toggle-beam':
        state.showBeam = !state.showBeam;
        syncScene();
        renderUI();
        break;
      case 'toggle-follow':
        state.cameraFollow = !state.cameraFollow;
        syncScene();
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
        sceneCtrl?.zoom(1);
        break;
      case 'zoom-out':
        sceneCtrl?.zoom(-1);
        break;
      case 'toggle-explode':
        state.exploded = !state.exploded;
        syncScene();
        renderUI();
        break;
      case 'toggle-chase':
        state.chaseCam = !state.chaseCam;
        syncScene();
        renderUI();
        break;
      case 'toggle-anim':
        sceneCtrl?.toggleOrReplayAnim();
        break;
      case 'replay-intro':
        sceneCtrl?.replayIntro();
        break;
      case 'play-act': {
        e.stopPropagation();
        const actIdx = Number(btn.getAttribute('data-act-idx') || 0);
        sceneCtrl?.playAct(actIdx);
        break;
      }
      case 'inspect-wire': {
        const inspectPid = btn.getAttribute('data-inspect-part');
        if (inspectPid) {
          state.inspectedPartId = inspectPid;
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
      case 'focus-parts': {
        e.stopPropagation();
        const ids = (btn.getAttribute('data-focus') || '').split(',').filter(Boolean);
        state.hoveredPartIds = ids;
        syncScene();
        sceneCtrl?.focusOnParts(ids);
        break;
      }
      case 'toggle-check': {
        const id = btn.getAttribute('data-id');
        if (state.checkedItems.has(id)) state.checkedItems.delete(id);
        else state.checkedItems.add(id);
        const ids = (btn.getAttribute('data-focus') || '').split(',').filter(Boolean);
        state.hoveredPartIds = ids;
        syncScene();
        renderUI();
        break;
      }
      case 'select-sketch':
        state.selectedSketchIdx = Number(btn.getAttribute('data-idx'));
        renderUI();
        break;
      case 'select-flow-node': {
        state.selectedFlowNodeId = btn.getAttribute('data-node-id');
        if (state.board === 'uno' && state.selectedSketchIdx === 0) state.selectedSketchIdx = 1;
        renderUI();
        const node = ROVER_FLOWCHART_NODES.find((n) => n.id === state.selectedFlowNodeId);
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
      case 'toggle-auto-quick':
        state.drive.mode = state.drive.mode === 'auto' ? 'manual' : 'auto';
        state.drive.autoPhase = 'cruise';
        state.drive.stuckRefMs = performance.now();
        addSerialLog(`Mode: ${state.drive.mode.toUpperCase()}`);
        renderUI();
        break;
      case 'copy-code': {
        const avail = ROVER_SKETCHES.filter((s) => s.board === state.board);
        const sk = avail[Math.min(state.selectedSketchIdx, avail.length - 1)];
        navigator.clipboard?.writeText(sk.code);
        btn.textContent = '已复制 ✓';
        setTimeout(() => (btn.textContent = '复制'), 1400);
        break;
      }
      case 'download-code': {
        const avail = ROVER_SKETCHES.filter((s) => s.board === state.board);
        const sk = avail[Math.min(state.selectedSketchIdx, avail.length - 1)];
        const blob = new Blob([sk.code], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = sk.filename;
        a.click();
        break;
      }
      case 'set-drive-mode':
        state.drive.mode = btn.getAttribute('data-mode');
        state.drive.autoPhase = 'cruise';
        state.drive.stuckRefMs = performance.now();
        addSerialLog(`Mode: ${state.drive.mode.toUpperCase()}`);
        renderUI();
        break;
      case 'stop-rover':
        state.drive.mode = 'stop';
        state.drive.dpadCmd = null;
        addSerialLog('Mode: STOP');
        renderUI();
        break;
      case 'toggle-led':
        state.drive.ledOn = !state.drive.ledOn;
        addSerialLog(`LED: ${state.drive.ledOn ? 'ON' : 'OFF'}`);
        syncScene();
        renderUI();
        break;
      case 'toggle-buzzer':
        state.drive.buzzerOn = !state.drive.buzzerOn;
        if (state.drive.buzzerOn) playBuzzerBeep(2200, 0.22);
        addSerialLog(`Buzzer: ${state.drive.buzzerOn ? 'ON' : 'OFF'}`);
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
    if (act === 'speed-slider') {
      state.drive.speedPct = Number(e.target.value);
      renderUI();
    } else if (act === 'servo-slider') {
      state.drive.servoDeg = Number(e.target.value);
      syncScene();
      renderUI();
    } else if (e.target.hasAttribute('data-obs-prop')) {
      const prop = e.target.getAttribute('data-obs-prop');
      const ob = state.obstacles[state.selectedObstacleIdx];
      if (ob) {
        ob[prop] = Number(e.target.value);
        sceneCtrl.setObstacles(state.obstacles);
        renderUI();
      }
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
    if (state.step === 10 && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
      state.drive.mode = 'manual';
      state.drive.keys.add(k);
      return;
    }
    if (state.step === 10 && e.key === ' ') {
      e.preventDefault();
      state.drive.mode = 'stop';
      state.drive.keys.clear();
      renderUI();
      return;
    }
    if (state.step === 10 && ['1', '2', '3'].includes(k)) {
      state.drive.mode = k === '1' ? 'manual' : k === '2' ? 'auto' : 'stop';
      state.drive.autoPhase = 'cruise';
      state.drive.stuckRefMs = performance.now();
      renderUI();
    } else if (state.step === 10 && k === 'l') {
      state.drive.ledOn = !state.drive.ledOn;
      syncScene();
      renderUI();
    } else if (state.step === 10 && k === 'b') {
      playBuzzerBeep(2200, 0.16);
    } else if (state.step === 10 && k === 'c') {
      state.chaseCam = !state.chaseCam;
      syncScene();
      renderUI();
    } else if (e.key === 'Escape') {
      state.inspectedPartId = null;
      state.flowExpanded = false;
      state.showSettingsModal = false;
      state.showArenaEditorModal = false;
      syncScene();
      renderUI();
    } else if (k === 'e' && state.step >= 2 && state.step <= 9) {
      state.exploded = !state.exploded;
      syncScene();
      renderUI();
    } else if (e.key === 'ArrowRight' && state.step < 10) {
      setStep(state.step + 1);
    } else if (e.key === 'ArrowLeft' && state.step > 1) {
      setStep(state.step - 1);
    }
  });

  window.addEventListener('keyup', (e) => {
    state.drive.keys.delete(e.key.toLowerCase());
  });
}

mountApp();
