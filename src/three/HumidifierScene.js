import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HUMIDIFIER_LESSONS, HUMIDIFIER_PARTS, HUMIDIFIER_WIRING } from '../data/humidifierCourse.js';
import {
  MAT,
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
  HUMIDIFIER_COORDS,
  buildActiveBuzzer,
  buildAtomizerDriverPcb,
  buildBenchBuzzerHarness,
  buildBenchWaterDividerHarness,
  buildCottonWickAssembly,
  buildDcScrewPlug,
  buildDht22WithBracket,
  buildDupontRibbon20,
  buildEsp32DividerKnolling,
  buildEsp32NpnKnolling,
  buildFastenerKitKnolling,
  buildFoamPadsPair,
  buildHookupCoils,
  buildHumidifierDeck,
  buildModeButtonModule,
  buildMosfetModule,
  buildOledWithCradle,
  buildPiezoAtomizerDisc,
  buildSlidePowerSwitch,
  buildStandoffKitKnolling,
  buildTypeCPowerModule,
  buildWaterLevelProbe,
  buildWaterTankAssembly,
  buildWs2812RgbRing,
} from './HumidifierPartBuilders.js';

const ACRYLIC_PART_IDS = new Set(['bottom-deck', 'mid-deck', 'top-deck', 'water-tank']);
const UP_AXIS = new THREE.Vector3(0, 1, 0);

/** 1:1 复刻 SOP v5.0 径向平滑淡出 5cm 纸面网格着色器 */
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

/** 步骤 2–7 Phase 1 大切割垫余料扣减与 392° 手绘黄圈分组配置 */
const STEP_INTRO_SPECS = {
  2: {
    consumedBefore: [],
    standoffsRem: { s58: 4, s52: 4, s10: 4 },
    screwsRem: 16,
    jumpersRem: 20,
    circleClusters: () => [
      ['bottom-deck', 'water-tank'],
      ['cotton-wick'],
      ['mid-deck'],
      ['m3-standoffs', 'm3-fasteners'],
    ],
  },
  3: {
    consumedBefore: ['bottom-deck', 'water-tank', 'cotton-wick', 'mid-deck'],
    standoffsRem: { s58: 0, s52: 4, s10: 4 },
    screwsRem: 12,
    jumpersRem: 20,
    circleClusters: () => [
      ['top-deck'],
      ['piezo-disc', 'atomizer-driver'],
      ['foam-pad'],
      ['m3-standoffs', 'm3-fasteners'],
    ],
  },
  4: {
    consumedBefore: ['bottom-deck', 'water-tank', 'cotton-wick', 'mid-deck', 'top-deck', 'piezo-disc', 'atomizer-driver'],
    standoffsRem: { s58: 0, s52: 0, s10: 4 },
    screwsRem: 8,
    jumpersRem: 20,
    circleClusters: () => [['mosfet-module', 'foam-pad'], ['hookup-wires']],
  },
  5: {
    consumedBefore: [
      'bottom-deck', 'water-tank', 'cotton-wick', 'mid-deck',
      'top-deck', 'piezo-disc', 'atomizer-driver', 'mosfet-module', 'foam-pad',
    ],
    standoffsRem: { s58: 0, s52: 0, s10: 4 },
    screwsRem: 8,
    jumpersRem: 20,
    circleClusters: (board) =>
      board === 'esp32'
        ? [['esp32-shield', 'esp32-devkit'], ['m3-standoffs', 'm3-fasteners']]
        : [['uno-board', 'uno-shield'], ['m3-standoffs', 'm3-fasteners']],
  },
  6: {
    consumedBefore: [
      'bottom-deck', 'water-tank', 'cotton-wick', 'mid-deck',
      'top-deck', 'piezo-disc', 'atomizer-driver', 'mosfet-module', 'foam-pad',
      'uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit', 'm3-standoffs', 'm3-fasteners',
    ],
    standoffsRem: { s58: 0, s52: 0, s10: 0 },
    screwsRem: 0,
    jumpersRem: 20,
    circleClusters: () => [
      ['water-probe'],
      ['oled-screen', 'mode-button'],
      ['rgb-ring', 'dht22-sensor'],
    ],
  },
  7: {
    consumedBefore: [
      'bottom-deck', 'water-tank', 'cotton-wick', 'mid-deck',
      'top-deck', 'piezo-disc', 'atomizer-driver', 'mosfet-module', 'foam-pad',
      'uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit', 'm3-standoffs', 'm3-fasteners',
      'water-probe', 'oled-screen', 'mode-button', 'rgb-ring', 'dht22-sensor',
    ],
    standoffsRem: { s58: 0, s52: 0, s10: 0 },
    screwsRem: 0,
    jumpersRem: 20,
    circleClusters: (board) => [
      ['typec-power', 'power-switch', 'dc-plug', 'hookup-wires'],
      ['active-buzzer'],
      ...(board === 'esp32' ? [['esp32-divider', 'esp32-npn']] : []),
      ['dupont-wires-20'],
    ],
  },
};

/** 摄影棚长焦机位 (FOV = 20°)：每步独立雕刻最佳构图与焦距！ */
const WORKBENCH_CAM_PRESETS = {
  2: { pos: [-3.95, 3.65, 6.25], tgt: [0.0, 0.42, 0.0] },
  3: { pos: [-4.55, 4.35, 5.85], tgt: [-0.14, 0.68, 0.06] },
  4: { pos: [-5.15, 4.55, 4.65], tgt: [-0.26, 0.66, 0.0] },
  5: { pos: [4.35, 4.85, 5.55], tgt: [0.12, 0.72, 0.0] },
  6: { pos: [3.25, 4.45, 6.45], tgt: [0.06, 0.70, 0.04] },
  7: { pos: [4.25, 5.65, 5.15], tgt: [0.36, 0.62, 0.04] }, // 同步框入右侧 DC 电源汇流与机旁绿垫预焊线束！
  8: { pos: [1.55, 6.55, 4.35], tgt: [0.04, 0.78, 0.02] }, // 52° 高俯视穿透检修天窗直视全部排针与杜邦插头！
  9: { pos: [3.65, 4.15, 6.25], tgt: [0.04, 0.68, 0.02] }, // 成品定妆 3/4 视角
  10: { pos: [3.25, 3.95, 6.65], tgt: [0.0, 0.78, 0.02] }, // 实测实验室视角（完整留出顶部冷雾升腾空间！）
};

function easeOutCubic(x) {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

export class HumidifierSceneController {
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
    this.timelinePhase = 'done';
    this.activeActIndex = -1;
    this.lastNotifiedSig = '';

    this.highlightedPartIds = new Set();
    this.panelFocusPartIds = new Set();
    this.highlightedWireId = null;
    this.canvasHoveredWireId = null;

    // 右侧行悬停专属 14% X-Ray 透视隔离材质（正常播放全程 100% 实体不透明！）
    this.xrayFocusMat = new THREE.MeshStandardMaterial({
      color: '#C9D2DC',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      roughness: 1.0,
    });

    // Step 10 实时物理仿真状态
    this.simState = {
      waterPct: 78,
      currentRH: 44.0,
      targetRH: 55,
      tempC: 24.2,
      mode: 3,
      mistActive: true,
      lowWaterAlarm: false,
      sensorMisplaced: false,
    };
    this.dhtFaultLerp = 0;

    this.partGroups = new Map();
    this.knollingGroups = new Map();
    this.knollingLabelAnchors = new Map();
    this.wiringSets = { esp32: null, uno: null };
    this.assembledRaycastRoots = [];
    this.introCircleTubes = [];
    this.introNeededSet = new Set();
    this.mistSprites = [];
    this.disposed = false;

    this._initThree();
    this._buildWorkbench();
    this._buildKnollingParts();
    this._buildAssembledHumidifier();
    this._buildMistPlumeSystem();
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
    this.camera.position.set(0.0, 16.4, 10.2);
    this.targetCamPos = new THREE.Vector3(0.0, 16.4, 10.2);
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
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 32;
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(86);
    this.controls.addEventListener('start', () => {
      this.camAnimating = false;
    });

    // 4 灯柔影摄影棚光组 (与 SOP v5.0 完全一致)
    const hemi = new THREE.HemisphereLight('#FFFCE2', '#D8CFC8', 0.9);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight('#FFF6E6', 2.1);
    this.keyLight.position.set(-4.2, 13.6, 5.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 36;
    const d = 5.4;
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
      ctx.beginPath();
      ctx.moveTo(c * px, 0);
      ctx.lineTo(c * px, canvas.height);
      ctx.stroke();
    }
    for (let r = 0; r <= heightCm; r++) {
      const isMajor = r % 5 === 0;
      ctx.strokeStyle = isMajor ? 'rgba(232, 240, 228, 0.34)' : 'rgba(232, 240, 228, 0.13)';
      ctx.lineWidth = isMajor ? 2.4 : 1.1;
      ctx.beginPath();
      ctx.moveTo(0, r * px);
      ctx.lineTo(canvas.width, r * px);
      ctx.stroke();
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

    const sideMat = new THREE.MeshStandardMaterial({
      color: '#24473E',
      roughness: 0.92,
      envMapIntensity: 0.15,
    });
    const texLarge = this._createCuttingMatTexture(50, 34);
    this.matLarge = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.012, 6.6), [
      sideMat,
      sideMat,
      new THREE.MeshStandardMaterial({ map: texLarge, roughness: 0.92, envMapIntensity: 0.22 }),
      sideMat,
      sideMat,
      sideMat,
    ]);
    this.matLarge.position.set(0, -0.005, -0.05);
    this.matLarge.receiveShadow = true;
    this.scene.add(this.matLarge);

    const texSmall = this._createCuttingMatTexture(36, 30);
    this.matSmall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.012, 3.2), [
      sideMat,
      sideMat,
      new THREE.MeshStandardMaterial({ map: texSmall, roughness: 0.92, envMapIntensity: 0.22 }),
      sideMat,
      sideMat,
      sideMat,
    ]);
    this.matSmall.position.set(0.28, -0.005, 0.0);
    this.matSmall.receiveShadow = true;
    this.scene.add(this.matSmall);

    this.introCirclesGroup = new THREE.Group();
    this.scene.add(this.introCirclesGroup);
  }

  /** 克隆隔离材质并打上 partId + 微小几何体关闭碎影 (SOP Gate #7) */
  _isolateAndTagTree(root, partId) {
    root.userData.partId = partId;
    root.traverse((c) => {
      c.userData.partId = partId;
      if (c.isMesh) {
        let suppressShadow = Boolean(c.userData.noShadow || root.userData.noShadow || ACRYLIC_PART_IDS.has(partId));
        if (!suppressShadow && c.geometry) {
          c.geometry.computeBoundingSphere();
          if ((c.geometry.boundingSphere?.radius || 0) < 0.038) {
            suppressShadow = true;
          }
        }
        c.castShadow = !suppressShadow;
        c.receiveShadow = !ACRYLIC_PART_IDS.has(partId) && !c.userData.noShadow;

        if (Array.isArray(c.material)) {
          c.material = c.material.map((m) => m.clone());
        } else if (c.material) {
          c.material = c.material.clone();
        }
        c.userData.origMaterial = c.material;
      }
    });
  }

  /** 步骤 1 与 Phase 1 全散件开箱平铺阵列（四边对称留白、白签零裁切重叠） */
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

    // Row 1 (顶部 z = -2.05): 三层光学亚克力板 + 高透水箱 + 棉棒弹簧组（严格对称留白，零重叠！）
    const kBot = buildHumidifierDeck('bottom');
    addKit('bottom-deck', kBot, [-3.65, 0.020, -2.05], [0, 0.04, 0.80]);

    const kMid = buildHumidifierDeck('mid');
    addKit('mid-deck', kMid, [-1.75, 0.002, -2.05], [0, 0.04, 0.80]);

    const kTop = buildHumidifierDeck('top');
    addKit('top-deck', kTop, [0.15, 0.002, -2.05], [0, 0.04, 0.80]);

    const kTank = buildWaterTankAssembly();
    kTank.userData.setWaterPct(0); // 开箱态水箱为空！
    addKit('water-tank', kTank, [1.95, 0.002, -2.05], [0, 0.04, 0.72]);

    const kWick = buildCottonWickAssembly(true);
    kWick.rotation.z = Math.PI / 2;
    addKit('cotton-wick', kWick, [4.25, 0.09, -2.05], [-0.55, 0.04, 0.42]);

    // Row 2 (中排 z = -0.10): 雾化片 + 驱动板 + MOSFET + 泡棉 + 主控板/扩展板 + 传感器/屏显
    addKit('piezo-disc', buildPiezoAtomizerDisc(), [-3.85, 0.002, -0.25], [0, 0.04, 0.28]);
    addKit('atomizer-driver', buildAtomizerDriverPcb(), [-3.15, 0.002, -0.25], [0, 0.04, 0.28]);
    addKit('mosfet-module', buildMosfetModule(), [-2.30, 0.002, -0.25], [0, 0.04, 0.28]);
    addKit('foam-pad', buildFoamPadsPair(), [-1.45, 0.002, -0.25], [0, 0.04, 0.28]);

    // 主控板 (UNO 与 ESP32 拆为两张独立散件按当前 board 切换显隐)
    addKit('esp32-shield', buildEsp32ExpansionBoard(), [-0.35, 0.002, -0.28], [0, 0.04, 0.42]);
    addKit('esp32-devkit', buildEsp32DevKitV1(false), [-0.35, 0.002, 0.48], [0, 0.04, 0.28]);
    addKit('uno-board', buildUnoBoardOnly(), [-0.35, 0.002, -0.28], [0, 0.04, 0.42]);
    addKit('uno-shield', buildSensorShieldV5Only(), [-0.35, 0.002, 0.48], [0, 0.04, 0.42]);

    // 右侧传感器与屏显
    const kOled = buildOledWithCradle();
    addKit('oled-screen', kOled, [0.85, 0.002, -0.22], [0, 0.04, 0.34]);
    addKit('mode-button', buildModeButtonModule(), [1.62, 0.002, -0.22], [0, 0.04, 0.28]);
    addKit('rgb-ring', buildWs2812RgbRing(), [2.35, 0.002, -0.22], [0, 0.04, 0.34]);

    const kProbe = buildWaterLevelProbe();
    kProbe.rotation.z = Math.PI / 2;
    addKit('water-probe', kProbe, [3.35, 0.020, -0.22], [-0.26, 0.04, 0.28]);

    const kDht = buildDht22WithBracket(true);
    kDht.rotation.z = Math.PI / 2;
    addKit('dht22-sensor', kDht, [3.95, 0.12, -0.22], [0, 0.04, 0.32]);

    // Row 3 (底排 z = +1.75): 供电套件 + 蜂鸣器 + ESP32 保护件 + 紧固件 + 红黑电源线 + 20× 杜邦扁带
    addKit('typec-power', buildTypeCPowerModule(), [-3.85, 0.002, 1.55], [0, 0.04, 0.28]);
    addKit('power-switch', buildSlidePowerSwitch(), [-3.18, 0.002, 1.55], [0, 0.04, 0.26]);
    addKit('dc-plug', buildDcScrewPlug(), [-2.48, 0.002, 1.55], [0, 0.04, 0.28]);
    addKit('active-buzzer', buildActiveBuzzer(), [-1.75, 0.002, 1.55], [0, 0.04, 0.26]);

    addKit('esp32-divider', buildEsp32DividerKnolling(), [-1.02, 0.002, 1.55], [0, 0.04, 0.26]);
    addKit('esp32-npn', buildEsp32NpnKnolling(), [-0.30, 0.002, 1.55], [0, 0.04, 0.26]);

    this.knollingStandoffs = addKit('m3-standoffs', buildStandoffKitKnolling(), [0.70, 0.002, 1.62], [0.05, 0.04, 0.44]);
    this.knollingFasteners = addKit('m3-fasteners', buildFastenerKitKnolling(), [1.65, 0.002, 1.62], [0, 0.04, 0.36]);
    addKit('hookup-wires', buildHookupCoils(), [2.42, 0.002, 1.62], [0, 0.04, 0.34]);
    this.knollingJumpers = addKit('dupont-wires-20', buildDupontRibbon20(), [3.60, 0.002, 1.68], [0, 0.04, 0.44]);
  }

  /** 查询旋转 180° 后的主控板任意精确引脚世界坐标 (0.000 mm 精确对齐！) */
  _getCtrlPinWorld(board, pinName, rowType = 'S') {
    const local = getControllerPinLocal(board, pinName, rowType);
    const { ctrlCenter, ctrlPcbY } = HUMIDIFIER_COORDS;
    // 主控板绕 Y 旋转 180° (Math.PI)：world = (cx - lx, ctrlPcbY + ly, cz - lz)
    return new THREE.Vector3(ctrlCenter.x - local.x, ctrlPcbY + local.y, ctrlCenter.z - local.z);
  }

  /** 构建整机 1:1 真实毫米级同轴装配体 + 全部动态形变排线系统 */
  _buildAssembledHumidifier() {
    this.assembledRoot = new THREE.Group();
    this.scene.add(this.assembledRoot);

    const C = HUMIDIFIER_COORDS;

    // 底部暖深褐径向软接触阴影贴花 (SOP Gate #7)
    const softShadowTex = this._createSoftShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 1.85),
      new THREE.MeshBasicMaterial({
        map: softShadowTex,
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
    contactShadow.renderOrder = 0;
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

    // ===== Step 2: 底座 + 4×58mm 铜柱 + 4×底螺丝 + 高透水箱 + 棉棒弹簧 + 干湿隔离中隔板 =====
    this.bottomDeckObj = registerPart('bottom-deck', buildHumidifierDeck('bottom'), [0, C.bottomDeckY, 0], [0, -0.35, 0]);

    // 4 根 58 mm 下层黄铜立柱 + 4 颗底部螺丝
    const lowerStandoffGroup = new THREE.Group();
    for (const [cx, cz] of C.cornerStandoffs) {
      const st = buildHexStandoff(C.tankH);
      st.position.set(cx, C.bottomTopY, cz);
      const botSc = buildM3Screw(0.06);
      botSc.rotation.x = Math.PI;
      botSc.position.set(cx, C.bottomDeckY, cz);
      lowerStandoffGroup.add(st, botSc);
    }
    this.lowerStandoffsObj = registerPart('m3-standoffs-lower', lowerStandoffGroup, [0, 0, 0], [0, -0.18, 0]);
    this.lowerStandoffsObj.traverse((c) => (c.userData.partId = 'm3-standoffs'));

    this.waterTankObj = registerPart('water-tank', buildWaterTankAssembly(), [0, C.bottomTopY, 0], [0, -0.12, 0]);
    this.cottonWickObj = registerPart('cotton-wick', buildCottonWickAssembly(true), [C.nozzlePos.x, C.bottomTopY + 0.024, C.nozzlePos.z], [0, 0.16, 0]);
    this.midDeckObj = registerPart('mid-deck', buildHumidifierDeck('mid'), [0, C.midDeckY, 0], [0, 0.12, 0]);

    // ===== Step 3: 雾化驱动板 + 4×52mm 上层铜柱 + 天窗顶盖 + 20mm 压电雾化片 + 连续穿槽压电双线 =====
    const foamDriver = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.018, 0.20),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.88 })
    );
    foamDriver.position.set(C.driverPos.x, C.midTopY + 0.009, C.driverPos.z);
    this.foamDriverObj = registerPart('foam-driver', foamDriver, [C.driverPos.x, C.midTopY + 0.009, C.driverPos.z], [-0.12, 0.22, 0.10]);
    this.foamDriverObj.traverse((c) => (c.userData.partId = 'foam-pad'));

    this.driverObj = registerPart('atomizer-driver', buildAtomizerDriverPcb(), [C.driverPos.x, C.midTopY + 0.018, C.driverPos.z], [-0.15, 0.28, 0.14]);

    const upperStandoffGroup = new THREE.Group();
    for (const [cx, cz] of C.cornerStandoffs) {
      const st = buildHexStandoff(C.upperH);
      st.position.set(cx, C.midTopY, cz);
      const topSc = buildM3Screw(0.06);
      topSc.position.set(cx, C.topTopY, cz);
      upperStandoffGroup.add(st, topSc);
    }
    this.upperStandoffsObj = registerPart('m3-standoffs-upper', upperStandoffGroup, [0, 0, 0], [0, 0.34, 0]);
    this.upperStandoffsObj.traverse((c) => (c.userData.partId = 'm3-standoffs'));

    this.topDeckObj = registerPart('top-deck', buildHumidifierDeck('top'), [0, C.topDeckY, 0], [0, 0.56, 0]);
    this.piezoObj = registerPart('piezo-disc', buildPiezoAtomizerDisc(), [C.nozzlePos.x, C.topTopY, C.nozzlePos.z], [-0.08, 0.72, 0.04]);

    // 连续穿槽 108kHz 压电片红黑硅胶引线 (从顶盖雾化片焊盘 -> 经 top-deck piezoSlot 连续下穿 -> 扣入驱动板 PH2.0 白座!)
    this.piezoWireGroup = new THREE.Group();
    this.piezoWireMorphs = [];
    const piezoWireColors = [
      { hex: '#DC2626', ox: 0.055, oz: 0.068, tx: -0.012 },
      { hex: '#1B1F27', ox: 0.072, oz: 0.052, tx: 0.012 },
    ];
    for (const pw of piezoWireColors) {
      const startPt = new THREE.Vector3(C.nozzlePos.x + pw.ox, C.topTopY + 0.016, C.nozzlePos.z + pw.oz);
      const slotTop = new THREE.Vector3(C.piezoSlot.x + pw.tx, C.topTopY + 0.012, C.piezoSlot.z);
      const slotBot = new THREE.Vector3(C.piezoSlot.x + pw.tx, C.topDeckY - 0.035, C.piezoSlot.z);
      const midDrop = new THREE.Vector3(C.piezoSlot.x + pw.tx * 1.1, C.midTopY + 0.24, C.driverPos.z - 0.07);
      const phEntry = new THREE.Vector3(C.driverPos.x + 0.088 + pw.tx, C.midTopY + 0.082, C.driverPos.z - 0.062);

      // 阶段 0：压电片悬停待插、线尾垂出槽口上方；阶段 1：线尾穿过槽口悬于 PH2.0 上方；阶段 2：完整插入 PH2.0 座！
      const stage0 = [
        startPt.clone().add(new THREE.Vector3(0, 0.25, 0)),
        slotTop.clone().add(new THREE.Vector3(0, 0.20, 0)),
        slotTop.clone().add(new THREE.Vector3(0, 0.04, 0)),
        slotBot.clone().add(new THREE.Vector3(0, -0.06, 0)),
      ];
      const stage1 = [startPt, slotTop, slotBot, midDrop.clone().add(new THREE.Vector3(0, 0.14, 0)), phEntry.clone().add(new THREE.Vector3(0, 0.16, 0))];
      const stage2 = [startPt, slotTop, slotBot, midDrop, phEntry];

      const morph = buildMorphableWireTube({
        stageControlPoints: [stage0, stage1, stage2],
        hexColor: pw.hex,
        wireRadius: 0.0068,
        rings: 48,
      });
      this.piezoWireGroup.add(morph.group);
      this.piezoWireMorphs.push(morph);
    }
    registerPart('wire-piezo', this.piezoWireGroup, [0, 0, 0], [-0.10, 0.42, 0.08]);

    // ===== Step 4: MOSFET 功率开关模块 + OUT -> 雾化驱动板大电流输出红黑导线 =====
    const foamMos = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.018, 0.20),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.88 })
    );
    this.foamMosObj = registerPart('foam-mosfet', foamMos, [C.mosfetPos.x, C.midTopY + 0.009, C.mosfetPos.z], [-0.14, 0.22, -0.10]);
    this.foamMosObj.traverse((c) => (c.userData.partId = 'foam-pad'));

    this.mosfetObj = registerPart('mosfet-module', buildMosfetModule(), [C.mosfetPos.x, C.midTopY + 0.018, C.mosfetPos.z], [-0.16, 0.28, -0.12]);

    // MOSFET OUT+/OUT- -> 驱动板 5V+/GND 贴板弧线（绕过左侧烟囱立柱外侧 x = -0.60，零穿模！）
    this.loadWireGroup = new THREE.Group();
    this.loadWireMorphs = [];
    const loadSpecs = [
      { hex: '#DC2626', ox: -0.110, laneX: -0.615, yOff: 0.045 },
      { hex: '#1B1F27', ox: -0.060, laneX: -0.585, yOff: 0.036 },
    ];
    for (const ls of loadSpecs) {
      const pMos = new THREE.Vector3(C.mosfetPos.x + ls.ox, C.midTopY + 0.068, C.mosfetPos.z + 0.106);
      const pLane1 = new THREE.Vector3(ls.laneX, C.midTopY + ls.yOff, C.mosfetPos.z + 0.22);
      const pLane2 = new THREE.Vector3(ls.laneX, C.midTopY + ls.yOff, C.driverPos.z - 0.16);
      const pDrv = new THREE.Vector3(C.driverPos.x + ls.ox, C.midTopY + 0.068, C.driverPos.z - 0.110);

      const st0 = [
        pMos.clone().add(new THREE.Vector3(0, 0.24, 0)),
        pLane1.clone().add(new THREE.Vector3(0, 0.28, 0)),
        pLane2.clone().add(new THREE.Vector3(0, 0.28, 0)),
        pDrv.clone().add(new THREE.Vector3(0, 0.24, 0)),
      ];
      const st1 = [pMos, pLane1, pLane2, pDrv.clone().add(new THREE.Vector3(0, 0.12, 0))];
      const st2 = [pMos, pLane1, pLane2, pDrv];
      const morph = buildMorphableWireTube({ stageControlPoints: [st0, st1, st2], hexColor: ls.hex, wireRadius: 0.0086, rings: 46 });
      this.loadWireGroup.add(morph.group);
      this.loadWireMorphs.push(morph);
    }
    registerPart('wire-load', this.loadWireGroup, [0, 0, 0], [-0.18, 0.26, 0]);

    // ===== Step 5: 4×10mm 主控铜柱 + 双主板 (UNO+Shield / ESP32+Expansion, 绕 Y 旋转 180° 使 DC 口朝右外侧！) =====
    const ctrlStandoffGroup = new THREE.Group();
    for (const [sx, sz] of C.ctrlStandoffs) {
      const st = buildHexStandoff(0.10);
      st.position.set(sx, C.midTopY, sz);
      const scTop = buildM3Screw(0.05);
      scTop.position.set(sx, C.ctrlPcbY + 0.016, sz);
      ctrlStandoffGroup.add(st, scTop);
    }
    this.ctrlStandoffsObj = registerPart('ctrl-standoffs', ctrlStandoffGroup, [0, 0, 0], [0.06, 0.26, 0]);
    this.ctrlStandoffsObj.traverse((c) => (c.userData.partId = 'm3-standoffs'));

    this.esp32Obj = registerPart('esp32-board', buildEsp32WithShield(), [C.ctrlCenter.x, C.ctrlPcbY, C.ctrlCenter.z], [0.08, 0.34, 0]);
    this.esp32Obj.rotation.y = Math.PI;
    this.esp32Obj.userData.espParts.shield.traverse((c) => (c.userData.partId = 'esp32-shield'));
    this.esp32Obj.userData.espParts.devkit.traverse((c) => (c.userData.partId = 'esp32-devkit'));

    this.unoObj = registerPart('uno-board', buildUnoWithShield(), [C.ctrlCenter.x, C.ctrlPcbY, C.ctrlCenter.z], [0.08, 0.34, 0]);
    this.unoObj.rotation.y = Math.PI;
    this.unoObj.userData.unoParts.uno.traverse((c) => (c.userData.partId = 'uno-board'));
    this.unoObj.userData.unoParts.shield.traverse((c) => (c.userData.partId = 'uno-shield'));

    // ===== Step 6: 浸水镀金水位探针 + 前置 25° OLED 屏 + 轻触模式按键 + 顶部 WS2812 灯环 + 右外侧背风 DHT22 =====
    this.waterProbeObj = registerPart('water-probe', buildWaterLevelProbe(), [C.waterProbePos.x, C.midDeckY - 0.38, C.waterProbePos.z], [-0.22, 0.30, -0.05]);
    this.oledObj = registerPart('oled-screen', buildOledWithCradle(), [C.oledPos.x, C.midTopY, C.oledPos.z], [0.06, 0.24, 0.36]);
    this.buttonObj = registerPart('mode-button', buildModeButtonModule(), [C.buttonPos.x, C.midTopY, C.buttonPos.z], [0.22, 0.24, 0.34]);
    this.rgbRingObj = registerPart('rgb-ring', buildWs2812RgbRing(), [C.nozzlePos.x, C.topTopY + 0.002, C.nozzlePos.z], [-0.08, 0.78, 0.04]);

    this.dhtObj = registerPart('dht22-sensor', buildDht22WithBracket(true), [C.dhtNormalPos.x, C.dhtNormalPos.y, C.dhtNormalPos.z], [0.42, 0.28, -0.06]);

    // ===== Step 7: Type-C 5V 母座 + 总电源开关 + 绿色 DC 汇流插头（水平推入 + 4 线同步形变）+ 台面预焊线束 =====
    this.typecObj = registerPart('typec-power', buildTypeCPowerModule(), [C.typecPos.x, C.midTopY, C.typecPos.z], [0, 0.26, -0.32]);
    this.switchObj = registerPart('power-switch', buildSlidePowerSwitch(), [C.switchPos.x, C.midTopY, C.switchPos.z], [0.12, 0.26, -0.32]);

    // DC 圆形汇流插头就位坐标（UNO DC 在 local z=+0.155 -> 旋转 180° 后世界 z = -0.02 - 0.155 = -0.175；ESP32 在 z = -0.02）
    this.dcPlugObj = registerPart('dc-plug', buildDcScrewPlug(), [C.ctrlCenter.x + 0.515, C.ctrlPcbY + 0.022, C.ctrlCenter.z], [0.40, 0.34, 0]);
    this.dcPlugObj.userData.espHome = new THREE.Vector3(C.ctrlCenter.x + 0.515, C.ctrlPcbY + 0.022, C.ctrlCenter.z);
    this.dcPlugObj.userData.unoHome = new THREE.Vector3(C.ctrlCenter.x + 0.525, C.ctrlPcbY + 0.022, C.ctrlCenter.z - 0.155);

    // 4 根 5V 供电汇流形变导线 (Type-C <-> Switch <-> DC Plug <-> MOSFET VIN)
    this.powerWireGroup = new THREE.Group();
    this.powerWireMorphs = { esp32: [], uno: [] };
    for (const bd of ['esp32', 'uno']) {
      const dcHome = bd === 'esp32' ? this.dcPlugObj.userData.espHome : this.dcPlugObj.userData.unoHome;
      const dcPre = dcHome.clone().add(new THREE.Vector3(0.24, 0, 0));
      const pTypeCRed = new THREE.Vector3(C.typecPos.x - 0.025, C.midTopY + 0.055, C.typecPos.z + 0.075);
      const pTypeCBlk = new THREE.Vector3(C.typecPos.x + 0.025, C.midTopY + 0.055, C.typecPos.z + 0.075);
      const pSwIn = new THREE.Vector3(C.switchPos.x - 0.028, C.midTopY + 0.024, C.switchPos.z + 0.056);
      const pSwOut = new THREE.Vector3(C.switchPos.x, C.midTopY + 0.024, C.switchPos.z + 0.056);
      const pMosRed = new THREE.Vector3(C.mosfetPos.x - 0.110, C.midTopY + 0.068, C.mosfetPos.z - 0.106);
      const pMosBlk = new THREE.Vector3(C.mosfetPos.x - 0.060, C.midTopY + 0.068, C.mosfetPos.z - 0.106);

      const mkStage = (dcPos, isRed) => {
        const dcTerm = dcPos.clone().add(new THREE.Vector3(0.095, 0.048, isRed ? -0.028 : 0.028));
        return dcTerm;
      };

      const grp = new THREE.Group();
      const specs = [
        // 1. Type-C V+ -> 总开关
        {
          hex: '#DC2626',
          st0: [pTypeCRed, new THREE.Vector3(0.14, C.midTopY + 0.09, -0.42), pSwIn],
          st1: [pTypeCRed, new THREE.Vector3(0.14, C.midTopY + 0.065, -0.43), pSwIn],
        },
        // 2. 总开关 -> DC 汇流插头 (+)
        {
          hex: '#DC2626',
          st0: [pSwOut, new THREE.Vector3(0.58, C.midTopY + 0.11, -0.44), new THREE.Vector3(0.84, C.ctrlPcbY + 0.08, dcPre.z - 0.06), mkStage(dcPre, true)],
          st1: [pSwOut, new THREE.Vector3(0.54, C.midTopY + 0.09, -0.42), new THREE.Vector3(0.76, C.ctrlPcbY + 0.07, dcHome.z - 0.04), mkStage(dcHome, true)],
        },
        // 3. Type-C GND -> DC 汇流插头 (-)
        {
          hex: '#1B1F27',
          st0: [pTypeCBlk, new THREE.Vector3(0.32, C.midTopY + 0.07, -0.39), new THREE.Vector3(0.84, C.ctrlPcbY + 0.06, dcPre.z + 0.05), mkStage(dcPre, false)],
          st1: [pTypeCBlk, new THREE.Vector3(0.30, C.midTopY + 0.06, -0.39), new THREE.Vector3(0.76, C.ctrlPcbY + 0.06, dcHome.z + 0.04), mkStage(dcHome, false)],
        },
        // 4. DC 汇流插头 (+) -> 左侧 MOSFET VIN+ (并联直供大电流！)
        {
          hex: '#DC2626',
          st0: [mkStage(dcPre, true), new THREE.Vector3(0.68, C.midTopY + 0.10, -0.58), new THREE.Vector3(-0.18, C.midTopY + 0.07, -0.58), pMosRed],
          st1: [mkStage(dcHome, true), new THREE.Vector3(0.62, C.midTopY + 0.08, -0.57), new THREE.Vector3(-0.18, C.midTopY + 0.06, -0.57), pMosRed],
        },
        // 5. DC 汇流插头 (-) -> 左侧 MOSFET VIN- (单点共地！)
        {
          hex: '#1B1F27',
          st0: [mkStage(dcPre, false), new THREE.Vector3(0.68, C.midTopY + 0.08, -0.54), new THREE.Vector3(-0.18, C.midTopY + 0.05, -0.54), pMosBlk],
          st1: [mkStage(dcHome, false), new THREE.Vector3(0.62, C.midTopY + 0.06, -0.53), new THREE.Vector3(-0.18, C.midTopY + 0.045, -0.53), pMosBlk],
        },
      ];
      for (const sp of specs) {
        const m = buildMorphableWireTube({ stageControlPoints: [sp.st0, sp.st1], hexColor: sp.hex, wireRadius: 0.0082, rings: 44 });
        grp.add(m.group);
        this.powerWireMorphs[bd].push(m);
      }
      this.powerWireGroup.add(grp);
      this.powerWireMorphs[bd].group = grp;
    }
    registerPart('wire-power', this.powerWireGroup, [0, 0, 0], [0.18, 0.28, -0.22]);

    // 装机态蜂鸣器（第 8 步从右侧台面抛物线飞入机身后右位）
    this.assembledBuzzerObj = registerPart('active-buzzer', buildActiveBuzzer(), [C.buzzerPos.x, C.midTopY, C.buzzerPos.z], [0.22, 0.26, -0.28]);

    // 第 7 步切割垫台面预焊好的外设线束（在机身右侧绿垫 x = +1.35 处焊接热缩，保持原位直到第 8 步对应子步飞入上机！）
    this.benchBuzzerEsp32 = buildBenchBuzzerHarness('esp32');
    this.benchBuzzerEsp32.position.set(1.36, 0.002, 0.42);
    this._isolateAndTagTree(this.benchBuzzerEsp32, 'active-buzzer');
    this.assembledRoot.add(this.benchBuzzerEsp32);

    this.benchBuzzerUno = buildBenchBuzzerHarness('uno');
    this.benchBuzzerUno.position.set(1.36, 0.002, 0.42);
    this._isolateAndTagTree(this.benchBuzzerUno, 'active-buzzer');
    this.assembledRoot.add(this.benchBuzzerUno);

    this.benchWaterDivider = buildBenchWaterDividerHarness();
    this.benchWaterDivider.position.set(1.36, 0.002, -0.18);
    this._isolateAndTagTree(this.benchWaterDivider, 'esp32-divider');
    this.assembledRoot.add(this.benchWaterDivider);

    // 3D 排针双端金色发光定位靶标环 (SOP Gate #21)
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

    // 构建 ESP32 与 UNO 两套第 8 步 7 路全动态形变排线！
    this.assembledRoot.updateMatrixWorld(true);
    this.wiringSets.esp32 = this._buildBoardWiringSet('esp32');
    this.wiringSets.uno = this._buildBoardWiringSet('uno');
  }

  /** 为 UNO / ESP32 分别构造 7 路双端按序插针形变排线 (零穿模、全轴对齐、实时跟线) */
  _buildBoardWiringSet(board) {
    const C = HUMIDIFIER_COORDS;
    const root = new THREE.Group();
    this.assembledRoot.add(root);

    const byWireId = new Map();
    const actsList = [];

    const pin = (name, row = 'S') => this._getCtrlPinWorld(board, name, row);

    // 获取前置 25° 倾斜 OLED 屏 4 根背面排针精确世界坐标与法向轴
    const oledPivot = this.oledObj.userData.screenPivot;
    const oledBackAxis = new THREE.Vector3(0, 0, -1).applyQuaternion(oledPivot.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const oledPin = (idx) => {
      const lx = (idx - 1.5) * 0.0254; // 0:GND, 1:VCC, 2:SCL, 3:SDA
      return oledPivot.localToWorld(new THREE.Vector3(lx, 0.106, -0.012));
    };

    // 获取右外侧背风 DHT22 3 根向内 (-X) 排针精确世界坐标
    const dhtPinWorld = (basePos, idx) => new THREE.Vector3(basePos.x - 0.032, basePos.y - 0.068, basePos.z + (idx - 1) * 0.0254);

    // 通用构造：双端按序推入排针的 3 阶段动态形变跳线 (Stage 0 悬停 -> Stage 1 模块端锁死、主控端悬空 9mm -> Stage 2 主控端垂直推入！)
    const addDualEndLead = (actGroup, { startPos, startAxis, endPos, endAxis = UP_AXIS, midPoints = [], hexColor, wireRadius = 0.0074 }) => {
      const sAx = startAxis.clone().normalize();
      const eAx = endAxis.clone().normalize();
      const sPoise = startPos.clone().addScaledVector(sAx, 0.16);
      const ePoise = endPos.clone().addScaledVector(eAx, 0.11);
      const midLift = midPoints.map((p) => p.clone().add(new THREE.Vector3(0, 0.16, 0)));

      const lead = buildMorphablePinLead({
        stages: [
          { startPos: sPoise, startAxis: sAx, endPos: ePoise.clone().add(new THREE.Vector3(0, 0.14, 0)), endAxis: eAx, midPoints: midLift },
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
      const extraUpdater = buildFn(grp, morphLeads);
      this._isolateAndTagTree(grp, partId);
      root.add(grp);
      const entry = {
        wireId,
        partId,
        group: grp,
        morphLeads,
        calloutA: calloutA.clone(),
        calloutB: calloutB.clone(),
        extraUpdater,
      };
      byWireId.set(wireId, entry);
      actsList.push(entry);
      this.assembledRaycastRoots.push(grp);
      return entry;
    };

    // ===== Act 0: 0.96" OLED I²C 4 线 (GND / VCC / SCL / SDA) =====
    const pSda = board === 'esp32' ? pin('21', 'S') : pin('A4', 'S');
    const pScl = board === 'esp32' ? pin('22', 'S') : pin('A5', 'S');
    const pOledV = board === 'esp32' ? pin('21', 'V') : pin('A4', 'V');
    const pOledG = board === 'esp32' ? pin('21', 'G') : pin('A4', 'G');
    registerAct('w-oled', 'wire-oled', oledPin(2), pSda, (grp, leads) => {
      const defs = [
        { i: 0, end: pOledG, hex: '#1B1F27', archY: 1.04 },
        { i: 1, end: pOledV, hex: '#DC2626', archY: 1.07 },
        { i: 2, end: pScl, hex: '#EAB308', archY: 1.10 },
        { i: 3, end: pSda, hex: '#2563EB', archY: 1.13 },
      ];
      for (const d of defs) {
        const sp = oledPin(d.i);
        const mid = new THREE.Vector3((sp.x + d.end.x) * 0.5 + 0.04, d.archY, (sp.z + d.end.z) * 0.5);
        leads.push(addDualEndLead(grp, { startPos: sp, startAxis: oledBackAxis, endPos: d.end, midPoints: [mid], hexColor: d.hex }));
      }
    });

    // ===== Act 1: DHT22 背风温湿度传感器 3 线 (支持第 10 步故障移动实时弯曲跟线！) =====
    const pDhtS = board === 'esp32' ? pin('4', 'S') : pin('D2', 'S');
    const pDhtV = board === 'esp32' ? pin('3V3', 'V') : pin('D2', 'V');
    const pDhtG = board === 'esp32' ? pin('4', 'G') : pin('D2', 'G');
    const dhtAct = registerAct('w-dht', 'wire-dht', dhtPinWorld(C.dhtNormalPos, 1), pDhtS, (grp, leads) => {
      const dhtDefs = [
        { i: 0, end: pDhtV, hex: '#DC2626', dy: 0.08 },
        { i: 1, end: pDhtS, hex: '#10B981', dy: 0.11 },
        { i: 2, end: pDhtG, hex: '#1B1F27', dy: 0.06 },
      ];
      for (const d of dhtDefs) {
        const sp = dhtPinWorld(C.dhtNormalPos, d.i);
        const mid = new THREE.Vector3((sp.x + d.end.x) * 0.5 + 0.06, Math.max(sp.y, d.end.y) + d.dy + 0.14, (sp.z + d.end.z) * 0.5);
        leads.push(addDualEndLead(grp, { startPos: sp, startAxis: new THREE.Vector3(-1, 0, 0), endPos: d.end, midPoints: [mid], hexColor: d.hex }));
      }
      return { dhtDefs };
    });
    dhtAct.updateForDhtPos = (curDhtPos) => {
      const { dhtDefs } = dhtAct.extraUpdater;
      dhtDefs.forEach((d, idx) => {
        const newSp = dhtPinWorld(curDhtPos, d.i);
        const mid1 = new THREE.Vector3(
          THREE.MathUtils.lerp(newSp.x, d.end.x, 0.35),
          Math.max(newSp.y, d.end.y) + 0.18 + d.dy,
          THREE.MathUtils.lerp(newSp.z, d.end.z, 0.35)
        );
        const mid2 = new THREE.Vector3(
          THREE.MathUtils.lerp(newSp.x, d.end.x, 0.72),
          Math.max(newSp.y, d.end.y) + 0.16 + d.dy * 0.5,
          THREE.MathUtils.lerp(newSp.z, d.end.z, 0.72)
        );
        dhtAct.morphLeads[idx].updateFinalStart(newSp, [mid1, mid2]);
      });
    };

    // ===== Act 2: 模式轻触按键 2 线 (SIG 紫 / GND 黑) =====
    const pBtnS = board === 'esp32' ? pin('18', 'S') : pin('D3', 'S');
    const pBtnG = board === 'esp32' ? pin('18', 'G') : pin('D3', 'G');
    const btnPinS = new THREE.Vector3(C.buttonPos.x - 0.0254, C.midTopY + 0.041, C.buttonPos.z - 0.052);
    const btnPinG = new THREE.Vector3(C.buttonPos.x + 0.0254, C.midTopY + 0.041, C.buttonPos.z - 0.052);
    registerAct('w-btn', 'wire-btn', btnPinS, pBtnS, (grp, leads) => {
      leads.push(addDualEndLead(grp, {
        startPos: btnPinS,
        startAxis: UP_AXIS,
        endPos: pBtnS,
        midPoints: [new THREE.Vector3(0.46, 1.06, 0.22)],
        hexColor: '#8B5CF6',
      }));
      leads.push(addDualEndLead(grp, {
        startPos: btnPinG,
        startAxis: UP_AXIS,
        endPos: pBtnG,
        midPoints: [new THREE.Vector3(0.50, 1.02, 0.24)],
        hexColor: '#1B1F27',
      }));
    });

    // ===== Act 3: MOSFET PWM 触发 2 线 (SIG 橙 / GND 黑) =====
    const pMosS = board === 'esp32' ? pin('25', 'S') : pin('D5', 'S');
    const pMosG = board === 'esp32' ? pin('25', 'G') : pin('D5', 'G');
    const mosPinS = new THREE.Vector3(C.mosfetPos.x + 0.132, C.midTopY + 0.058, C.mosfetPos.z + 0.012 - 0.0127);
    const mosPinG = new THREE.Vector3(C.mosfetPos.x + 0.132, C.midTopY + 0.058, C.mosfetPos.z + 0.012 + 0.0127);
    registerAct('w-mosfet', 'wire-mosfet', mosPinS, pMosS, (grp, leads) => {
      leads.push(addDualEndLead(grp, {
        startPos: mosPinS,
        startAxis: UP_AXIS,
        endPos: pMosS,
        midPoints: [new THREE.Vector3(-0.18, 1.02, -0.24), new THREE.Vector3(0.02, 1.08, 0.02)],
        hexColor: '#F97316',
      }));
      leads.push(addDualEndLead(grp, {
        startPos: mosPinG,
        startAxis: UP_AXIS,
        endPos: pMosG,
        midPoints: [new THREE.Vector3(-0.16, 0.99, -0.20), new THREE.Vector3(0.04, 1.04, 0.05)],
        hexColor: '#1B1F27',
      }));
    });

    // ===== Act 4: 顶部 WS2812B 喷雾口灯环 3 芯连续穿槽排线 (经 top-deck rgbSlot 下穿 -> 垂直推入主控！) =====
    const pRgbS = board === 'esp32' ? pin('26', 'S') : pin('D6', 'S');
    const pRgbV = board === 'esp32' ? pin('26', 'V') : pin('D6', 'V');
    const pRgbG = board === 'esp32' ? pin('26', 'G') : pin('D6', 'G');
    const rgbPadCenter = new THREE.Vector3(C.nozzlePos.x + 0.165, C.topTopY + 0.020, C.nozzlePos.z);
    registerAct('w-rgb', 'wire-rgb', rgbPadCenter, pRgbS, (grp, leads) => {
      const rgbDefs = [
        { k: -1, end: pRgbS, hex: '#06B6D4' },
        { k: 0, end: pRgbV, hex: '#DC2626' },
        { k: 1, end: pRgbG, hex: '#1B1F27' },
      ];
      for (const d of rgbDefs) {
        const padPos = new THREE.Vector3(C.nozzlePos.x + 0.165, C.topTopY + 0.018, C.nozzlePos.z + d.k * 0.0254);
        const slotTop = new THREE.Vector3(C.rgbSlot.x, C.topTopY + 0.012, C.rgbSlot.z + d.k * 0.020);
        const slotBot = new THREE.Vector3(C.rgbSlot.x, C.topDeckY - 0.040, C.rgbSlot.z + d.k * 0.020);
        const midAir = new THREE.Vector3((slotBot.x + d.end.x) * 0.5, 1.12, (slotBot.z + d.end.z) * 0.5 + d.k * 0.02);
        const endPoise = d.end.clone().add(new THREE.Vector3(0, 0.11, 0));

        const lead = buildMorphablePinLead({
          stages: [
            {
              startPos: padPos,
              startAxis: new THREE.Vector3(1, 0, 0),
              endPos: slotBot.clone().add(new THREE.Vector3(0.06, -0.14, 0)),
              endAxis: new THREE.Vector3(0, 1, 0),
              midPoints: [slotTop, slotBot],
            },
            {
              startPos: padPos,
              startAxis: new THREE.Vector3(1, 0, 0),
              endPos: endPoise,
              endAxis: UP_AXIS,
              midPoints: [slotTop, slotBot, midAir],
            },
            {
              startPos: padPos,
              startAxis: new THREE.Vector3(1, 0, 0),
              endPos: d.end,
              endAxis: UP_AXIS,
              midPoints: [slotTop, slotBot, midAir],
            },
          ],
          hexColor: d.hex,
          startSocketPoles: 0, // 顶部直接焊盘出线，下端为 1P 杜邦母头！
          endSocketPoles: 1,
          wireRadius: 0.0072,
          rings: 52,
        });
        grp.add(lead.group);
        leads.push(lead);
      }
    });

    // ===== Act 5: 5V 有源报警蜂鸣器 (第 7 步机旁绿垫预焊，本步飞入机身后右并插针！) =====
    const pBuzS = board === 'esp32' ? pin('27', 'S') : pin('D8', 'S');
    const pBuzV = board === 'esp32' ? pin('27', 'V') : pin('D8', 'V');
    const pBuzG = board === 'esp32' ? pin('27', 'G') : pin('D8', 'G');
    const buzOrigin = new THREE.Vector3(C.buzzerPos.x, C.midTopY + 0.036, C.buzzerPos.z + 0.048);
    registerAct('w-buzzer', 'wire-buzzer', buzOrigin, pBuzS, (grp, leads) => {
      const buzDefs =
        board === 'esp32'
          ? [
              { ox: -0.024, end: pBuzV, hex: '#DC2626', archY: 1.07 },
              { ox: 0.0, end: pBuzS, hex: '#EC4899', archY: 1.11 },
              { ox: 0.024, end: pBuzG, hex: '#1B1F27', archY: 1.03 },
            ]
          : [
              { ox: -0.016, end: pBuzS, hex: '#EC4899', archY: 1.09 },
              { ox: 0.016, end: pBuzG, hex: '#1B1F27', archY: 1.04 },
            ];

      for (const d of buzDefs) {
        const sp = buzOrigin.clone().add(new THREE.Vector3(d.ox, 0, 0));
        const mid = new THREE.Vector3((sp.x + d.end.x) * 0.5 + 0.06, d.archY, (sp.z + d.end.z) * 0.5);
        const endPoise = d.end.clone().add(new THREE.Vector3(0, 0.12, 0));

        const lead = buildMorphablePinLead({
          stages: [
            {
              startPos: sp.clone().add(new THREE.Vector3(0.45, 0.25, 0.35)),
              startAxis: new THREE.Vector3(0, 0, 1),
              endPos: endPoise.clone().add(new THREE.Vector3(0.18, 0.14, 0.08)),
              endAxis: UP_AXIS,
              midPoints: [mid.clone().add(new THREE.Vector3(0.25, 0.18, 0.15))],
            },
            { startPos: sp, startAxis: new THREE.Vector3(0, 0, 1), endPos: endPoise, endAxis: UP_AXIS, midPoints: [mid] },
            { startPos: sp, startAxis: new THREE.Vector3(0, 0, 1), endPos: d.end, endAxis: UP_AXIS, midPoints: [mid] },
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

      // ESP32 班：蜂鸣器根部 S8050 NPN + 1kΩ 黑色热缩保护套管 (100% 包覆，零裸脚！)
      if (board === 'esp32') {
        const hsPack = buildHeatShrinkTube(0.10, 0.022);
        hsPack.rotation.x = Math.PI / 2;
        hsPack.position.set(C.buzzerPos.x, C.midTopY + 0.042, C.buzzerPos.z + 0.11);
        grp.add(hsPack);
      }
    });

    // ===== Act 6: 镀金水位探针 3 线 (ESP32 带 1kΩ+2kΩ 热缩分压包接入 ADC1 GPIO 34!) =====
    const pWatS = board === 'esp32' ? pin('34', 'S') : pin('A0', 'S');
    const pWatV = board === 'esp32' ? pin('34', 'V') : pin('A0', 'V');
    const pWatG = board === 'esp32' ? pin('34', 'G') : pin('A0', 'G');
    const probeTopY = C.midDeckY - 0.38 + 0.52 + 0.025;
    const probePin = (k) => new THREE.Vector3(C.waterProbePos.x, probeTopY, C.waterProbePos.z + k * 0.0254);

    registerAct('w-water', 'wire-water', probePin(-1), pWatS, (grp, leads) => {
      const wDefs = [
        { k: -1, end: pWatS, hex: '#EAB308', archY: 1.14, isAo: true },
        { k: 0, end: pWatV, hex: '#DC2626', archY: 1.09, isAo: false },
        { k: 1, end: pWatG, hex: '#1B1F27', archY: 1.04, isAo: false },
      ];
      for (const d of wDefs) {
        const sp = probePin(d.k);
        const zLane = C.waterProbePos.z + d.k * 0.028;
        // 水平直线穿越 (-0.30 -> -0.14) 确保 ESP32 1kΩ+2kΩ 黑色热缩分压管 100% 同轴包覆在 AO 黄线上零悬空！
        const mid1 = new THREE.Vector3(-0.30, d.archY, zLane);
        const mid2 = new THREE.Vector3(-0.14, d.archY, zLane);
        leads.push(addDualEndLead(grp, { startPos: sp, startAxis: UP_AXIS, endPos: d.end, midPoints: [mid1, mid2], hexColor: d.hex }));
      }
      if (board === 'esp32') {
        const hsDiv = buildHeatShrinkTube(0.11, 0.019);
        hsDiv.rotation.z = Math.PI / 2;
        hsDiv.position.set(-0.22, 1.14, C.waterProbePos.z - 0.028);
        grp.add(hsDiv);
      }
    });

    return { root, byWireId, actsList, dhtAct };
  }

  /** 构造第 10 步实测用：真实感 3D 体积感超声波冷雾上升烟柱粒子系统 */
  _buildMistPlumeSystem() {
    this.mistGroup = new THREE.Group();
    this.mistGroup.position.set(HUMIDIFIER_COORDS.nozzlePos.x, HUMIDIFIER_COORDS.topTopY + 0.028, HUMIDIFIER_COORDS.nozzlePos.z);
    this.assembledRoot.add(this.mistGroup);

    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.42, 'rgba(214, 240, 255, 0.58)');
    g.addColorStop(0.78, 'rgba(165, 222, 252, 0.18)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const mistTex = new THREE.CanvasTexture(c);
    mistTex.colorSpace = THREE.SRGBColorSpace;

    for (let i = 0; i < 44; i++) {
      const mat = new THREE.SpriteMaterial({
        map: mistTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.userData = {
        phase: i / 44,
        speed: 0.44 + (i % 7) * 0.055,
        driftX: ((i % 5) - 2) * 0.044,
        driftZ: (((i * 3) % 5) - 2) * 0.044,
        wobble: i * 1.1,
        noPick: true,
      };
      sp.renderOrder = 10;
      this.mistGroup.add(sp);
      this.mistSprites.push(sp);
    }
  }

  /** 绘制 Phase 1 392° 手绘黄色马克笔圆圈（高亮圈出本步所需散件） */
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
      const steps = 68;
      const totalRad = THREE.MathUtils.degToRad(392);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const ang = -0.35 + u * totalRad;
        const jitter = 1 + 0.03 * Math.sin(ang * 3.0) + 0.02 * Math.cos(ang * 5.0);
        pts.push(new THREE.Vector3(center.x + Math.cos(ang) * rx * jitter, 0.016, center.z + Math.sin(ang) * rz * jitter));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 96, 0.022, 8, false);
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
    if (step === 4) return 2;
    if (step === 5) return 2;
    if (step === 6) return 4;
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

  /** 应用当前步骤、主板与时间轴（支持复位动画、自动居中机位） */
  applySceneState({ resetAnim = false, moveCamera = true } = {}) {
    if (resetAnim) {
      this.singleActTarget = null;
      this.restoreAllAfterSingleAct = false;
      this.timelineElapsed = 0;
      this.animPlaying = this._getTotalActs() > 0;
    }

    // 同步开箱散件的双板显隐
    const isEsp = this.board === 'esp32';
    for (const id of ['esp32-shield', 'esp32-devkit', 'esp32-divider', 'esp32-npn']) {
      const g = this.knollingGroups.get(id);
      if (g) g.visible = isEsp;
    }
    for (const id of ['uno-board', 'uno-shield']) {
      const g = this.knollingGroups.get(id);
      if (g) g.visible = !isEsp;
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

    if (moveCamera) {
      this._moveCameraForStep();
    }
    this._applyHighlightState();
  }

  _applyKnollingConsumed(spec) {
    const isEsp = this.board === 'esp32';
    const consumed = new Set(spec?.consumedBefore || []);
    for (const [id, node] of this.knollingGroups.entries()) {
      const partMeta = HUMIDIFIER_PARTS.find((p) => p.id === id);
      const boardOk = !partMeta?.boardOnly || partMeta.boardOnly === this.board;
      node.visible = boardOk && !consumed.has(id);
    }
    if (spec) {
      this.knollingStandoffs?.userData?.setRemaining?.(spec.standoffsRem);
      this.knollingFasteners?.userData?.setRemaining?.(spec.screwsRem);
      this.knollingJumpers?.userData?.setRemaining?.(spec.jumpersRem);
      if (this.knollingStandoffs) {
        const rem = spec.standoffsRem;
        this.knollingStandoffs.visible = rem.s58 + rem.s52 + rem.s10 > 0;
      }
      if (this.knollingFasteners) this.knollingFasteners.visible = spec.screwsRem > 0;
    } else {
      this.knollingStandoffs?.userData?.setRemaining?.({ s58: 4, s52: 4, s10: 4 });
      this.knollingFasteners?.userData?.setRemaining?.(16);
      this.knollingJumpers?.userData?.setRemaining?.(20);
    }
  }

  _moveCameraForStep() {
    if (this.step === 1 || this.timelinePhase === 'intro') {
      this.targetCamPos.set(0.0, 16.4, 10.2);
      this.targetLookAt.set(0.0, 0.02, -0.02);
      this.camAnimating = true;
      return;
    }
    const preset = WORKBENCH_CAM_PRESETS[this.step] || WORKBENCH_CAM_PRESETS[9];
    this.targetCamPos.set(...preset.pos);
    this.targetLookAt.set(...preset.tgt);
    this.camAnimating = true;
  }

  /** 触发单一子步骤重播（如点击第 8 步右侧引脚行 ▸ 按钮，所有已完成的兄弟线束始终保持就位绝不消失！） */
  playSingleAct(actIdx) {
    const total = this._getTotalActs();
    if (actIdx < 0 || actIdx >= total) return;
    const totalDur = this._getStepDuration();
    const prevSaved = this.savedElapsedBeforeSingleAct ?? 0;
    const curEffective = this.timelinePhase === 'done' ? totalDur : this.timelineElapsed;
    this.savedElapsedBeforeSingleAct = Math.max(prevSaved, curEffective);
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

  setSpeed(spd) {
    this.animSpeed = spd;
  }

  setStep(step) {
    this.step = step;
    this.savedElapsedBeforeSingleAct = 0;
    this.applySceneState({ resetAnim: true, moveCamera: true });
  }

  setBoard(board) {
    this.board = board;
    this.applySceneState({ resetAnim: false, moveCamera: false });
  }

  setExploded(flag) {
    this.exploded = flag;
  }

  setHighlightParts(ids = [], fromPanel = false) {
    this.highlightedPartIds = new Set(ids);
    this.panelFocusPartIds = fromPanel ? new Set(ids) : new Set();
    this._applyHighlightState();
  }

  setHighlightWire(wireId = null, fromPanel = false) {
    this.highlightedWireId = wireId;
    if (fromPanel && wireId) {
      const wRow = HUMIDIFIER_WIRING.find((w) => w.id === wireId);
      this.panelFocusPartIds = new Set(wRow ? wRow.focusPartIds : []);
    } else if (!wireId) {
      this.panelFocusPartIds.clear();
    }
    this._applyHighlightState();
  }

  updateSimState(patch) {
    Object.assign(this.simState, patch);
    if (this.waterTankObj?.userData?.setWaterPct) {
      this.waterTankObj.userData.setWaterPct(this.simState.waterPct);
    }
    if (this.oledObj?.userData?.drawOled) {
      this.oledObj.userData.drawOled({
        rh: this.simState.currentRH,
        target: this.simState.targetRH,
        waterPct: this.simState.waterPct,
        mode: this.simState.mode,
        mistOn: this.simState.mistActive,
        alarm: this.simState.lowWaterAlarm,
      });
    }
  }

  zoom(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.multiplyScalar(factor);
    const len = THREE.MathUtils.clamp(offset.length(), this.controls.minDistance, this.controls.maxDistance);
    offset.setLength(len);
    this.camera.position.copy(this.controls.target).add(offset);
    this.camAnimating = false;
  }

  resetCamera() {
    this._moveCameraForStep();
  }

  /** 核心时间轴求值：驱动 Phase 1 黄圈导览 + Phase 2 100% 实体动态组装与形变排线！ */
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
      const pIntro = THREE.MathUtils.clamp(this.timelineElapsed / (this.introDuration * 0.72), 0, 1);
      const easeP = easeOutCubic(pIntro);
      this.introCircleTubes.forEach((m) => {
        m.geometry.setDrawRange(0, Math.floor(m.userData.totalIdx * easeP));
      });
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

  /** 获取当前步骤第 idx 个动作的进度 (0..1)，单步重播时用历史最大进度保持所有已装兄弟零件/线束就位不消失！ */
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

  /** 按步骤与子动作精确编排每个零件与每根形变导线的 100% 实体物理落位 */
  _poseAssembledForStep() {
    const C = HUMIDIFIER_COORDS;
    const ef = this.explodeFactor;
    const isEsp = this.board === 'esp32';

    const setDrop = (obj, prog, liftY = 0.55, offsetVec = null) => {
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

    // ===== Step 2: 底座 + 4×58mm立柱 + 水箱 + 棉棒弹簧 + 干湿隔板 =====
    const p2_0 = this._actProgress(2, 0);
    const p2_1 = this._actProgress(2, 1);
    const p2_2 = this._actProgress(2, 2);
    const p2_3 = this._actProgress(2, 3);
    setDrop(this.bottomDeckObj, p2_0, 0.25);
    setDrop(this.lowerStandoffsObj, p2_0, 0.45);
    setDrop(this.waterTankObj, p2_1, 0.58);
    setDrop(this.cottonWickObj, p2_2, 0.65);
    if (this.cottonWickObj?.userData?.upperChimney) {
      this.cottonWickObj.userData.upperChimney.visible = this._actProgress(3, 1) > 0.05;
    }
    setDrop(this.midDeckObj, p2_3, 0.62);

    // 非第 10 步时水箱保持 68% 静态视觉水量（第 2 步空水箱方便看清底部 304 弹簧！）
    if (this.step !== 10 && this.waterTankObj?.userData?.setWaterPct) {
      this.waterTankObj.userData.setWaterPct(this.step >= 6 ? 68 : 0);
    }

    // ===== Step 3: 雾化驱动板 + 4×52mm上层立柱 + 喷雾天窗顶盖 + 20mm压电雾化片 + 连续穿槽双线 =====
    const p3_0 = this._actProgress(3, 0);
    const p3_1 = this._actProgress(3, 1);
    const p3_2 = this._actProgress(3, 2);
    const p3_3 = this._actProgress(3, 3);
    setDrop(this.foamDriverObj, p3_0, 0.35);
    setDrop(this.driverObj, p3_0, 0.48);
    setDrop(this.upperStandoffsObj, p3_1, 0.48);
    setDrop(this.topDeckObj, p3_1, 0.58);
    setDrop(this.piezoObj, p3_2, 0.44);

    this.piezoWireGroup.visible = p3_2 > 0.05;
    if (this.piezoWireGroup.visible) {
      const stageFloat = p3_3 > 0 ? 1 + easeOutCubic(p3_3) : easeOutCubic(p3_2);
      for (const m of this.piezoWireMorphs) m.setStage(stageFloat);
      this.piezoWireGroup.position.copy(this.piezoWireGroup.userData.explodeOffset).multiplyScalar(ef);
    }

    // ===== Step 4: MOSFET 模块 + 大电流输出线 =====
    const p4_0 = this._actProgress(4, 0);
    const p4_1 = this._actProgress(4, 1);
    setDrop(this.foamMosObj, p4_0, 0.32);
    setDrop(this.mosfetObj, p4_0, 0.46);
    this.loadWireGroup.visible = p4_1 > 0.01;
    if (this.loadWireGroup.visible) {
      const stF = easeOutCubic(p4_1) * 2.0;
      for (const m of this.loadWireMorphs) m.setStage(stF);
      this.loadWireGroup.position.copy(this.loadWireGroup.userData.explodeOffset).multiplyScalar(ef);
    }

    // ===== Step 5: 4×10mm 铜柱 + UNO/ESP32 双主板 =====
    const p5_0 = this._actProgress(5, 0);
    const p5_1 = this._actProgress(5, 1);
    setDrop(this.ctrlStandoffsObj, p5_0, 0.38);

    this.esp32Obj.visible = isEsp && p5_1 > 0.01;
    this.unoObj.visible = !isEsp && p5_1 > 0.01;
    const activeCtrl = isEsp ? this.esp32Obj : this.unoObj;
    if (activeCtrl.visible) {
      const e1 = easeOutCubic(THREE.MathUtils.clamp(p5_1 * 1.8, 0, 1));
      const e2 = easeOutCubic(THREE.MathUtils.clamp((p5_1 - 0.42) / 0.58, 0, 1));
      const hp = activeCtrl.userData.homePos;
      const ex = activeCtrl.userData.explodeOffset;
      activeCtrl.position.set(hp.x + ex.x * ef, hp.y + ex.y * ef + 0.42 * (1 - e1), hp.z + ex.z * ef);
      if (isEsp) {
        activeCtrl.userData.espParts.devkit.position.y = 0.126 + 0.36 * (1 - e2);
      } else {
        activeCtrl.userData.unoParts.shield.position.y = 0.101 + 0.36 * (1 - e2);
      }
    }

    // ===== Step 6: 浸水镀金水位探针 + 前置 25° OLED + 按键 + 顶部 WS2812 灯环 + 右侧背风 DHT22 =====
    const p6_0 = this._actProgress(6, 0);
    const p6_1 = this._actProgress(6, 1);
    const p6_2 = this._actProgress(6, 2);
    const p6_3 = this._actProgress(6, 3);
    setDrop(this.waterProbeObj, p6_0, 0.55);
    setDrop(this.oledObj, p6_1, 0.42);
    setDrop(this.buttonObj, p6_1, 0.42);
    setDrop(this.rgbRingObj, p6_2, 0.42);
    setDrop(this.dhtObj, p6_3, 0.36, [0.35, 0, 0]);

    // Step 10 故障实验：把 DHT22 平滑移至顶部喷雾口正上方（并实时驱动 3 根形变线跟随弯曲！）
    if (this.step === 10 && this.dhtObj.visible) {
      const tF = easeOutCubic(this.dhtFaultLerp);
      const nx = THREE.MathUtils.lerp(C.dhtNormalPos.x, C.dhtFaultPos.x, tF);
      const ny = THREE.MathUtils.lerp(C.dhtNormalPos.y, C.dhtFaultPos.y, tF) + Math.sin(tF * Math.PI) * 0.28;
      const nz = THREE.MathUtils.lerp(C.dhtNormalPos.z, C.dhtFaultPos.z, tF);
      this.dhtObj.position.set(nx + this.dhtObj.userData.explodeOffset.x * ef, ny + this.dhtObj.userData.explodeOffset.y * ef, nz);
      if (this.dhtObj.userData.outriggerArm) {
        this.dhtObj.userData.outriggerArm.visible = tF < 0.15;
      }
      const activeSet = this.wiringSets[this.board];
      if (activeSet?.dhtAct?.updateForDhtPos) {
        activeSet.dhtAct.updateForDhtPos(new THREE.Vector3(nx, ny, nz));
      }
    } else {
      if (this.dhtFaultLerp > 0.001) {
        this.dhtFaultLerp = 0;
        const normalV = new THREE.Vector3(C.dhtNormalPos.x, C.dhtNormalPos.y, C.dhtNormalPos.z);
        this.wiringSets.esp32?.dhtAct?.updateForDhtPos?.(normalV);
        this.wiringSets.uno?.dhtAct?.updateForDhtPos?.(normalV);
      }
      if (this.dhtObj?.userData?.outriggerArm) {
        this.dhtObj.userData.outriggerArm.visible = true;
      }
    }

    // ===== Step 7: Type-C 母座 + 总电源开关 + 绿色 DC 汇流插头水平推入 + 机旁绿垫预焊线束 =====
    const p7_0 = this._actProgress(7, 0);
    const p7_1 = this._actProgress(7, 1);
    const p7_2 = this._actProgress(7, 2);
    const p7_3 = this._actProgress(7, 3);

    setDrop(this.typecObj, p7_0, 0.36);
    setDrop(this.switchObj, p7_0, 0.36);

    const dcHome = isEsp ? this.dcPlugObj.userData.espHome : this.dcPlugObj.userData.unoHome;
    this.dcPlugObj.visible = p7_1 > 0.01;
    if (this.dcPlugObj.visible) {
      const ePush = easeOutCubic(p7_2);
      const eAppear = easeOutCubic(p7_1);
      this.dcPlugObj.position.set(
        dcHome.x + 0.24 * (1 - ePush) + this.dcPlugObj.userData.explodeOffset.x * ef,
        dcHome.y + 0.24 * (1 - eAppear) + this.dcPlugObj.userData.explodeOffset.y * ef,
        dcHome.z
      );
    }

    this.powerWireGroup.visible = p7_1 > 0.05;
    this.powerWireMorphs.esp32.group.visible = isEsp;
    this.powerWireMorphs.uno.group.visible = !isEsp;
    if (this.powerWireGroup.visible) {
      const activePwr = this.powerWireMorphs[this.board];
      const ePush = easeOutCubic(p7_2);
      for (const m of activePwr) m.setStage(ePush);
      this.powerWireGroup.position.copy(this.powerWireGroup.userData.explodeOffset).multiplyScalar(ef);
    }

    // 第 7 步切割垫台面预焊蜂鸣器 & ESP32 水位分压线束（热缩管 1.9x -> 1.0x 径向收缩！并留置台面至第 8 步对应子步飞入！）
    const p8_buz = this._actProgress(8, 5);
    const p8_wat = this._actProgress(8, 6);
    const showBenchBuz = p7_3 > 0.02 && p8_buz < 0.22;
    this.benchBuzzerEsp32.visible = isEsp && showBenchBuz;
    this.benchBuzzerUno.visible = !isEsp && showBenchBuz;
    this.benchWaterDivider.visible = isEsp && p7_3 > 0.02 && p8_wat < 0.22;

    const shrinkScale = 1.9 - 0.9 * easeOutCubic(THREE.MathUtils.clamp((p7_3 - 0.35) / 0.55, 0, 1));
    for (const benchNode of [this.benchBuzzerEsp32, this.benchBuzzerUno, this.benchWaterDivider]) {
      if (benchNode.visible && benchNode.userData.heatShrinks) {
        for (const hs of benchNode.userData.heatShrinks) {
          hs.scale.set(shrinkScale, 1, shrinkScale);
        }
      }
    }

    // ===== Step 8: 7 路动态形变接线 + 蜂鸣器抛物线飞入机位 + 3D 金色双端靶标环 =====
    this.wiringSets.esp32.root.visible = isEsp && this.step >= 8;
    this.wiringSets.uno.root.visible = !isEsp && this.step >= 8;
    this.wiringSets.esp32.root.position.set(0.08 * ef, 0.34 * ef, 0);
    this.wiringSets.uno.root.position.set(0.08 * ef, 0.34 * ef, 0);

    // 装机态蜂鸣器随 Act 5 从右侧切割垫沿抛物线飞入后右机位
    this.assembledBuzzerObj.visible = p8_buz > 0.08;
    if (this.assembledBuzzerObj.visible) {
      const eFly = easeOutCubic(THREE.MathUtils.clamp(p8_buz / 0.65, 0, 1));
      const hp = this.assembledBuzzerObj.userData.homePos;
      const ex = this.assembledBuzzerObj.userData.explodeOffset;
      const sx = 1.48;
      const sz = 0.42;
      this.assembledBuzzerObj.position.set(
        THREE.MathUtils.lerp(sx, hp.x, eFly) + ex.x * ef,
        THREE.MathUtils.lerp(0.02, hp.y, eFly) + Math.sin(eFly * Math.PI) * 0.52 + ex.y * ef,
        THREE.MathUtils.lerp(sz, hp.z, eFly) + ex.z * ef
      );
    }

    const activeSet = this.wiringSets[this.board];
    let calloutEntry = null;
    if (activeSet && this.step >= 8) {
      activeSet.actsList.forEach((act, idx) => {
        const p = this._actProgress(8, idx);
        act.group.visible = p > 0.005;
        if (act.group.visible) {
          const stageVal = easeOutCubic(p) * 2.0;
          for (const lead of act.morphLeads) lead.setStage(stageVal);
        }
        if (this.step === 8 && this.timelinePhase === 'act' && this.activeActIndex === idx) {
          calloutEntry = act;
        }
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

    // 第 10 步冷雾烟柱仅在实验室开启
    this.mistGroup.visible = this.step === 10;
  }

  /** 应用高亮与右侧面板悬停专属 14% X-Ray 透视隔离 (SOP Gate #11 & #20) */
  _applyHighlightState() {
    const useXray = this.panelFocusPartIds.size > 0 && this.step >= 2 && this.timelinePhase !== 'intro';
    const focusSet = new Set([...this.highlightedPartIds, ...this.panelFocusPartIds]);

    if (this.highlightedWireId) {
      const w = HUMIDIFIER_WIRING.find((x) => x.id === this.highlightedWireId);
      if (w) {
        focusSet.add(w.wirePartId);
        w.focusPartIds.forEach((id) => focusSet.add(id));
      }
    }
    if (this.canvasHoveredWireId) {
      const w = HUMIDIFIER_WIRING.find((x) => x.id === this.canvasHoveredWireId);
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
          if (!m.emissive) continue;
          if (m.userData?.isAcrylicFill || m.userData?.isAcrylicWall) continue;
          if (isFocused && !useXray) {
            m.emissive.set('#F59E0B');
            m.emissiveIntensity = c.userData.isWireTube ? 0.55 : 0.30;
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

  /** 绑定穿透透明亚克力智能拾取射线 + 3D 导线 ↔ 引脚表双向悬停联动 (SOP Gate #21) */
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

      // 穿透透明亚克力智能拾取：如果第一命中为透明亚克力/水箱且 8.5cm 内有实体电子件或导线，优先穿透拾取内部零件！
      let chosen = hits[0];
      if (ACRYLIC_PART_IDS.has(chosen.object.userData.partId)) {
        const inner = hits.find(
          (h) => !ACRYLIC_PART_IDS.has(h.object.userData.partId) && h.distance - chosen.distance < 0.85
        );
        if (inner) chosen = inner;
      }
      return chosen.object.userData.partId || null;
    };

    let downPos = null;
    this._onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    this._onPointerMove = (e) => {
      const rect = dom.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      const pid = pickPart(e);
      dom.style.cursor = pid ? 'pointer' : 'grab';
      const wireMatch = HUMIDIFIER_WIRING.find((w) => w.wirePartId === pid);
      const nextWireId = wireMatch ? wireMatch.id : null;
      if (nextWireId !== this.canvasHoveredWireId) {
        this.canvasHoveredWireId = nextWireId;
        this._applyHighlightState();
      }
      this.onPartHover(pid, lx, ly, nextWireId);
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

  /** 将第 1 步 / Phase 1 散件 3D 锚点投影为 2D 屏幕白签 / 亮黄 .kit-now 标签 */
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
      const meta = HUMIDIFIER_PARTS.find((p) => p.id === id);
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

  /** 启动时自动离屏渲染 10 个步骤真实 3D 缩略图供底部步骤栏展示 */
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
        this.camera.position.set(0, 16.4, 10.2);
        this.controls.target.set(0, 0.02, -0.02);
      } else {
        const pre = WORKBENCH_CAM_PRESETS[s] || WORKBENCH_CAM_PRESETS[9];
        this.camera.position.set(...pre.pos);
        this.controls.target.set(...pre.tgt);
      }
      this.controls.update();
      this._evaluateTimeline(0);
      if (s === 10) this._updateMistAndLeds(1.2, 0.016);
      this.renderer.render(this.scene, this.camera);
      try {
        thumbs[s] = this.renderer.domElement.toDataURL('image/webp', 0.72);
      } catch (_) {}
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

  /** 更新第 10 步实测冷雾粒子、WS2812B 8 珠呼吸/红闪灯环、MOSFET/驱动状态灯 */
  _updateMistAndLeds(nowSec, dt) {
    const sim = this.simState;
    const isActiveMist = this.step === 10 && sim.mistActive && !sim.lowWaterAlarm;

    // 1. 顶部 WS2812B 灯环灯效
    if (this.rgbRingObj?.userData?.setRingColor) {
      if (this.step < 10) {
        this.rgbRingObj.userData.setRingColor('#38BDF8', 0.28);
      } else if (sim.lowWaterAlarm) {
        const blink = Math.sin(nowSec * 14) > 0;
        this.rgbRingObj.userData.setRingColor('#EF4444', blink ? 1.8 : 0.08);
      } else if (sim.mode === 0) {
        this.rgbRingObj.userData.setRingColor('#64748B', 0.16);
      } else if (sim.mistActive) {
        const breath = 0.75 + 0.55 * (0.5 + 0.5 * Math.sin(nowSec * 3.0));
        this.rgbRingObj.userData.setRingColor('#0EA5E9', breath);
      } else {
        this.rgbRingObj.userData.setRingColor('#10B981', 0.95);
      }
    }

    // 2. MOSFET 触发灯 & 驱动板蓝灯
    if (this.mosfetObj?.userData?.trigLedMat) {
      this.mosfetObj.userData.trigLedMat.emissiveIntensity = isActiveMist ? 1.6 : 0.15;
    }
    if (this.driverObj?.userData?.statusLedMat) {
      this.driverObj.userData.statusLedMat.emissiveIntensity = isActiveMist ? 1.5 : 0.15;
    }

    // 3. 3D 体积感冷雾上升烟柱粒子物理更新
    for (const sp of this.mistSprites) {
      const u = sp.userData;
      if (isActiveMist) {
        u.phase = (u.phase + dt * u.speed) % 1;
        const p = u.phase;
        const y = p * 1.18;
        const spread = 0.06 + p * 0.42;
        const x = u.driftX * p * 3.2 + Math.sin(nowSec * 1.9 + u.wobble) * spread * 0.25;
        const z = u.driftZ * p * 3.2 + Math.cos(nowSec * 1.6 + u.wobble) * spread * 0.25;
        sp.position.set(x, y, z);
        const sz = 0.14 + p * 0.58;
        sp.scale.set(sz, sz, 1);
        sp.material.opacity = Math.sin(p * Math.PI) * 0.78;
      } else {
        sp.material.opacity = Math.max(0, sp.material.opacity - dt * 1.8);
        if (sp.material.opacity > 0.01) sp.position.y += dt * 0.45;
      }
    }
  }

  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.06);
    const nowSec = this.clock.elapsedTime;

    // 平滑爆炸视图插值
    const targetExplode = this.exploded && this.step >= 2 ? 1 : 0;
    this.explodeFactor = THREE.MathUtils.lerp(this.explodeFactor, targetExplode, Math.min(1, dt * 7));

    // 平滑故障实验传感器位移插值
    const targetFault = this.step === 10 && this.simState.sensorMisplaced ? 1 : 0;
    if (Math.abs(this.dhtFaultLerp - targetFault) > 0.001) {
      this.dhtFaultLerp = THREE.MathUtils.lerp(this.dhtFaultLerp, targetFault, Math.min(1, dt * 4.5));
    }

    this._evaluateTimeline(dt);
    this._updateMistAndLeds(nowSec, dt);

    // 3D 金色排针定位环呼吸脉冲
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
