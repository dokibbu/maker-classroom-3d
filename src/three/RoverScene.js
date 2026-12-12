import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROVER_LESSONS, ROVER_PARTS, ROVER_WIRING } from '../data/roverCourse.js';
import {
  CTRL_MOUNT_HOLES_LOCAL,
  MAT,
  buildAxialResistor,
  buildAxisAlignedDupontSocket,
  buildDupontWire,
  buildEsp32DevKitV1,
  buildEsp32ExpansionBoard,
  buildEsp32WithShield,
  buildHeatShrinkTube,
  buildHexStandoff,
  buildM3Screw,
  buildMorphablePinLead,
  buildMorphableWireTube,
  buildPinAlignedLead,
  buildSensorShieldV5Only,
  buildTo92Transistor,
  buildUnoBoardOnly,
  buildUnoWithShield,
  getControllerPinLocal,
  roundedRectShape,
} from './PartBuilders.js';
import {
  CHASSIS_COORDS,
  build18650Cell,
  build18650HolderEmpty,
  buildActiveBuzzer,
  buildBenchBuzzerHarness,
  buildBenchLedHarness,
  buildDcBarrelPlug,
  buildDupontRibbon20,
  buildEsp32DividerPair,
  buildEsp32NpnKit,
  buildFastenerKitKnolling,
  buildFoamPad,
  buildHcSr04Only,
  buildHookupWireCoils,
  buildL9110SDriver,
  buildPowerAndIndicators,
  buildRedLed10mm,
  buildRoverAcrylicDeck,
  buildSensorBracketOnly,
  buildServoHornOnly,
  buildSg90ServoOnly,
  buildSlideSwitch,
  buildStandoffKitKnolling,
  buildTMotorBracket,
  buildTTMotor,
  buildUltrasonicHeadAssembly,
  buildWheel65mm,
} from './RoverPartBuilders.js';

const ACRYLIC_PART_IDS = new Set(['bottom-deck', 'middle-deck', 'top-deck', 'motor-brackets']);
const UP_AXIS = new THREE.Vector3(0, 1, 0);
const LEFT_AXIS = new THREE.Vector3(-1, 0, 0);
const FWD_Z_AXIS = new THREE.Vector3(0, 0, 1);

/**
 * 原版 Sl / Cl 径向柔化淡出 5cm 纸面网格着色器（替代生硬的全屏黑灰 GridHelper！）
 */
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

/**
 * 步骤 2–7 第一阶段（Phase 1: Intro）大切割垫余料扣减与手绘黄圈配置
 */
const STEP_INTRO_SPECS = {
  2: {
    consumedBefore: [],
    nutsRemaining: 8,
    boltsRemaining: 8,
    screwsRemaining: 32,
    jumpersRemaining: 20,
    circleClusters: () => [
      ['bottom-deck'],
      ['tt-motors'],
      ['motor-brackets'],
      ['m3-fasteners'],
      ['wheels-65'],
      ['hookup-wires'],
    ],
  },
  3: {
    consumedBefore: ['bottom-deck', 'tt-motors', 'motor-brackets', 'wheels-65', 'hookup-wires'],
    nutsRemaining: 0,
    boltsRemaining: 0,
    screwsRemaining: 32,
    jumpersRemaining: 20,
    circleClusters: () => [['middle-deck'], ['m3-standoffs'], ['m3-fasteners']],
  },
  4: {
    consumedBefore: [
      'bottom-deck',
      'tt-motors',
      'motor-brackets',
      'wheels-65',
      'hookup-wires',
      'middle-deck',
      'm3-standoffs',
    ],
    nutsRemaining: 0,
    boltsRemaining: 0,
    screwsRemaining: 8,
    jumpersRemaining: 20,
    circleClusters: () => [['l9110s-driver', 'foam-pad']],
  },
  5: {
    consumedBefore: [
      'bottom-deck',
      'tt-motors',
      'motor-brackets',
      'wheels-65',
      'hookup-wires',
      'middle-deck',
      'm3-standoffs',
      'l9110s-driver',
      'foam-pad',
    ],
    nutsRemaining: 0,
    boltsRemaining: 0,
    screwsRemaining: 8,
    jumpersRemaining: 20,
    circleClusters: (board) =>
      board === 'esp32'
        ? [['esp32-shield', 'esp32-devkit'], ['m3-fasteners']]
        : [['uno-shield', 'uno-board'], ['m3-fasteners']],
  },
  6: {
    consumedBefore: [
      'bottom-deck',
      'tt-motors',
      'motor-brackets',
      'wheels-65',
      'hookup-wires',
      'middle-deck',
      'm3-standoffs',
      'l9110s-driver',
      'foam-pad',
      'esp32-shield',
      'esp32-devkit',
      'uno-board',
      'uno-shield',
    ],
    nutsRemaining: 0,
    boltsRemaining: 0,
    screwsRemaining: 4,
    jumpersRemaining: 20,
    circleClusters: () => [['hc-sr04', 'sensor-bracket', 'sg90-servo', 'servo-horn']],
  },
  7: {
    consumedBefore: [
      'bottom-deck',
      'tt-motors',
      'motor-brackets',
      'wheels-65',
      'hookup-wires',
      'middle-deck',
      'm3-standoffs',
      'l9110s-driver',
      'foam-pad',
      'esp32-shield',
      'esp32-devkit',
      'uno-board',
      'uno-shield',
      'hc-sr04',
      'sensor-bracket',
      'sg90-servo',
      'servo-horn',
    ],
    nutsRemaining: 0,
    boltsRemaining: 0,
    screwsRemaining: 4,
    jumpersRemaining: 20,
    circleClusters: (board) => [
      ['top-deck'],
      ['m3-fasteners'],
      ['battery-holder', 'batteries-18650'],
      ['power-switch', 'red-led-10mm', 'resistor-220', 'active-buzzer', 'dc-plug'],
      ...(board === 'esp32' ? [['esp32-npn']] : []),
      ['dupont-wires-20'],
    ],
  },
};

/**
 * 1:1 复刻原版 Dl / kl 摄影棚长焦机位 (FOV 20°)：
 * - 步骤 2–6 (build: el=30° 正侧面偏前立体视角，100% 对齐图 6 原版传感器组装视角！)
 * - 步骤 7 (buildPower: az=-74°, el=44°，同时框入顶置横卧 18650 与左轮旁 5 线预焊组！)
 * - 步骤 8 (buildWiring: az=-57°, el=52°，高俯仰清晰俯视控制板前后两排垂直杜邦胶壳与排针丝印！)
 * - 步骤 9 (buildDone: az=-52°, el=27°，成品整车标准 3/4 定妆照！)
 */
const WORKBENCH_CAM_PRESETS = {
  2: { pos: [-7.1, 4.15, 0.18], tgt: [0.0, 0.36, -0.04] },
  3: { pos: [-7.2, 4.25, 0.22], tgt: [0.0, 0.42, -0.04] },
  4: { pos: [-6.8, 4.2, -0.35], tgt: [-0.04, 0.48, -0.18] },
  5: { pos: [-7.0, 4.35, 0.25], tgt: [0.0, 0.52, -0.06] },
  6: { pos: [-7.15, 4.25, 0.08], tgt: [0.0, 0.48, -0.08] },
  7: { pos: [-5.65, 5.35, 1.75], tgt: [-0.16, 0.44, 0.06] },
  8: { pos: [-4.45, 5.75, -2.35], tgt: [0.02, 0.56, -0.18] },
  9: { pos: [-5.75, 3.85, -3.55], tgt: [0.0, 0.48, -0.06] },
};

function easeOutCubic(x) {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

/**
 * 四驱超声波避障漫游车（Rover Benchmark v4.0 整站逆向级）
 * - Khronos PBR NeutralToneMapping + environmentIntensity 0.75 + 四灯柔影摄影棚管线
 * - 安装交互全程 100% 实体高清渲染（彻底取消整车白雾幽灵化！）
 * - 第 8 步 18 根全真实导线 + 100% 垂直/水平排针轴向杜邦黑胶壳（零歪斜、零重叠、逐针对应 PCB 丝印！）
 */
export class RoverSceneController {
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
    this.cameraFollow = true;
    this.chaseCam = false;
    this.showBeam = true;

    this.introDuration = 2.15;
    this.actDuration = 1.55;
    this.timelineElapsed = 0;
    this.singleActTarget = null;
    this.timelinePhase = 'done';
    this.activeActIndex = -1;
    this.lastNotifiedSig = '';

    this.highlightedPartIds = new Set();
    this.panelFocusPartIds = new Set();
    this.highlightedWireId = null;
    this.canvasHoveredWireId = null;
    this.lastWiredServoDeg = 90;

    // 原版 qt (13226460, opacity=0.14) 右侧面板行悬停专属 X-Ray 透视隔离材质（正常播放/静止态绝不启用，仅在悬停右侧条目时透视凸显目标线束！）
    this.xrayFocusMat = new THREE.MeshStandardMaterial({
      color: '#C9D2DC',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      roughness: 1.0,
    });

    this.roverPose = {
      x: 0,
      z: 1.2,
      yaw: 0.35,
      wheelRotL: 0,
      wheelRotR: 0,
      servoDeg: 90,
      ledOn: false,
      distanceCm: 19.2,
      hitPoint: null,
    };

    this.obstacles = [];
    this.obstacleMeshes = [];

    this.partGroups = new Map();
    this.knollingGroups = new Map();
    this.knollingLabelAnchors = new Map();
    this.wiringSets = { esp32: null, uno: null };
    this.servoRibbonSets = { esp32: null, uno: null };
    this.motorLeadMorphs = [];
    this.assembledWheels = [];
    this.assembledRaycastRoots = [];
    this.introCircleTubes = [];
    this.introNeededSet = new Set();
    this.disposed = false;

    this._initThree();
    this._buildWorkbenchAndArena();
    this._buildKnollingParts();
    this._buildAssembledRover();
    this._bindEvents();
    this.applySceneState({ resetAnim: false, moveCamera: true });
    this._animate();
  }

  _initThree() {
    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 620;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#F8F5EC');

    // 原版 Ml = 20° 工业长焦无畸变透视镜头
    this.camera = new THREE.PerspectiveCamera(20, w / h, 0.15, 160);
    this.camera.position.set(0.0, 16.4, 10.3);
    this.targetCamPos = new THREE.Vector3(0.0, 16.4, 10.3);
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
    // 原版核心色彩秘诀：h.toneMapping = 7 (THREE.NeutralToneMapping) + exposure = 1.0！
    this.renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    // 原版核心对比度秘诀：environmentIntensity = 0.75，避免黑轮胎与黑 PCB 发灰泛白！
    this.scene.environmentIntensity = 0.75;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 1.35;
    this.controls.maxDistance = 36;
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(86);
    this.controls.addEventListener('start', () => {
      this.camAnimating = false;
    });

    // 原版四灯摄影棚布光：暖天光漫射 + 2.1 强度暖阳主灯(radius=5 柔影) + 冷蓝补光 + 纯白轮廓逆光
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

  /**
   * 1:1 复刻原版 oa(w, h) 无粗白框松石深绿摄影棚切割垫纹理 (#2F5B4F)
   */
  _createCuttingMatTexture(widthCm = 48, heightCm = 32) {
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

  /** 原版 ia() 径向接触软阴影贴图 */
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

  _buildWorkbenchAndArena() {
    // 1. 径向淡出 5cm 纸面细网格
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

    // 2. 暖褐调柔和阴影接收地面
    const shadowFloor = new THREE.Mesh(
      gridPlane,
      new THREE.ShadowMaterial({ color: '#3A2F28', opacity: 0.24, depthWrite: false })
    );
    shadowFloor.position.y = -0.001;
    shadowFloor.receiveShadow = true;
    shadowFloor.renderOrder = -1;
    this.scene.add(shadowFloor);

    // 3. 步骤 1 & Phase 1 大切割垫 (无厚重边墙，平贴桌面如真实 PVC 垫)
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

    // 4. 步骤 2–9 工作台小切割垫 (32 × 28 cm 黄金比例)
    const texSmall = this._createCuttingMatTexture(30, 32);
    this.matSmall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.012, 3.2), [
      sideMat,
      sideMat,
      new THREE.MeshStandardMaterial({ map: texSmall, roughness: 0.92, envMapIntensity: 0.22 }),
      sideMat,
      sideMat,
      sideMat,
    ]);
    this.matSmall.position.set(-0.2, -0.005, 0.0);
    this.matSmall.receiveShadow = true;
    this.scene.add(this.matSmall);

    this.introCirclesGroup = new THREE.Group();
    this.scene.add(this.introCirclesGroup);

    this.arenaGroup = new THREE.Group();
    const borderLine = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(30, 0.02, 30)),
      new THREE.LineBasicMaterial({ color: '#CBD5E1' })
    );
    this.arenaGroup.add(borderLine);

    const beamShape = new THREE.ConeGeometry(0.45, 1, 24, 1, true);
    beamShape.translate(0, -0.5, 0);
    beamShape.rotateX(Math.PI / 2);
    this.beamMesh = new THREE.Mesh(
      beamShape,
      new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.hitDotMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#EF4444' })
    );
    this.arenaGroup.add(this.beamMesh, this.hitDotMesh);
    this.scene.add(this.arenaGroup);
  }

  setObstacles(obsList = []) {
    this.obstacles = obsList;
    for (const m of this.obstacleMeshes) {
      this.arenaGroup.remove(m);
    }
    this.obstacleMeshes = [];

    for (const ob of obsList) {
      const grp = new THREE.Group();
      if (ob.kind === 'can') {
        const r = (ob.r || 0.09) * 10;
        const h = (ob.h || 0.16) * 10;
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r, h, 36),
          new THREE.MeshPhysicalMaterial({
            color: ob.color || '#7DA9D6',
            roughness: 0.32,
            metalness: 0.35,
            clearcoat: 0.6,
          })
        );
        body.position.y = h / 2;
        grp.add(body);
        const rimMat = new THREE.MeshStandardMaterial({
          color: '#DCE3EA',
          metalness: 1.0,
          roughness: 0.24,
        });
        for (const ry of [0.03, h - 0.03]) {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.028, 10, 36), rimMat);
          rim.rotation.x = Math.PI / 2;
          rim.position.y = ry;
          grp.add(rim);
        }
        grp.position.set(ob.x * 10, 0, ob.z * 10);
      } else if (ob.kind === 'pot') {
        const rTop = (ob.r || 0.1) * 10;
        const rBot = rTop * 0.76;
        const h = (ob.h || 0.17) * 10;
        const clayMat = new THREE.MeshStandardMaterial({
          color: ob.color || '#D97745',
          roughness: 0.82,
        });
        const potBody = new THREE.Mesh(
          new THREE.CylinderGeometry(rTop * 0.95, rBot, h, 36),
          clayMat
        );
        potBody.position.y = h / 2;
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(rTop, rTop * 0.96, h * 0.18, 36),
          clayMat
        );
        collar.position.y = h * 0.91;
        const soil = new THREE.Mesh(
          new THREE.CircleGeometry(rTop * 0.88, 28),
          new THREE.MeshStandardMaterial({ color: '#3E2723', roughness: 0.95 })
        );
        soil.rotation.x = -Math.PI / 2;
        soil.position.y = h + 0.005;
        grp.add(potBody, collar, soil);
        grp.position.set(ob.x * 10, 0, ob.z * 10);
      } else if (ob.kind === 'box') {
        const w = (ob.w || 0.28) * 10;
        const d = (ob.d || 0.22) * 10;
        const h = (ob.h || 0.16) * 10;
        const boxShape = roundedRectShape(w, d, 0.08);
        const boxGeo = new THREE.ExtrudeGeometry(boxShape, {
          depth: h - 0.05,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.025,
          bevelSegments: 2,
        });
        boxGeo.rotateX(Math.PI / 2);
        boxGeo.translate(0, h - 0.025, 0);
        const boxMesh = new THREE.Mesh(
          boxGeo,
          new THREE.MeshStandardMaterial({ color: ob.color || '#D8B382', roughness: 0.82 })
        );
        const tape = new THREE.Mesh(
          new THREE.PlaneGeometry(w * 0.96, Math.min(0.24, d * 0.24)),
          new THREE.MeshStandardMaterial({ color: '#C69C68', roughness: 0.5 })
        );
        tape.rotation.x = -Math.PI / 2;
        tape.position.y = h + 0.003;
        grp.add(boxMesh, tape);
        grp.position.set(ob.x * 10, 0, ob.z * 10);
        grp.rotation.y = THREE.MathUtils.degToRad(ob.rotDeg || 0);
      } else {
        const w = (ob.w || 0.3) * 10;
        const d = (ob.d || 0.16) * 10;
        const h = (ob.h || 0.14) * 10;
        const woodMesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshPhysicalMaterial({
            color: ob.color || '#DFC092',
            roughness: 0.55,
            clearcoat: 0.25,
          })
        );
        woodMesh.position.y = h / 2;
        grp.add(woodMesh);
        grp.position.set(ob.x * 10, 0, ob.z * 10);
        grp.rotation.y = THREE.MathUtils.degToRad(ob.rotDeg || 0);
      }

      grp.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      grp.userData.obstacleSpec = ob;
      this.arenaGroup.add(grp);
      this.obstacleMeshes.push(grp);
    }
  }

  /**
   * 递归打标交互零件、按 partId 克隆隔离材质，并严格遵守原版 xl() 小零件免碎影与透明亚克力 noShadow 规则！
   */
  _isolateAndTagTree(rootObj, defaultPartId, recordInAssembledMap = false) {
    const matCache = new Map();
    const cloneMatForPart = (mat, pid) => {
      if (!mat) return mat;
      if (mat === this.roverLedMat || mat === this.benchLedMat) return mat;
      const key = `${pid}::${mat.uuid}`;
      if (!matCache.has(key)) {
        const cloned = mat.clone();
        cloned.userData = { ...(mat.userData || {}) };
        matCache.set(key, cloned);
      }
      return matCache.get(key);
    };

    const walk = (node, activePid, ancestorNoShadow, activeWireRowId) => {
      const pid = node.userData?.subPartId || activePid;
      const wRowId = node.userData?.wireRowId || activeWireRowId || null;
      const noShadow = Boolean(ancestorNoShadow || node.userData?.noShadow);
      node.userData.partId = pid;
      if (wRowId) node.userData.wireRowId = wRowId;

      if (recordInAssembledMap && node.userData?.subPartId) {
        if (!this.partGroups.has(pid)) this.partGroups.set(pid, []);
        this.partGroups.get(pid).push(node);
      }

      if (node.isMesh) {
        // 原版 xl(0.42cm = 0.042 unit) 优化：极小螺丝槽/引脚不投射细碎阴影噪点，大结构与导线投射干净柔影！
        if (noShadow) {
          node.castShadow = false;
          node.receiveShadow = false;
        } else {
          if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
          const r = node.geometry.boundingSphere?.radius ?? 0.1;
          node.castShadow = r >= 0.038 || Boolean(node.userData?.isWireTube);
          node.receiveShadow = true;
        }

        if (Array.isArray(node.material)) {
          node.material = node.material.map((m) => cloneMatForPart(m, pid));
        } else {
          node.material = cloneMatForPart(node.material, pid);
        }
        node.userData._origMat = node.material;
        node.userData._origCastShadow = node.castShadow;
      }
      for (const child of node.children) {
        walk(child, pid, noShadow, wRowId);
      }
    };

    walk(rootObj, defaultPartId, false, rootObj.userData?.wireRowId || null);

    if (recordInAssembledMap) {
      if (!this.partGroups.has(defaultPartId)) this.partGroups.set(defaultPartId, []);
      this.partGroups.get(defaultPartId).push(rootObj);
      this.assembledRaycastRoots.push(rootObj);
    }
  }

  /**
   * 1:1 复刻原版 Xt / Kt 双模高亮系统：
   * - 正常装配播放与 3D 鼠标悬停态：整车 100% 保持高清实体 PBR 材质（绝无白雾幽灵化！），仅对悬停/选中件施加精致微光；
   * - 仅当用户主动将鼠标悬停在右侧面板某一行（引脚表行 / 你需要 / 操作步骤）时：非关联件临时切为 14% 透视 X-Ray 剪影 (qt)，让藏在板下或主控板后的整根目标导线一览无余！
   */
  _applyHighlightToNode(rootNode, allowXray = false) {
    const hasPanelXray =
      allowXray && (Boolean(this.highlightedWireId) || this.panelFocusPartIds.size > 0);

    rootNode.traverse((c) => {
      if (!c.isMesh || c.userData?.noPick) return;
      const origMat = c.userData._origMat || c.material;
      if (!origMat) return;
      const pid = c.userData.partId;
      if (!pid) return;

      let inXrayFocus = true;
      if (hasPanelXray) {
        if (this.highlightedWireId) {
          // 悬停第 8 步某一行引脚表时：精确聚焦该行专属导线 (wireRowId) + 该行关联的目标传感器/执行器硬件！
          const isThisWireRow = c.userData.wireRowId === this.highlightedWireId;
          const isTargetComponent =
            !c.userData.wireRowId && this.panelFocusPartIds.has(pid);
          inXrayFocus = isThisWireRow || isTargetComponent;
        } else {
          inXrayFocus = this.panelFocusPartIds.has(pid);
        }
      }

      if (hasPanelXray && !inXrayFocus) {
        if (!c.userData._isXrayed) {
          c.material = Array.isArray(origMat)
            ? origMat.map(() => this.xrayFocusMat)
            : this.xrayFocusMat;
          c.castShadow = false;
          c.userData._isXrayed = true;
        }
        return;
      }

      if (c.userData._isXrayed) {
        c.material = origMat;
        c.castShadow = Boolean(c.userData._origCastShadow);
        c.userData._isXrayed = false;
      }

      if (c.material === this.roverLedMat || c.material === this.benchLedMat) return;

      const activePlayingRowId =
        this.step === 8 && this.timelinePhase === 'build' && this.activeActIndex >= 0
          ? ROVER_WIRING[this.activeActIndex]?.id
          : null;
      const isWireRowPlaying =
        Boolean(activePlayingRowId) && c.userData.wireRowId === activePlayingRowId;
      const isWireRowHoveredOnCanvas =
        Boolean(this.canvasHoveredWireId) && c.userData.wireRowId === this.canvasHoveredWireId;
      const isWireRowFocused =
        Boolean(this.highlightedWireId) && c.userData.wireRowId === this.highlightedWireId;
      const isHi =
        isWireRowPlaying ||
        isWireRowHoveredOnCanvas ||
        isWireRowFocused ||
        (hasPanelXray && inXrayFocus) ||
        (!this.canvasHoveredWireId && this.highlightedPartIds.has(pid));

      const mats = Array.isArray(c.material) ? c.material : [c.material];
      for (const m of mats) {
        if (m.userData?.isAcrylicFill) {
          m.color.set(isHi ? '#F5C96B' : '#FFFFFF');
          m.opacity = isHi ? 0.36 : 0.16;
          if (m.emissive) {
            m.emissive.set(isHi ? '#D99B26' : '#000000');
            m.emissiveIntensity = isHi ? 0.2 : 0;
          }
        } else if (m.userData?.isAcrylicWall) {
          m.color.set(isHi ? '#FDE68A' : '#F4FCFF');
          m.opacity = isHi ? 0.98 : 0.94;
          if (m.emissive) {
            m.emissive.set(isHi ? '#D99B26' : '#DFF3FC');
            m.emissiveIntensity = isHi ? 0.28 : 0.22;
          }
        } else if (m.emissive) {
          if (isWireRowFocused || isWireRowHoveredOnCanvas || isWireRowPlaying) {
            m.emissive.set(c.userData?.isWireTube ? m.color : '#38BDF8');
            m.emissiveIntensity = c.userData?.isWireTube ? 0.36 : 0.2;
          } else {
            m.emissive.set(isHi ? '#2FB3FF' : '#000000');
            m.emissiveIntensity = isHi ? 0.14 : 0;
          }
        }
      }
    });
  }

  /**
   * 第 1 步（及步骤 2–7 第一阶段余料导览）大切割垫全散件精细平铺
   */
  _buildKnollingParts() {
    this.knollingRoot = new THREE.Group();
    this.scene.add(this.knollingRoot);

    const addK = (partId, grp, x, y, z, ry = 0, labelZOff = 0.42, labelXOff = 0) => {
      grp.position.set(x, y, z);
      grp.rotation.y = ry;
      this._isolateAndTagTree(grp, partId, false);
      this.knollingGroups.set(partId, grp);
      this.knollingLabelAnchors.set(
        partId,
        new THREE.Vector3(x + labelXOff, 0.025, z + labelZOff)
      );
      this.knollingRoot.add(grp);
    };

    // 顶排：三块高透光学倒角激光切割亚克力层板
    addK('bottom-deck', buildRoverAcrylicDeck('bottom'), -2.72, 0.004, -2.06, Math.PI / 2, 0.72);
    addK('middle-deck', buildRoverAcrylicDeck('middle'), 0.18, 0.004, -2.06, Math.PI / 2, 0.74);
    addK('top-deck', buildRoverAcrylicDeck('top'), 2.78, 0.004, -2.06, 0, 0.62);

    // 左区：4× TT 电机 + 8× T形支架 + 逐颗可扣减 M3 螺栓螺母螺丝
    const motorsK = new THREE.Group();
    for (const [mx, mz] of [
      [-0.22, -0.44],
      [0.22, -0.44],
      [-0.22, 0.44],
      [0.22, 0.44],
    ]) {
      const m = buildTTMotor(false);
      m.rotation.y = Math.PI;
      m.position.set(mx, 0, mz);
      motorsK.add(m);
    }
    addK('tt-motors', motorsK, -3.82, 0.003, 0.05, 0, 0.94, 0.06);

    const bracketsK = new THREE.Group();
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const tb = buildTMotorBracket(false);
        tb.position.set(-0.42 + c * 0.28, 0.003, -0.18 + r * 0.34);
        bracketsK.add(tb);
      }
    }
    addK('motor-brackets', bracketsK, -2.62, 0.0, -0.35, 0, 0.44);

    this.knollingFasteners = buildFastenerKitKnolling();
    addK('m3-fasteners', this.knollingFasteners, -2.54, 0.003, 0.78, 0, 0.42, 0.1);

    // 中左：4× 65mm 5排齿微颗粒橡胶越野轮
    const wheelsK = new THREE.Group();
    for (const [wx, wz] of [
      [-0.36, -0.36],
      [0.36, -0.36],
      [-0.36, 0.36],
      [0.36, 0.36],
    ]) {
      const w = buildWheel65mm();
      w.position.set(wx, 0.13, wz);
      wheelsK.add(w);
    }
    addK('wheels-65', wheelsK, -1.32, 0.0, 0.05, 0, 0.84);

    // 中区：L9110S 驱动板 + 双面泡棉垫
    addK('l9110s-driver', buildL9110SDriver(false), -0.34, 0.003, -0.32, Math.PI / 2, 0.28);
    addK('foam-pad', buildFoamPad(), -0.34, 0.002, 0.22, 0, 0.25);

    // 中右：未插合扩展底板 & 核心主控板
    addK('esp32-shield', buildEsp32ExpansionBoard(), 0.68, 0.003, -0.22, 0, 0.42);
    addK('esp32-devkit', buildEsp32DevKitV1(false), 0.68, 0.003, 0.56, 0, 0.28);

    addK('uno-shield', buildSensorShieldV5Only(), 0.68, 0.003, -0.22, 0, 0.42);
    addK('uno-board', buildUnoBoardOnly(), 0.68, 0.003, 0.62, 0, 0.42);

    // 右中：HC-SR04、双孔黑支架、带烫金贴纸 SG90 舵机、白色单臂舵盘
    const hcsrFlat = new THREE.Group();
    const hcsrInner = buildHcSr04Only(false);
    hcsrInner.rotation.x = Math.PI / 2;
    hcsrInner.position.set(0, 0.02, 0.1);
    hcsrFlat.add(hcsrInner);
    addK('hc-sr04', hcsrFlat, 1.82, 0.003, -0.4, 0, 0.26);

    addK('sensor-bracket', buildSensorBracketOnly(), 1.82, 0.003, 0.24, 0, 0.28);
    addK('sg90-servo', buildSg90ServoOnly(true, false), 2.5, 0.003, -0.38, 0, 0.34);
    addK('servo-horn', buildServoHornOnly(), 2.5, 0.003, 0.26, 0, 0.22);

    // 最右：空双槽 18650 电池盒 + 2 节独立钴蓝 18650 锂电
    addK('battery-holder', build18650HolderEmpty(true), 3.42, 0.003, -0.22, 0, 0.52);

    const cellsK = new THREE.Group();
    for (const cx of [-0.11, 0.11]) {
      const cell = build18650Cell();
      cell.position.set(cx, 0.092, 0);
      cellsK.add(cell);
    }
    addK('batteries-18650', cellsK, 3.34, 0.002, 1.18, 0, 0.48);

    // 前排：拨动开关、10mm红LED、220Ω、蜂鸣器、绿端子DC圆头、16×铜柱、红黑线圈、电阻三极管、20×排线
    addK('power-switch', buildSlideSwitch(), -3.88, 0.003, 1.88, 0, 0.26);
    addK('red-led-10mm', buildRedLed10mm(true).group, -3.14, 0.003, 1.86, 0, 0.28);

    const r220Wrap = new THREE.Group();
    const r220 = buildAxialResistor(['#C8242E', '#C8242E', '#6B3E1C', '#E5BD42'], 0.2);
    r220.position.y = 0.016;
    r220Wrap.add(r220);
    addK('resistor-220', r220Wrap, -2.52, 0.002, 1.86, 0, 0.26);

    addK('active-buzzer', buildActiveBuzzer(), -1.96, 0.003, 1.78, 0, 0.28);
    addK('dc-plug', buildDcBarrelPlug(), -1.66, 0.003, 1.32, 0, 0.26);

    addK('m3-standoffs', buildStandoffKitKnolling(), -0.96, 0.003, 1.54, 0, 0.36);
    addK('hookup-wires', buildHookupWireCoils(), -0.24, 0.003, 1.26, 0, 0.38);

    addK('esp32-divider', buildEsp32DividerPair(), 0.46, 0.002, 1.22, 0, 0.22);
    addK('esp32-npn', buildEsp32NpnKit(), 1.18, 0.002, 1.22, 0, 0.22);
    this.knollingJumpers = buildDupontRibbon20();
    addK('dupont-wires-20', this.knollingJumpers, 0.86, 0.003, 2.02, 0, 0.42);
  }

  _prepareIntroMatForStep(stepNum) {
    for (const tube of this.introCircleTubes) {
      tube.geometry.dispose();
      this.introCirclesGroup.remove(tube);
    }
    this.introCircleTubes = [];
    this.introNeededSet.clear();

    const fp = this.knollingFasteners?.userData?.fastenerPieces;
    const jp = this.knollingJumpers?.userData?.jumperRows;

    if (stepNum === 1) {
      for (const spec of ROVER_PARTS) {
        if (spec.assembledOnly) continue;
        const kg = this.knollingGroups.get(spec.id);
        if (kg) kg.visible = !spec.boardOnly || spec.boardOnly === this.board;
      }
      if (fp) {
        fp.nuts.forEach((m) => (m.visible = true));
        fp.bolts.forEach((m) => (m.visible = true));
        fp.screws.forEach((m) => (m.visible = true));
      }
      if (jp) jp.forEach((r) => (r.visible = true));
      return;
    }

    const cfg = STEP_INTRO_SPECS[stepNum];
    if (!cfg) return;

    const consumed = new Set(cfg.consumedBefore);
    for (const spec of ROVER_PARTS) {
      const kg = this.knollingGroups.get(spec.id);
      if (!kg) continue;
      const boardOk = !spec.boardOnly || spec.boardOnly === this.board;
      kg.visible = boardOk && !consumed.has(spec.id);
    }

    if (fp) {
      fp.nuts.forEach((m, i) => (m.visible = i < cfg.nutsRemaining));
      fp.bolts.forEach((m, i) => (m.visible = i < cfg.boltsRemaining));
      const skipScrews = 32 - cfg.screwsRemaining;
      fp.screws.forEach((m, i) => (m.visible = i >= skipScrews));
    }
    if (jp) {
      jp.forEach((r, i) => (r.visible = i < cfg.jumpersRemaining));
    }

    this.knollingRoot.updateMatrixWorld(true);

    const clusters = cfg.circleClusters(this.board);
    clusters.forEach((idList, cIdx) => {
      const box = new THREE.Box3();
      let hasMesh = false;

      for (const pid of idList) {
        const kg = this.knollingGroups.get(pid);
        if (!kg || !kg.visible) continue;
        this.introNeededSet.add(pid);

        kg.traverse((child) => {
          if (child.isMesh && child.visible && child.parent?.visible !== false) {
            box.expandByObject(child);
            hasMesh = true;
          }
        });
      }

      if (!hasMesh) return;

      const cx = (box.min.x + box.max.x) * 0.5;
      const cz = (box.min.z + box.max.z) * 0.5;
      const sx = Math.max(0.24, box.max.x - box.min.x);
      const sz = Math.max(0.22, box.max.z - box.min.z);
      const rx = sx * 0.62 + 0.15;
      const rz = sz * 0.62 + 0.15;

      const seed = (stepNum * 7 + cIdx * 13) * 0.61;
      const startAng = 0.65 + (cIdx % 3) * 0.45;
      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * 1.09;
        const ang = startAng - t * Math.PI * 2;
        const wob = 1 + 0.034 * Math.sin(2 * ang + seed) + 0.048 * t;
        pts.push(
          new THREE.Vector3(
            cx + Math.cos(ang) * rx * wob,
            0.026 + t * 0.004,
            cz + Math.sin(ang) * rz * wob
          )
        );
      }

      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 140, 0.02, 6, false);
      tubeGeo.setDrawRange(0, 0);
      const tubeMesh = new THREE.Mesh(
        tubeGeo,
        new THREE.MeshBasicMaterial({ color: '#F6BE4F', toneMapped: false })
      );
      tubeMesh.renderOrder = 4;
      this.introCirclesGroup.add(tubeMesh);
      this.introCircleTubes.push(tubeMesh);
    });
  }

  /**
   * 第 2–10 步整车毫米级零穿模组装树 + 第 8 步 18 根全真实垂直/水平插接排线系统
   */
  _buildAssembledRover() {
    const C = CHASSIS_COORDS;
    this.roverRoot = new THREE.Group();
    this.scene.add(this.roverRoot);

    // 原版 Se / we 暖深褐车底与四轮接地阴影贴花
    const softShadowTex = this._createSoftShadowTexture();
    const makeContactPatch = (w, d, op, hex, x, z) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshBasicMaterial({
          map: softShadowTex,
          color: hex,
          transparent: true,
          opacity: op,
          depthWrite: false,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.0015, z);
      m.renderOrder = -1;
      m.userData.noPick = true;
      m.userData.noShadow = true;
      return m;
    };
    this.contactShadowGroup = new THREE.Group();
    this.contactShadowGroup.add(makeContactPatch(1.55, 2.45, 0.42, '#2A2316', 0, -0.04));
    for (const sx of [-C.wheelX, C.wheelX]) {
      for (const sz of [-C.axleZ, C.axleZ]) {
        this.contactShadowGroup.add(makeContactPatch(0.38, 0.48, 0.56, '#1E1A10', sx, sz));
      }
    }
    this.roverRoot.add(this.contactShadowGroup);

    const regA = (partId, grp) => {
      this._isolateAndTagTree(grp, partId, true);
      this.roverRoot.add(grp);
    };

    // ==================== Step 02: 底板 + 4× TT 电机 + T 支架螺栓 + 4× 65mm 车轮 ====================
    this.aBottomDeck = buildRoverAcrylicDeck('bottom');
    regA('bottom-deck', this.aBottomDeck);

    this.aMotorsGroup = new THREE.Group();
    this.motorUnits = [];
    const motorDefs = [
      { x: -C.motorX, z: -C.motorMountZ, ry: Math.PI, outerLocalX: 1 },
      { x: -C.motorX, z: C.motorMountZ, ry: 0, outerLocalX: -1 },
      { x: C.motorX, z: -C.motorMountZ, ry: Math.PI, outerLocalX: -1 },
      { x: C.motorX, z: C.motorMountZ, ry: 0, outerLocalX: 1 },
    ];
    for (const md of motorDefs) {
      const tm = buildTTMotor(true, md.outerLocalX);
      tm.position.set(md.x, C.bottomTopY + 0.001, md.z);
      tm.rotation.y = md.ry;
      this.aMotorsGroup.add(tm);
      this.motorUnits.push(tm);
    }

    // 1:1 复刻原版 motorLeads (8 根从 4 颗电机黄铜焊片直出、穿中央椭圆槽并在第 4 步逐根弯折插入 L9110S 蓝端子的连续形变导线！)
    this.motorLeadsGroup = new THREE.Group();
    this.motorLeadsGroup.userData.subPartId = 'motor-leads';
    this.motorLeadMorphs = [];
    const termEntryX = C.driverPos.x + 0.092;
    const tzB = C.driverPos.z - 0.062;
    const tzA = C.driverPos.z + 0.062;
    const motorLeadSpecs = [
      // 左侧双电机 (左前 z=-0.009, 左后 z=+0.009) -> 并联锁入后方 MOTOR-A (+Z) 蓝端子
      { sx: -0.288, sz: -0.009, slotX: -0.024, slotZ: 0.012, col: '#D82626', endZ: tzA + 0.024, laneX: -0.022 },
      { sx: -0.412, sz: -0.009, slotX: -0.032, slotZ: 0.042, col: '#1A1E26', endZ: tzA - 0.024, laneX: -0.036 },
      { sx: -0.288, sz: 0.009, slotX: -0.018, slotZ: 0.075, col: '#D82626', endZ: tzA + 0.026, laneX: -0.014 },
      { sx: -0.412, sz: 0.009, slotX: -0.028, slotZ: 0.106, col: '#1A1E26', endZ: tzA - 0.022, laneX: -0.03 },
      // 右侧双电机 (右前 z=-0.009, 右后 z=+0.009) -> 并联锁入前方 MOTOR-B (-Z) 蓝端子
      { sx: 0.288, sz: -0.009, slotX: 0.018, slotZ: 0.012, col: '#D82626', endZ: tzB + 0.024, laneX: 0.018 },
      { sx: 0.412, sz: -0.009, slotX: 0.028, slotZ: 0.042, col: '#1A1E26', endZ: tzB - 0.024, laneX: 0.032 },
      { sx: 0.288, sz: 0.009, slotX: 0.022, slotZ: 0.075, col: '#D82626', endZ: tzB + 0.026, laneX: 0.024 },
      { sx: 0.412, sz: 0.009, slotX: 0.032, slotZ: 0.106, col: '#1A1E26', endZ: tzB - 0.022, laneX: 0.038 },
    ];
    for (const ml of motorLeadSpecs) {
      const tabPt = new THREE.Vector3(ml.sx, 0.325, ml.sz);
      const underMid1 = new THREE.Vector3(ml.sx * 0.55, 0.248, ml.slotZ * 0.6);
      const underMid2 = new THREE.Vector3(ml.slotX, 0.435, ml.slotZ);
      const slotTop = new THREE.Vector3(ml.slotX, C.midTopY + 0.014, ml.slotZ);

      // Stage 0: 第 2–3 步从中央椭圆槽垂直向上探出待接；Stage 1: 第 4 步贴中层板向前弯折并水平插入 L9110S 蓝螺丝端子孔！
      const stage0 = [
        tabPt,
        underMid1,
        underMid2,
        slotTop,
        new THREE.Vector3(ml.slotX, 0.69, ml.slotZ),
        new THREE.Vector3(ml.slotX * 1.12, 0.86, ml.slotZ),
      ];
      const stage1 = [
        tabPt,
        underMid1,
        underMid2,
        slotTop,
        new THREE.Vector3(ml.laneX, C.midTopY + 0.016, -0.24),
        new THREE.Vector3(ml.laneX + 0.01, C.midTopY + 0.022, ml.endZ + 0.05),
        new THREE.Vector3(termEntryX + 0.035, 0.544, ml.endZ),
        new THREE.Vector3(termEntryX, 0.542, ml.endZ),
      ];
      const morph = buildMorphableWireTube({
        stageControlPoints: [stage0, stage1],
        hexColor: ml.col,
        wireRadius: 0.0066,
        rings: 44,
      });
      morph.group.userData.subPartId = 'motor-leads';
      this.motorLeadsGroup.add(morph.group);
      this.motorLeadMorphs.push(morph);
    }
    regA('tt-motors', this.aMotorsGroup);
    regA('motor-leads', this.motorLeadsGroup);

    this.aWheelsGroup = new THREE.Group();
    this.assembledWheels = [];
    for (const side of [-1, 1]) {
      for (const zSign of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(side * C.wheelX, C.wheelRadius, zSign * C.axleZ);
        const wMesh = buildWheel65mm();
        wMesh.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        pivot.add(wMesh);
        this.aWheelsGroup.add(pivot);
        this.assembledWheels.push({ pivot, side });
      }
    }
    regA('wheels-65', this.aWheelsGroup);

    // ==================== Step 03: 16 根同轴铜柱 + 24 颗螺丝 + 中层板 ====================
    this.aStandoffsGroup = new THREE.Group();
    this.standoffs25Grp = new THREE.Group();
    this.standoffsUpperGrp = new THREE.Group();
    this.midTopScrewsGrp = new THREE.Group();

    for (const [sx, sz] of C.midStandoffs) {
      const st = buildHexStandoff(0.25);
      st.position.set(sx, C.bottomTopY, sz);
      const botSc = buildM3Screw(0.06);
      botSc.rotation.x = Math.PI;
      botSc.position.set(sx, C.bottomDeckY, sz);
      botSc.userData.subPartId = 'm3-fasteners';
      this.standoffs25Grp.add(st, botSc);

      const topSc = buildM3Screw(0.06);
      topSc.position.set(sx, C.midTopY, sz);
      topSc.userData.subPartId = 'm3-fasteners';
      this.midTopScrewsGrp.add(topSc);
    }

    for (const [cx, cz] of C.ctrlStandoffs) {
      const st10 = buildHexStandoff(0.1);
      st10.position.set(cx, C.midTopY, cz);
      const botSc = buildM3Screw(0.06);
      botSc.rotation.x = Math.PI;
      botSc.position.set(cx, C.midDeckY, cz);
      botSc.userData.subPartId = 'm3-fasteners';
      this.standoffsUpperGrp.add(st10, botSc);
    }
    for (const [tx2, tz2] of C.topStandoffs) {
      const st15 = buildHexStandoff(0.15);
      st15.position.set(tx2, C.midTopY, tz2);
      const botSc = buildM3Screw(0.06);
      botSc.rotation.x = Math.PI;
      botSc.position.set(tx2, C.midDeckY, tz2);
      botSc.userData.subPartId = 'm3-fasteners';
      this.standoffsUpperGrp.add(st15, botSc);
    }

    this.aStandoffsGroup.add(this.standoffs25Grp, this.standoffsUpperGrp, this.midTopScrewsGrp);
    regA('m3-standoffs', this.aStandoffsGroup);

    this.aMiddleDeck = buildRoverAcrylicDeck('middle');
    regA('middle-deck', this.aMiddleDeck);

    // ==================== Step 04: L9110S 驱动板 ====================
    this.aDriver = buildL9110SDriver(true);
    regA('l9110s-driver', this.aDriver);

    // ==================== Step 05: 控制板 (100% 同轴零穿模) ====================
    this.aUno = buildUnoWithShield();
    for (const [lx, lz] of CTRL_MOUNT_HOLES_LOCAL) {
      const sc = buildM3Screw(0.06);
      sc.position.set(lx, 0.016, lz);
      sc.userData.subPartId = 'm3-fasteners';
      this.aUno.add(sc);
    }
    regA('uno-board', this.aUno);

    this.aEsp32 = buildEsp32WithShield();
    for (const [lx, lz] of CTRL_MOUNT_HOLES_LOCAL) {
      const sc = buildM3Screw(0.06);
      sc.position.set(lx, 0.016, lz);
      sc.userData.subPartId = 'm3-fasteners';
      this.aEsp32.add(sc);
    }
    regA('esp32-shield', this.aEsp32);

    // ==================== Step 06: 超声波摇头云台 + 下沉式 SG90 + 全程连续不截断的 6 阶段板下折叠穿孔三色排线！ ====================
    const headBuilt = buildUltrasonicHeadAssembly();
    this.aSensorHead = headBuilt.root;
    this.panHeadPivot = headBuilt.panHead;
    this.sensorSubParts = {
      servo: headBuilt.servo,
      horn: headBuilt.horn,
      bracket: headBuilt.bracket,
      hcsr: headBuilt.hcsr,
    };
    regA('hc-sr04', this.aSensorHead);

    // 单根全程连续（第 6 步穿孔折叠 -> 第 7 步待插 -> 第 8–10 步垂直插合 GPIO23/A5）的 SG90 三色扁排线 + 3P 连体黑杜邦插头！
    this.servoRibbonWrap = new THREE.Group();
    this.servoRibbonWrap.userData.subPartId = 'wire-servo';
    this.servoRibbonWrap.userData.wireRowId = 'rw-servo';
    this.servoRibbonSets.esp32 = this._buildContinuousServoRibbon('esp32');
    this.servoRibbonSets.uno = this._buildContinuousServoRibbon('uno');
    this.servoRibbonWrap.add(this.servoRibbonSets.esp32.group, this.servoRibbonSets.uno.group);
    regA('wire-servo', this.servoRibbonWrap);

    // ==================== Step 07: 顶板 + 横置双节 18650 + 开关 + 绿端子 DC 插头 + 台面预焊 5 线束 ====================
    this.aTopDeck = buildRoverAcrylicDeck('top');
    for (const [tx2, tz2] of C.topStandoffs) {
      const sc = buildM3Screw(0.06);
      sc.position.set(tx2, C.plateThick, tz2 - C.topCenterZ);
      sc.userData.subPartId = 'm3-fasteners';
      this.aTopDeck.add(sc);
    }
    regA('top-deck', this.aTopDeck);

    this.aBatteryGroup = new THREE.Group();
    this.powerPack = buildPowerAndIndicators();
    this.powerPack.rotation.y = Math.PI / 2;
    this.powerPack.position.set(0, C.topTopY, 0.6);
    this.aBatteryGroup.add(this.powerPack);

    this.powerSwitchMesh = buildSlideSwitch();
    this.powerSwitchMesh.rotation.z = Math.PI / 2;
    this.powerSwitchMesh.position.set(-0.42, C.topTopY - 0.03, 0.28);
    this.powerSwitchMesh.userData.subPartId = 'power-switch';
    this.aBatteryGroup.add(this.powerSwitchMesh);

    this.dcPlugMesh = buildDcBarrelPlug();
    this.dcPlugMesh.userData.subPartId = 'dc-plug';
    this.aBatteryGroup.add(this.dcPlugMesh);

    this.powerWiresEsp = this._buildStep7PowerWires(-0.145);
    this.powerWiresUno = this._buildStep7PowerWires(0.01);
    this.aBatteryGroup.add(this.powerWiresEsp.group, this.powerWiresUno.group);
    regA('battery-holder', this.aBatteryGroup);

    this.benchHarnessesGroup = new THREE.Group();
    this.benchHarnessesGroup.position.set(-1.18, 0.003, -0.34);
    this.benchHarnessesGroup.rotation.y = -Math.PI / 2;

    const benchLedBuilt = buildBenchLedHarness();
    this.benchLedGrp = benchLedBuilt.group;
    this.benchLedMat = benchLedBuilt.ledMat;
    this.benchLedGrp.userData.subPartId = 'red-led-10mm';

    this.benchBuzEspGrp = buildBenchBuzzerHarness(true);
    this.benchBuzEspGrp.userData.subPartId = 'active-buzzer';

    this.benchBuzUnoGrp = buildBenchBuzzerHarness(false);
    this.benchBuzUnoGrp.userData.subPartId = 'active-buzzer';

    this.benchHarnessesGroup.add(this.benchLedGrp, this.benchBuzEspGrp, this.benchBuzUnoGrp);
    regA('red-led-10mm', this.benchHarnessesGroup);

    // ==================== Step 08: 从工作台飞入上车的 LED/蜂鸣器组件 + 逐针按序先后推入的全套形变信号排线！ ====================
    this.aLedBuzzer = new THREE.Group();
    // 车头左前角白色泡棉垫
    this.carLedFoam = new THREE.Mesh(
      new THREE.BoxGeometry(0.084, 0.012, 0.096),
      new THREE.MeshStandardMaterial({ color: '#F2F0EB', roughness: 0.94 })
    );
    this.carLedFoam.position.set(-0.37, C.midTopY + 0.006, -0.43);
    this.carLedFoam.userData.subPartId = 'foam-pad';
    this.carLedFoam.userData.wireRowId = 'rw-led';

    // 可从左侧工作台弧线飞入左前角泡棉垫的 LED + 220Ω + 热缩管无间隙一体总成！
    this.carLedUnit = new THREE.Group();
    this.carLedUnit.position.set(-0.37, C.midTopY + 0.012, -0.42);
    const { group: carLedGrp, ledMat } = buildRedLed10mm(false);
    this.roverLedMat = ledMat;
    carLedGrp.rotation.x = -Math.PI / 2;
    carLedGrp.position.set(0, 0.046, 0);
    carLedGrp.userData.subPartId = 'red-led-10mm';
    carLedGrp.userData.wireRowId = 'rw-led';

    const inlineR220 = buildAxialResistor(['#C8242E', '#C8242E', '#6B3E1C', '#E5BD42'], 0.085);
    inlineR220.rotation.y = Math.PI / 2;
    inlineR220.position.set(0.014, 0.022, 0.095);
    inlineR220.userData.subPartId = 'resistor-220';
    inlineR220.userData.wireRowId = 'rw-led';

    // 阳极热缩套管完整包覆 LED 长脚与 220Ω 前引脚焊点（0.000mm 无悬空断缝！）
    const ledShrinkAnode = buildHeatShrinkTube(0.052, 0.012);
    ledShrinkAnode.rotation.x = Math.PI / 2;
    ledShrinkAnode.position.set(0.014, 0.022, 0.052);
    ledShrinkAnode.userData.subPartId = 'red-led-10mm';
    ledShrinkAnode.userData.wireRowId = 'rw-led';

    // 阴极热缩套管包覆 LED 短脚与黑引线焊点
    const ledShrinkCathode = buildHeatShrinkTube(0.046, 0.011);
    ledShrinkCathode.rotation.x = Math.PI / 2;
    ledShrinkCathode.position.set(-0.014, 0.022, 0.055);
    ledShrinkCathode.userData.subPartId = 'red-led-10mm';
    ledShrinkCathode.userData.wireRowId = 'rw-led';

    this.carLedUnit.add(carLedGrp, inlineR220, ledShrinkAnode, ledShrinkCathode);

    // 可从左侧工作台飞入顶板前缘的有源蜂鸣器总成 (x=0.14, y=topTopY, z=0.25)
    this.carBuzUnit = new THREE.Group();
    this.carBuzUnit.position.set(0.14, C.topTopY, 0.25);
    const carBuz = buildActiveBuzzer();
    carBuz.userData.subPartId = 'active-buzzer';
    carBuz.userData.wireRowId = 'rw-buzzer';
    this.carBuzUnit.add(carBuz);

    this.aLedBuzzer.add(this.carLedFoam, this.carLedUnit, this.carBuzUnit);
    regA('red-led-10mm', this.aLedBuzzer);

    // 分别构建 ESP32 与 UNO 两套 100% 双端按序插接形变排线 + 3D 发光引脚靶标环！
    this.wiresGroup = new THREE.Group();
    this.wiringSets.esp32 = this._buildPrecisionBoardWiring('esp32');
    this.wiringSets.uno = this._buildPrecisionBoardWiring('uno');
    this.wiresGroup.add(this.wiringSets.esp32.root, this.wiringSets.uno.root);
    regA('wire-sonar', this.wiresGroup);

    // 第 8 步当前激活/悬停线束的 3D 排针发光定位光环（直指主控排针与外设排针双端点！）
    this.pinCalloutGroup = new THREE.Group();
    this.pinCalloutRings = [];
    const ringGeo = new THREE.TorusGeometry(0.023, 0.0046, 10, 24);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      toneMapped: false,
      transparent: true,
      opacity: 0.95,
    });
    for (let i = 0; i < 8; i++) {
      const rm = new THREE.Mesh(ringGeo, ringMat);
      rm.visible = false;
      rm.renderOrder = 6;
      rm.userData.noPick = true;
      rm.userData.noShadow = true;
      this.pinCalloutGroup.add(rm);
      this.pinCalloutRings.push(rm);
    }
    this.roverRoot.add(this.pinCalloutGroup);
  }

  /**
   * 1:1 复刻原版第 5232–5250 & 7215–7379 行：全程单根不截断的 SG90 舵机 25cm 三色扁排线 + 连体 3P 杜邦黑插头！
   * 拥有 5 个连续物理关键帧 (u ∈ [0, 4])：
   * - Stage 0 (mouth): 第 6 步 SG90 悬停在车头上方 (+0.58)，3P 插头垂在舵机开槽右侧穿线缺口正上方；
   * - Stage 1 (threaded): SG90 仍悬停在上方，3P 插头向下穿过前槽缺口、绕过中层板底面、从右侧回线槽 (x=0.205, z=-0.64) 向上穿出并滑到中层板右缘；
   * - Stage 2 (lying): SG90 垂直落位嵌装入槽，多余排线在蓝色舵机正下方底板空腔内折叠成自然回环（1:1 还原原版图 6 车头仰视效果！），3P 插头平躺在控制板右侧待命；
   * - Stage 3 (over): 第 8 步 Act 3 提起 3P 插头，从回线槽略微抽紧 2.5cm 余线，弧形跨到扩展板后排 GPIO 23 / A5 [G, V, S] 正上方 9mm 处垂直对针；
   * - Stage 4 (plugged): 3P 连体黑杜邦头沿 -Y 轴垂直推入后排 [G, V, S] 三针锁死，车底到排针全程 100% 物理连续！
   */
  _buildContinuousServoRibbon(board) {
    const C = CHASSIS_COORDS;
    const g = new THREE.Group();
    g.userData.subPartId = 'wire-servo';
    g.userData.wireRowId = 'rw-servo';

    const ctrlOrigin = new THREE.Vector3(C.ctrlCenter.x, C.ctrlPcbY, C.ctrlCenter.z);
    const servoPinName = board === 'esp32' ? '23' : 'A5';
    const pG = getControllerPinLocal(board, servoPinName, 'G').add(ctrlOrigin);
    const pV = getControllerPinLocal(board, servoPinName, 'V').add(ctrlOrigin);
    const pS = getControllerPinLocal(board, servoPinName, 'S').add(ctrlOrigin);

    const slotX = 0.205;
    const slotZ = -0.64;
    const servoLiftY = 0.58;
    const grommetSeatedY = C.midTopY - 0.127; // 0.373 (SG90 右侧底部黑色出线护套中心)
    const grommetHoverY = grommetSeatedY + servoLiftY; // 0.953

    const wireDefs = [
      { hex: '#6E3F24', tgt: pG, idx: -1 }, // 棕 -> G
      { hex: '#D82626', tgt: pV, idx: 0 },  // 红 -> V (5V)
      { hex: '#F27D16', tgt: pS, idx: 1 },  // 橙 -> S
    ];

    const tubes = [];
    const mats = [];

    for (const wd of wireDefs) {
      const off = wd.idx * 0.011;
      const plugOffZ = wd.idx * 0.0254;
      const gz = -0.855 + off;

      // Stage 0: SG90 高空悬停，排线垂向中层板前槽右侧缺口
      const st0 = [
        new THREE.Vector3(0.168, grommetHoverY, gz),
        new THREE.Vector3(0.184, grommetHoverY - 0.1, gz),
        new THREE.Vector3(0.182, 0.78, gz),
        new THREE.Vector3(0.178, 0.67, -0.855 + off),
        new THREE.Vector3(0.176, 0.59, -0.855 + plugOffZ * 0.45),
        new THREE.Vector3(0.176, 0.54, -0.855 + plugOffZ * 0.45),
      ];

      // Stage 1: SG90 仍在上方悬停，3P 插头已穿入前槽 -> 经中层板下方 -> 从回线槽 (0.205, -0.64) 穿出躺到中层板右侧！
      const st1 = [
        new THREE.Vector3(0.168, grommetHoverY, gz),
        new THREE.Vector3(0.18, 0.72, gz),
        new THREE.Vector3(0.176, 0.49, -0.85 + off),
        new THREE.Vector3(0.178, 0.34, -0.78 + off),
        new THREE.Vector3(slotX + off, 0.35, -0.68),
        new THREE.Vector3(slotX + off, 0.48, slotZ),
        new THREE.Vector3(slotX + off, C.midTopY + 0.022, slotZ + 0.02),
        new THREE.Vector3(0.34 + off, C.midTopY + 0.016, -0.44),
        new THREE.Vector3(0.38 + off, C.midTopY + 0.015, -0.27),
        new THREE.Vector3(0.38 + off, C.midTopY + 0.015, -0.18),
      ];

      // Stage 2 (Steps 06 & 07 静置态): SG90 嵌入前槽！多余线长在蓝色 SG90 正下方底板空腔折叠成优雅回环，从回线槽穿出平躺在控制板旁！
      const st2 = [
        new THREE.Vector3(0.166, grommetSeatedY, gz),
        new THREE.Vector3(0.19, 0.312, gz + 0.008),
        new THREE.Vector3(0.05, 0.244, -0.848 + off * 0.8),
        new THREE.Vector3(-0.092, 0.244, -0.832 + off * 0.8),
        new THREE.Vector3(-0.075, 0.238, -0.59 + off * 0.6),
        new THREE.Vector3(0.145, 0.248, -0.595 + off * 0.6),
        new THREE.Vector3(slotX + off, 0.435, slotZ - 0.008),
        new THREE.Vector3(slotX + off, C.midTopY + 0.02, slotZ + 0.006),
        new THREE.Vector3(0.35 + off, C.midTopY + 0.016, -0.46),
        new THREE.Vector3(0.385 + off, C.midTopY + 0.015, -0.28),
        new THREE.Vector3(0.385 + off, C.midTopY + 0.015, -0.18),
      ];

      // Stage 3 (第 8 步对针悬停态): 车底折叠回环略微收紧 2.5cm，排线穿出回线槽后拱起悬停在后排 [G,V,S] 正上方 +9mm 处！
      const hoverPin = wd.tgt.clone().add(new THREE.Vector3(0, 0.09, 0));
      const st3 = [
        new THREE.Vector3(0.166, grommetSeatedY, gz),
        new THREE.Vector3(0.188, 0.315, gz + 0.008),
        new THREE.Vector3(0.045, 0.248, -0.848 + off * 0.8),
        new THREE.Vector3(-0.078, 0.248, -0.832 + off * 0.8),
        new THREE.Vector3(-0.055, 0.246, -0.65 + off * 0.6),
        new THREE.Vector3(0.15, 0.258, -0.645 + off * 0.6),
        new THREE.Vector3(slotX + off, 0.438, slotZ - 0.005),
        new THREE.Vector3(slotX + off, C.midTopY + 0.026, slotZ + 0.005),
        new THREE.Vector3(0.365 + off, C.midTopY + 0.032, -0.45),
        new THREE.Vector3(0.375 + off, 0.78, -0.15),
        new THREE.Vector3(hoverPin.x + 0.045, hoverPin.y + 0.21, hoverPin.z),
        hoverPin.clone().add(new THREE.Vector3(0, 0.172, 0)),
        hoverPin.clone().add(new THREE.Vector3(0, 0.122, 0)),
      ];

      // Stage 4 (第 8–10 步完全插合态): 3P 连体黑杜邦头垂直向下推入后排 [G, V, S] 排针到底！
      const st4 = [
        new THREE.Vector3(0.166, grommetSeatedY, gz),
        new THREE.Vector3(0.188, 0.315, gz + 0.008),
        new THREE.Vector3(0.045, 0.248, -0.848 + off * 0.8),
        new THREE.Vector3(-0.078, 0.248, -0.832 + off * 0.8),
        new THREE.Vector3(-0.055, 0.246, -0.65 + off * 0.6),
        new THREE.Vector3(0.15, 0.258, -0.645 + off * 0.6),
        new THREE.Vector3(slotX + off, 0.438, slotZ - 0.005),
        new THREE.Vector3(slotX + off, C.midTopY + 0.026, slotZ + 0.005),
        new THREE.Vector3(0.365 + off, C.midTopY + 0.032, -0.45),
        new THREE.Vector3(0.375 + off, 0.75, -0.15),
        new THREE.Vector3(wd.tgt.x + 0.04, wd.tgt.y + 0.2, wd.tgt.z),
        wd.tgt.clone().add(new THREE.Vector3(0, 0.172, 0)),
        wd.tgt.clone().add(new THREE.Vector3(0, 0.122, 0)),
      ];

      const morph = buildMorphableWireTube({
        stageControlPoints: [st0, st1, st2, st3, st4],
        hexColor: wd.hex,
        wireRadius: 0.0062,
        rings: 64,
      });
      morph.group.userData.subPartId = 'wire-servo';
      morph.group.userData.wireRowId = 'rw-servo';
      g.add(morph.group);
      tubes.push(morph);
      mats.push(morph.wireMat);
    }

    // 随排线末端同步运动与转向的 3P 连体黑色杜邦母头胶壳！
    const sock3P = buildAxisAlignedDupontSocket(3, UP_AXIS, FWD_Z_AXIS);
    sock3P.userData.subPartId = 'wire-servo';
    sock3P.userData.wireRowId = 'rw-servo';
    g.add(sock3P);

    const sockPoses = [
      // Stage 0: 垂在开槽上方，插孔朝下
      {
        pos: new THREE.Vector3(0.176, 0.42, -0.855),
        axis: UP_AXIS.clone(),
        span: FWD_Z_AXIS.clone(),
      },
      // Stage 1: 平躺在控制板右侧中层板上，插孔朝车尾 (+Z)
      {
        pos: new THREE.Vector3(0.38, C.midTopY + 0.015, -0.06),
        axis: new THREE.Vector3(0, 0, -1),
        span: new THREE.Vector3(1, 0, 0),
      },
      // Stage 2: 平躺在控制板右侧中层板上待插
      {
        pos: new THREE.Vector3(0.385, C.midTopY + 0.015, -0.06),
        axis: new THREE.Vector3(0, 0, -1),
        span: new THREE.Vector3(1, 0, 0),
      },
      // Stage 3: 悬停在 GPIO23 / A5 的 V 针正上方 +9mm，插孔垂直朝下！
      {
        pos: pV.clone().add(new THREE.Vector3(0, 0.09, 0)),
        axis: UP_AXIS.clone(),
        span: new THREE.Vector3(1, 0, 0),
      },
      // Stage 4: 垂直插紧在 GPIO23 / A5 [G, V, S] 三针上！
      {
        pos: pV.clone(),
        axis: UP_AXIS.clone(),
        span: new THREE.Vector3(1, 0, 0),
      },
    ];

    const setStage = (u) => {
      const clamped = Math.max(0, Math.min(4, u));
      for (const tb of tubes) tb.setStage(clamped);

      const i0 = Math.min(3, Math.floor(clamped));
      const f = clamped - i0;
      const sp0 = sockPoses[i0];
      const sp1 = sockPoses[i0 + 1];
      sock3P.position.lerpVectors(sp0.pos, sp1.pos, f);
      const nAx = new THREE.Vector3().lerpVectors(sp0.axis, sp1.axis, f).normalize();
      const zSp = new THREE.Vector3().lerpVectors(sp0.span, sp1.span, f).normalize();
      const xAx = new THREE.Vector3().crossVectors(nAx, zSp).normalize();
      const orthoZ = new THREE.Vector3().crossVectors(xAx, nAx).normalize();
      sock3P.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, nAx, orthoZ));
    };

    setStage(4);
    return { group: g, setStage, mats, pinTargets: [pG, pV, pS] };
  }

  /**
   * 构造第 7 步四路汇入绿色端子 DC 圆头的形变红/黑电源线 (wire-power)：
   * - 包含开关引脚热缩套管收缩，以及第 7 步 Act 4 绿端子 DC 插头水平推入控制板 DC 圆座时四线同步跟随推进！
   */
  _buildStep7PowerWires(dcZ) {
    const C = CHASSIS_COORDS;
    const g = new THREE.Group();
    g.userData.subPartId = 'wire-power';
    const plugSeatedX = -0.585;
    const plugHeldX = plugSeatedX - 0.18;
    const plugEntryY = 0.654;

    const batSwWires = new THREE.Group();
    batSwWires.userData.subPartId = 'wire-power';
    const redBatToSw = buildDupontWire(
      [
        new THREE.Vector3(-0.35, C.topTopY + 0.05, 0.42),
        new THREE.Vector3(-0.43, C.topTopY + 0.03, 0.35),
        new THREE.Vector3(-0.46, C.topTopY - 0.015, 0.302),
      ],
      '#D82626',
      false,
      false,
      0.0078
    );
    const swShrink = buildHeatShrinkTube(0.038, 0.013);
    swShrink.position.set(-0.46, C.topTopY - 0.012, 0.29);
    batSwWires.add(redBatToSw.group, swShrink);

    // 开关 -> DC 插头 + 螺丝孔（Stage 0: 插头拔出 18mm 等待压线；Stage 1: 随 DC 插头推进插紧！）
    const redSwToDc = buildMorphableWireTube({
      stageControlPoints: [
        [
          new THREE.Vector3(-0.46, C.topTopY - 0.015, 0.278),
          new THREE.Vector3(-0.56, 0.65, 0.08),
          new THREE.Vector3(plugHeldX, plugEntryY, dcZ - 0.025),
        ],
        [
          new THREE.Vector3(-0.46, C.topTopY - 0.015, 0.278),
          new THREE.Vector3(-0.48, 0.65, 0.08),
          new THREE.Vector3(plugSeatedX, plugEntryY, dcZ - 0.025),
        ],
      ],
      hexColor: '#D82626',
      wireRadius: 0.0078,
      rings: 36,
    });

    // 电池盒负极 -> 穿顶板圆孔下到中层板 -> DC 插头 − 螺丝孔
    const blkBatToDc = buildMorphableWireTube({
      stageControlPoints: [
        [
          new THREE.Vector3(-0.36, C.topTopY + 0.04, 0.49),
          new THREE.Vector3(-0.41, C.topDeckY - 0.01, 0.495),
          new THREE.Vector3(-0.47, C.midTopY + 0.018, 0.16),
          new THREE.Vector3(plugHeldX, plugEntryY, dcZ + 0.025),
        ],
        [
          new THREE.Vector3(-0.36, C.topTopY + 0.04, 0.49),
          new THREE.Vector3(-0.41, C.topDeckY - 0.01, 0.495),
          new THREE.Vector3(-0.43, C.midTopY + 0.018, 0.16),
          new THREE.Vector3(plugSeatedX, plugEntryY, dcZ + 0.025),
        ],
      ],
      hexColor: '#1A1E26',
      wireRadius: 0.0078,
      rings: 40,
    });
    batSwWires.add(redSwToDc.group, blkBatToDc.group);

    // L9110S 6P 水平弯排针：idx=2 为 GND，idx=3 为 VCC（Stage 0: 母头在弯针外 8mm；Stage 1: 母头推入弯针；Stage 2: 另一端随 DC 插头推进！）
    const drvPinBase = (idx) =>
      new THREE.Vector3(
        C.driverPos.x - 0.102,
        C.midTopY + 0.0485,
        C.driverPos.z - 0.0635 + idx * 0.0254
      );

    const drvDcWires = new THREE.Group();
    drvDcWires.userData.subPartId = 'wire-power';
    const gndPin = drvPinBase(2);
    const vccPin = drvPinBase(3);

    const drvGnd = buildMorphablePinLead({
      stages: [
        {
          startPos: gndPin.clone().addScaledVector(LEFT_AXIS, 0.08),
          startAxis: LEFT_AXIS,
          endPos: new THREE.Vector3(plugHeldX, plugEntryY - 0.01, dcZ + 0.025),
          endAxis: LEFT_AXIS,
          midPoints: [
            new THREE.Vector3(-0.5, C.midTopY + 0.025, -0.52),
            new THREE.Vector3(-0.62, 0.56, dcZ - 0.06),
          ],
        },
        {
          startPos: gndPin,
          startAxis: LEFT_AXIS,
          endPos: new THREE.Vector3(plugHeldX, plugEntryY - 0.01, dcZ + 0.025),
          endAxis: LEFT_AXIS,
          midPoints: [
            new THREE.Vector3(-0.46, C.midTopY + 0.018, -0.52),
            new THREE.Vector3(-0.58, 0.56, dcZ - 0.06),
          ],
        },
        {
          startPos: gndPin,
          startAxis: LEFT_AXIS,
          endPos: new THREE.Vector3(plugSeatedX, plugEntryY - 0.01, dcZ + 0.025),
          endAxis: LEFT_AXIS,
          midPoints: [
            new THREE.Vector3(-0.44, C.midTopY + 0.018, -0.52),
            new THREE.Vector3(-0.5, 0.56, dcZ - 0.06),
          ],
        },
      ],
      hexColor: '#1A1E26',
      startSocketPoles: 1,
      endSocketPoles: 0,
      wireRadius: 0.0076,
    });

    const drvVcc = buildMorphablePinLead({
      stages: [
        {
          startPos: vccPin.clone().addScaledVector(LEFT_AXIS, 0.08),
          startAxis: LEFT_AXIS,
          endPos: new THREE.Vector3(plugHeldX, plugEntryY - 0.01, dcZ - 0.025),
          endAxis: LEFT_AXIS,
          midPoints: [
            new THREE.Vector3(-0.47, C.midTopY + 0.028, -0.48),
            new THREE.Vector3(-0.59, 0.575, dcZ - 0.09),
          ],
        },
        {
          startPos: vccPin,
          startAxis: LEFT_AXIS,
          endPos: new THREE.Vector3(plugHeldX, plugEntryY - 0.01, dcZ - 0.025),
          endAxis: LEFT_AXIS,
          midPoints: [
            new THREE.Vector3(-0.43, C.midTopY + 0.022, -0.48),
            new THREE.Vector3(-0.55, 0.575, dcZ - 0.09),
          ],
        },
        {
          startPos: vccPin,
          startAxis: LEFT_AXIS,
          endPos: new THREE.Vector3(plugSeatedX, plugEntryY - 0.01, dcZ - 0.025),
          endAxis: LEFT_AXIS,
          midPoints: [
            new THREE.Vector3(-0.41, C.midTopY + 0.022, -0.48),
            new THREE.Vector3(-0.48, 0.575, dcZ - 0.09),
          ],
        },
      ],
      hexColor: '#D82626',
      startSocketPoles: 1,
      endSocketPoles: 0,
      wireRadius: 0.0076,
    });
    drvDcWires.add(drvGnd.group, drvVcc.group);

    g.add(batSwWires, drvDcWires);
    return {
      group: g,
      batSwWires,
      drvDcWires,
      swShrink,
      redSwToDc,
      blkBatToDc,
      drvGnd,
      drvVcc,
    };
  }

  /**
   * 整站逆向级第 8 步双端按序插接形变排线系统（100% 复刻 roverkit_3d_engine.js 第 7030–7635 & 9189–9245 行！）：
   * - 整根母对母跳线 (L9110S / HC-SR04)：严格按“先将首端推入模块排针 -> 弯折跨线 -> 再将末端垂直推入主控 G/V/S 排针”分阶段动画！
   * - 预焊外设线束 (LED+220Ω / 蜂鸣器+NPN / ESP32 Echo 热缩 1kΩ+2kΩ 分压器)：从车旁切割垫平滑弧线飞入上车，无任何裸露悬空引脚，再逐颗推入垂直排针！
   * - 第 10 步超声波云台 0°–180° 旋转时，顶部 4 根超声波杜邦线实时动态跟随弯曲 (updateFinalStart)！
   */
  _buildPrecisionBoardWiring(board) {
    const C = CHASSIS_COORDS;
    const root = new THREE.Group();
    const byRowId = new Map();
    const sonarDynamicLeads = []; // [{ lead, pinIdx, buildMids }]

    const ensureBucket = (rowId, partId) => {
      if (!byRowId.has(rowId)) {
        byRowId.set(rowId, {
          partId,
          groups: [],
          mats: [],
          pinTargets: [],
          animate: null,
        });
      }
      return byRowId.get(rowId);
    };

    const tagWireNode = (obj, rowId, partId) => {
      obj.userData.subPartId = partId;
      obj.userData.wireRowId = rowId;
    };

    const registerLead = (rowId, partId, lead, pinPts = []) => {
      const bucket = ensureBucket(rowId, partId);
      tagWireNode(lead.group, rowId, partId);
      bucket.groups.push(lead.group);
      if (lead.wireMat) bucket.mats.push(lead.wireMat);
      for (const p of pinPts) bucket.pinTargets.push(p.clone());
      root.add(lead.group);
      return bucket;
    };

    // 构造“先插模块首端 A、再插主控末端 B”的三阶段整根 F-F 杜邦跳线
    const makeTwoEndJumper = ({
      startPos,
      startAxis,
      endPos,
      endAxis = UP_AXIS,
      midPoints,
      hexColor,
      startBackoff = 0.085,
      endBackoff = 0.105,
    }) => {
      const sOff = startPos.clone().addScaledVector(startAxis, startBackoff);
      const eOff = endPos.clone().addScaledVector(endAxis, endBackoff);
      const highMids = midPoints.map((p) => p.clone().add(new THREE.Vector3(0, 0.08, 0)));
      const midMids = midPoints.map((p) => p.clone().add(new THREE.Vector3(0, 0.035, 0)));
      return buildMorphablePinLead({
        stages: [
          { startPos: sOff, startAxis, endPos: eOff, endAxis, midPoints: highMids },
          { startPos, startAxis, endPos: eOff, endAxis, midPoints: midMids },
          { startPos, startAxis, endPos, endAxis, midPoints },
        ],
        hexColor,
        startSocketPoles: 1,
        endSocketPoles: 1,
      });
    };

    const ctrlOrigin = new THREE.Vector3(C.ctrlCenter.x, C.ctrlPcbY, C.ctrlCenter.z);
    const ctrlPin = (pinName, rowType = 'S') =>
      getControllerPinLocal(board, pinName, rowType).add(ctrlOrigin);

    const drvPin = (idx) =>
      new THREE.Vector3(
        C.driverPos.x - 0.102,
        C.midTopY + 0.0485,
        C.driverPos.z - 0.0635 + idx * 0.0254
      );

    // 倒装 HC-SR04 顶部 4 根垂直排针底座世界坐标 (可随 yawRad 绕云台轴 (0, *, -0.855) 动态旋转！)
    const sonarPinAtYaw = (idx, yawRad = 0) => {
      const lx = (-1.5 + idx) * 0.0254;
      const lz = -0.087;
      const cosY = Math.cos(yawRad);
      const sinY = Math.sin(yawRad);
      return new THREE.Vector3(
        lx * cosY + lz * sinY,
        0.87,
        -0.855 - lx * sinY + lz * cosY
      );
    };

    // ==================== 1. rw-led (Act 0): 10mm 红 LED + 220Ω 从车旁工作台弧线飞入左前角泡棉垫并按序插合 S/G ====================
    const pLedS = ctrlPin(board === 'esp32' ? '13' : 'D13', 'S');
    const pLedG = ctrlPin(board === 'esp32' ? '13' : 'D13', 'G');
    const ledBenchOrigin = new THREE.Vector3(-1.18, 0.025, -0.34);
    const ledCarOrigin = new THREE.Vector3(-0.37, C.midTopY + 0.012, -0.42);

    const ledRedLead = buildMorphablePinLead({
      stages: [
        // Stage 0: 平躺在左侧切割垫台面上
        {
          startPos: new THREE.Vector3(-1.08, 0.025, -0.374),
          startAxis: new THREE.Vector3(1, 0, 0),
          endPos: new THREE.Vector3(-0.56, 0.025, -0.374),
          endAxis: new THREE.Vector3(-1, 0, 0),
          midPoints: [new THREE.Vector3(-0.82, 0.03, -0.374)],
        },
        // Stage 1: LED 落到左前角泡棉垫上，红线母头悬停在 GPIO13/D13 · S 正上方 +9.5mm
        {
          startPos: new THREE.Vector3(-0.356, C.midTopY + 0.034, -0.285),
          startAxis: FWD_Z_AXIS,
          endPos: pLedS.clone().add(new THREE.Vector3(0, 0.095, 0)),
          endAxis: UP_AXIS,
          midPoints: [new THREE.Vector3(-0.26, 0.86, -0.37)],
        },
        // Stage 2: 红线母头垂直推入 S 针！
        {
          startPos: new THREE.Vector3(-0.356, C.midTopY + 0.034, -0.285),
          startAxis: FWD_Z_AXIS,
          endPos: pLedS,
          endAxis: UP_AXIS,
          midPoints: [new THREE.Vector3(-0.26, 0.81, -0.37)],
        },
      ],
      hexColor: '#D82626',
      startSocketPoles: 0,
      endSocketPoles: 1,
    });

    const ledBlkLead = buildMorphablePinLead({
      stages: [
        {
          startPos: new THREE.Vector3(-1.14, 0.025, -0.31),
          startAxis: new THREE.Vector3(1, 0, 0),
          endPos: new THREE.Vector3(-0.56, 0.025, -0.31),
          endAxis: new THREE.Vector3(-1, 0, 0),
          midPoints: [new THREE.Vector3(-0.85, 0.03, -0.31)],
        },
        {
          startPos: new THREE.Vector3(-0.384, C.midTopY + 0.034, -0.342),
          startAxis: FWD_Z_AXIS,
          endPos: pLedG.clone().add(new THREE.Vector3(0, 0.095, 0)),
          endAxis: UP_AXIS,
          midPoints: [new THREE.Vector3(-0.29, 0.88, -0.33)],
        },
        {
          startPos: new THREE.Vector3(-0.384, C.midTopY + 0.034, -0.342),
          startAxis: FWD_Z_AXIS,
          endPos: pLedG,
          endAxis: UP_AXIS,
          midPoints: [new THREE.Vector3(-0.29, 0.83, -0.33)],
        },
      ],
      hexColor: '#1A1E26',
      startSocketPoles: 0,
      endSocketPoles: 1,
    });

    const ledBucket = registerLead('rw-led', 'wire-led', ledRedLead, [pLedS]);
    registerLead('rw-led', 'wire-led', ledBlkLead, [pLedG]);
    ledBucket.animate = (wp) => {
      const flyT = easeOutCubic(wp / 0.58);
      const pushRed = easeOutCubic((wp - 0.56) / 0.24);
      const pushBlk = easeOutCubic((wp - 0.72) / 0.28);
      ledRedLead.setStage(wp < 0.58 ? flyT : 1 + pushRed);
      ledBlkLead.setStage(wp < 0.58 ? flyT : 1 + pushBlk);
      return { flyT, ledBenchOrigin, ledCarOrigin };
    };

    // ==================== 2. rw-motor-l (Act 1): L9110S 左侧电机组 A-IA(紫 idx=4) & A-IB(蓝 idx=5) ====================
    const pAia = ctrlPin(board === 'esp32' ? '26' : 'D11', 'S');
    const pAib = ctrlPin(board === 'esp32' ? '27' : 'D12', 'S');
    const leadAia = makeTwoEndJumper({
      startPos: drvPin(4),
      startAxis: LEFT_AXIS,
      endPos: pAia,
      midPoints: [
        new THREE.Vector3(-0.36, 0.72, -0.54),
        new THREE.Vector3((-0.36 + pAia.x) * 0.5, 0.87, -0.45),
      ],
      hexColor: '#6D3CE0',
    });
    const leadAib = makeTwoEndJumper({
      startPos: drvPin(5),
      startAxis: LEFT_AXIS,
      endPos: pAib,
      midPoints: [
        new THREE.Vector3(-0.34, 0.7, -0.51),
        new THREE.Vector3((-0.34 + pAib.x) * 0.5, 0.85, -0.43),
      ],
      hexColor: '#2563EB',
    });
    const drvLBucket = registerLead('rw-motor-l', 'wire-driver', leadAia, [drvPin(4), pAia]);
    registerLead('rw-motor-l', 'wire-driver', leadAib, [drvPin(5), pAib]);
    drvLBucket.animate = (wp) => {
      const w0 = THREE.MathUtils.clamp(wp / 0.62, 0, 1);
      const w1 = THREE.MathUtils.clamp((wp - 0.38) / 0.62, 0, 1);
      leadAia.group.visible = wp > 0.01;
      leadAib.group.visible = wp > 0.36;
      leadAia.setStage(easeOutCubic(w0) * 2);
      leadAib.setStage(easeOutCubic(w1) * 2);
    };

    // ==================== 3. rw-motor-r (Act 2): L9110S 右侧电机组 B-IA(绿 idx=0) & B-IB(白 idx=1) ====================
    const pBia = ctrlPin(board === 'esp32' ? '33' : 'D5', 'S');
    const pBib = ctrlPin(board === 'esp32' ? '25' : 'D6', 'S');
    const leadBia = makeTwoEndJumper({
      startPos: drvPin(0),
      startAxis: LEFT_AXIS,
      endPos: pBia,
      midPoints: [
        new THREE.Vector3(-0.39, 0.76, -0.66),
        new THREE.Vector3((-0.25 + pBia.x) * 0.5, 0.91, -0.5),
      ],
      hexColor: '#22A559',
    });
    const leadBib = makeTwoEndJumper({
      startPos: drvPin(1),
      startAxis: LEFT_AXIS,
      endPos: pBib,
      midPoints: [
        new THREE.Vector3(-0.37, 0.74, -0.62),
        new THREE.Vector3((-0.28 + pBib.x) * 0.5, 0.89, -0.48),
      ],
      hexColor: '#ECEFF4',
    });
    const drvRBucket = registerLead('rw-motor-r', 'wire-driver', leadBia, [drvPin(0), pBia]);
    registerLead('rw-motor-r', 'wire-driver', leadBib, [drvPin(1), pBib]);
    drvRBucket.animate = (wp) => {
      const w0 = THREE.MathUtils.clamp(wp / 0.62, 0, 1);
      const w1 = THREE.MathUtils.clamp((wp - 0.38) / 0.62, 0, 1);
      leadBia.group.visible = wp > 0.01;
      leadBib.group.visible = wp > 0.36;
      leadBia.setStage(easeOutCubic(w0) * 2);
      leadBib.setStage(easeOutCubic(w1) * 2);
    };

    // ==================== 4. rw-servo (Act 3): 关联全程连续不截断的 servoRibbonSets[board]！ ====================
    const srvRibbon = this.servoRibbonSets[board];
    const srvBucket = ensureBucket('rw-servo', 'wire-servo');
    srvBucket.mats.push(...srvRibbon.mats);
    srvBucket.pinTargets.push(...srvRibbon.pinTargets);

    // ==================== 5. rw-buzzer (Act 4): 顶置 5V 蜂鸣器 (+ ESP32 封闭热缩 NPN+1kΩ 包，零悬空引脚！) ====================
    const buzBenchOrigin = new THREE.Vector3(-1.05, 0.02, 0.48);
    const buzCarOrigin = new THREE.Vector3(0.14, C.topTopY, 0.25);

    if (board === 'esp32') {
      const npnPack = new THREE.Group();
      tagWireNode(npnPack, 'rw-buzzer', 'esp32-npn');
      // 黑色热缩管完整包裹内部 TO-92 三极管与 1kΩ 基极电阻焊点，无任何裸露悬空铁丝！
      const shrink = buildHeatShrinkTube(0.135, 0.024);
      shrink.rotation.x = Math.PI / 2;
      shrink.position.set(0.08, 0.024, -0.065);
      const innerNpn = buildTo92Transistor(0.03);
      innerNpn.rotation.x = -Math.PI / 2;
      innerNpn.position.set(0.08, 0.024, -0.025);
      const innerR1k = buildAxialResistor(['#6B3E1C', '#111827', '#C8242E', '#E5BD42'], 0.02);
      innerR1k.rotation.y = Math.PI / 2;
      innerR1k.position.set(0.082, 0.024, -0.092);
      // 蜂鸣器负极到热缩管后端的黑色短连线（消除蜂鸣器与热缩管之间的空隙！）
      const buzToNpn = buildDupontWire(
        [
          new THREE.Vector3(-0.032, 0.018, 0),
          new THREE.Vector3(0.04, 0.022, -0.01),
          new THREE.Vector3(0.08, 0.024, -0.005),
        ],
        '#1A1E26',
        false,
        false,
        0.0062
      );
      npnPack.add(shrink, innerNpn, innerR1k, buzToNpn.group);
      npnPack.position.copy(buzCarOrigin);
      root.add(npnPack);
      const buzBucket = ensureBucket('rw-buzzer', 'wire-buzzer');
      buzBucket.groups.push(npnPack);

      const pBuzV = ctrlPin('21', 'V');
      const pBuzS = ctrlPin('21', 'S');
      const pBuzG = ctrlPin('21', 'G');

      const buzRed = buildMorphablePinLead({
        stages: [
          {
            startPos: new THREE.Vector3(-1.02, 0.022, 0.44),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: new THREE.Vector3(-1.02, 0.022, -0.05),
            endAxis: FWD_Z_AXIS,
            midPoints: [new THREE.Vector3(-1.02, 0.025, 0.2)],
          },
          {
            startPos: new THREE.Vector3(0.172, C.topTopY + 0.02, 0.24),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzV.clone().add(new THREE.Vector3(0, 0.095, 0)),
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzV.x - 0.02, 0.92, 0.17)],
          },
          {
            startPos: new THREE.Vector3(0.172, C.topTopY + 0.02, 0.24),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzV,
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzV.x - 0.02, 0.87, 0.17)],
          },
        ],
        hexColor: '#D82626',
        startSocketPoles: 0,
        endSocketPoles: 1,
      });
      const buzOrg = buildMorphablePinLead({
        stages: [
          {
            startPos: new THREE.Vector3(-0.96, 0.022, 0.42),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: new THREE.Vector3(-0.96, 0.022, -0.05),
            endAxis: FWD_Z_AXIS,
            midPoints: [new THREE.Vector3(-0.96, 0.025, 0.18)],
          },
          {
            startPos: new THREE.Vector3(0.214, C.topTopY + 0.024, 0.12),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzS.clone().add(new THREE.Vector3(0, 0.095, 0)),
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzS.x + 0.02, 0.94, 0.14)],
          },
          {
            startPos: new THREE.Vector3(0.214, C.topTopY + 0.024, 0.12),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzS,
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzS.x + 0.02, 0.89, 0.14)],
          },
        ],
        hexColor: '#F27D16',
        startSocketPoles: 0,
        endSocketPoles: 1,
      });
      const buzBlk = buildMorphablePinLead({
        stages: [
          {
            startPos: new THREE.Vector3(-0.9, 0.022, 0.42),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: new THREE.Vector3(-0.9, 0.022, -0.05),
            endAxis: FWD_Z_AXIS,
            midPoints: [new THREE.Vector3(-0.9, 0.025, 0.18)],
          },
          {
            startPos: new THREE.Vector3(0.228, C.topTopY + 0.024, 0.12),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzG.clone().add(new THREE.Vector3(0, 0.095, 0)),
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzG.x + 0.04, 0.91, 0.12)],
          },
          {
            startPos: new THREE.Vector3(0.228, C.topTopY + 0.024, 0.12),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzG,
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzG.x + 0.04, 0.86, 0.12)],
          },
        ],
        hexColor: '#1A1E26',
        startSocketPoles: 0,
        endSocketPoles: 1,
      });

      registerLead('rw-buzzer', 'wire-buzzer', buzRed, [pBuzV]);
      registerLead('rw-buzzer', 'wire-buzzer', buzOrg, [pBuzS]);
      registerLead('rw-buzzer', 'wire-buzzer', buzBlk, [pBuzG]);

      buzBucket.animate = (wp) => {
        const flyT = easeOutCubic(wp / 0.56);
        const arcY = Math.sin(flyT * Math.PI) * 0.42;
        npnPack.position.lerpVectors(buzBenchOrigin, buzCarOrigin, flyT);
        npnPack.position.y += arcY;
        buzRed.setStage(wp < 0.56 ? flyT : 1 + easeOutCubic((wp - 0.56) / 0.2));
        buzOrg.setStage(wp < 0.56 ? flyT : 1 + easeOutCubic((wp - 0.68) / 0.2));
        buzBlk.setStage(wp < 0.56 ? flyT : 1 + easeOutCubic((wp - 0.8) / 0.2));
        return { flyT, arcY, buzBenchOrigin, buzCarOrigin };
      };
    } else {
      const pBuzS = ctrlPin('A0', 'S');
      const pBuzG = ctrlPin('A0', 'G');
      const buzRed = buildMorphablePinLead({
        stages: [
          {
            startPos: new THREE.Vector3(-1.02, 0.022, 0.44),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: new THREE.Vector3(-1.02, 0.022, -0.05),
            endAxis: FWD_Z_AXIS,
            midPoints: [new THREE.Vector3(-1.02, 0.025, 0.2)],
          },
          {
            startPos: new THREE.Vector3(0.172, C.topTopY + 0.02, 0.24),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzS.clone().add(new THREE.Vector3(0, 0.095, 0)),
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzS.x + 0.02, 1.01, 0.18)],
          },
          {
            startPos: new THREE.Vector3(0.172, C.topTopY + 0.02, 0.24),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzS,
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzS.x + 0.02, 0.96, 0.18)],
          },
        ],
        hexColor: '#D82626',
        startSocketPoles: 0,
        endSocketPoles: 1,
      });
      const buzBlk = buildMorphablePinLead({
        stages: [
          {
            startPos: new THREE.Vector3(-0.94, 0.022, 0.44),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: new THREE.Vector3(-0.94, 0.022, -0.05),
            endAxis: FWD_Z_AXIS,
            midPoints: [new THREE.Vector3(-0.94, 0.025, 0.2)],
          },
          {
            startPos: new THREE.Vector3(0.108, C.topTopY + 0.02, 0.24),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzG.clone().add(new THREE.Vector3(0, 0.095, 0)),
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzG.x - 0.02, 0.99, 0.16)],
          },
          {
            startPos: new THREE.Vector3(0.108, C.topTopY + 0.02, 0.24),
            startAxis: new THREE.Vector3(0, 0, -1),
            endPos: pBuzG,
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(pBuzG.x - 0.02, 0.94, 0.16)],
          },
        ],
        hexColor: '#1A1E26',
        startSocketPoles: 0,
        endSocketPoles: 1,
      });
      const buzBucket = registerLead('rw-buzzer', 'wire-buzzer', buzRed, [pBuzS]);
      registerLead('rw-buzzer', 'wire-buzzer', buzBlk, [pBuzG]);
      buzBucket.animate = (wp) => {
        const flyT = easeOutCubic(wp / 0.56);
        const arcY = Math.sin(flyT * Math.PI) * 0.42;
        buzRed.setStage(wp < 0.56 ? flyT : 1 + easeOutCubic((wp - 0.56) / 0.24));
        buzBlk.setStage(wp < 0.56 ? flyT : 1 + easeOutCubic((wp - 0.74) / 0.26));
        return { flyT, arcY, buzBenchOrigin, buzCarOrigin };
      };
    }

    // ==================== 6. rw-trig (Act 5): HC-SR04 Trig(黄 idx=2) · VCC(红 idx=3) · GND(黑 idx=0 -> 就近 G 针防拥挤！) ====================
    const trigPinName = board === 'esp32' ? '32' : 'D4';
    const gndPinName = board === 'esp32' ? '34' : 'D2';
    const pSonV = ctrlPin(trigPinName, 'V');
    const pSonS = ctrlPin(trigPinName, 'S');
    const pSonG = ctrlPin(gndPinName, 'G');

    const leadSonTrig = makeTwoEndJumper({
      startPos: sonarPinAtYaw(2, 0),
      startAxis: UP_AXIS,
      endPos: pSonS,
      midPoints: [new THREE.Vector3(0.1, 1.07, -0.66)],
      hexColor: '#EAB308',
    });
    const leadSonVcc = makeTwoEndJumper({
      startPos: sonarPinAtYaw(3, 0),
      startAxis: UP_AXIS,
      endPos: pSonV,
      midPoints: [new THREE.Vector3(0.145, 1.05, -0.68)],
      hexColor: '#D82626',
    });
    const leadSonGnd = makeTwoEndJumper({
      startPos: sonarPinAtYaw(0, 0),
      startAxis: UP_AXIS,
      endPos: pSonG,
      midPoints: [new THREE.Vector3(0.04, 1.03, -0.63)],
      hexColor: '#1A1E26',
    });

    sonarDynamicLeads.push(
      {
        lead: leadSonTrig,
        pinIdx: 2,
        mids: (sp) => [new THREE.Vector3((sp.x + pSonS.x) * 0.48 + 0.03, 1.07, -0.66)],
      },
      {
        lead: leadSonVcc,
        pinIdx: 3,
        mids: (sp) => [new THREE.Vector3((sp.x + pSonV.x) * 0.48 + 0.05, 1.05, -0.68)],
      },
      {
        lead: leadSonGnd,
        pinIdx: 0,
        mids: (sp) => [new THREE.Vector3((sp.x + pSonG.x) * 0.48 + 0.01, 1.03, -0.63)],
      }
    );

    const trigBucket = registerLead('rw-trig', 'wire-sonar', leadSonTrig, [sonarPinAtYaw(2, 0), pSonS]);
    registerLead('rw-trig', 'wire-sonar', leadSonVcc, [sonarPinAtYaw(3, 0), pSonV]);
    registerLead('rw-trig', 'wire-sonar', leadSonGnd, [sonarPinAtYaw(0, 0), pSonG]);
    trigBucket.animate = (wp) => {
      const w0 = THREE.MathUtils.clamp(wp / 0.5, 0, 1);
      const w1 = THREE.MathUtils.clamp((wp - 0.25) / 0.5, 0, 1);
      const w2 = THREE.MathUtils.clamp((wp - 0.5) / 0.5, 0, 1);
      leadSonTrig.group.visible = wp > 0.01;
      leadSonVcc.group.visible = wp > 0.24;
      leadSonGnd.group.visible = wp > 0.48;
      leadSonTrig.setStage(easeOutCubic(w0) * 2);
      leadSonVcc.setStage(easeOutCubic(w1) * 2);
      leadSonGnd.setStage(easeOutCubic(w2) * 2);
    };

    // ==================== 7. rw-echo (Act 6): UNO D3 直连 / ESP32 封闭热缩 1kΩ+2kΩ Y 形分压管（先车旁热缩、再移入右侧逐针插合！） ====================
    if (board === 'uno') {
      const pEcho = ctrlPin('D3', 'S');
      const leadEcho = makeTwoEndJumper({
        startPos: sonarPinAtYaw(1, 0),
        startAxis: UP_AXIS,
        endPos: pEcho,
        midPoints: [new THREE.Vector3(0.075, 1.06, -0.65)],
        hexColor: '#F27D16',
      });
      sonarDynamicLeads.push({
        lead: leadEcho,
        pinIdx: 1,
        mids: (sp) => [new THREE.Vector3((sp.x + pEcho.x) * 0.48 + 0.02, 1.06, -0.65)],
      });
      const echoBucket = registerLead('rw-echo', 'wire-sonar', leadEcho, [sonarPinAtYaw(1, 0), pEcho]);
      echoBucket.animate = (wp) => {
        leadEcho.group.visible = wp > 0.01;
        leadEcho.setStage(easeOutCubic(wp) * 2);
      };
    } else {
      // 1:1 复刻原版第 7415–7612 & 9221–9240 行：1kΩ+2kΩ 完整包裹在 20mm 黑色热缩管内（零横向悬空铁丝！），贴右前侧 (0.345, 0.58, -0.49) 整洁布放！
      const divBenchPos = new THREE.Vector3(1.06, 0.028, -0.48);
      const divCarPos = new THREE.Vector3(0.345, 0.58, -0.49);

      const divHolder = new THREE.Group();
      tagWireNode(divHolder, 'rw-echo', 'esp32-divider');
      const divShrink = buildHeatShrinkTube(0.2, 0.025);
      divShrink.rotation.x = Math.PI / 2;
      divShrink.userData.subPartId = 'esp32-divider';
      divShrink.userData.wireRowId = 'rw-echo';

      // 两颗分压色环电阻瓷体沿热缩管轴向齐平嵌在管口内侧（leadSpan=0.016 完全收纳在管内与导线衔接，零裸线外露！）
      const r1k = buildAxialResistor(['#6B3E1C', '#111827', '#C8242E', '#E5BD42'], 0.016);
      r1k.rotation.y = Math.PI / 2;
      r1k.position.set(0, 0, -0.055);
      r1k.userData.subPartId = 'esp32-divider';
      r1k.userData.wireRowId = 'rw-echo';

      const r2k = buildAxialResistor(['#C8242E', '#111827', '#C8242E', '#E5BD42'], 0.016);
      r2k.rotation.y = Math.PI / 2;
      r2k.position.set(0.006, 0, 0.055);
      r2k.userData.subPartId = 'esp32-divider';
      r2k.userData.wireRowId = 'rw-echo';

      divHolder.add(divShrink, r1k, r2k);
      divHolder.position.copy(divCarPos);
      root.add(divHolder);

      const echoBucket = ensureBucket('rw-echo', 'esp32-divider');
      echoBucket.groups.push(divHolder);

      const pEchoSon = sonarPinAtYaw(1, 0);
      const pEchoS = ctrlPin('35', 'S');
      const pEchoG = ctrlPin('35', 'G');

      // 分支 1：HC-SR04 Echo (idx=1) -> 分压热缩管前端
      const echoInLead = buildMorphablePinLead({
        stages: [
          {
            startPos: new THREE.Vector3(1.06, 0.024, -0.92),
            startAxis: FWD_Z_AXIS,
            endPos: divBenchPos.clone().add(new THREE.Vector3(0, 0, -0.095)),
            endAxis: new THREE.Vector3(0, 0, -1),
            midPoints: [new THREE.Vector3(1.06, 0.028, -0.74)],
          },
          {
            startPos: pEchoSon.clone().add(new THREE.Vector3(0, 0.095, 0)),
            startAxis: UP_AXIS,
            endPos: divCarPos.clone().add(new THREE.Vector3(0, 0, -0.095)),
            endAxis: new THREE.Vector3(0, 0, -1),
            midPoints: [new THREE.Vector3(0.21, 1.05, -0.72)],
          },
          {
            startPos: pEchoSon,
            startAxis: UP_AXIS,
            endPos: divCarPos.clone().add(new THREE.Vector3(0, 0, -0.095)),
            endAxis: new THREE.Vector3(0, 0, -1),
            midPoints: [new THREE.Vector3(0.21, 1.0, -0.72)],
          },
        ],
        hexColor: '#F27D16',
        startSocketPoles: 1,
        endSocketPoles: 0,
      });

      sonarDynamicLeads.push({
        lead: echoInLead,
        pinIdx: 1,
        mids: (sp) => [new THREE.Vector3((sp.x + divCarPos.x) * 0.52, 1.0, -0.72)],
      });

      // 分支 2：分压热缩管后端 -> GPIO 35 · S (3.33V 信号)
      const echoToSLead = buildMorphablePinLead({
        stages: [
          {
            startPos: divBenchPos.clone().add(new THREE.Vector3(-0.007, 0, 0.095)),
            startAxis: FWD_Z_AXIS,
            endPos: new THREE.Vector3(1.04, 0.024, -0.04),
            endAxis: new THREE.Vector3(0, 0, -1),
            midPoints: [new THREE.Vector3(1.04, 0.028, -0.22)],
          },
          {
            startPos: divCarPos.clone().add(new THREE.Vector3(-0.007, 0, 0.095)),
            startAxis: FWD_Z_AXIS,
            endPos: pEchoS.clone().add(new THREE.Vector3(0, 0.095, 0)),
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(0.28, 0.9, -0.41)],
          },
          {
            startPos: divCarPos.clone().add(new THREE.Vector3(-0.007, 0, 0.095)),
            startAxis: FWD_Z_AXIS,
            endPos: pEchoS,
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(0.28, 0.84, -0.41)],
          },
        ],
        hexColor: '#F27D16',
        startSocketPoles: 0,
        endSocketPoles: 1,
      });

      // 分支 3：分压热缩管后端 (2kΩ 下拉) -> GPIO 35 · G
      const echoToGLead = buildMorphablePinLead({
        stages: [
          {
            startPos: divBenchPos.clone().add(new THREE.Vector3(0.007, 0, 0.095)),
            startAxis: FWD_Z_AXIS,
            endPos: new THREE.Vector3(1.08, 0.024, -0.04),
            endAxis: new THREE.Vector3(0, 0, -1),
            midPoints: [new THREE.Vector3(1.08, 0.028, -0.22)],
          },
          {
            startPos: divCarPos.clone().add(new THREE.Vector3(0.007, 0, 0.095)),
            startAxis: FWD_Z_AXIS,
            endPos: pEchoG.clone().add(new THREE.Vector3(0, 0.095, 0)),
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(0.31, 0.88, -0.36)],
          },
          {
            startPos: divCarPos.clone().add(new THREE.Vector3(0.007, 0, 0.095)),
            startAxis: FWD_Z_AXIS,
            endPos: pEchoG,
            endAxis: UP_AXIS,
            midPoints: [new THREE.Vector3(0.31, 0.82, -0.36)],
          },
        ],
        hexColor: '#1A1E26',
        startSocketPoles: 0,
        endSocketPoles: 1,
      });

      registerLead('rw-echo', 'wire-sonar', echoInLead, [pEchoSon]);
      registerLead('rw-echo', 'wire-sonar', echoToSLead, [pEchoS]);
      registerLead('rw-echo', 'wire-sonar', echoToGLead, [pEchoG]);

      echoBucket.animate = (wp) => {
        // 0.00..0.28: 右侧台面热缩管收缩 (1.9x -> 1.0x)；0.28..0.66: 飞入车右侧；0.66..1.00: 三端母头依次垂直推入排针！
        const shrinkT = easeOutCubic(wp / 0.28);
        const radialScale = 1 + 0.9 * (1 - shrinkT);
        divShrink.scale.set(radialScale, 1, radialScale);

        const flyT = easeOutCubic((wp - 0.26) / 0.4);
        const arcY = Math.sin(flyT * Math.PI) * 0.35;
        divHolder.position.lerpVectors(divBenchPos, divCarPos, flyT);
        divHolder.position.y += arcY;

        echoInLead.setStage(wp < 0.66 ? flyT : 1 + easeOutCubic((wp - 0.66) / 0.18));
        echoToSLead.setStage(wp < 0.66 ? flyT : 1 + easeOutCubic((wp - 0.76) / 0.16));
        echoToGLead.setStage(wp < 0.66 ? flyT : 1 + easeOutCubic((wp - 0.84) / 0.16));
      };
    }

    return { root, byRowId, sonarDynamicLeads, sonarPinAtYaw };
  }

  /** 第 10 步（及云台偏转时）让顶部 4 根超声波杜邦跳线随云台角度实时弯曲跟随，绝不脱针！ */
  _updateSonarWiresForServoDeg(deg) {
    if (Math.abs(deg - this.lastWiredServoDeg) < 0.2) return;
    this.lastWiredServoDeg = deg;
    const yawRad = THREE.MathUtils.degToRad(deg - 90);
    for (const bKey of ['esp32', 'uno']) {
      const ws = this.wiringSets[bKey];
      if (!ws) continue;
      for (const item of ws.sonarDynamicLeads) {
        const sp = ws.sonarPinAtYaw(item.pinIdx, yawRad);
        item.lead.updateFinalStart(sp, item.mids(sp));
      }
    }
  }

  getVisibleActionsForStep(stepNum = this.step) {
    const lesson = ROVER_LESSONS[stepNum - 1];
    if (!lesson?.actions?.length) return [];
    return lesson.actions.filter((a) => !a.boardOnly || a.boardOnly === this.board);
  }

  _getNumActsForStep(stepNum = this.step) {
    if (stepNum === 8) return ROVER_WIRING.length;
    return Math.max(1, this.getVisibleActionsForStep(stepNum).length);
  }

  _hasIntroPhase(stepNum = this.step) {
    return stepNum >= 2 && stepNum <= 7;
  }

  _getTotalStepDuration(stepNum = this.step) {
    if (stepNum < 2 || stepNum > 8) return 0;
    const introT = this._hasIntroPhase(stepNum) ? this.introDuration : 0;
    return introT + this._getNumActsForStep(stepNum) * this.actDuration;
  }

  _notifyTimelineIfNeeded() {
    const totalT = this._getTotalStepDuration(this.step);
    const isDone = this.step < 2 || this.step > 8 || this.timelineElapsed >= totalT - 1e-4;
    const sig = `${this.step}|${this.timelinePhase}|${this.activeActIndex}|${isDone ? 1 : 0}|${
      this.animPlaying ? 1 : 0
    }`;
    if (sig !== this.lastNotifiedSig) {
      this.lastNotifiedSig = sig;
      this.onTimelineChange({
        step: this.step,
        phase: this.timelinePhase,
        actIndex: this.activeActIndex,
        isDone,
        animPlaying: this.animPlaying,
      });
    }
  }

  toggleOrReplayAnim() {
    if (this.step < 2 || this.step > 8) return;
    const totalT = this._getTotalStepDuration(this.step);
    if (this.timelineElapsed >= totalT - 1e-3) {
      this.singleActTarget = null;
      this.timelineElapsed = 0;
      this.animPlaying = true;
      this._prepareIntroMatForStep(this.step);
      this._moveCameraForPhase(this._hasIntroPhase(this.step) ? 'intro' : 'build');
    } else {
      this.animPlaying = !this.animPlaying;
    }
    this._notifyTimelineIfNeeded();
  }

  playAct(actIdx) {
    if (this.step < 2 || this.step > 8) return;
    const numActs = this._getNumActsForStep(this.step);
    const clamped = Math.max(0, Math.min(numActs - 1, actIdx));
    const introT = this._hasIntroPhase(this.step) ? this.introDuration : 0;
    const totalT = this._getTotalStepDuration(this.step);
    const wasIntro = this.timelinePhase === 'intro';
    this.restoreAllAfterSingleAct =
      this.timelineElapsed >= totalT - 1e-3 || Boolean(this.restoreAllAfterSingleAct);
    this.timelineElapsed = introT + clamped * this.actDuration + 0.001;
    this.singleActTarget = clamped;
    this.animPlaying = true;
    this.timelinePhase = 'build';
    this.activeActIndex = clamped;
    if (wasIntro) {
      this._moveCameraForPhase('build');
    }
    this._notifyTimelineIfNeeded();
  }

  replayIntro() {
    if (!this._hasIntroPhase(this.step)) return;
    this.singleActTarget = null;
    this.timelineElapsed = 0;
    this.animPlaying = true;
    this._prepareIntroMatForStep(this.step);
    this._moveCameraForPhase('intro');
    this._notifyTimelineIfNeeded();
  }

  _moveCameraForPhase(phase) {
    if (this.step === 1) {
      // 原版 kit: el = 58° 正面对称俯视，完整框入整个大切割垫四边留白（1:1 对齐图 5！）
      this.targetLookAt.set(0.0, 0.02, -0.02);
      this.targetCamPos.set(0.0, 16.4, 10.3);
    } else if (phase === 'intro') {
      // 原版 kitTop: 高角度俯视整个大切割垫余料与手绘黄圈
      this.targetLookAt.set(0.0, 0.02, -0.04);
      this.targetCamPos.set(0.0, 18.8, 2.5);
    } else if (this.step >= 2 && this.step <= 9) {
      const preset = WORKBENCH_CAM_PRESETS[this.step] || WORKBENCH_CAM_PRESETS[6];
      this.targetLookAt.set(...preset.tgt);
      this.targetCamPos.set(...preset.pos);
    } else {
      this.targetLookAt.set(this.roverPose.x - 0.35, 0.55, this.roverPose.z - 0.35);
      this.targetCamPos.set(this.roverPose.x + 5.8, 5.4, this.roverPose.z + 6.6);
    }
    this.camAnimating = true;
  }

  computeUltrasonicDistanceCm() {
    const sinY = Math.sin(this.roverPose.yaw);
    const cosY = Math.cos(this.roverPose.yaw);
    const sensorX = this.roverPose.x - sinY * 1.06;
    const sensorZ = this.roverPose.z - cosY * 1.06;

    const beamOffsetRad = THREE.MathUtils.degToRad(this.roverPose.servoDeg - 90);
    const centerRayYaw = this.roverPose.yaw + beamOffsetRad;

    let minT = 40.0;

    for (const degOff of [-6, -3, 0, 3, 6]) {
      const a = centerRayYaw + THREE.MathUtils.degToRad(degOff);
      const dx = -Math.sin(a);
      const dz = -Math.cos(a);

      for (const wallX of [-15, 15]) {
        if (Math.abs(dx) > 1e-5) {
          const t = (wallX - sensorX) / dx;
          if (t > 0.1 && t < minT) {
            const hz = sensorZ + dz * t;
            if (hz >= -15 && hz <= 15) minT = t;
          }
        }
      }
      for (const wallZ of [-15, 15]) {
        if (Math.abs(dz) > 1e-5) {
          const t = (wallZ - sensorZ) / dz;
          if (t > 0.1 && t < minT) {
            const hx = sensorX + dx * t;
            if (hx >= -15 && hx <= 15) minT = t;
          }
        }
      }

      for (const ob of this.obstacles) {
        const ox = ob.x * 10;
        const oz = ob.z * 10;
        if (ob.kind === 'can' || ob.kind === 'pot') {
          const r = (ob.r || 0.14) * 10;
          const fx = sensorX - ox;
          const fz = sensorZ - oz;
          const b = 2 * (fx * dx + fz * dz);
          const c = fx * fx + fz * fz - r * r;
          const disc = b * b - 4 * c;
          if (disc >= 0) {
            const t = (-b - Math.sqrt(disc)) / 2;
            if (t > 0.08 && t < minT) minT = t;
          }
        } else {
          const hw = ((ob.w || 0.5) * 10) / 2;
          const hd = ((ob.d || 0.4) * 10) / 2;
          const ang = -THREE.MathUtils.degToRad(ob.rotDeg || 0);
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const lx = (sensorX - ox) * ca - (sensorZ - oz) * sa;
          const lz = (sensorX - ox) * sa + (sensorZ - oz) * ca;
          const ldx = dx * ca - dz * sa;
          const ldz = dx * sa + dz * ca;

          let tmin = -Infinity;
          let tmax = Infinity;
          if (Math.abs(ldx) > 1e-6) {
            const t1 = (-hw - lx) / ldx;
            const t2 = (hw - lx) / ldx;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
          } else if (Math.abs(lx) > hw) continue;

          if (Math.abs(ldz) > 1e-6) {
            const t1 = (-hd - lz) / ldz;
            const t2 = (hd - lz) / ldz;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
          } else if (Math.abs(lz) > hd) continue;

          if (tmax >= Math.max(0.08, tmin) && tmin < minT) {
            minT = Math.max(0.08, tmin);
          }
        }
      }
    }

    const distCm = Math.round(minT * 10 * 10) / 10;
    const hitX = sensorX - Math.sin(centerRayYaw) * minT;
    const hitZ = sensorZ - Math.cos(centerRayYaw) * minT;
    this.roverPose.distanceCm = distCm;
    this.roverPose.hitPoint = {
      x: hitX,
      y: 0.76,
      z: hitZ,
      sensorX,
      sensorZ,
      rayYaw: centerRayYaw,
      len: minT,
    };
    return distCm;
  }

  canMoveTo(nx, nz) {
    const carRadius = 1.02;
    if (nx < -14.2 || nx > 14.2 || nz < -14.2 || nz > 14.2) return false;
    for (const ob of this.obstacles) {
      const ox = ob.x * 10;
      const oz = ob.z * 10;
      if (ob.kind === 'can' || ob.kind === 'pot') {
        const r = (ob.r || 0.14) * 10 + carRadius;
        if (Math.hypot(nx - ox, nz - oz) < r) return false;
      } else {
        const hw = ((ob.w || 0.5) * 10) / 2 + carRadius * 0.85;
        const hd = ((ob.d || 0.4) * 10) / 2 + carRadius * 0.85;
        const ang = -THREE.MathUtils.degToRad(ob.rotDeg || 0);
        const lx = (nx - ox) * Math.cos(ang) - (nz - oz) * Math.sin(ang);
        const lz = (nx - ox) * Math.sin(ang) + (nz - oz) * Math.cos(ang);
        if (Math.abs(lx) < hw && Math.abs(lz) < hd) return false;
      }
    }
    return true;
  }

  driveStep(leftVel, rightVel, dt) {
    const maxSpeed = 3.8;
    const vL = leftVel * maxSpeed;
    const vR = rightVel * maxSpeed;
    const linear = (vL + vR) * 0.5;
    const angular = (vR - vL) / 1.26;

    this.roverPose.yaw += angular * dt;
    const nx = this.roverPose.x - Math.sin(this.roverPose.yaw) * linear * dt;
    const nz = this.roverPose.z - Math.cos(this.roverPose.yaw) * linear * dt;

    if (this.canMoveTo(nx, nz)) {
      this.roverPose.x = nx;
      this.roverPose.z = nz;
    }
    this.roverPose.wheelRotL -= (vL * dt) / 0.325;
    this.roverPose.wheelRotR -= (vR * dt) / 0.325;
  }

  resetRoverPose() {
    this.roverPose.x = 0;
    this.roverPose.z = 1.2;
    this.roverPose.yaw = 0.35;
    this.roverPose.servoDeg = 90;
    this.roverPose.ledOn = false;
  }

  generateStepThumbnails() {
    const savedStep = this.step;
    const savedElapsed = this.timelineElapsed;
    const savedPlaying = this.animPlaying;
    const savedCamAnim = this.camAnimating;
    const savedPos = this.camera.position.clone();
    const savedTgt = this.controls.target.clone();
    const thumbs = {};

    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = 160;
    cropCanvas.height = 160;
    const cctx = cropCanvas.getContext('2d');
    const srcCanvas = this.renderer.domElement;
    const side = Math.min(srcCanvas.width, srcCanvas.height);
    const sx = (srcCanvas.width - side) / 2;
    const sy = (srcCanvas.height - side) / 2;

    this.camAnimating = false;
    this.animPlaying = false;

    for (let s = 1; s <= 10; s++) {
      this.step = s;
      this.timelineElapsed = 999;
      if (s === 1) {
        this._prepareIntroMatForStep(1);
        this.camera.position.set(0.0, 15.6, 9.6);
        this.controls.target.set(0, 0.02, -0.02);
      } else if (s === 10) {
        this.camera.position.set(this.roverPose.x - 4.4, 4.1, this.roverPose.z + 4.4);
        this.controls.target.set(this.roverPose.x, 0.45, this.roverPose.z);
      } else {
        const preset = WORKBENCH_CAM_PRESETS[s] || WORKBENCH_CAM_PRESETS[6];
        this.camera.position.set(preset.pos[0] * 0.8, preset.pos[1] * 0.8, preset.pos[2] * 0.8);
        this.controls.target.set(...preset.tgt);
      }
      this.controls.update();
      this._updateTransforms(0.016, true);
      this.renderer.render(this.scene, this.camera);
      cctx.clearRect(0, 0, 160, 160);
      cctx.drawImage(srcCanvas, sx, sy, side, side, 0, 0, 160, 160);
      thumbs[s] = cropCanvas.toDataURL('image/webp', 0.88);
    }

    this.step = savedStep;
    this.timelineElapsed = savedElapsed;
    this.animPlaying = savedPlaying;
    this.camAnimating = savedCamAnim;
    this._prepareIntroMatForStep(this.step);
    this.camera.position.copy(savedPos);
    this.controls.target.copy(savedTgt);
    this.controls.update();
    this._updateTransforms(0.016, true);
    this.renderer.render(this.scene, this.camera);
    return thumbs;
  }

  setState(patch = {}) {
    let resetAnim = false;
    let moveCamera = false;
    if (patch.step !== undefined && patch.step !== this.step) {
      this.step = patch.step;
      resetAnim = true;
      moveCamera = true;
    }
    if (patch.board !== undefined && patch.board !== this.board) {
      this.board = patch.board;
      resetAnim = this.step >= 2 && this.step <= 8;
      if (this.step === 1) this._prepareIntroMatForStep(1);
    }
    if (patch.exploded !== undefined) this.exploded = patch.exploded;
    if (patch.cameraFollow !== undefined) this.cameraFollow = patch.cameraFollow;
    if (patch.chaseCam !== undefined) this.chaseCam = patch.chaseCam;
    if (patch.showBeam !== undefined) this.showBeam = patch.showBeam;
    if (patch.animPlaying !== undefined) this.animPlaying = patch.animPlaying;
    if (patch.animSpeed !== undefined) this.animSpeed = patch.animSpeed;
    if (patch.highlightedPartIds !== undefined) {
      this.highlightedPartIds = new Set(patch.highlightedPartIds);
    }
    if (patch.panelFocusPartIds !== undefined) {
      this.panelFocusPartIds = new Set(patch.panelFocusPartIds);
    }
    if (patch.highlightedWireId !== undefined) {
      this.highlightedWireId = patch.highlightedWireId;
    }
    if (resetAnim || moveCamera) {
      this.applySceneState({ resetAnim, moveCamera });
    }
  }

  zoom(delta) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.setLength(
      THREE.MathUtils.clamp(offset.length() * (delta > 0 ? 0.82 : 1.2), 1.35, 34)
    );
    this.camera.position.copy(this.controls.target).add(offset);
    this.camAnimating = false;
  }

  focusOnParts(partIds = []) {
    if (!partIds.length) return;
    const onLargeMat = this.step === 1 || this.timelinePhase === 'intro';
    const acc = new THREE.Vector3();
    let n = 0;

    for (const pid of partIds) {
      if (onLargeMat) {
        const grp = this.knollingGroups.get(pid);
        if (grp && grp.visible) {
          const wp = new THREE.Vector3();
          grp.getWorldPosition(wp);
          acc.add(wp);
          n++;
        }
      } else {
        const list = this.partGroups.get(pid) || [];
        for (const obj of list) {
          if (obj.visible) {
            const wp = new THREE.Vector3();
            obj.getWorldPosition(wp);
            acc.add(wp);
            n++;
            break;
          }
        }
      }
    }
    if (!n) return;
    acc.divideScalar(n);
    this.targetLookAt.copy(acc);
    if (onLargeMat) {
      this.targetCamPos.set(acc.x, Math.max(4.8, acc.y + 5.6), acc.z + 4.0);
    } else {
      this.targetCamPos.set(acc.x - 4.4, Math.max(3.2, acc.y + 2.8), acc.z + 1.4);
    }
    this.camAnimating = true;
  }

  applySceneState({ resetAnim = false, moveCamera = false } = {}) {
    if (resetAnim) {
      this.singleActTarget = null;
      if (this.step >= 2 && this.step <= 8) {
        this.timelineElapsed = 0;
        this.animPlaying = true;
        this._prepareIntroMatForStep(this.step);
      } else {
        this.timelineElapsed = 999;
        if (this.step === 1) this._prepareIntroMatForStep(1);
      }
    }
    if (moveCamera) {
      if (this.step === 1) {
        this._moveCameraForPhase('kit');
      } else if (this.step >= 2 && this.step <= 8) {
        this._moveCameraForPhase(this._hasIntroPhase(this.step) ? 'intro' : 'build');
      } else {
        this._moveCameraForPhase('done');
      }
    }
    this._notifyTimelineIfNeeded();
  }

  _updateTransforms(dt, suppressNotify = false) {
    const C = CHASSIS_COORDS;
    const targetExp = this.exploded && this.step >= 2 && this.step <= 9 ? 1 : 0;
    this.explodeFactor = THREE.MathUtils.lerp(this.explodeFactor, targetExp, Math.min(1, dt * 8));

    if (this.paperGridUniforms) {
      this.paperGridUniforms.uCenter.value.copy(this.controls.target);
      this.paperGridUniforms.uRadius.value = this.step === 10 ? 28.0 : 13.0;
    }

    const totalT = this._getTotalStepDuration(this.step);
    const introT = this._hasIntroPhase(this.step) ? this.introDuration : 0;
    const prevPhase = this.timelinePhase;

    if (this.step >= 2 && this.step <= 8) {
      if (this.animPlaying && this.timelineElapsed < totalT) {
        const nextT = this.timelineElapsed + dt * this.animSpeed;
        if (this.singleActTarget !== null) {
          const capT = introT + (this.singleActTarget + 1) * this.actDuration;
          if (nextT >= capT) {
            this.timelineElapsed = this.restoreAllAfterSingleAct ? totalT : capT - 0.0005;
            this.restoreAllAfterSingleAct = false;
            this.animPlaying = false;
            this.singleActTarget = null;
          } else {
            this.timelineElapsed = nextT;
          }
        } else {
          this.timelineElapsed = Math.min(totalT, nextT);
        }
      }

      if (this._hasIntroPhase(this.step) && this.timelineElapsed < introT) {
        this.timelinePhase = 'intro';
        this.activeActIndex = -1;
      } else if (this.timelineElapsed < totalT - 1e-3) {
        this.timelinePhase = 'build';
        const buildElapsed = Math.max(0, this.timelineElapsed - introT);
        this.activeActIndex = Math.min(
          this._getNumActsForStep(this.step) - 1,
          Math.floor(buildElapsed / this.actDuration)
        );
      } else {
        this.timelinePhase = 'done';
        this.activeActIndex = -1;
      }

      if (prevPhase === 'intro' && this.timelinePhase !== 'intro' && !suppressNotify) {
        this._moveCameraForPhase('build');
      }
    } else {
      this.timelinePhase = 'done';
      this.activeActIndex = -1;
    }

    if (!suppressNotify) {
      this._notifyTimelineIfNeeded();
    }

    const showIntroMat =
      this.step === 1 || (this.step >= 2 && this.step <= 7 && this.timelinePhase === 'intro');

    this.knollingRoot.visible = showIntroMat;
    this.matLarge.visible = showIntroMat;
    this.introCirclesGroup.visible =
      this.step >= 2 && this.step <= 7 && this.timelinePhase === 'intro';

    this.roverRoot.visible = !showIntroMat && this.step >= 2;
    this.matSmall.visible = !showIntroMat && this.step >= 2 && this.step <= 9;
    this.arenaGroup.visible = this.step === 10;

    // 动态调整阴影相机视锥：工作台小视锥提供极高清晰度柔影！
    const wantShadowD = showIntroMat ? 6.5 : this.step === 10 ? 15.0 : 3.6;
    if (this.keyLight && Math.abs(this.keyLight.shadow.camera.right - wantShadowD) > 0.05) {
      this.keyLight.shadow.camera.left = -wantShadowD;
      this.keyLight.shadow.camera.right = wantShadowD;
      this.keyLight.shadow.camera.top = wantShadowD;
      this.keyLight.shadow.camera.bottom = -wantShadowD;
      this.keyLight.shadow.camera.updateProjectionMatrix();
    }

    // ==================== 1. 大切割垫视图 ====================
    if (showIntroMat) {
      if (this.introCirclesGroup.visible) {
        const drawProg = THREE.MathUtils.clamp(this.timelineElapsed / 1.18, 0, 1);
        const segs = Math.floor(easeOutCubic(drawProg) * 140);
        for (const tube of this.introCircleTubes) {
          const maxIdx = tube.geometry.index ? tube.geometry.index.count : 5040;
          tube.geometry.setDrawRange(0, Math.min(maxIdx, segs * 36));
        }
      }

      for (const spec of ROVER_PARTS) {
        const kg = this.knollingGroups.get(spec.id);
        if (!kg || !kg.visible) continue;
        this._applyHighlightToNode(kg);
      }

      if (this.camAnimating) {
        this.camera.position.lerp(this.targetCamPos, Math.min(1, dt * 5));
        this.controls.target.lerp(this.targetLookAt, Math.min(1, dt * 6));
        if (this.camera.position.distanceTo(this.targetCamPos) < 0.04) {
          this.camAnimating = false;
        }
      }
      return;
    }

    // ==================== 2. 工作台 100% 实体高清分步装配（零白雾幽灵化！） ====================
    if (this.step < 10) {
      this.roverRoot.position.set(0, 0, 0);
      this.roverRoot.rotation.y = 0;
    } else {
      this.roverRoot.position.set(this.roverPose.x, 0, this.roverPose.z);
      this.roverRoot.rotation.y = this.roverPose.yaw;
    }
    this.contactShadowGroup.visible = !this.exploded;

    const e = this.explodeFactor;
    const buildElapsed = Math.max(0, this.timelineElapsed - introT);
    const actProg = (stepNum, actIdx) => {
      if (this.step > stepNum || this.step >= 9) return 1;
      if (this.step < stepNum) return 0;
      if (this.timelinePhase === 'done') return 1;
      if (
        this.singleActTarget !== null &&
        this.restoreAllAfterSingleAct &&
        actIdx !== this.singleActTarget
      ) {
        return 1;
      }
      return easeOutCubic((buildElapsed - actIdx * this.actDuration) / this.actDuration);
    };

    // --- Step 02 ---
    const p2_0 = actProg(2, 0);
    const p2_1 = actProg(2, 1);
    const p2_2 = actProg(2, 2);

    this.aBottomDeck.visible = this.step >= 2;
    this.aBottomDeck.position.set(0, C.bottomDeckY - e * 0.16, 0);

    this.aMotorsGroup.visible = this.step >= 2 && p2_0 > 0.01;
    this.aMotorsGroup.position.set(0, -e * 0.24 + (1 - p2_0) * 0.35, 0);
    for (const mu of this.motorUnits) {
      for (const ch of mu.children) {
        if (
          ch.userData?.subPartId === 'motor-brackets' ||
          ch.userData?.subPartId === 'm3-fasteners'
        ) {
          ch.visible = p2_1 > 0.02;
        }
      }
    }

    // 8 根电机并联引线：第 2–3 步垂直穿出中央椭圆槽 (stage=0)，第 4 步 Act 1 逐根折弯插入 L9110S 蓝螺丝端子 (stage 0->1)！
    const p4_1 = actProg(4, 1);
    this.motorLeadsGroup.visible = this.step >= 2 && p2_0 > 0.16 && !this.exploded;
    this.motorLeadsGroup.position.set(0, (1 - p2_0) * 0.35, 0);
    for (let i = 0; i < this.motorLeadMorphs.length; i++) {
      const bendT =
        this.step < 4
          ? 0
          : easeOutCubic(THREE.MathUtils.clamp((p4_1 - i * 0.065) / 0.54, 0, 1));
      this.motorLeadMorphs[i].setStage(bendT);
    }

    this.aWheelsGroup.visible = this.step >= 2 && p2_2 > 0.01;
    for (const wObj of this.assembledWheels) {
      const outX = wObj.side * (C.wheelX + e * 0.38 + (1 - p2_2) * 0.42);
      wObj.pivot.position.x = outX;
      wObj.pivot.rotation.x =
        this.step === 10
          ? wObj.side === -1
            ? this.roverPose.wheelRotL
            : this.roverPose.wheelRotR
          : 0;
    }

    // --- Step 03 ---
    const p3_0 = actProg(3, 0);
    const p3_1 = actProg(3, 1);
    const p3_2 = actProg(3, 2);

    this.aStandoffsGroup.visible = this.step >= 3;
    this.standoffs25Grp.visible = p3_0 > 0.01;
    this.standoffs25Grp.position.y = e * 0.12 + (1 - p3_0) * 0.32;

    this.standoffsUpperGrp.visible = p3_1 > 0.01;
    this.standoffsUpperGrp.position.y = e * 0.36 + (1 - p3_1) * 0.45 + (1 - p3_2) * 0.25;

    this.aMiddleDeck.visible = this.step >= 3 && (p3_1 > 0.05 || p3_2 > 0.01);
    this.aMiddleDeck.position.set(
      0,
      C.midDeckY + e * 0.36 + (1 - p3_2) * 0.25 + (1 - p3_1) * 0.2,
      0
    );

    this.midTopScrewsGrp.visible = p3_2 > 0.15;
    this.midTopScrewsGrp.position.y = e * 0.42 + (1 - p3_2) * 0.35;

    // --- Step 04 ---
    const p4_0 = actProg(4, 0);
    this.aDriver.visible = this.step >= 4 && p4_0 > 0.01;
    this.aDriver.position.set(
      C.driverPos.x,
      C.midTopY + e * 0.56 + (1 - p4_0) * 0.42,
      C.driverPos.z
    );

    // --- Step 05 ---
    const p5_0 = actProg(5, 0);
    const p5_1 = actProg(5, 1);
    const p5_2 = actProg(5, 2);

    this.aUno.visible = this.step >= 5 && this.board === 'uno' && p5_0 > 0.01;
    this.aUno.position.set(
      C.ctrlCenter.x,
      C.ctrlPcbY + e * 0.68 + (1 - p5_0) * 0.42,
      C.ctrlCenter.z
    );
    if (this.aUno.userData.unoParts) {
      const { shield } = this.aUno.userData.unoParts;
      shield.visible = p5_1 > 0.02;
      shield.position.y = 0.101 + e * 0.18 + (1 - p5_1) * 0.36;
    }

    this.aEsp32.visible = this.step >= 5 && this.board === 'esp32' && p5_0 > 0.01;
    this.aEsp32.position.set(
      C.ctrlCenter.x,
      C.ctrlPcbY + e * 0.68 + (1 - p5_0) * 0.42,
      C.ctrlCenter.z
    );
    if (this.aEsp32.userData.espParts) {
      const { shield, devkit } = this.aEsp32.userData.espParts;
      devkit.visible = p5_1 > 0.02;
      devkit.position.y = 0.126 + e * 0.18 + (1 - p5_1) * 0.36;
      const jmp = shield.getObjectByName('v5-jumper');
      if (jmp) {
        jmp.visible = p5_2 > 0.02;
        jmp.position.y = 0.052 + (1 - p5_2) * 0.18;
      }
    }

    // --- Step 06 (1:1 复刻原版高空悬停 -> 先把 3P 排线穿入前槽并从右回线槽穿出 -> 舵机落位并在车底折叠余线环！) ---
    const p6_0 = actProg(6, 0);
    const p6_1 = actProg(6, 1);
    const p6_2 = actProg(6, 2);
    const p6_3 = actProg(6, 3);

    // 0.00..0.68 期间 SG90 悬停在开槽上方 +0.58 以便排线先穿孔；0.68..1.00 期间垂直沉入开槽落座！
    const servoSeatT =
      this.step > 6 ? 1 : p6_0 < 0.68 ? 0 : easeOutCubic((p6_0 - 0.68) / 0.32);
    this.aSensorHead.visible = this.step >= 6 && p6_0 > 0.01;
    this.aSensorHead.position.set(
      C.servoPos.x,
      C.midTopY + e * 0.58 + (1 - servoSeatT) * 0.58,
      C.servoPos.z
    );

    // 全程单根连续不截断 SG90 三色排线 (Stage 0 -> 1 -> 2 -> 3 -> 4)：彻底消灭透明亚克力回线孔下方的“断头线”！
    this.servoRibbonWrap.visible = this.step >= 6 && p6_0 > 0.02 && !this.exploded;
    this.servoRibbonSets.esp32.group.visible = this.board === 'esp32';
    this.servoRibbonSets.uno.group.visible = this.board === 'uno';
    const activeServoRibbon = this.servoRibbonSets[this.board];
    if (activeServoRibbon && this.servoRibbonWrap.visible) {
      let srvStage = 4;
      if (this.step === 6) {
        if (p6_0 < 0.2) {
          srvStage = 0;
        } else if (p6_0 < 0.68) {
          srvStage = easeOutCubic((p6_0 - 0.2) / 0.48); // Stage 0 -> 1 (穿入前槽 -> 从右侧回线槽穿出)
        } else {
          srvStage = 1 + servoSeatT; // Stage 1 -> 2 (舵机落座，车底形成原版图 6 同款折叠余线回环！)
        }
      } else if (this.step === 7) {
        srvStage = 2; // 静置平躺在控制板右侧中层板上待接
      } else if (this.step === 8) {
        const p8_3 = actProg(8, 3);
        if (p8_3 <= 0.001) {
          srvStage = 2;
        } else if (p8_3 < 0.68) {
          srvStage = 2 + easeOutCubic(p8_3 / 0.68); // Stage 2 -> 3 (提起 3P 插头悬停在 GPIO23/A5 正上方 9mm)
        } else {
          srvStage = 3 + easeOutCubic((p8_3 - 0.68) / 0.32); // Stage 3 -> 4 (垂直向下推入 G·V·S 排针！)
        }
      } else {
        srvStage = 4;
      }
      activeServoRibbon.setStage(srvStage);
    }

    this.sensorSubParts.horn.visible = p6_1 > 0.02;
    this.sensorSubParts.horn.position.y = (1 - p6_1) * 0.24;
    this.sensorSubParts.bracket.visible = p6_2 > 0.02;
    this.sensorSubParts.bracket.position.y = 0.024 + (1 - p6_2) * 0.28;
    this.sensorSubParts.hcsr.visible = p6_3 > 0.02;
    this.sensorSubParts.hcsr.position.z = -0.095 - (1 - p6_3) * 0.28;

    const curServoDeg = this.step === 10 ? this.roverPose.servoDeg : 90;
    if (this.panHeadPivot) {
      this.panHeadPivot.rotation.y = THREE.MathUtils.degToRad(curServoDeg - 90);
    }
    this._updateSonarWiresForServoDeg(curServoDeg);

    // --- Step 07 (含开关热缩管收缩、L9110S 电源母头水平推入、及 DC 圆头携 4 线同步水平推进 DC 座！) ---
    const p7_0 = actProg(7, 0);
    const p7_1 = actProg(7, 1);
    const p7_2 = actProg(7, 2);
    const p7_3 = actProg(7, 3);
    const p7_4 = actProg(7, 4);
    const p7_5 = actProg(7, 5);
    const p7_6 = actProg(7, 6);
    const p7_7 = actProg(7, 7);

    this.aTopDeck.visible = this.step >= 7 && p7_0 > 0.01;
    this.aTopDeck.position.set(0, C.topDeckY + e * 0.88 + (1 - p7_0) * 0.44, C.topCenterZ);

    this.aBatteryGroup.visible = this.step >= 7;
    this.aBatteryGroup.position.set(0, e * 1.02, 0);

    const pwrParts = this.powerPack.userData.powerParts;
    const holderShow = Math.max(p7_1, p7_2);
    this.powerPack.visible = holderShow > 0.01;
    this.powerPack.position.y = C.topTopY + (1 - p7_2) * 0.32;
    this.powerSwitchMesh.visible = holderShow > 0.01;
    this.powerSwitchMesh.position.y = C.topTopY - 0.03 + (1 - p7_2) * 0.24;

    if (pwrParts) {
      for (const cell of pwrParts.cells) {
        cell.visible = p7_7 > 0.02;
        cell.position.y = 0.108 + (1 - p7_7) * 0.38;
      }
    }

    const activePwrWires = this.board === 'esp32' ? this.powerWiresEsp : this.powerWiresUno;
    this.powerWiresEsp.group.visible = this.board === 'esp32' && !this.exploded;
    this.powerWiresUno.group.visible = this.board === 'uno' && !this.exploded;
    activePwrWires.batSwWires.visible = p7_2 > 0.12;
    activePwrWires.drvDcWires.visible = p7_3 > 0.05;

    // 开关焊脚热缩套管收缩 (1.85x -> 1.0x)
    const swShrinkScale = 1 + 0.85 * (1 - easeOutCubic(p7_2));
    activePwrWires.swShrink.scale.set(swShrinkScale, 1, swShrinkScale);

    // DC 圆头先悬停在拔出 18mm 处接纳 4 线，随后携 4 线水平推入主控 DC 座！
    const dcPushT = this.step > 7 ? 1 : easeOutCubic(THREE.MathUtils.clamp((p7_4 - 0.25) / 0.75, 0, 1));
    this.dcPlugMesh.visible = p7_4 > 0.02;
    const dcZ = this.board === 'esp32' ? -0.145 : 0.01;
    const dcBaseX = this.board === 'esp32' ? -0.405 : -0.418;
    this.dcPlugMesh.position.set(dcBaseX - (1 - dcPushT) * 0.18, 0.609, dcZ);

    activePwrWires.redSwToDc.setStage(dcPushT);
    activePwrWires.blkBatToDc.setStage(dcPushT);
    const drvStage = this.step > 7 ? 2 : p7_4 > 0.25 ? 1 + dcPushT : easeOutCubic(p7_3);
    activePwrWires.drvGnd.setStage(drvStage);
    activePwrWires.drvVcc.setStage(drvStage);

    // 车旁切割垫预焊线束：第 7 步完成焊接后一直保留在车旁，直到第 8 步 Act 0 (拿走 LED) 和 Act 4 (拿走蜂鸣器) 无缝衔接飞上车！
    const p8_0 = actProg(8, 0);
    const p8_4 = actProg(8, 4);
    const showBenchInStep7 = this.step === 7 && !this.exploded;
    const showBenchBuzWaitingInStep8 = this.step === 8 && !this.exploded && p8_4 <= 0.015;
    this.benchHarnessesGroup.visible = showBenchInStep7 || showBenchBuzWaitingInStep8;
    this.benchLedGrp.visible = showBenchInStep7 && p7_5 > 0.02;
    this.benchLedGrp.position.y = showBenchInStep7 ? (1 - p7_5) * 0.24 : 0;
    this.benchBuzEspGrp.visible =
      this.board === 'esp32' && (showBenchBuzWaitingInStep8 || (showBenchInStep7 && p7_6 > 0.02));
    this.benchBuzEspGrp.position.y = showBenchInStep7 ? (1 - p7_6) * 0.24 : 0;
    this.benchBuzUnoGrp.visible =
      this.board === 'uno' && (showBenchBuzWaitingInStep8 || (showBenchInStep7 && p7_6 > 0.02));
    this.benchBuzUnoGrp.position.y = showBenchInStep7 ? (1 - p7_6) * 0.24 : 0;

    // --- Step 08: 从工作台飞入上车的 LED/蜂鸣器 + 双端按序先后推入的全套形变信号排线 + 3D 发光引脚靶标环 ---
    this.aLedBuzzer.visible = this.step >= 8;
    this.aLedBuzzer.position.set(0, e * 0.95, 0);
    this.carLedFoam.visible = this.step >= 8 && p8_0 > 0.01;
    this.carLedUnit.visible = this.step >= 8 && p8_0 > 0.01;
    this.carBuzUnit.visible = this.step >= 8 && p8_4 > 0.015;

    if (this.roverLedMat) {
      this.roverLedMat.emissiveIntensity =
        this.step === 10 && this.roverPose.ledOn ? 1.8 : 0.22;
    }

    this.wiresGroup.visible = this.step >= 8 && !this.exploded;
    this.wiringSets.esp32.root.visible = this.board === 'esp32';
    this.wiringSets.uno.root.visible = this.board === 'uno';

    const activeWireSet = this.wiringSets[this.board];
    if (activeWireSet) {
      ROVER_WIRING.forEach((row, idx) => {
        const bucket = activeWireSet.byRowId.get(row.id);
        if (!bucket) return;
        const wp = actProg(8, idx);
        const vis = wp > 0.01;
        for (const grp of bucket.groups) {
          grp.visible = vis;
        }
        if (vis && bucket.animate) {
          const animRes = bucket.animate(wp);
          if (row.id === 'rw-led' && animRes) {
            const arcY = Math.sin(animRes.flyT * Math.PI) * 0.36;
            this.carLedUnit.position.lerpVectors(
              animRes.ledBenchOrigin,
              animRes.ledCarOrigin,
              animRes.flyT
            );
            this.carLedUnit.position.y += arcY;
          } else if (row.id === 'rw-buzzer' && animRes) {
            this.carBuzUnit.position.lerpVectors(
              animRes.buzBenchOrigin,
              animRes.buzCarOrigin,
              animRes.flyT
            );
            this.carBuzUnit.position.y += animRes.arcY;
          }
        } else if (row.id === 'rw-led' && this.step >= 9) {
          this.carLedUnit.position.set(-0.37, C.midTopY + 0.012, -0.42);
        } else if (row.id === 'rw-buzzer' && this.step >= 9) {
          this.carBuzUnit.position.set(0.14, C.topTopY, 0.25);
        }

        const isPlayingThisWire =
          this.step === 8 && this.timelinePhase === 'build' && this.activeActIndex === idx;
        const isWireHi =
          this.highlightedWireId === row.id ||
          this.canvasHoveredWireId === row.id ||
          isPlayingThisWire;
        for (const wm of bucket.mats) {
          wm.transparent = false;
          wm.opacity = 1.0;
          wm.emissive.set(isWireHi ? wm.color : '#000000');
          wm.emissiveIntensity = isWireHi ? 0.38 : 0;
        }
      });

      // 更新第 8 步当前正在插接或悬停行对应的 3D 排针发光靶标环！
      const calloutRowId =
        this.step === 8 && !this.exploded
          ? this.highlightedWireId ||
            this.canvasHoveredWireId ||
            (this.timelinePhase === 'build' && this.activeActIndex >= 0
              ? ROVER_WIRING[this.activeActIndex]?.id
              : null)
          : null;
      const targetBucket = calloutRowId ? activeWireSet.byRowId.get(calloutRowId) : null;
      const pulse = 1 + 0.18 * Math.sin(performance.now() * 0.009);
      this.pinCalloutRings.forEach((rm, rIdx) => {
        const pt = targetBucket?.pinTargets?.[rIdx];
        if (pt) {
          rm.visible = true;
          rm.position.set(pt.x, pt.y + 0.015, pt.z);
          rm.scale.setScalar(pulse);
        } else {
          rm.visible = false;
        }
      });
    }

    // 正常状态 100% 实体高清渲染；仅当鼠标主动悬停在右侧面板行时开启原版 14% X-Ray 透视隔离！
    const allowXray = !this.exploded && this.step >= 2 && this.step <= 9;
    for (const rootNode of this.assembledRaycastRoots) {
      if (!rootNode.visible) continue;
      this._applyHighlightToNode(rootNode, allowXray);
    }

    // ==================== 3. 第 10 步超声波锥束与相机追踪 ====================
    if (this.step === 10) {
      this.computeUltrasonicDistanceCm();
      const hp = this.roverPose.hitPoint;
      if (hp && this.showBeam) {
        const isClose = this.roverPose.distanceCm < 35;
        this.beamMesh.material.color.set(isClose ? '#EF4444' : '#10B981');
        this.beamMesh.material.opacity = isClose ? 0.24 : 0.16;
        this.hitDotMesh.material.color.set(isClose ? '#EF4444' : '#10B981');
        this.beamMesh.visible = true;
        this.hitDotMesh.visible = hp.len < 39.5;
        const beamLen = Math.min(hp.len, 9.5);
        this.beamMesh.position.set(hp.sensorX, 0.76, hp.sensorZ);
        this.beamMesh.rotation.set(0, hp.rayYaw, 0);
        this.beamMesh.scale.set((beamLen * 0.25) / 0.45, 0.34, beamLen);
        this.hitDotMesh.position.set(hp.x, 0.76, hp.z);
      } else {
        this.beamMesh.visible = false;
        this.hitDotMesh.visible = false;
      }

      if (this.chaseCam) {
        const backX = this.roverPose.x + Math.sin(this.roverPose.yaw) * 7.4;
        const backZ = this.roverPose.z + Math.cos(this.roverPose.yaw) * 7.4;
        this.camera.position.lerp(new THREE.Vector3(backX, 4.3, backZ), Math.min(1, dt * 6));
        this.controls.target.lerp(
          new THREE.Vector3(this.roverPose.x, 0.62, this.roverPose.z),
          Math.min(1, dt * 8)
        );
      } else if (this.cameraFollow && !this.camAnimating) {
        const desiredTgt = new THREE.Vector3(this.roverPose.x, 0.5, this.roverPose.z);
        const delta = desiredTgt
          .clone()
          .sub(this.controls.target)
          .multiplyScalar(Math.min(1, dt * 7));
        this.controls.target.add(delta);
        this.camera.position.add(delta);
      }
    }

    if (this.camAnimating && !this.chaseCam) {
      this.camera.position.lerp(this.targetCamPos, Math.min(1, dt * 5.2));
      this.controls.target.lerp(this.targetLookAt, Math.min(1, dt * 6.2));
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.04) {
        this.camAnimating = false;
      }
    }
  }

  _projectFloatingLabels() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;

    const labels = [];
    const isIntroPhase = this.step >= 2 && this.step <= 7 && this.timelinePhase === 'intro';
    const onLargeMat = this.step === 1 || isIntroPhase;

    for (const spec of ROVER_PARTS) {
      if (spec.assembledOnly) continue;
      if (spec.boardOnly && spec.boardOnly !== this.board) continue;

      let showLabel = false;
      let isKitNow = false;

      if (this.step === 1) {
        showLabel = true;
      } else if (isIntroPhase) {
        isKitNow = this.introNeededSet.has(spec.id);
        showLabel = isKitNow || this.highlightedPartIds.has(spec.id);
      } else {
        // 工作台阶段仅在用户明确选中检视某个零件时显示单枚标签，杜绝悬停步骤时画面冒出杂乱浮签！
        showLabel = false;
      }

      if (!showLabel) continue;

      const worldPos = new THREE.Vector3();
      if (onLargeMat) {
        const kg = this.knollingGroups.get(spec.id);
        if (!kg || !kg.visible) continue;
        const anchor = this.knollingLabelAnchors.get(spec.id);
        if (anchor) worldPos.copy(anchor);
        else {
          kg.getWorldPosition(worldPos);
          worldPos.y += 0.12;
        }
      } else {
        const list = this.partGroups.get(spec.id) || [];
        const visibleNode = list.find((nd) => nd.visible);
        if (!visibleNode) continue;
        visibleNode.getWorldPosition(worldPos);
        worldPos.y += 0.28;
      }

      worldPos.project(this.camera);
      if (worldPos.z > 1) continue;

      const rx = (worldPos.x * 0.5 + 0.5) * w;
      const ry = (-worldPos.y * 0.5 + 0.5) * h;
      if (rx < -40 || rx > w + 40 || ry < -20 || ry > h + 20) continue;

      labels.push({
        partId: spec.id,
        name: spec.shortTag || spec.name,
        highlighted: this.highlightedPartIds.has(spec.id),
        kitNow: isKitNow,
        x: Math.max(46, Math.min(w - 46, rx)),
        y: Math.max(22, Math.min(h - 10, ry)),
      });
    }
    this.onLabelsUpdate(labels);
  }

  _bindEvents() {
    this._onResize = () => {
      if (!this.container || this.disposed) return;
      const w = this.container.clientWidth || 960;
      const h = this.container.clientHeight || 620;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    let downPos = { x: 0, y: 0 };
    const dom = this.renderer.domElement;

    const isChainVisible = (obj) => {
      let cur = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const pickPartAt = (clientX, clientY) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const onLargeMat =
        this.step === 1 || (this.step >= 2 && this.step <= 7 && this.timelinePhase === 'intro');
      const targets = onLargeMat
        ? [...this.knollingGroups.values()].filter((g) => g.visible)
        : this.assembledRaycastRoots.filter((g) => g.visible);

      const rawHits = this.raycaster.intersectObjects(targets, true);
      const validHits = rawHits.filter(
        (h) =>
          h.object.userData?.partId &&
          !h.object.userData?.noPick &&
          isChainVisible(h.object)
      );

      let chosen = validHits[0];
      if (chosen && !onLargeMat && ACRYLIC_PART_IDS.has(chosen.object.userData.partId)) {
        const inner = validHits.find(
          (h) =>
            !ACRYLIC_PART_IDS.has(h.object.userData.partId) &&
            h.distance - chosen.distance < 0.85
        );
        if (inner) chosen = inner;
      }

      return {
        hitId: chosen ? chosen.object.userData.partId : null,
        hitWireRowId: chosen ? chosen.object.userData.wireRowId || null : null,
        localX: clientX - rect.left,
        localY: clientY - rect.top,
      };
    };

    dom.addEventListener('pointerdown', (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointermove', (e) => {
      if (this.step === 10) {
        dom.style.cursor = 'grab';
        this.canvasHoveredWireId = null;
        this.onPartHover(null, 0, 0, null);
        return;
      }
      const { hitId, hitWireRowId, localX, localY } = pickPartAt(e.clientX, e.clientY);
      this.canvasHoveredWireId = hitWireRowId;
      dom.style.cursor = hitId ? 'pointer' : 'grab';
      this.onPartHover(hitId, localX, localY, hitWireRowId);
    });

    dom.addEventListener('pointerleave', () => {
      this.canvasHoveredWireId = null;
      this.onPartHover(null, 0, 0, null);
    });

    dom.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      if (this.step === 10) return;
      const { hitId } = pickPartAt(e.clientX, e.clientY);
      if (hitId) {
        this.onPartClick(hitId);
      }
    });
  }

  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    this._updateTransforms(dt);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this._projectFloatingLabels();
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
