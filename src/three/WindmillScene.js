import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { WINDMILL_PARTS, WINDMILL_WIRING } from '../data/windmillCourse.js';
import {
  buildEsp32DevKitV1,
  buildEsp32ExpansionBoard,
  buildEsp32WithShield,
  buildHeatShrinkTube,
  buildHexStandoff,
  buildM3Screw,
  buildMorphablePinLead,
  buildMorphableWireTube,
  buildSensorShieldV5Only,
  buildUnoBoardOnly,
  buildUnoWithShield,
  getControllerPinLocal,
} from './PartBuilders.js';
import {
  buildActiveBuzzer,
  buildDcScrewPlug,
  buildDupontRibbon20,
  buildEsp32DividerKnolling,
  buildEsp32NpnKnolling,
  buildFastenerKitKnolling,
  buildHookupCoils,
  buildModeButtonModule,
  buildSlidePowerSwitch,
} from './HumidifierPartBuilders.js';
import {
  WINDMILL_COORDS,
  buildBenchCapDividerHarness,
  buildBenchWindBuzzerHarness,
  buildDcGeneratorAssembly,
  buildHallRpmSensor,
  buildLedStreetlamp,
  buildMosfetBrakeModule,
  buildRectifierBoostPcb,
  buildSupercapBank,
  buildTailVaneAssembly,
  buildThreeBladeRotor,
  buildVoltageSensorModule,
  buildWindmillDeck,
  buildWindmillOledWithCradle,
  buildWindmillStandoffKit,
  buildWs2812PowerBar,
} from './WindmillPartBuilders.js';

const ACRYLIC_PART_IDS = new Set(['bottom-deck', 'mid-deck', 'tower-brace']);
const UP_AXIS = new THREE.Vector3(0, 1, 0);

const PAPER_GRID_VERT = `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const PAPER_GRID_FRAG = `
  uniform vec3 uColor;
  uniform vec3 uCenter;
  uniform float uCell;
  uniform float uRadius;
  uniform float uOpacity;
  varying vec3 vWorld;

  float gridLine(vec2 p, float cell, float width) {
    vec2 c = p / cell;
    vec2 g = abs(fract(c - 0.5) - 0.5) / fwidth(c);
    float l = min(g.x, g.y);
    return 1.0 - smoothstep(width - 0.5, width + 0.5, l);
  }

  void main() {
    vec2 p = vWorld.xz;
    float minor = gridLine(p, uCell, 0.58);
    float d = length((p - uCenter.xz) * vec2(0.85, 1.0));
    float fade = 1.0 - smoothstep(uRadius * 0.35, uRadius, d);
    float a = minor * fade * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

const STEP_INTRO_SPECS = {
  2: {
    consumedBefore: [],
    standoffsRem: { s136: 4, s26: 4, s10: 4 },
    screwsRem: 16,
    jumpersRem: 20,
    circleClusters: () => [
      ['bottom-deck', 'mid-deck'],
      ['tower-brace'],
      ['m3-standoffs', 'm3-fasteners'],
    ],
  },
  3: {
    consumedBefore: ['bottom-deck', 'mid-deck', 'tower-brace'],
    standoffsRem: { s136: 0, s26: 0, s10: 4 },
    screwsRem: 8,
    jumpersRem: 20,
    circleClusters: () => [
      ['dc-generator', 'rotor-blades', 'tail-vane'],
      ['hookup-wires'],
    ],
  },
  4: {
    consumedBefore: ['bottom-deck', 'mid-deck', 'tower-brace', 'dc-generator', 'rotor-blades', 'tail-vane'],
    standoffsRem: { s136: 0, s26: 0, s10: 4 },
    screwsRem: 8,
    jumpersRem: 20,
    circleClusters: () => [['rectifier-module', 'supercap-bank', 'mosfet-load'], ['hookup-wires']],
  },
  5: {
    consumedBefore: [
      'bottom-deck', 'mid-deck', 'tower-brace', 'dc-generator', 'rotor-blades', 'tail-vane',
      'rectifier-module', 'supercap-bank', 'mosfet-load',
    ],
    standoffsRem: { s136: 0, s26: 0, s10: 4 },
    screwsRem: 8,
    jumpersRem: 20,
    circleClusters: (board) =>
      board === 'esp32'
        ? [['esp32-shield', 'esp32-devkit'], ['m3-standoffs', 'm3-fasteners']]
        : [['uno-board', 'uno-shield'], ['m3-standoffs', 'm3-fasteners']],
  },
  6: {
    consumedBefore: [
      'bottom-deck', 'mid-deck', 'tower-brace', 'dc-generator', 'rotor-blades', 'tail-vane',
      'rectifier-module', 'supercap-bank', 'mosfet-load',
      'uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit', 'm3-standoffs', 'm3-fasteners',
    ],
    standoffsRem: { s136: 0, s26: 0, s10: 0 },
    screwsRem: 0,
    jumpersRem: 20,
    circleClusters: () => [
      ['voltage-sensor', 'rpm-sensor'],
      ['oled-screen', 'rgb-gauge', 'mode-button'],
      ['led-streetlamp'],
    ],
  },
  7: {
    consumedBefore: [
      'bottom-deck', 'mid-deck', 'tower-brace', 'dc-generator', 'rotor-blades', 'tail-vane',
      'rectifier-module', 'supercap-bank', 'mosfet-load',
      'uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit', 'm3-standoffs', 'm3-fasteners',
      'voltage-sensor', 'rpm-sensor', 'oled-screen', 'rgb-gauge', 'mode-button', 'led-streetlamp',
    ],
    standoffsRem: { s136: 0, s26: 0, s10: 0 },
    screwsRem: 0,
    jumpersRem: 20,
    circleClusters: (board) => [
      ['power-switch', 'dc-plug', 'hookup-wires'],
      ['active-buzzer'],
      ...(board === 'esp32' ? [['esp32-divider', 'esp32-npn']] : []),
      ['dupont-wires-20'],
    ],
  },
};

/** 摄影棚长焦机位 (FOV = 20°)：兼顾 230 mm 高空风轮全景与甲板微距插针！ */
const WORKBENCH_CAM_PRESETS = {
  2: { pos: [-3.95, 3.75, 7.65], tgt: [-0.08, 0.72, 0.0] },
  3: { pos: [-4.25, 4.15, 8.15], tgt: [-0.28, 1.05, 0.02] },
  4: { pos: [-4.35, 4.15, 6.45], tgt: [-0.04, 0.46, 0.02] },
  5: { pos: [4.25, 4.35, 5.75], tgt: [0.22, 0.48, 0.0] },
  6: { pos: [3.65, 4.25, 8.25], tgt: [0.02, 0.88, 0.04] },
  7: { pos: [4.85, 5.55, 6.25], tgt: [0.46, 0.46, 0.02] }, // 框入右侧 DC 汇流 + 切割垫预焊热缩组
  8: { pos: [2.45, 6.85, 5.95], tgt: [0.14, 0.62, 0.02] }, // 高俯视清晰检视全部 7 路排线 + 穿塔霍尔线
  9: { pos: [3.85, 4.15, 8.25], tgt: [-0.02, 0.96, 0.02] }, // 成品定妆 3/4 全景
  10: { pos: [3.55, 4.05, 8.55], tgt: [-0.06, 1.02, 0.04] }, // 第 10 步风洞全景（风轮+风流+路灯+OLED 同框！）
};

function easeOutCubic(x) {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

export class WindmillSceneController {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onPartClick = callbacks.onPartClick || (() => {});
    this.onPartHover = callbacks.onPartHover || (() => {});
    this.onLabelsUpdate = callbacks.onLabelsUpdate || (() => {});
    this.onTimelineChange = callbacks.onTimelineChange || (() => {});

    this.step = 1;
    this.board = 'esp32';
    this.exploded = false;
    this.explodeFactor = 0;
    this.animPlaying = true;
    this.animSpeed = 1;

    this.introDuration = 2.15;
    this.actDuration = 1.50;
    this.timelineElapsed = 0;
    this.singleActTarget = null;
    this.restoreAllAfterSingleAct = false;
    this.savedElapsedBeforeSingleAct = 0;
    this.timelinePhase = 'done';
    this.activeActIndex = -1;
    this.lastNotifiedSig = '';

    this.highlightedPartIds = new Set();
    this.panelFocusPartIds = new Set();
    this.highlightedWireId = null;
    this.canvasHoveredWireId = null;

    this.xrayFocusMat = new THREE.MeshStandardMaterial({
      color: '#C9D2DC',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      roughness: 1.0,
    });

    // Step 10 实时风洞与储能物理状态
    this.simState = {
      windMs: 6.8,
      rpm: 520,
      genV: 5.8,
      powerMw: 420,
      capPct: 68,
      mode: 1, // 0:纯储能, 1:自动并网路灯, 2:满载亮灯, 3:手动电子刹车
      lampLevel: 0.85,
      brakeAlarm: false,
      pitchFault: false,
    };
    this.bladePitchLerp = 0; // 0 = 18° 最佳攻角, 1 = 65° 失速故障攻角
    this.rotorAngle = 0;

    this.partGroups = new Map();
    this.knollingGroups = new Map();
    this.knollingLabelAnchors = new Map();
    this.wiringSets = { esp32: null, uno: null };
    this.assembledRaycastRoots = [];
    this.introCircleTubes = [];
    this.introNeededSet = new Set();
    this.windStreaks = [];
    this.disposed = false;

    this._initThree();
    this._buildWorkbench();
    this._buildKnollingParts();
    this._buildAssembledWindmill();
    this._buildWindTunnelStreamlines();
    this._bindEvents();
    this.applySceneState({ resetAnim: false, moveCamera: true });
    this._animate();
  }

  _initThree() {
    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 620;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#F8F5EC');

    this.camera = new THREE.PerspectiveCamera(20, w / h, 0.15, 160);
    this.camera.position.set(0.0, 16.6, 10.4);
    this.targetCamPos = new THREE.Vector3(0.0, 16.6, 10.4);
    this.targetLookAt = new THREE.Vector3(0, 0.02, -0.02);
    this.camAnimating = false;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.75;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 34;
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(86);
    this.controls.addEventListener('start', () => {
      this.camAnimating = false;
    });

    const hemi = new THREE.HemisphereLight('#FFFCE2', '#D8CFC8', 0.9);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight('#FFF6E6', 2.1);
    this.keyLight.position.set(-4.2, 13.6, 5.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 36;
    const d = 5.6;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.radius = 5;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.016;
    this.scene.add(this.keyLight, this.keyLight.target);

    const coolFill = new THREE.DirectionalLight('#E8F1FF', 0.7);
    coolFill.position.set(7.5, 5.5, -7.2);
    const rimLight = new THREE.DirectionalLight('#FFFFFF', 0.5);
    rimLight.position.set(8.5, 7.2, 4.0);
    this.scene.add(coolFill, rimLight);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();
  }

  _createCuttingMatTexture(widthCm = 50, heightCm = 34) {
    const px = 36;
    const canvas = document.createElement('canvas');
    canvas.width = widthCm * px;
    canvas.height = heightCm * px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#2F5B4F';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let c = 0; c <= widthCm; c++) {
      const isMajor = c % 5 === 0;
      ctx.strokeStyle = isMajor ? 'rgba(232, 240, 228, 0.34)' : 'rgba(232, 240, 228, 0.13)';
      ctx.lineWidth = isMajor ? 2.4 : 1.1;
      ctx.beginPath(); ctx.moveTo(c * px, 0); ctx.lineTo(c * px, canvas.height); ctx.stroke();
    }
    for (let r = 0; r <= heightCm; r++) {
      const isMajor = r % 5 === 0;
      ctx.strokeStyle = isMajor ? 'rgba(232, 240, 228, 0.34)' : 'rgba(232, 240, 228, 0.13)';
      ctx.lineWidth = isMajor ? 2.4 : 1.1;
      ctx.beginPath(); ctx.moveTo(0, r * px); ctx.lineTo(canvas.width, r * px); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(232, 240, 228, 0.46)';
    ctx.font = '600 22px "Arial Narrow", monospace';
    for (let c = 5; c < widthCm; c += 5) {
      ctx.fillText(String(c), c * px + 5, 24);
      ctx.fillText(String(c), c * px + 5, canvas.height - 10);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer?.capabilities?.getMaxAnisotropy?.() || 16;
    return tex;
  }

  _createSoftShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(0, 0, 0, 1.0)');
    g.addColorStop(0.45, 'rgba(0, 0, 0, 0.55)');
    g.addColorStop(0.75, 'rgba(0, 0, 0, 0.15)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  _buildWorkbench() {
    this.paperGridUniforms = {
      uColor: { value: new THREE.Color('#B3ADA0') },
      uCenter: { value: new THREE.Vector3(0, 0, 0) },
      uCell: { value: 0.5 },
      uRadius: { value: 14.0 },
      uOpacity: { value: 0.34 },
    };
    const gridPlane = new THREE.PlaneGeometry(42, 42);
    gridPlane.rotateX(-Math.PI / 2);
    this.floorGrid = new THREE.Mesh(
      gridPlane,
      new THREE.ShaderMaterial({
        vertexShader: PAPER_GRID_VERT,
        fragmentShader: PAPER_GRID_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: this.paperGridUniforms,
      })
    );
    this.floorGrid.position.y = -0.002;
    this.floorGrid.renderOrder = -2;
    this.scene.add(this.floorGrid);

    const shadowFloor = new THREE.Mesh(
      gridPlane,
      new THREE.ShadowMaterial({ color: '#3A2F28', opacity: 0.24, depthWrite: false })
    );
    shadowFloor.position.y = -0.001;
    shadowFloor.receiveShadow = true;
    shadowFloor.renderOrder = -1;
    this.scene.add(shadowFloor);

    const sideMat = new THREE.MeshStandardMaterial({ color: '#24473E', roughness: 0.92, envMapIntensity: 0.15 });
    const texLarge = this._createCuttingMatTexture(50, 34);
    this.matLarge = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.012, 6.6), [
      sideMat, sideMat,
      new THREE.MeshStandardMaterial({ map: texLarge, roughness: 0.92, envMapIntensity: 0.22 }),
      sideMat, sideMat, sideMat,
    ]);
    this.matLarge.position.set(0, -0.005, -0.05);
    this.matLarge.receiveShadow = true;
    this.scene.add(this.matLarge);

    const texSmall = this._createCuttingMatTexture(38, 30);
    this.matSmall = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.012, 3.2), [
      sideMat, sideMat,
      new THREE.MeshStandardMaterial({ map: texSmall, roughness: 0.92, envMapIntensity: 0.22 }),
      sideMat, sideMat, sideMat,
    ]);
    this.matSmall.position.set(0.32, -0.005, 0.0);
    this.matSmall.receiveShadow = true;
    this.scene.add(this.matSmall);

    this.introCirclesGroup = new THREE.Group();
    this.scene.add(this.introCirclesGroup);
  }

  _isolateAndTagTree(root, partId) {
    root.userData.partId = partId;
    root.traverse((c) => {
      c.userData.partId = partId;
      if (c.isMesh) {
        let suppressShadow = Boolean(c.userData.noShadow || root.userData.noShadow || ACRYLIC_PART_IDS.has(partId));
        if (!suppressShadow && c.geometry) {
          c.geometry.computeBoundingSphere();
          if ((c.geometry.boundingSphere?.radius || 0) < 0.038) suppressShadow = true;
        }
        c.castShadow = !suppressShadow;
        c.receiveShadow = !ACRYLIC_PART_IDS.has(partId) && !c.userData.noShadow;
        if (Array.isArray(c.material)) c.material = c.material.map((m) => m.clone());
        else if (c.material) c.material = c.material.clone();
        c.userData.origMaterial = c.material;
      }
    });
  }

  /** 步骤 1 与 Phase 1 全 24 件独立散件对称平铺阵列（四边留白、白签零重叠！） */
  _buildKnollingParts() {
    this.knollingRoot = new THREE.Group();
    this.scene.add(this.knollingRoot);

    const addKit = (id, node, pos, labelOffset = [0, 0.05, 0.42]) => {
      node.position.set(pos[0], pos[1], pos[2]);
      this._isolateAndTagTree(node, id);
      this.knollingRoot.add(node);
      this.knollingGroups.set(id, node);
      this.knollingLabelAnchors.set(
        id,
        new THREE.Vector3(pos[0] + labelOffset[0], pos[1] + labelOffset[1], pos[2] + labelOffset[2])
      );
      return node;
    };

    // Row 1 (顶部 z = -2.02): 底座 + 配电甲板 + 塔腰/机舱板 + 三叶风车轮 + 永磁发电机 + 尾舵
    addKit('bottom-deck', buildWindmillDeck('bottom'), [-3.65, 0.020, -2.02], [0, 0.04, 0.80]);
    addKit('mid-deck', buildWindmillDeck('mid'), [-1.62, 0.002, -2.02], [0, 0.04, 0.80]);

    const bracePair = new THREE.Group();
    const b1 = buildWindmillDeck('tower-brace');
    b1.position.set(-0.42, 0, 0);
    const b2 = buildWindmillDeck('nacelle');
    b2.position.set(0.42, 0, 0);
    bracePair.add(b1, b2);
    addKit('tower-brace', bracePair, [0.46, 0.002, -2.02], [0, 0.04, 0.56]);

    const kRotor = buildThreeBladeRotor();
    kRotor.rotation.x = -Math.PI / 2;
    addKit('rotor-blades', kRotor, [2.15, 0.04, -2.02], [0, 0.04, 0.80]);

    const kGen = buildDcGeneratorAssembly();
    addKit('dc-generator', kGen, [3.38, 0.002, -2.02], [0, 0.04, 0.48]);

    const kTail = buildTailVaneAssembly();
    kTail.rotation.z = Math.PI / 2;
    addKit('tail-vane', kTail, [4.25, 0.08, -1.86], [0, 0.04, 0.36]);

    // Row 2 (中排 z = -0.15): 整流板 + 法拉电容 + MOSFET + 电压板 + 主控双板 + 屏显/按键/功率条/测速/路灯
    addKit('rectifier-module', buildRectifierBoostPcb(), [-3.95, 0.002, -0.22], [0, 0.04, 0.30]);
    addKit('supercap-bank', buildSupercapBank(), [-3.18, 0.002, -0.22], [0, 0.04, 0.30]);
    addKit('mosfet-load', buildMosfetBrakeModule(), [-2.35, 0.002, -0.22], [0, 0.04, 0.30]);
    addKit('voltage-sensor', buildVoltageSensorModule(), [-1.58, 0.002, -0.22], [0, 0.04, 0.28]);

    addKit('esp32-shield', buildEsp32ExpansionBoard(), [-0.52, 0.002, -0.28], [0, 0.04, 0.42]);
    addKit('esp32-devkit', buildEsp32DevKitV1(false), [-0.52, 0.002, 0.46], [0, 0.04, 0.28]);
    addKit('uno-board', buildUnoBoardOnly(), [-0.52, 0.002, -0.28], [0, 0.04, 0.42]);
    addKit('uno-shield', buildSensorShieldV5Only(), [-0.52, 0.002, 0.46], [0, 0.04, 0.42]);

    addKit('oled-screen', buildWindmillOledWithCradle(), [0.72, 0.002, -0.20], [0, 0.04, 0.34]);
    addKit('mode-button', buildModeButtonModule(), [1.46, 0.002, -0.20], [0, 0.04, 0.28]);
    addKit('rgb-gauge', buildWs2812PowerBar(), [2.28, 0.002, -0.20], [0, 0.04, 0.28]);
    addKit('rpm-sensor', buildHallRpmSensor(), [3.12, 0.015, -0.20], [0, 0.04, 0.28]);

    const kLamp = buildLedStreetlamp();
    kLamp.rotation.z = Math.PI / 2;
    addKit('led-streetlamp', kLamp, [4.22, 0.08, -0.22], [-0.32, 0.04, 0.34]);

    // Row 3 (底排 z = +1.62): 开关 + DC 插头 + 蜂鸣器 + ESP32 保护件 + 12× 铜柱 + 16× 螺丝 + 输电线 + 20× 杜邦线
    addKit('power-switch', buildSlidePowerSwitch(), [-3.90, 0.002, 1.56], [0, 0.04, 0.26]);
    addKit('dc-plug', buildDcScrewPlug(), [-3.15, 0.002, 1.56], [0, 0.04, 0.28]);
    addKit('active-buzzer', buildActiveBuzzer(), [-2.42, 0.002, 1.56], [0, 0.04, 0.26]);
    addKit('esp32-divider', buildEsp32DividerKnolling(), [-1.68, 0.002, 1.56], [0, 0.04, 0.26]);
    addKit('esp32-npn', buildEsp32NpnKnolling(), [-0.95, 0.002, 1.56], [0, 0.04, 0.26]);

    this.knollingStandoffs = addKit('m3-standoffs', buildWindmillStandoffKit(), [0.35, 0.002, 1.62], [0.02, 0.04, 0.44]);
    this.knollingFasteners = addKit('m3-fasteners', buildFastenerKitKnolling(), [1.62, 0.002, 1.62], [0, 0.04, 0.36]);
    addKit('hookup-wires', buildHookupCoils(), [2.42, 0.002, 1.62], [0, 0.04, 0.34]);
    this.knollingJumpers = addKit('dupont-wires-20', buildDupontRibbon20(), [3.62, 0.002, 1.68], [0, 0.04, 0.44]);
  }

  _getCtrlPinWorld(board, pinName, rowType = 'S') {
    const local = getControllerPinLocal(board, pinName, rowType);
    const { ctrlCenter, ctrlPcbY } = WINDMILL_COORDS;
    return new THREE.Vector3(ctrlCenter.x - local.x, ctrlPcbY + local.y, ctrlCenter.z - local.z);
  }

  /** 构建整座 1:1 毫米级风力发电站 + 穿塔连续主电缆 + 7 路动态形变排线 */
  _buildAssembledWindmill() {
    this.assembledRoot = new THREE.Group();
    this.scene.add(this.assembledRoot);

    const C = WINDMILL_COORDS;

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 1.85),
      new THREE.MeshBasicMaterial({
        map: this._createSoftShadowTexture(),
        color: '#2A221C',
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, 0.002, 0);
    contactShadow.userData.noShadow = true;
    contactShadow.userData.noPick = true;
    this.assembledRoot.add(contactShadow);

    const registerPart = (id, node, homePos, explodeOffset = [0, 0, 0]) => {
      node.position.set(homePos[0], homePos[1], homePos[2]);
      node.userData.homePos = new THREE.Vector3(...homePos);
      node.userData.explodeOffset = new THREE.Vector3(...explodeOffset);
      this._isolateAndTagTree(node, id);
      this.assembledRoot.add(node);
      this.partGroups.set(id, node);
      this.assembledRaycastRoots.push(node);
      return node;
    };

    // ===== Step 2: 底座板 + 4×26mm 铜柱 + 配电甲板 + 4×136mm 塔架主柱 + 塔腰抗扭环 + 机舱顶板 =====
    this.bottomDeckObj = registerPart('bottom-deck', buildWindmillDeck('bottom'), [0, C.bottomDeckY, 0], [0, -0.26, 0]);

    const lowerStandoffG = new THREE.Group();
    for (const [cx, cz] of C.cornerStandoffs) {
      const st = buildHexStandoff(C.lowerH);
      st.position.set(cx, C.bottomTopY, cz);
      const bSc = buildM3Screw(0.06);
      bSc.rotation.x = Math.PI;
      bSc.position.set(cx, C.bottomDeckY, cz);
      const tSc = buildM3Screw(0.05);
      tSc.position.set(cx, C.midTopY, cz);
      lowerStandoffG.add(st, bSc, tSc);
    }
    this.lowerStandoffsObj = registerPart('m3-standoffs-lower', lowerStandoffG, [0, 0, 0], [0, -0.10, 0]);
    this.lowerStandoffsObj.traverse((c) => (c.userData.partId = 'm3-standoffs'));

    this.midDeckObj = registerPart('mid-deck', buildWindmillDeck('mid'), [0, C.midDeckY, 0], [0, 0.08, 0]);

    const towerColsG = new THREE.Group();
    for (const [cx, cz] of C.towerColumns) {
      const rod = buildHexStandoff(C.towerH);
      rod.position.set(cx, C.bottomTopY, cz);
      const topSc = buildM3Screw(0.06);
      topSc.position.set(cx, C.nacelleTopY, cz);
      towerColsG.add(rod, topSc);
    }
    this.towerColsObj = registerPart('m3-standoffs-tower', towerColsG, [0, 0, 0], [-0.14, 0.24, 0]);
    this.towerColsObj.traverse((c) => (c.userData.partId = 'm3-standoffs'));

    this.towerBraceObj = registerPart('tower-brace', buildWindmillDeck('tower-brace'), [C.towerCenter.x, C.towerBraceY, C.towerCenter.z], [-0.16, 0.34, 0]);
    this.nacelleDeckObj = registerPart('nacelle-deck', buildWindmillDeck('nacelle'), [C.towerCenter.x, C.nacelleDeckY, C.towerCenter.z], [-0.16, 0.48, 0]);
    this.nacelleDeckObj.traverse((c) => (c.userData.partId = 'tower-brace'));

    // ===== Step 3: 永磁发电机 + 空气动力尾舵 + 三叶扭转风车轮 + 穿塔连续发电主电缆 =====
    this.generatorObj = registerPart('dc-generator', buildDcGeneratorAssembly(), [C.towerCenter.x, C.nacelleTopY, C.towerCenter.z], [-0.16, 0.60, 0]);
    this.tailVaneObj = registerPart('tail-vane', buildTailVaneAssembly(), [C.towerCenter.x, C.hubY, C.towerCenter.z - 0.24], [-0.16, 0.62, -0.28]);
    this.rotorObj = registerPart('rotor-blades', buildThreeBladeRotor(), [C.towerCenter.x, C.hubY, C.rotorHubZ], [-0.16, 0.62, 0.32]);

    // 穿塔连续红黑发电主电缆 (RF-500 尾耳 -> 机舱后槽 -> 塔心导孔直下 -> 配电甲板塔心孔 -> 肖特基整流板 GEN IN 蓝端子!)
    this.genWireGroup = new THREE.Group();
    this.genWireMorphs = [];
    const genSpecs = [
      { hex: '#DC2626', ox: -0.055, slotX: -0.024, termX: -0.140 },
      { hex: '#1B1F27', ox: 0.055, slotX: 0.024, termX: -0.090 },
    ];
    for (const gs of genSpecs) {
      const pLug = new THREE.Vector3(C.towerCenter.x + gs.ox, C.hubY - 0.02, C.towerCenter.z - 0.27);
      const pSlotTop = new THREE.Vector3(C.towerCenter.x + gs.slotX, C.nacelleTopY + 0.02, C.towerCenter.z - 0.24);
      const pSlotBot = new THREE.Vector3(C.towerCenter.x + gs.slotX, C.nacelleDeckY - 0.05, C.towerCenter.z - 0.16);
      const pBrace = new THREE.Vector3(C.towerCenter.x + gs.slotX * 0.7, C.towerBraceY, C.towerCenter.z - 0.02);
      const pMidHole = new THREE.Vector3(C.towerCenter.x + gs.slotX * 0.7, C.midTopY + 0.03, C.towerCenter.z - 0.02);
      const pDeckTurn = new THREE.Vector3(C.towerCenter.x + 0.12 + gs.slotX, C.midTopY + 0.05, C.rectifierPos.z + 0.16);
      const pRectIn = new THREE.Vector3(C.rectifierPos.x + gs.termX, C.midTopY + 0.055, C.rectifierPos.z + 0.105);

      const st0 = [pLug, pSlotTop, pSlotBot, new THREE.Vector3(C.towerCenter.x + gs.slotX, C.towerBraceY + 0.12, C.towerCenter.z - 0.04)];
      const st1 = [pLug, pSlotTop, pSlotBot, pBrace, pMidHole, new THREE.Vector3(C.towerCenter.x + 0.05 + gs.slotX, C.midTopY + 0.12, C.towerCenter.z - 0.12)];
      const st2 = [pLug, pSlotTop, pSlotBot, pBrace, pMidHole, pDeckTurn, pRectIn];
      const morph = buildMorphableWireTube({ stageControlPoints: [st0, st1, st2], hexColor: gs.hex, wireRadius: 0.0086, rings: 56 });
      this.genWireGroup.add(morph.group);
      this.genWireMorphs.push(morph);
    }
    registerPart('wire-gen', this.genWireGroup, [0, 0, 0], [-0.14, 0.34, 0]);

    // ===== Step 4: 肖特基全桥整流板 + 8.0F 法拉超级电容组 + 快充母线 + MOSFET 路灯/刹车模块 =====
    this.rectifierObj = registerPart('rectifier-module', buildRectifierBoostPcb(), [C.rectifierPos.x, C.midTopY, C.rectifierPos.z], [-0.08, 0.24, -0.16]);
    this.supercapObj = registerPart('supercap-bank', buildSupercapBank(), [C.supercapPos.x, C.midTopY, C.supercapPos.z], [-0.08, 0.24, 0.16]);
    this.mosfetObj = registerPart('mosfet-load', buildMosfetBrakeModule(), [C.mosfetPos.x, C.midTopY, C.mosfetPos.z], [0.14, 0.24, -0.16]);

    // 整流板 5V OUT -> 法拉电容组快充红黑母线 (沿中甲板左中走线通道平滑贴板!)
    this.chargeWireGroup = new THREE.Group();
    this.chargeWireMorphs = [];
    for (const cs of [
      { hex: '#DC2626', ox: 0.090, tz: -0.005, laneX: -0.02, yOff: 0.048 },
      { hex: '#1B1F27', ox: 0.140, tz: 0.045, laneX: 0.01, yOff: 0.038 },
    ]) {
      const pOut = new THREE.Vector3(C.rectifierPos.x + cs.ox, C.midTopY + 0.055, C.rectifierPos.z + 0.105);
      const pMid1 = new THREE.Vector3(cs.laneX, C.midTopY + cs.yOff, -0.18);
      const pMid2 = new THREE.Vector3(cs.laneX, C.midTopY + cs.yOff, 0.22);
      const pCap = new THREE.Vector3(C.supercapPos.x + 0.175, C.midTopY + 0.055, C.supercapPos.z + cs.tz);
      const st0 = [pOut.clone().add(new THREE.Vector3(0, 0.20, 0)), pMid1.clone().add(new THREE.Vector3(0, 0.24, 0)), pMid2.clone().add(new THREE.Vector3(0, 0.24, 0)), pCap.clone().add(new THREE.Vector3(0, 0.20, 0))];
      const st1 = [pOut, pMid1, pMid2, pCap];
      const m = buildMorphableWireTube({ stageControlPoints: [st0, st1], hexColor: cs.hex, wireRadius: 0.0086, rings: 46 });
      this.chargeWireGroup.add(m.group);
      this.chargeWireMorphs.push(m);
    }
    registerPart('wire-charge', this.chargeWireGroup, [0, 0, 0], [-0.04, 0.24, 0]);

    // ===== Step 5: 4×10mm 铜柱 + UNO / ESP32 双主板 (绕 Y 旋转 180°) =====
    const ctrlStG = new THREE.Group();
    for (const [sx, sz] of C.ctrlStandoffs) {
      const st = buildHexStandoff(0.10);
      st.position.set(sx, C.midTopY, sz);
      const sc = buildM3Screw(0.05);
      sc.position.set(sx, C.ctrlPcbY + 0.016, sz);
      ctrlStG.add(st, sc);
    }
    this.ctrlStandoffsObj = registerPart('ctrl-standoffs', ctrlStG, [0, 0, 0], [0.08, 0.26, 0]);
    this.ctrlStandoffsObj.traverse((c) => (c.userData.partId = 'm3-standoffs'));

    this.esp32Obj = registerPart('esp32-board', buildEsp32WithShield(), [C.ctrlCenter.x, C.ctrlPcbY, C.ctrlCenter.z], [0.08, 0.34, 0]);
    this.esp32Obj.rotation.y = Math.PI;
    this.esp32Obj.userData.espParts.shield.traverse((c) => (c.userData.partId = 'esp32-shield'));
    this.esp32Obj.userData.espParts.devkit.traverse((c) => (c.userData.partId = 'esp32-devkit'));

    this.unoObj = registerPart('uno-board', buildUnoWithShield(), [C.ctrlCenter.x, C.ctrlPcbY, C.ctrlCenter.z], [0.08, 0.34, 0]);
    this.unoObj.rotation.y = Math.PI;
    this.unoObj.userData.unoParts.uno.traverse((c) => (c.userData.partId = 'uno-board'));
    this.unoObj.userData.unoParts.shield.traverse((c) => (c.userData.partId = 'uno-shield'));

    // ===== Step 6: 机舱霍尔测速 + 0-25V 测功板 + 8 珠功率条 + OLED + 模式按键 + 微型 LED 智慧路灯 + 路灯导线 =====
    this.rpmSensorObj = registerPart('rpm-sensor', buildHallRpmSensor(), [C.rpmSensorPos.x, C.rpmSensorPos.y, C.rpmSensorPos.z], [0.12, 0.62, 0.08]);
    this.voltSensorObj = registerPart('voltage-sensor', buildVoltageSensorModule(), [C.voltagePos.x, C.midTopY, C.voltagePos.z], [0.02, 0.24, -0.18]);
    this.rgbBarObj = registerPart('rgb-gauge', buildWs2812PowerBar(), [C.rgbBarPos.x, C.midTopY, C.rgbBarPos.z], [-0.14, 0.22, 0.24]);
    this.oledObj = registerPart('oled-screen', buildWindmillOledWithCradle(), [C.oledPos.x, C.midTopY, C.oledPos.z], [0.06, 0.24, 0.28]);
    this.buttonObj = registerPart('mode-button', buildModeButtonModule(), [C.buttonPos.x, C.midTopY, C.buttonPos.z], [0.16, 0.24, 0.28]);
    this.lampObj = registerPart('led-streetlamp', buildLedStreetlamp(), [C.lampPos.x, C.midTopY, C.lampPos.z], [0.28, 0.28, 0.22]);

    // MOSFET OUT+/OUT- -> 智慧路灯底座红黑供电线 (沿右外缘贴板)
    this.lampWireGroup = new THREE.Group();
    this.lampWireMorphs = [];
    for (const lw of [
      { hex: '#DC2626', ox: -0.110, laneX: 0.82, yOff: 0.044 },
      { hex: '#1B1F27', ox: -0.060, laneX: 0.85, yOff: 0.036 },
    ]) {
      const pMos = new THREE.Vector3(C.mosfetPos.x + lw.ox, C.midTopY + 0.055, C.mosfetPos.z + 0.105);
      const pMid1 = new THREE.Vector3(lw.laneX, C.midTopY + lw.yOff, -0.24);
      const pMid2 = new THREE.Vector3(lw.laneX, C.midTopY + lw.yOff, 0.28);
      const pLamp = new THREE.Vector3(C.lampPos.x + 0.05, C.midTopY + 0.026, C.lampPos.z - 0.04);
      const st0 = [pMos.clone().add(new THREE.Vector3(0, 0.18, 0)), pMid1.clone().add(new THREE.Vector3(0, 0.22, 0)), pMid2.clone().add(new THREE.Vector3(0, 0.22, 0)), pLamp.clone().add(new THREE.Vector3(0, 0.18, 0))];
      const st1 = [pMos, pMid1, pMid2, pLamp];
      const m = buildMorphableWireTube({ stageControlPoints: [st0, st1], hexColor: lw.hex, wireRadius: 0.0080, rings: 46 });
      this.lampWireGroup.add(m.group);
      this.lampWireMorphs.push(m);
    }
    registerPart('wire-lamp', this.lampWireGroup, [0, 0, 0], [0.24, 0.24, 0.06]);

    // ===== Step 7: 总电源开关 + 绿色 DC 汇流插头（水平推入 + 4 线同步形变）+ 台面预焊热缩组 =====
    this.switchObj = registerPart('power-switch', buildSlidePowerSwitch(), [C.switchPos.x, C.midTopY, C.switchPos.z], [0.24, 0.24, -0.18]);
    this.switchObj.rotation.y = Math.PI / 2;

    this.dcPlugObj = registerPart('dc-plug', buildDcScrewPlug(), [C.ctrlCenter.x + 0.515, C.ctrlPcbY + 0.022, C.ctrlCenter.z], [0.36, 0.34, 0]);
    this.dcPlugObj.userData.espHome = new THREE.Vector3(C.ctrlCenter.x + 0.515, C.ctrlPcbY + 0.022, C.ctrlCenter.z);
    this.dcPlugObj.userData.unoHome = new THREE.Vector3(C.ctrlCenter.x + 0.525, C.ctrlPcbY + 0.022, C.ctrlCenter.z - 0.155);

    this.powerWireGroup = new THREE.Group();
    this.powerWireMorphs = { esp32: [], uno: [] };
    for (const bd of ['esp32', 'uno']) {
      const dcHome = bd === 'esp32' ? this.dcPlugObj.userData.espHome : this.dcPlugObj.userData.unoHome;
      const dcPre = dcHome.clone().add(new THREE.Vector3(0.24, 0, 0));
      const pCapRed = new THREE.Vector3(C.supercapPos.x + 0.175, C.midTopY + 0.055, C.supercapPos.z - 0.005);
      const pCapBlk = new THREE.Vector3(C.supercapPos.x + 0.175, C.midTopY + 0.055, C.supercapPos.z + 0.045);
      const pSwIn = new THREE.Vector3(C.switchPos.x - 0.03, C.midTopY + 0.026, C.switchPos.z + 0.028);
      const pSwOut = new THREE.Vector3(C.switchPos.x - 0.03, C.midTopY + 0.026, C.switchPos.z);
      const pMosVinR = new THREE.Vector3(C.mosfetPos.x - 0.110, C.midTopY + 0.055, C.mosfetPos.z - 0.105);
      const pMosVinB = new THREE.Vector3(C.mosfetPos.x - 0.060, C.midTopY + 0.055, C.mosfetPos.z - 0.105);
      const dcTerm = (pos, isRed) => pos.clone().add(new THREE.Vector3(0.095, 0.048, isRed ? -0.028 : 0.028));

      const grp = new THREE.Group();
      const specs = [
        // 1. 法拉电容 5V+ -> 绕板后 -> 总电源开关
        {
          hex: '#DC2626',
          st0: [pCapRed, new THREE.Vector3(0.06, C.midTopY + 0.04, 0.34), new THREE.Vector3(0.68, C.midTopY + 0.04, 0.34), pSwIn],
          st1: [pCapRed, new THREE.Vector3(0.06, C.midTopY + 0.04, 0.34), new THREE.Vector3(0.68, C.midTopY + 0.04, 0.34), pSwIn],
        },
        // 2. 总开关 -> 绿色 DC 插头 (+)
        {
          hex: '#DC2626',
          st0: [pSwOut, new THREE.Vector3(1.06, C.ctrlPcbY + 0.07, dcPre.z - 0.10), dcTerm(dcPre, true)],
          st1: [pSwOut, new THREE.Vector3(0.96, C.ctrlPcbY + 0.06, dcHome.z - 0.08), dcTerm(dcHome, true)],
        },
        // 3. 法拉电容 GND -> 绿色 DC 插头 (-)
        {
          hex: '#1B1F27',
          st0: [pCapBlk, new THREE.Vector3(0.10, C.midTopY + 0.03, 0.36), new THREE.Vector3(0.98, C.midTopY + 0.05, 0.22), dcTerm(dcPre, false)],
          st1: [pCapBlk, new THREE.Vector3(0.10, C.midTopY + 0.03, 0.36), new THREE.Vector3(0.92, C.midTopY + 0.05, 0.20), dcTerm(dcHome, false)],
        },
        // 4. 绿色 DC 插头 (+) -> MOSFET VIN+
        {
          hex: '#DC2626',
          st0: [dcTerm(dcPre, true), new THREE.Vector3(0.96, C.midTopY + 0.08, -0.58), pMosVinR],
          st1: [dcTerm(dcHome, true), new THREE.Vector3(0.88, C.midTopY + 0.07, -0.57), pMosVinR],
        },
        // 5. 绿色 DC 插头 (-) -> MOSFET VIN-
        {
          hex: '#1B1F27',
          st0: [dcTerm(dcPre, false), new THREE.Vector3(0.96, C.midTopY + 0.06, -0.60), pMosVinB],
          st1: [dcTerm(dcHome, false), new THREE.Vector3(0.88, C.midTopY + 0.05, -0.59), pMosVinB],
        },
      ];
      for (const sp of specs) {
        const m = buildMorphableWireTube({ stageControlPoints: [sp.st0, sp.st1], hexColor: sp.hex, wireRadius: 0.0080, rings: 44 });
        grp.add(m.group);
        this.powerWireMorphs[bd].push(m);
      }
      this.powerWireGroup.add(grp);
      this.powerWireMorphs[bd].group = grp;
    }
    registerPart('wire-power', this.powerWireGroup, [0, 0, 0], [0.20, 0.28, -0.14]);

    this.assembledBuzzerObj = registerPart('active-buzzer', buildActiveBuzzer(), [C.buzzerPos.x, C.midTopY, C.buzzerPos.z], [0.24, 0.26, 0.14]);

    // 第 7 步切割垫右侧台面预焊热缩线束（保留原位至第 8 步对应子步抛物线飞入！）
    this.benchBuzzerEsp32 = buildBenchWindBuzzerHarness('esp32');
    this.benchBuzzerEsp32.position.set(1.48, 0.002, 0.42);
    this._isolateAndTagTree(this.benchBuzzerEsp32, 'active-buzzer');
    this.assembledRoot.add(this.benchBuzzerEsp32);

    this.benchBuzzerUno = buildBenchWindBuzzerHarness('uno');
    this.benchBuzzerUno.position.set(1.48, 0.002, 0.42);
    this._isolateAndTagTree(this.benchBuzzerUno, 'active-buzzer');
    this.assembledRoot.add(this.benchBuzzerUno);

    this.benchCapDivider = buildBenchCapDividerHarness();
    this.benchCapDivider.position.set(1.48, 0.002, -0.18);
    this._isolateAndTagTree(this.benchCapDivider, 'esp32-divider');
    this.assembledRoot.add(this.benchCapDivider);

    // 3D 金色双端发光排针定位环
    this.pinCalloutGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.020, 0.036, 28);
    ringGeo.rotateX(-Math.PI / 2);
    this.calloutRingMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    });
    this.calloutRingA = new THREE.Mesh(ringGeo, this.calloutRingMat);
    this.calloutRingB = new THREE.Mesh(ringGeo, this.calloutRingMat);
    this.calloutRingA.renderOrder = 20;
    this.calloutRingB.renderOrder = 20;
    this.calloutRingA.userData.noPick = true;
    this.calloutRingB.userData.noPick = true;
    this.pinCalloutGroup.add(this.calloutRingA, this.calloutRingB);
    this.pinCalloutGroup.visible = false;
    this.assembledRoot.add(this.pinCalloutGroup);

    this.assembledRoot.updateMatrixWorld(true);
    this.wiringSets.esp32 = this._buildBoardWiringSet('esp32');
    this.wiringSets.uno = this._buildBoardWiringSet('uno');
  }

  /** 为 UNO / ESP32 构造第 8 步全部 7 路双端按序插针形变导线（含穿塔连续 3 芯霍尔线 + 同轴热缩分压！） */
  _buildBoardWiringSet(board) {
    const C = WINDMILL_COORDS;
    const root = new THREE.Group();
    this.assembledRoot.add(root);

    const byWireId = new Map();
    const actsList = [];
    const pin = (name, row = 'S') => this._getCtrlPinWorld(board, name, row);

    const oledPivot = this.oledObj.userData.screenPivot;
    const oledBackAxis = new THREE.Vector3(0, 0, -1).applyQuaternion(oledPivot.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const oledPin = (idx) => oledPivot.localToWorld(new THREE.Vector3((idx - 1.5) * 0.0254, 0.106, -0.012));

    const addDualEndLead = (actGroup, { startPos, startAxis, endPos, endAxis = UP_AXIS, midPoints = [], hexColor, wireRadius = 0.0074 }) => {
      const sAx = startAxis.clone().normalize();
      const eAx = endAxis.clone().normalize();
      const sPoise = startPos.clone().addScaledVector(sAx, 0.15);
      const ePoise = endPos.clone().addScaledVector(eAx, 0.11);
      const midLift = midPoints.map((p) => p.clone().add(new THREE.Vector3(0, 0.15, 0)));

      const lead = buildMorphablePinLead({
        stages: [
          { startPos: sPoise, startAxis: sAx, endPos: ePoise.clone().add(new THREE.Vector3(0, 0.13, 0)), endAxis: eAx, midPoints: midLift },
          { startPos, startAxis: sAx, endPos: ePoise, endAxis: eAx, midPoints },
          { startPos, startAxis: sAx, endPos, endAxis: eAx, midPoints },
        ],
        hexColor,
        startSocketPoles: 1,
        endSocketPoles: 1,
        wireRadius,
        rings: 46,
      });
      actGroup.add(lead.group);
      return lead;
    };

    const registerAct = (wireId, partId, calloutA, calloutB, buildFn) => {
      const grp = new THREE.Group();
      const morphLeads = [];
      buildFn(grp, morphLeads);
      this._isolateAndTagTree(grp, partId);
      root.add(grp);
      const entry = { wireId, partId, group: grp, morphLeads, calloutA: calloutA.clone(), calloutB: calloutB.clone() };
      byWireId.set(wireId, entry);
      actsList.push(entry);
      this.assembledRaycastRoots.push(grp);
      return entry;
    };

    // ===== Act 0: 0.96" OLED I²C 4 线 =====
    const pSda = board === 'esp32' ? pin('21', 'S') : pin('A4', 'S');
    const pScl = board === 'esp32' ? pin('22', 'S') : pin('A5', 'S');
    const pOledV = board === 'esp32' ? pin('21', 'V') : pin('A4', 'V');
    const pOledG = board === 'esp32' ? pin('21', 'G') : pin('A4', 'G');
    registerAct('w-oled', 'wire-oled', oledPin(2), pSda, (grp, leads) => {
      const defs = [
        { i: 0, end: pOledG, hex: '#1B1F27', archY: 0.72 },
        { i: 1, end: pOledV, hex: '#DC2626', archY: 0.75 },
        { i: 2, end: pScl, hex: '#EAB308', archY: 0.78 },
        { i: 3, end: pSda, hex: '#2563EB', archY: 0.81 },
      ];
      for (const d of defs) {
        const sp = oledPin(d.i);
        const mid = new THREE.Vector3((sp.x + d.end.x) * 0.5 + 0.03, d.archY, (sp.z + d.end.z) * 0.5);
        leads.push(addDualEndLead(grp, { startPos: sp, startAxis: oledBackAxis, endPos: d.end, midPoints: [mid], hexColor: d.hex }));
      }
    });

    // ===== Act 1: 高空机舱霍尔测速传感器 3 芯穿塔连续排线 (机舱 -> 塔腰圆孔 -> 甲板塔心孔 -> 垂直推入主控中断脚!) =====
    const pRpmS = board === 'esp32' ? pin('4', 'S') : pin('D2', 'S');
    const pRpmV = board === 'esp32' ? pin('3V3', 'V') : pin('D2', 'V');
    const pRpmG = board === 'esp32' ? pin('4', 'G') : pin('D2', 'G');
    const rpmTopPos = new THREE.Vector3(C.rpmSensorPos.x + 0.035, C.rpmSensorPos.y - 0.015, C.rpmSensorPos.z - 0.038);
    registerAct('w-rpm', 'wire-rpm', rpmTopPos, pRpmS, (grp, leads) => {
      const rpmDefs = [
        { k: -1, end: pRpmS, hex: '#10B981' },
        { k: 0, end: pRpmV, hex: '#DC2626' },
        { k: 1, end: pRpmG, hex: '#1B1F27' },
      ];
      for (const d of rpmDefs) {
        const sp = rpmTopPos.clone().add(new THREE.Vector3(d.k * 0.0254, 0, 0));
        const pNac = new THREE.Vector3(C.towerCenter.x + 0.035 + d.k * 0.012, C.nacelleDeckY - 0.04, C.towerCenter.z + 0.02);
        const pBrace = new THREE.Vector3(C.towerCenter.x + 0.035 + d.k * 0.012, C.towerBraceY, C.towerCenter.z + 0.02);
        const pMidH = new THREE.Vector3(C.towerCenter.x + 0.04 + d.k * 0.012, C.midTopY + 0.05, C.towerCenter.z + 0.03);
        const pArc = new THREE.Vector3(-0.08, 0.78 + d.k * 0.02, -0.06);
        const endPoise = d.end.clone().add(new THREE.Vector3(0, 0.11, 0));

        const lead = buildMorphablePinLead({
          stages: [
            {
              startPos: sp,
              startAxis: new THREE.Vector3(0, -1, 0),
              endPos: pMidH.clone().add(new THREE.Vector3(0.08, 0.06, 0)),
              endAxis: UP_AXIS,
              midPoints: [pNac, pBrace],
            },
            {
              startPos: sp,
              startAxis: new THREE.Vector3(0, -1, 0),
              endPos: endPoise,
              endAxis: UP_AXIS,
              midPoints: [pNac, pBrace, pMidH, pArc],
            },
            {
              startPos: sp,
              startAxis: new THREE.Vector3(0, -1, 0),
              endPos: d.end,
              endAxis: UP_AXIS,
              midPoints: [pNac, pBrace, pMidH, pArc],
            },
          ],
          hexColor: d.hex,
          startSocketPoles: 1,
          endSocketPoles: 1,
          wireRadius: 0.0072,
          rings: 56,
        });
        grp.add(lead.group);
        leads.push(lead);
      }
    });

    // ===== Act 2: 0-25V 精密发电电压测功板 2 线 (A0 / GPIO 34) =====
    const pVoltS = board === 'esp32' ? pin('34', 'S') : pin('A0', 'S');
    const pVoltG = board === 'esp32' ? pin('34', 'G') : pin('A0', 'G');
    const vPinS = new THREE.Vector3(C.voltagePos.x + 0.068 - 0.0254, C.midTopY + 0.041, C.voltagePos.z + 0.048);
    const vPinG = new THREE.Vector3(C.voltagePos.x + 0.068 + 0.0254, C.midTopY + 0.041, C.voltagePos.z + 0.048);
    registerAct('w-volt', 'wire-volt', vPinS, pVoltS, (grp, leads) => {
      leads.push(addDualEndLead(grp, {
        startPos: vPinS,
        startAxis: UP_AXIS,
        endPos: pVoltS,
        midPoints: [new THREE.Vector3(0.18, 0.82, -0.18)],
        hexColor: '#EAB308',
      }));
      leads.push(addDualEndLead(grp, {
        startPos: vPinG,
        startAxis: UP_AXIS,
        endPos: pVoltG,
        midPoints: [new THREE.Vector3(0.22, 0.78, -0.16)],
        hexColor: '#1B1F27',
      }));
    });

    // ===== Act 3: 法拉超级电容储能电量采样 2 线 (ESP32 含 100% 同轴 1kΩ+2kΩ 黑色热缩分压管！) =====
    const pCapS = board === 'esp32' ? pin('35', 'S') : pin('A1', 'S');
    const pCapG = board === 'esp32' ? pin('35', 'G') : pin('A1', 'G');
    const capPinS = new THREE.Vector3(C.supercapPos.x + 0.135 - 0.0127, C.midTopY + 0.041, C.supercapPos.z - 0.078);
    const capPinG = new THREE.Vector3(C.supercapPos.x + 0.135 + 0.0127, C.midTopY + 0.041, C.supercapPos.z - 0.078);
    registerAct('w-cap', 'wire-cap', capPinS, pCapS, (grp, leads) => {
      // 水平直线穿越 (-0.02 -> +0.16, y = 0.84, z = 0.26) 确保 ESP32 热缩分压管 100% 同轴无偏移！
      leads.push(addDualEndLead(grp, {
        startPos: capPinS,
        startAxis: UP_AXIS,
        endPos: pCapS,
        midPoints: [new THREE.Vector3(-0.02, 0.84, 0.26), new THREE.Vector3(0.16, 0.84, 0.26)],
        hexColor: '#14B8A6',
      }));
      leads.push(addDualEndLead(grp, {
        startPos: capPinG,
        startAxis: UP_AXIS,
        endPos: pCapG,
        midPoints: [new THREE.Vector3(0.02, 0.78, 0.29), new THREE.Vector3(0.18, 0.78, 0.29)],
        hexColor: '#1B1F27',
      }));
      if (board === 'esp32') {
        const hsDiv = buildHeatShrinkTube(0.11, 0.019);
        hsDiv.rotation.z = Math.PI / 2;
        hsDiv.position.set(0.07, 0.84, 0.26);
        grp.add(hsDiv);
      }
    });

    // ===== Act 4: MOSFET 路灯调光 & 过速电子刹车 PWM 2 线 =====
    const pMosS = board === 'esp32' ? pin('25', 'S') : pin('D5', 'S');
    const pMosG = board === 'esp32' ? pin('25', 'G') : pin('D5', 'G');
    const mosPinS = new THREE.Vector3(C.mosfetPos.x + 0.115 - 0.0127, C.midTopY + 0.041, C.mosfetPos.z + 0.058);
    const mosPinG = new THREE.Vector3(C.mosfetPos.x + 0.115 + 0.0127, C.midTopY + 0.041, C.mosfetPos.z + 0.058);
    registerAct('w-mosfet', 'wire-mosfet', mosPinS, pMosS, (grp, leads) => {
      leads.push(addDualEndLead(grp, {
        startPos: mosPinS,
        startAxis: UP_AXIS,
        endPos: pMosS,
        midPoints: [new THREE.Vector3(0.56, 0.80, -0.18)],
        hexColor: '#F97316',
      }));
      leads.push(addDualEndLead(grp, {
        startPos: mosPinG,
        startAxis: UP_AXIS,
        endPos: pMosG,
        midPoints: [new THREE.Vector3(0.59, 0.76, -0.16)],
        hexColor: '#1B1F27',
      }));
    });

    // ===== Act 5: WS2812B 8 珠横排功率灯条 3 线 =====
    const pRgbS = board === 'esp32' ? pin('26', 'S') : pin('D6', 'S');
    const pRgbV = board === 'esp32' ? pin('26', 'V') : pin('D6', 'V');
    const pRgbG = board === 'esp32' ? pin('26', 'G') : pin('D6', 'G');
    const rgbPin = (k) => new THREE.Vector3(C.rgbBarPos.x + 0.165, C.midTopY + 0.041, C.rgbBarPos.z - 0.012 + k * 0.0254);
    registerAct('w-rgb', 'wire-rgb', rgbPin(0), pRgbS, (grp, leads) => {
      for (const d of [
        { k: -1, end: pRgbS, hex: '#06B6D4', y: 0.80 },
        { k: 0, end: pRgbV, hex: '#DC2626', y: 0.76 },
        { k: 1, end: pRgbG, hex: '#1B1F27', y: 0.72 },
      ]) {
        const sp = rgbPin(d.k);
        leads.push(addDualEndLead(grp, {
          startPos: sp,
          startAxis: UP_AXIS,
          endPos: d.end,
          midPoints: [new THREE.Vector3(-0.08, d.y, 0.24), new THREE.Vector3(0.18, d.y + 0.02, 0.22)],
          hexColor: d.hex,
        }));
      }
    });

    // ===== Act 6: 模式切换按键 2 线 + 台面预焊报警蜂鸣器抛物线飞入插针 =====
    const pBtnS = board === 'esp32' ? pin('18', 'S') : pin('D3', 'S');
    const pBtnG = board === 'esp32' ? pin('18', 'G') : pin('D3', 'G');
    const btnPinS = new THREE.Vector3(C.buttonPos.x - 0.0254, C.midTopY + 0.041, C.buttonPos.z - 0.052);
    const btnPinG = new THREE.Vector3(C.buttonPos.x + 0.0254, C.midTopY + 0.041, C.buttonPos.z - 0.052);

    const pBuzS = board === 'esp32' ? pin('27', 'S') : pin('D8', 'S');
    const pBuzV = board === 'esp32' ? pin('27', 'V') : pin('D8', 'V');
    const pBuzG = board === 'esp32' ? pin('27', 'G') : pin('D8', 'G');
    const buzOri = new THREE.Vector3(C.buzzerPos.x - 0.045, C.midTopY + 0.036, C.buzzerPos.z);

    registerAct('w-btn', 'wire-btn', btnPinS, pBuzS, (grp, leads) => {
      // 模式按键 2 线
      leads.push(addDualEndLead(grp, { startPos: btnPinS, startAxis: UP_AXIS, endPos: pBtnS, midPoints: [new THREE.Vector3(0.48, 0.78, 0.22)], hexColor: '#8B5CF6' }));
      leads.push(addDualEndLead(grp, { startPos: btnPinG, startAxis: UP_AXIS, endPos: pBtnG, midPoints: [new THREE.Vector3(0.52, 0.74, 0.24)], hexColor: '#1B1F27' }));

      // 蜂鸣器 2/3 线 (抛物线从右侧绿垫飞入!)
      const buzDefs =
        board === 'esp32'
          ? [
              { oz: -0.024, end: pBuzV, hex: '#DC2626', y: 0.79 },
              { oz: 0.0, end: pBuzS, hex: '#EC4899', y: 0.83 },
              { oz: 0.024, end: pBuzG, hex: '#1B1F27', y: 0.75 },
            ]
          : [
              { oz: -0.016, end: pBuzS, hex: '#EC4899', y: 0.81 },
              { oz: 0.016, end: pBuzG, hex: '#1B1F27', y: 0.76 },
            ];
      for (const d of buzDefs) {
        const sp = buzOri.clone().add(new THREE.Vector3(0, 0, d.oz));
        const mid = new THREE.Vector3((sp.x + d.end.x) * 0.5, d.y, (sp.z + d.end.z) * 0.5);
        const endPoise = d.end.clone().add(new THREE.Vector3(0, 0.11, 0));
        const lead = buildMorphablePinLead({
          stages: [
            {
              startPos: sp.clone().add(new THREE.Vector3(0.45, 0.22, 0.18)),
              startAxis: new THREE.Vector3(-1, 0, 0),
              endPos: endPoise.clone().add(new THREE.Vector3(0.18, 0.12, 0.08)),
              endAxis: UP_AXIS,
              midPoints: [mid.clone().add(new THREE.Vector3(0.25, 0.18, 0.10))],
            },
            { startPos: sp, startAxis: new THREE.Vector3(-1, 0, 0), endPos: endPoise, endAxis: UP_AXIS, midPoints: [mid] },
            { startPos: sp, startAxis: new THREE.Vector3(-1, 0, 0), endPos: d.end, endAxis: UP_AXIS, midPoints: [mid] },
          ],
          hexColor: d.hex,
          startSocketPoles: 0,
          endSocketPoles: 1,
          wireRadius: 0.0074,
          rings: 46,
        });
        grp.add(lead.group);
        leads.push(lead);
      }
      if (board === 'esp32') {
        const hsNpn = buildHeatShrinkTube(0.10, 0.020);
        hsNpn.rotation.z = Math.PI / 2;
        hsNpn.position.set(C.buzzerPos.x - 0.10, C.midTopY + 0.044, C.buzzerPos.z);
        grp.add(hsNpn);
      }
    });

    return { root, byWireId, actsList };
  }

  /** 构造第 10 步风洞实验室 3D 动态气流风带粒子（直观表现风速 0–16 m/s 的空气动力学穿流！） */
  _buildWindTunnelStreamlines() {
    this.windGroup = new THREE.Group();
    this.windGroup.position.set(WINDMILL_COORDS.towerCenter.x, WINDMILL_COORDS.hubY, WINDMILL_COORDS.rotorHubZ);
    this.assembledRoot.add(this.windGroup);

    const streakGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.42, 6);
    streakGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < 22; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#7DD3FC' : '#BAE6FD',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const m = new THREE.Mesh(streakGeo, mat);
      const ang = (i / 22) * Math.PI * 2;
      const rad = 0.14 + (i % 5) * 0.13;
      m.userData = {
        phase: (i * 0.13) % 1,
        rx: Math.cos(ang) * rad,
        ry: Math.sin(ang) * rad * 0.88,
        speedMul: 0.85 + (i % 4) * 0.14,
        noPick: true,
      };
      m.renderOrder = 8;
      this.windGroup.add(m);
      this.windStreaks.push(m);
    }
  }

  _rebuildIntroCircles(clusters) {
    while (this.introCirclesGroup.children.length) {
      const ch = this.introCirclesGroup.children.pop();
      ch.geometry?.dispose?.();
      ch.material?.dispose?.();
    }
    this.introCircleTubes = [];
    this.introNeededSet.clear();

    const mat = new THREE.MeshBasicMaterial({ color: '#F5C536' });
    for (const groupIds of clusters) {
      const box = new THREE.Box3();
      let hasAny = false;
      for (const id of groupIds) {
        this.introNeededSet.add(id);
        const node = this.knollingGroups.get(id);
        if (node && node.visible) {
          box.expandByObject(node);
          hasAny = true;
        }
      }
      if (!hasAny) continue;
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      const rx = Math.max(0.28, size.x * 0.56 + 0.14);
      const rz = Math.max(0.24, size.z * 0.56 + 0.14);

      const pts = [];
      const totalRad = THREE.MathUtils.degToRad(392);
      for (let i = 0; i <= 68; i++) {
        const u = i / 68;
        const ang = -0.35 + u * totalRad;
        const jitter = 1 + 0.03 * Math.sin(ang * 3.0) + 0.02 * Math.cos(ang * 5.0);
        pts.push(new THREE.Vector3(center.x + Math.cos(ang) * rx * jitter, 0.016, center.z + Math.sin(ang) * rz * jitter));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.022, 8, false);
      const mesh = new THREE.Mesh(geo, mat.clone());
      mesh.userData.noPick = true;
      mesh.userData.totalIdx = geo.index ? geo.index.count : 0;
      this.introCirclesGroup.add(mesh);
      this.introCircleTubes.push(mesh);
    }
  }

  _getTotalActs(step = this.step) {
    if (step === 2) return 4;
    if (step === 3) return 4;
    if (step === 4) return 3;
    if (step === 5) return 2;
    if (step === 6) return 3;
    if (step === 7) return 4;
    if (step === 8) return 7;
    return 0;
  }

  _stepHasIntro(step = this.step) {
    return step >= 2 && step <= 7;
  }

  _getStepDuration(step = this.step) {
    const acts = this._getTotalActs(step);
    if (!acts) return 0;
    return (this._stepHasIntro(step) ? this.introDuration : 0) + acts * this.actDuration;
  }

  applySceneState({ resetAnim = false, moveCamera = true } = {}) {
    if (resetAnim) {
      this.singleActTarget = null;
      this.restoreAllAfterSingleAct = false;
      this.savedElapsedBeforeSingleAct = 0;
      this.timelineElapsed = 0;
      this.animPlaying = this._getTotalActs() > 0;
    }

    if (this._stepHasIntro(this.step)) {
      const spec = STEP_INTRO_SPECS[this.step];
      this._applyKnollingConsumed(spec);
      this._rebuildIntroCircles(spec.circleClusters(this.board));
    } else if (this.step === 1) {
      this._applyKnollingConsumed(null);
      this._rebuildIntroCircles([]);
    }

    this._evaluateTimeline(0);
    if (moveCamera) this._moveCameraForStep();
    this._applyHighlightState();
  }

  _applyKnollingConsumed(spec) {
    const consumed = new Set(spec?.consumedBefore || []);
    for (const [id, node] of this.knollingGroups.entries()) {
      const meta = WINDMILL_PARTS.find((p) => p.id === id);
      const boardOk = !meta?.boardOnly || meta.boardOnly === this.board;
      node.visible = boardOk && !consumed.has(id);
    }
    if (spec) {
      this.knollingStandoffs?.userData?.setRemaining?.(spec.standoffsRem);
      this.knollingFasteners?.userData?.setRemaining?.(spec.screwsRem);
      this.knollingJumpers?.userData?.setRemaining?.(spec.jumpersRem);
      if (this.knollingStandoffs) {
        const r = spec.standoffsRem;
        this.knollingStandoffs.visible = r.s136 + r.s26 + r.s10 > 0;
      }
      if (this.knollingFasteners) this.knollingFasteners.visible = spec.screwsRem > 0;
    } else {
      this.knollingStandoffs?.userData?.setRemaining?.({ s136: 4, s26: 4, s10: 4 });
      this.knollingFasteners?.userData?.setRemaining?.(16);
      this.knollingJumpers?.userData?.setRemaining?.(20);
    }
  }

  _moveCameraForStep() {
    if (this.step === 1 || this.timelinePhase === 'intro') {
      this.targetCamPos.set(0.0, 16.6, 10.4);
      this.targetLookAt.set(0.0, 0.02, -0.02);
      this.camAnimating = true;
      return;
    }
    const preset = WORKBENCH_CAM_PRESETS[this.step] || WORKBENCH_CAM_PRESETS[9];
    this.targetCamPos.set(...preset.pos);
    this.targetLookAt.set(...preset.tgt);
    this.camAnimating = true;
  }

  playSingleAct(actIdx) {
    const total = this._getTotalActs();
    if (actIdx < 0 || actIdx >= total) return;
    const totalDur = this._getStepDuration();
    const curEff = this.timelinePhase === 'done' ? totalDur : this.timelineElapsed;
    this.savedElapsedBeforeSingleAct = Math.max(this.savedElapsedBeforeSingleAct || 0, curEff);
    this.restoreAllAfterSingleAct = true;
    this.singleActTarget = actIdx;
    const introOff = this._stepHasIntro() ? this.introDuration : 0;
    this.timelineElapsed = introOff + actIdx * this.actDuration;
    this.animPlaying = true;
    this._evaluateTimeline(0);
    this._moveCameraForStep();
    this._applyHighlightState();
  }

  replayIntro() {
    if (!this._stepHasIntro()) return;
    this.singleActTarget = null;
    this.restoreAllAfterSingleAct = false;
    this.savedElapsedBeforeSingleAct = 0;
    this.timelineElapsed = 0;
    this.animPlaying = true;
    this._evaluateTimeline(0);
    this._moveCameraForStep();
  }

  setPlaying(flag) {
    if (flag && this.timelinePhase === 'done' && this._getTotalActs() > 0) {
      this.timelineElapsed = this._stepHasIntro() ? this.introDuration : 0;
      this.singleActTarget = null;
      this.restoreAllAfterSingleAct = false;
      this.savedElapsedBeforeSingleAct = 0;
    }
    this.animPlaying = flag;
  }

  setSpeed(spd) { this.animSpeed = spd; }
  setStep(step) { this.step = step; this.applySceneState({ resetAnim: true, moveCamera: true }); }
  setBoard(board) { this.board = board; this.applySceneState({ resetAnim: false, moveCamera: false }); }
  setExploded(flag) { this.exploded = flag; }

  setHighlightParts(ids = [], fromPanel = false) {
    this.highlightedPartIds = new Set(ids);
    this.panelFocusPartIds = fromPanel ? new Set(ids) : new Set();
    this._applyHighlightState();
  }

  setHighlightWire(wireId = null, fromPanel = false) {
    this.highlightedWireId = wireId;
    if (fromPanel && wireId) {
      const w = WINDMILL_WIRING.find((x) => x.id === wireId);
      this.panelFocusPartIds = new Set(w ? w.focusPartIds : []);
    } else if (!wireId) {
      this.panelFocusPartIds.clear();
    }
    this._applyHighlightState();
  }

  updateSimState(patch) {
    Object.assign(this.simState, patch);
    if (this.oledObj?.userData?.drawOled) {
      this.oledObj.userData.drawOled(this.simState);
    }
  }

  zoom(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.multiplyScalar(factor);
    offset.setLength(THREE.MathUtils.clamp(offset.length(), this.controls.minDistance, this.controls.maxDistance));
    this.camera.position.copy(this.controls.target).add(offset);
    this.camAnimating = false;
  }

  _evaluateTimeline(dt) {
    const totalActs = this._getTotalActs();
    const hasIntro = this._stepHasIntro();
    const totalDur = this._getStepDuration();

    if (this.animPlaying && totalActs > 0) {
      this.timelineElapsed += dt * this.animSpeed;
      if (this.singleActTarget !== null) {
        const endT = (hasIntro ? this.introDuration : 0) + (this.singleActTarget + 1) * this.actDuration;
        if (this.timelineElapsed >= endT) {
          this.timelineElapsed = Math.max(this.savedElapsedBeforeSingleAct || 0, endT);
          this.animPlaying = false;
          this.singleActTarget = null;
          this.restoreAllAfterSingleAct = false;
        }
      } else if (this.timelineElapsed >= totalDur) {
        this.timelineElapsed = totalDur;
        this.animPlaying = false;
      }
    }

    const prevPhase = this.timelinePhase;
    if (this.step === 1 || totalActs === 0) {
      this.timelinePhase = 'done';
      this.activeActIndex = -1;
    } else if (hasIntro && this.timelineElapsed < this.introDuration) {
      this.timelinePhase = 'intro';
      this.activeActIndex = -1;
    } else if (this.timelineElapsed >= totalDur - 1e-4) {
      this.timelinePhase = 'done';
      this.activeActIndex = -1;
    } else {
      this.timelinePhase = 'act';
      const actTime = this.timelineElapsed - (hasIntro ? this.introDuration : 0);
      this.activeActIndex = Math.min(totalActs - 1, Math.floor(actTime / this.actDuration));
    }

    if (prevPhase === 'intro' && this.timelinePhase === 'act') {
      this._moveCameraForStep();
    }

    const isKnollingView = this.step === 1 || this.timelinePhase === 'intro';
    this.matLarge.visible = isKnollingView;
    this.knollingRoot.visible = isKnollingView;
    this.introCirclesGroup.visible = this.timelinePhase === 'intro';
    this.matSmall.visible = !isKnollingView;
    this.assembledRoot.visible = !isKnollingView;

    if (this.timelinePhase === 'intro') {
      const easeP = easeOutCubic(THREE.MathUtils.clamp(this.timelineElapsed / (this.introDuration * 0.72), 0, 1));
      this.introCircleTubes.forEach((m) => m.geometry.setDrawRange(0, Math.floor(m.userData.totalIdx * easeP)));
    } else if (!isKnollingView) {
      this._poseAssembledForStep();
    }

    const sig = `${this.step}|${this.timelinePhase}|${this.activeActIndex}|${this.animPlaying}`;
    if (sig !== this.lastNotifiedSig) {
      this.lastNotifiedSig = sig;
      this.onTimelineChange({
        phase: this.timelinePhase,
        activeActIndex: this.activeActIndex,
        isDone: this.timelinePhase === 'done',
        playing: this.animPlaying,
      });
    }
  }

  _actProgress(stepNum, actIdx) {
    if (this.step > stepNum) return 1;
    if (this.step < stepNum) return 0;
    if (this.timelinePhase === 'done') return 1;
    const introOff = this._stepHasIntro(stepNum) ? this.introDuration : 0;
    if (this.restoreAllAfterSingleAct && this.singleActTarget !== null && actIdx !== this.singleActTarget) {
      const refT = this.savedElapsedBeforeSingleAct || 0;
      return THREE.MathUtils.clamp((refT - introOff - actIdx * this.actDuration) / this.actDuration, 0, 1);
    }
    const localT = this.timelineElapsed - introOff - actIdx * this.actDuration;
    return THREE.MathUtils.clamp(localT / this.actDuration, 0, 1);
  }

  _poseAssembledForStep() {
    const ef = this.explodeFactor;
    const isEsp = this.board === 'esp32';

    const setDrop = (obj, prog, liftY = 0.50, offsetVec = null) => {
      if (!obj) return;
      obj.visible = prog > 0.001;
      if (!obj.visible) return;
      const e = easeOutCubic(prog);
      const hp = obj.userData.homePos;
      const ex = obj.userData.explodeOffset;
      obj.position.set(
        hp.x + ex.x * ef + (offsetVec ? offsetVec[0] * (1 - e) : 0),
        hp.y + ex.y * ef + liftY * (1 - e),
        hp.z + ex.z * ef + (offsetVec ? offsetVec[2] * (1 - e) : 0)
      );
    };

    // Step 2: 底座 + 甲板 + 136mm 塔架 + 塔腰 + 机舱顶板
    setDrop(this.bottomDeckObj, this._actProgress(2, 0), 0.25);
    setDrop(this.lowerStandoffsObj, this._actProgress(2, 0), 0.42);
    setDrop(this.midDeckObj, this._actProgress(2, 1), 0.52);
    setDrop(this.towerColsObj, this._actProgress(2, 2), 0.65);
    setDrop(this.towerBraceObj, this._actProgress(2, 3), 0.55);
    setDrop(this.nacelleDeckObj, this._actProgress(2, 3), 0.68);

    // Step 3: 永磁发电机 + 尾舵 + 三叶风轮 + 穿塔主电缆
    const p3_0 = this._actProgress(3, 0);
    const p3_1 = this._actProgress(3, 1);
    const p3_2 = this._actProgress(3, 2);
    const p3_3 = this._actProgress(3, 3);
    setDrop(this.generatorObj, p3_0, 0.45);
    setDrop(this.tailVaneObj, p3_1, 0.32, [0, 0, -0.35]);
    setDrop(this.rotorObj, p3_2, 0.12, [0, 0, 0.45]);

    const p4_0 = this._actProgress(4, 0);
    this.genWireGroup.visible = p3_3 > 0.02;
    if (this.genWireGroup.visible) {
      const stageF = p4_0 > 0.01 ? 1 + easeOutCubic(p4_0) : easeOutCubic(p3_3);
      for (const m of this.genWireMorphs) m.setStage(stageF);
      this.genWireGroup.position.copy(this.genWireGroup.userData.explodeOffset).multiplyScalar(ef);
    }

    // Step 4: 肖特基整流板 + 法拉超级电容组 + 快充线 + MOSFET
    const p4_1 = this._actProgress(4, 1);
    const p4_2 = this._actProgress(4, 2);
    setDrop(this.rectifierObj, p4_0, 0.42);
    setDrop(this.supercapObj, p4_1, 0.45);
    this.chargeWireGroup.visible = p4_1 > 0.15;
    if (this.chargeWireGroup.visible) {
      const sF = easeOutCubic(THREE.MathUtils.clamp((p4_1 - 0.15) / 0.85, 0, 1));
      for (const m of this.chargeWireMorphs) m.setStage(sF);
      this.chargeWireGroup.position.copy(this.chargeWireGroup.userData.explodeOffset).multiplyScalar(ef);
    }
    setDrop(this.mosfetObj, p4_2, 0.42);

    // Step 5: 4×10mm 铜柱 + UNO / ESP32 双主板
    setDrop(this.ctrlStandoffsObj, this._actProgress(5, 0), 0.36);
    const p5_1 = this._actProgress(5, 1);
    this.esp32Obj.visible = isEsp && p5_1 > 0.01;
    this.unoObj.visible = !isEsp && p5_1 > 0.01;
    const activeCtrl = isEsp ? this.esp32Obj : this.unoObj;
    if (activeCtrl.visible) {
      const e1 = easeOutCubic(THREE.MathUtils.clamp(p5_1 * 1.8, 0, 1));
      const e2 = easeOutCubic(THREE.MathUtils.clamp((p5_1 - 0.42) / 0.58, 0, 1));
      const hp = activeCtrl.userData.homePos;
      const ex = activeCtrl.userData.explodeOffset;
      activeCtrl.position.set(hp.x + ex.x * ef, hp.y + ex.y * ef + 0.42 * (1 - e1), hp.z + ex.z * ef);
      if (isEsp) activeCtrl.userData.espParts.devkit.position.y = 0.126 + 0.36 * (1 - e2);
      else activeCtrl.userData.unoParts.shield.position.y = 0.101 + 0.36 * (1 - e2);
    }

    // Step 6: 霍尔测速 + 电压测功 + 功率条 + OLED + 按键 + 微型 LED 智慧路灯
    const p6_0 = this._actProgress(6, 0);
    const p6_1 = this._actProgress(6, 1);
    const p6_2 = this._actProgress(6, 2);
    setDrop(this.rpmSensorObj, p6_0, 0.36, [0.22, 0, 0]);
    setDrop(this.voltSensorObj, p6_0, 0.42);
    setDrop(this.rgbBarObj, p6_1, 0.38);
    setDrop(this.oledObj, p6_1, 0.42);
    setDrop(this.buttonObj, p6_1, 0.42);
    setDrop(this.lampObj, p6_2, 0.52);

    this.lampWireGroup.visible = p6_2 > 0.15;
    if (this.lampWireGroup.visible) {
      const sF = easeOutCubic(THREE.MathUtils.clamp((p6_2 - 0.15) / 0.85, 0, 1));
      for (const m of this.lampWireMorphs) m.setStage(sF);
      this.lampWireGroup.position.copy(this.lampWireGroup.userData.explodeOffset).multiplyScalar(ef);
    }

    // Step 7: 总电源开关 + 绿色 DC 汇流插头水平推入 + 机旁绿垫预焊热缩线束
    const p7_0 = this._actProgress(7, 0);
    const p7_1 = this._actProgress(7, 1);
    const p7_2 = this._actProgress(7, 2);
    const p7_3 = this._actProgress(7, 3);
    setDrop(this.switchObj, p7_0, 0.36);

    const dcHome = isEsp ? this.dcPlugObj.userData.espHome : this.dcPlugObj.userData.unoHome;
    this.dcPlugObj.visible = p7_1 > 0.01;
    if (this.dcPlugObj.visible) {
      const ePush = easeOutCubic(p7_2);
      const eApp = easeOutCubic(p7_1);
      this.dcPlugObj.position.set(
        dcHome.x + 0.24 * (1 - ePush) + this.dcPlugObj.userData.explodeOffset.x * ef,
        dcHome.y + 0.24 * (1 - eApp) + this.dcPlugObj.userData.explodeOffset.y * ef,
        dcHome.z
      );
    }

    this.powerWireGroup.visible = p7_1 > 0.05;
    this.powerWireMorphs.esp32.group.visible = isEsp;
    this.powerWireMorphs.uno.group.visible = !isEsp;
    if (this.powerWireGroup.visible) {
      const ePush = easeOutCubic(p7_2);
      for (const m of this.powerWireMorphs[this.board]) m.setStage(ePush);
      this.powerWireGroup.position.copy(this.powerWireGroup.userData.explodeOffset).multiplyScalar(ef);
    }

    const p8_cap = this._actProgress(8, 3);
    const p8_buz = this._actProgress(8, 6);
    const showBenchBuz = p7_3 > 0.02 && p8_buz < 0.22;
    this.benchBuzzerEsp32.visible = isEsp && showBenchBuz;
    this.benchBuzzerUno.visible = !isEsp && showBenchBuz;
    this.benchCapDivider.visible = isEsp && p7_3 > 0.02 && p8_cap < 0.22;

    const shrinkScale = 1.9 - 0.9 * easeOutCubic(THREE.MathUtils.clamp((p7_3 - 0.35) / 0.55, 0, 1));
    for (const bNode of [this.benchBuzzerEsp32, this.benchBuzzerUno, this.benchCapDivider]) {
      if (bNode.visible && bNode.userData.heatShrinks) {
        for (const hs of bNode.userData.heatShrinks) hs.scale.set(shrinkScale, 1, shrinkScale);
      }
    }

    // Step 8: 7 路动态形变接线 + 蜂鸣器抛物线飞入 + 爆炸对齐
    this.wiringSets.esp32.root.visible = isEsp && this.step >= 8;
    this.wiringSets.uno.root.visible = !isEsp && this.step >= 8;
    this.wiringSets.esp32.root.position.set(0.08 * ef, 0.34 * ef, 0);
    this.wiringSets.uno.root.position.set(0.08 * ef, 0.34 * ef, 0);

    this.assembledBuzzerObj.visible = p8_buz > 0.08;
    if (this.assembledBuzzerObj.visible) {
      const eFly = easeOutCubic(THREE.MathUtils.clamp(p8_buz / 0.65, 0, 1));
      const hp = this.assembledBuzzerObj.userData.homePos;
      const ex = this.assembledBuzzerObj.userData.explodeOffset;
      this.assembledBuzzerObj.position.set(
        THREE.MathUtils.lerp(1.56, hp.x, eFly) + ex.x * ef,
        THREE.MathUtils.lerp(0.02, hp.y, eFly) + Math.sin(eFly * Math.PI) * 0.50 + ex.y * ef,
        THREE.MathUtils.lerp(0.42, hp.z, eFly) + ex.z * ef
      );
    }

    const activeSet = this.wiringSets[this.board];
    let calloutEntry = null;
    if (activeSet && this.step >= 8) {
      activeSet.actsList.forEach((act, idx) => {
        const p = this._actProgress(8, idx);
        act.group.visible = p > 0.005;
        if (act.group.visible) {
          const stVal = easeOutCubic(p) * 2.0;
          for (const lead of act.morphLeads) lead.setStage(stVal);
        }
        if (this.step === 8 && this.timelinePhase === 'act' && this.activeActIndex === idx) calloutEntry = act;
      });
      if (this.highlightedWireId && activeSet.byWireId.has(this.highlightedWireId)) {
        calloutEntry = activeSet.byWireId.get(this.highlightedWireId);
      }
    }

    if (calloutEntry && this.step === 8) {
      this.pinCalloutGroup.visible = true;
      this.calloutRingA.position.copy(calloutEntry.calloutA).add(new THREE.Vector3(0, 0.008, 0));
      this.calloutRingB.position.copy(calloutEntry.calloutB).add(new THREE.Vector3(0, 0.008, 0));
    } else {
      this.pinCalloutGroup.visible = false;
    }

    this.windGroup.visible = this.step === 10;
  }

  _applyHighlightState() {
    const useXray = this.panelFocusPartIds.size > 0 && this.step >= 2 && this.timelinePhase !== 'intro';
    const focusSet = new Set([...this.highlightedPartIds, ...this.panelFocusPartIds]);

    if (this.highlightedWireId) {
      const w = WINDMILL_WIRING.find((x) => x.id === this.highlightedWireId);
      if (w) {
        focusSet.add(w.wirePartId);
        w.focusPartIds.forEach((id) => focusSet.add(id));
      }
    }
    if (this.canvasHoveredWireId) {
      const w = WINDMILL_WIRING.find((x) => x.id === this.canvasHoveredWireId);
      if (w) focusSet.add(w.wirePartId);
    }

    const applyTree = (root) => {
      if (!root) return;
      root.traverse((c) => {
        if (!c.isMesh || !c.userData.origMaterial) return;
        const pid = c.userData.partId;
        const isFocused = focusSet.has(pid);
        if (useXray && !isFocused) {
          c.material = this.xrayFocusMat;
          return;
        }
        c.material = c.userData.origMaterial;
        const mats = Array.isArray(c.material) ? c.material : [c.material];
        for (const m of mats) {
          if (!m.emissive || m.userData?.isAcrylicFill || m.userData?.isAcrylicWall) continue;
          if (isFocused && !useXray) {
            m.emissive.set('#F59E0B');
            m.emissiveIntensity = c.userData.isWireTube ? 0.55 : 0.28;
          } else if (isFocused && useXray && c.userData.isWireTube) {
            m.emissive.set('#FDE047');
            m.emissiveIntensity = 0.45;
          } else {
            m.emissive.set('#000000');
            m.emissiveIntensity = 0;
          }
        }
      });
    };

    applyTree(this.knollingRoot);
    applyTree(this.assembledRoot);
  }

  _bindEvents() {
    const dom = this.renderer.domElement;
    const pickPart = (ev) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const targets = this.step === 1 || this.timelinePhase === 'intro' ? [this.knollingRoot] : this.assembledRaycastRoots;
      const hits = this.raycaster.intersectObjects(targets, true).filter((h) => h.object.visible && !h.object.userData.noPick);
      if (!hits.length) return null;
      let chosen = hits[0];
      if (ACRYLIC_PART_IDS.has(chosen.object.userData.partId)) {
        const inner = hits.find((h) => !ACRYLIC_PART_IDS.has(h.object.userData.partId) && h.distance - chosen.distance < 0.85);
        if (inner) chosen = inner;
      }
      return chosen.object.userData.partId || null;
    };

    let downPos = null;
    this._onPointerDown = (e) => { downPos = { x: e.clientX, y: e.clientY }; };
    this._onPointerMove = (e) => {
      const rect = dom.getBoundingClientRect();
      const pid = pickPart(e);
      dom.style.cursor = pid ? 'pointer' : 'grab';
      const wireMatch = WINDMILL_WIRING.find((w) => w.wirePartId === pid);
      const nextWireId = wireMatch ? wireMatch.id : null;
      if (nextWireId !== this.canvasHoveredWireId) {
        this.canvasHoveredWireId = nextWireId;
        this._applyHighlightState();
      }
      this.onPartHover(pid, e.clientX - rect.left, e.clientY - rect.top, nextWireId);
    };
    this._onPointerUp = (e) => {
      if (!downPos) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (dist > 6) return;
      const pid = pickPart(e);
      if (pid) this.onPartClick(pid);
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointermove', this._onPointerMove);
    dom.addEventListener('pointerup', this._onPointerUp);

    this._lastW = this.container.clientWidth || 960;
    this._lastH = this.container.clientHeight || 620;
    this._onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || 960;
      const h = this.container.clientHeight || 620;
      if (w === this._lastW && h === this._lastH) return;
      this._lastW = w;
      this._lastH = h;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.renderer.render(this.scene, this.camera);
    };
    window.addEventListener('resize', this._onResize);
  }

  _emitFloatingLabels() {
    if (this.step !== 1 && this.timelinePhase !== 'intro') {
      this.onLabelsUpdate([]);
      return;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const labels = [];
    const v = new THREE.Vector3();
    for (const [id, anchor] of this.knollingLabelAnchors.entries()) {
      const grp = this.knollingGroups.get(id);
      if (!grp || !grp.visible) continue;
      const meta = WINDMILL_PARTS.find((p) => p.id === id);
      if (!meta) continue;
      v.copy(anchor).project(this.camera);
      if (v.z > 1) continue;
      labels.push({
        id,
        text: meta.shortLabel || meta.name,
        x: (v.x * 0.5 + 0.5) * rect.width,
        y: (-v.y * 0.5 + 0.5) * rect.height,
        isNeeded: this.timelinePhase === 'intro' && this.introNeededSet.has(id),
      });
    }
    this.onLabelsUpdate(labels);
  }

  captureStepThumbnails() {
    const savedStep = this.step;
    const savedPlaying = this.animPlaying;
    const savedElapsed = this.timelineElapsed;
    const savedCam = this.camera.position.clone();
    const savedTgt = this.controls.target.clone();
    const thumbs = {};

    this.animPlaying = false;
    for (let s = 1; s <= 10; s++) {
      this.step = s;
      this.timelineElapsed = this._getStepDuration(s);
      this.timelinePhase = 'done';
      if (s === 1) {
        this._applyKnollingConsumed(null);
        this.camera.position.set(0, 16.6, 10.4);
        this.controls.target.set(0, 0.02, -0.02);
      } else {
        const pre = WORKBENCH_CAM_PRESETS[s] || WORKBENCH_CAM_PRESETS[9];
        this.camera.position.set(...pre.pos);
        this.controls.target.set(...pre.tgt);
      }
      this.controls.update();
      this._evaluateTimeline(0);
      if (s === 10) this._updateWindLabVisuals(1.2, 0.016);
      this.renderer.render(this.scene, this.camera);
      try { thumbs[s] = this.renderer.domElement.toDataURL('image/webp', 0.72); } catch (_) {}
    }

    this.step = savedStep;
    this.animPlaying = savedPlaying;
    this.timelineElapsed = savedElapsed;
    this.camera.position.copy(savedCam);
    this.controls.target.copy(savedTgt);
    this.controls.update();
    this.applySceneState({ resetAnim: false, moveCamera: false });
    return thumbs;
  }

  /** 更新风轮旋转动力学、叶片动态变桨距攻角、风洞气流丝带、智慧路灯与 8 珠功率条 */
  _updateWindLabVisuals(nowSec, dt) {
    const s = this.simState;

    // 1. 风轮旋转（第 3–9 步微风慢转展示动感；第 10 步严格按真实 RPM 物理旋转！）
    if (this.rotorObj?.visible) {
      if (this.step === 10) {
        const omega = (s.rpm / 60) * Math.PI * 2 * 0.28; // 视觉清晰不频闪的物理比例角速度
        this.rotorAngle -= omega * dt;
      } else if (this.step >= 3 && this.step <= 9) {
        this.rotorAngle -= 0.45 * dt;
      }
      this.rotorObj.rotation.z = this.rotorAngle;

      // 叶片攻角动态扭转（18° 最佳升力 <-> 65° 失速故障实验！）
      const targetPitch = this.step === 10 && s.pitchFault ? 1 : 0;
      this.bladePitchLerp = THREE.MathUtils.lerp(this.bladePitchLerp, targetPitch, Math.min(1, dt * 5.0));
      const pitchDeg = THREE.MathUtils.lerp(18, 65, this.bladePitchLerp);
      this.rotorObj.userData?.setBladePitchDeg?.(pitchDeg);
    }

    // 2. 桌面铝合金智慧路灯实时 PWM 亮度
    if (this.lampObj?.userData?.setLampLevel) {
      this.lampObj.userData.setLampLevel(this.step === 10 ? s.lampLevel : 0.15);
    }

    // 3. 前缘 8 珠 WS2812B 功率灯条
    if (this.rgbBarObj?.userData?.setPowerBar) {
      if (this.step < 10) {
        this.rgbBarObj.userData.setPowerBar({ litCount: 3, brakeAlarm: false, blinkOn: true });
      } else {
        const litCount = Math.min(8, Math.round(s.powerMw / 75));
        const blinkOn = Math.sin(nowSec * 16) > 0;
        this.rgbBarObj.userData.setPowerBar({ litCount, brakeAlarm: s.brakeAlarm, blinkOn });
      }
    }

    // 4. 整流充电绿灯 & MOSFET 触发橙灯
    if (this.rectifierObj?.userData?.chgLedMat) {
      this.rectifierObj.userData.chgLedMat.emissiveIntensity = this.step === 10 && s.genV > 2.0 ? 1.8 : 0.15;
    }
    if (this.mosfetObj?.userData?.trigLedMat) {
      this.mosfetObj.userData.trigLedMat.emissiveIntensity =
        this.step === 10 && (s.lampLevel > 0.05 || s.brakeAlarm) ? 1.8 : 0.15;
    }

    // 5. 第 10 步风洞 3D 气流流线动画
    if (this.step === 10) {
      const windNorm = THREE.MathUtils.clamp(s.windMs / 15.0, 0, 1);
      for (const m of this.windStreaks) {
        const u = m.userData;
        if (s.windMs > 0.8) {
          u.phase = (u.phase + dt * (0.45 + windNorm * 1.9) * u.speedMul) % 1;
          const z = 1.25 - u.phase * 2.55; // 从正前方吹向风轮并掠过尾舵 (-Z)
          const swirl = u.phase > 0.45 ? (u.phase - 0.45) * 0.45 : 0;
          m.position.set(u.rx + Math.sin(nowSec * 4 + u.phase * 8) * swirl * 0.15, u.ry, z);
          m.scale.set(1, 1, 0.55 + windNorm * 1.25);
          m.material.opacity = Math.sin(u.phase * Math.PI) * (0.14 + windNorm * 0.42);
        } else {
          m.material.opacity = Math.max(0, m.material.opacity - dt * 2.0);
        }
      }
    }
  }

  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.06);
    const nowSec = this.clock.elapsedTime;

    const targetExplode = this.exploded && this.step >= 2 ? 1 : 0;
    this.explodeFactor = THREE.MathUtils.lerp(this.explodeFactor, targetExplode, Math.min(1, dt * 7));

    this._evaluateTimeline(dt);
    this._updateWindLabVisuals(nowSec, dt);

    if (this.pinCalloutGroup.visible) {
      const sc = 1.0 + 0.22 * Math.sin(nowSec * 6.5);
      this.calloutRingA.scale.set(sc, sc, sc);
      this.calloutRingB.scale.set(sc, sc, sc);
      this.calloutRingMat.opacity = 0.72 + 0.25 * Math.sin(nowSec * 6.5);
    }

    if (this.camAnimating) {
      const k = Math.min(1, dt * 5.8);
      this.camera.position.lerp(this.targetCamPos, k);
      this.controls.target.lerp(this.targetLookAt, k);
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.025 && this.controls.target.distanceTo(this.targetLookAt) < 0.025) {
        this.camAnimating = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this._emitFloatingLabels();
  }

  dispose() {
    this.disposed = true;
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this._onPointerDown);
    dom.removeEventListener('pointermove', this._onPointerMove);
    dom.removeEventListener('pointerup', this._onPointerUp);
    this.controls?.dispose();
    this.renderer?.dispose();
  }
}
