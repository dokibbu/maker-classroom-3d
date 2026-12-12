import * as THREE from 'three';
import {
  CTRL_MOUNT_HOLES_LOCAL,
  MAT,
  buildAxialResistor,
  buildAxisAlignedDupontSocket,
  buildHeatShrinkTube,
  buildHexStandoff,
  buildLaserAcrylicPlate,
  buildM3Screw,
  buildPinHeaderRow,
  buildScrewTerminal,
  buildSilkscreenPcb,
  buildTo92Transistor,
  circleHole,
  createAcrylicWallMaterial,
  roundedRectShape,
  slotHole,
} from './PartBuilders.js';

/**
 * 第 02 课《桌面智能风力发电机（风车储能测功站）》v5.0 — 1:1 真实毫米级同轴无穿模 CAD 零件库
 * 严格统一物理比例尺：1 Three.js unit = 100 mm (0.1 = 10 mm, 0.01 = 1 mm)
 *
 * 单一真相坐标系 (WINDMILL_COORDS)：
 * - X 轴：-X 左侧高空风车塔架与整流/电容储能区，+X 右侧主控板、OLED、路灯与开关区
 * - Y 轴：防滑橡胶脚垫触地 y = 0.000；机舱高度 141.6 mm；风轮中心高 164 mm（叶尖最低 96 mm，零干涉！）
 * - Z 轴：+Z 正面 (三叶风轮、功率条、OLED 屏、路灯朝向观众)，-Z 背面 (机舱尾舵、整流板、测功板、MOSFET)
 */
export const WINDMILL_COORDS = {
  plateW: 1.76,
  plateD: 1.32,
  plateCornerR: 0.18,
  plateThick: 0.036,

  footHeight: 0.020,
  bottomDeckY: 0.020,
  bottomTopY: 0.056,

  lowerH: 0.260,     // 26 mm 下层理线架空高度
  midDeckY: 0.316,   // 0.056 + 0.260
  midTopY: 0.352,    // 0.316 + 0.036

  ctrlPcbY: 0.452,   // 10 mm 主控防潮铜柱 (0.352 -> 0.452)

  // 高空塔架（4 根 136 mm 同轴六角黄铜塔柱：底板 0.056 -> 机舱平台 1.416）
  towerCenter: { x: -0.54, z: -0.02 },
  towerH: 1.360,
  towerBraceY: 0.880,
  nacelleDeckY: 1.416,
  nacelleTopY: 1.452,
  hubY: 1.640,       // 发电机轴心高度 164 mm
  rotorHubZ: 0.34,   // 三叶风轮毂 Z 位置（距塔前柱 +0.18 保持 16 mm 安全净空！）

  towerColumns: [
    [-0.74, -0.22],
    [-0.34, -0.22],
    [-0.74, 0.18],
    [-0.34, 0.18],
  ],

  // 底座四角 26 mm 铜柱
  cornerStandoffs: [
    [-0.76, -0.54],
    [0.76, -0.54],
    [-0.76, 0.54],
    [0.76, 0.54],
  ],

  rubberFeet: [
    [-0.72, -0.48],
    [0.72, -0.48],
    [-0.72, 0.48],
    [0.72, 0.48],
  ],

  // 主控中心（绕 Y 旋转 180°：DC/USB 朝右外侧 +X，排针全露空无遮挡！）
  ctrlCenter: { x: 0.38, z: -0.02 },
  ctrlStandoffs: CTRL_MOUNT_HOLES_LOCAL.map(([lx, lz]) => [0.38 - lx, -0.02 - lz]),

  // 中甲板全部功能模块精确定位 (经严格外框校验，相邻净空均 ≥ 6 mm)
  rectifierPos: { x: -0.18, z: -0.44 },
  supercapPos: { x: -0.14, z: 0.46 },
  voltagePos: { x: 0.18, z: -0.48 },
  mosfetPos: { x: 0.54, z: -0.47 },
  rgbBarPos: { x: -0.56, z: 0.36 },
  oledPos: { x: 0.24, z: 0.48 },
  buttonPos: { x: 0.50, z: 0.49 },
  lampPos: { x: 0.72, z: 0.42 },
  switchPos: { x: 0.78, z: -0.32 },
  buzzerPos: { x: 0.78, z: 0.24 },

  // 高空机舱霍尔测速传感器位置
  rpmSensorPos: { x: -0.34, y: 1.64, z: 0.22 },
};

let _rubberMatCache = null;
function getMicroGrainRubberMat() {
  if (_rubberMatCache) return _rubberMatCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#D4D4D4';
  ctx.fillRect(0, 0, 256, 256);
  let s = 131;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = 0; i < 3600; i++) {
    const v = 172 + Math.floor(rnd() * 80);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  _rubberMatCache = new THREE.MeshPhysicalMaterial({
    color: '#1E222A',
    roughness: 0.84,
    roughnessMap: tex,
    metalness: 0.02,
    sheen: 0.35,
    sheenColor: new THREE.Color('#475569'),
    sheenRoughness: 0.72,
  });
  return _rubberMatCache;
}

/** 构造激光切割光学亚克力底座板 / 配电甲板 / 塔腰抗扭环 / 机舱顶板 */
export function buildWindmillDeck(kind = 'bottom') {
  const C = WINDMILL_COORDS;

  if (kind === 'tower-brace') {
    const sh = roundedRectShape(0.62, 0.62, 0.12);
    for (const [cx, cz] of C.towerColumns) {
      sh.holes.push(circleHole(cx - C.towerCenter.x, cz - C.towerCenter.z, 0.029));
    }
    // 中央穿塔走线圆孔 (Ø16 mm)
    sh.holes.push(circleHole(0, 0, 0.082));
    return buildLaserAcrylicPlate(sh, C.plateThick);
  }

  if (kind === 'nacelle') {
    const sh = roundedRectShape(0.74, 0.66, 0.12);
    for (const [cx, cz] of C.towerColumns) {
      sh.holes.push(circleHole(cx - C.towerCenter.x, cz - C.towerCenter.z, 0.017));
    }
    // 中央下穿电缆引导孔 + 后部电缆下穿槽
    sh.holes.push(circleHole(0, 0, 0.075));
    sh.holes.push(slotHole(0, -0.24, 0.12, 0.048, 0.02));
    return buildLaserAcrylicPlate(sh, C.plateThick);
  }

  const shape = roundedRectShape(C.plateW, C.plateD, C.plateCornerR);
  for (const [cx, cz] of C.cornerStandoffs) {
    shape.holes.push(circleHole(cx, cz, 0.017));
  }
  for (const [cx, cz] of C.towerColumns) {
    shape.holes.push(circleHole(cx, cz, kind === 'mid' ? 0.029 : 0.017));
  }

  if (kind === 'mid') {
    // 塔心电缆过孔 (Ø16 mm)
    shape.holes.push(circleHole(C.towerCenter.x, C.towerCenter.z, 0.082));
    // 主控 4 颗 10mm 铜柱同轴孔
    for (const [cx, cz] of C.ctrlStandoffs) {
      shape.holes.push(circleHole(cx, cz, 0.017));
    }
    // 理线椭圆槽 + 路灯定位孔
    shape.holes.push(slotHole(-0.02, -0.24, 0.055, 0.12, 0.024));
    shape.holes.push(slotHole(-0.02, 0.24, 0.055, 0.12, 0.024));
    shape.holes.push(circleHole(C.lampPos.x, C.lampPos.z, 0.032));
  }

  const deck = buildLaserAcrylicPlate(shape, C.plateThick);
  if (kind === 'bottom') {
    const rubberMat = getMicroGrainRubberMat();
    const footGeo = new THREE.CylinderGeometry(0.056, 0.062, 0.020, 22);
    for (const [fx, fz] of C.rubberFeet) {
      const foot = new THREE.Mesh(footGeo, rubberMat);
      foot.position.set(fx, -0.010, fz);
      deck.add(foot);
    }
  }
  return deck;
}

/** 构造 RF-500 拉丝铝永磁直流微发电机 + 双片光学亚克力 U 型抱箍支架 (原点在机舱顶面 y=0) */
export function buildDcGeneratorAssembly() {
  const g = new THREE.Group();
  const axisY = 0.188; // 距机舱顶面 18.8 mm (1.452 + 0.188 = 1.640)

  // 1. 双片激光亚克力 U 型发电机抱箍支架 (z = -0.13, +0.13)
  const cradleMat = createAcrylicWallMaterial();
  for (const cz of [-0.13, 0.13]) {
    const cr = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.048, 0.036), cradleMat);
    base.position.set(0, 0.024, cz);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.22, 0.036), cradleMat);
    armL.position.set(-0.172, 0.13, cz);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.22, 0.036), cradleMat);
    armR.position.set(0.172, 0.13, cz);
    base.userData.noShadow = true;
    armL.userData.noShadow = true;
    armR.userData.noShadow = true;
    cr.add(base, armL, armR);
    g.add(cr);
  }

  // 2. 拉丝铝合金永磁发电机主筒 (Ø32 mm × L 44 mm, 沿 Z 轴放置!)
  const bodyCanvas = document.createElement('canvas');
  bodyCanvas.width = 512;
  bodyCanvas.height = 256;
  const ctx = bodyCanvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#E2E8F0');
  grad.addColorStop(0.5, '#CBD5E1');
  grad.addColorStop(1, '#94A3B8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  // 金属铭牌贴标
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(150, 74, 212, 108);
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = 4;
  ctx.strokeRect(154, 78, 204, 100);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('RF-500 PM GEN', 166, 120);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('12V / 800mW DC', 176, 156);
  const bodyTex = new THREE.CanvasTexture(bodyCanvas);
  bodyTex.colorSpace = THREE.SRGBColorSpace;
  const shellMat = new THREE.MeshStandardMaterial({ map: bodyTex, metalness: 0.85, roughness: 0.28 });

  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.42, 32), [shellMat, MAT.brushedAlu, MAT.blackPlastic]);
  shell.rotation.x = Math.PI / 2;
  shell.position.set(0, axisY, 0);
  g.add(shell);

  // 前端铜轴承凸台 + 不锈钢 Ø3 mm 出力轴 (伸向正面 +Z)
  const bearing = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.036, 20), MAT.brass);
  bearing.rotation.x = Math.PI / 2;
  bearing.position.set(0, axisY, 0.228);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 16), MAT.silverMetal);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(0, axisY, 0.30);
  g.add(bearing, shaft);

  // 后端黑色绝缘端盖 + 两片镀金正负焊耳 (+ 红标点 / - 黑标点)
  const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.145, 0.045, 28), MAT.blackPlastic);
  rearCap.rotation.x = Math.PI / 2;
  rearCap.position.set(0, axisY, -0.225);
  g.add(rearCap);

  for (const [lx, isPlus] of [[-0.055, true], [0.055, false]]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.038, 0.044), MAT.goldPin);
    lug.position.set(lx, axisY - 0.02, -0.26);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 10, 8),
      isPlus ? MAT.headerRed : MAT.blackGloss
    );
    dot.position.set(lx, axisY + 0.042, -0.248);
    g.add(lug, dot);
  }

  return g;
}

/**
 * 构造 Ø136 mm 三叶 NACA 扭转翼型风车叶轮（支持第 10 步实时旋转 + 经典故障实验动态扭转叶片攻角 18° ↔ 65°！）
 */
export function buildThreeBladeRotor() {
  const g = new THREE.Group();

  // 1. 流线型抛物面整流鼻锥 (Spinner Nose Cone) + 深海蓝环饰
  const conePts = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const r = 0.088 * Math.sqrt(1 - u * 0.96);
    const z = u * 0.17;
    conePts.push(new THREE.Vector2(r, z));
  }
  conePts.push(new THREE.Vector2(0, 0.172));
  const spinnerGeo = new THREE.LatheGeometry(conePts, 28);
  spinnerGeo.rotateX(Math.PI / 2);
  const pearlWhiteMat = new THREE.MeshPhysicalMaterial({
    color: '#F8FAFC',
    roughness: 0.24,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const spinner = new THREE.Mesh(spinnerGeo, pearlWhiteMat);
  spinner.position.z = -0.025;
  g.add(spinner);

  // 鼻锥后部藏有一颗银色测速小磁铁（供霍尔传感器非接触计数 RPM！）
  const magnet = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.014, 14), MAT.silverMetal);
  magnet.rotation.x = Math.PI / 2;
  magnet.position.set(0.068, 0, -0.032);
  g.add(magnet);

  const hubBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.086, 0.010, 10, 28),
    new THREE.MeshStandardMaterial({ color: '#1E3A5C', roughness: 0.35, metalness: 0.2 })
  );
  hubBand.position.z = -0.012;
  g.add(hubBand);

  // 2. 构造雕塑感 NACA 渐变弦长翼型单叶片几何体（沿局部 +Y 展向长 0.66 = 66 mm）
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.022, 0.06);
  bladeShape.bezierCurveTo(-0.058, 0.18, -0.066, 0.42, -0.034, 0.65);
  bladeShape.quadraticCurveTo(-0.008, 0.70, 0.018, 0.68);
  bladeShape.bezierCurveTo(0.044, 0.48, 0.038, 0.22, 0.020, 0.06);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 20,
  });
  bladeGeo.translate(0, 0, -0.008);

  // 叶尖警示琥珀色条纹材质 + 珠光白翼面材质
  const tipAccentMat = new THREE.MeshPhysicalMaterial({
    color: '#F59E0B',
    roughness: 0.28,
    clearcoat: 0.75,
  });

  const bladePivots = [];
  for (let i = 0; i < 3; i++) {
    const armAngle = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const armHolder = new THREE.Group();
    armHolder.rotation.z = armAngle;

    // 叶片俯仰轴心（绕局部 Y 轴转动实现真实变桨距攻角 18° ↔ 65°！）
    const pitchPivot = new THREE.Group();
    pitchPivot.rotation.y = THREE.MathUtils.degToRad(18);

    const rootCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.065, 14), MAT.darkSteel);
    rootCollar.position.y = 0.065;
    const bladeMesh = new THREE.Mesh(bladeGeo, pearlWhiteMat);
    const tipStripe = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.045, 0.026), tipAccentMat);
    tipStripe.position.set(-0.006, 0.60, 0);

    pitchPivot.add(rootCollar, bladeMesh, tipStripe);
    armHolder.add(pitchPivot);
    g.add(armHolder);
    bladePivots.push(pitchPivot);
  }

  g.userData.bladePivots = bladePivots;
  g.userData.setBladePitchDeg = (deg) => {
    const rad = THREE.MathUtils.degToRad(deg);
    for (const p of bladePivots) p.rotation.y = rad;
  };

  return g;
}

/** 构造空气动力尾舵风向标（双黄铜尾梁 + 翼型垂直尾舵片） */
export function buildTailVaneAssembly() {
  const g = new THREE.Group();

  // 双根黄铜尾梁杆 (沿 -Z 伸出 34 mm)
  for (const bx of [-0.055, 0.055]) {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 12), MAT.brass);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(bx, 0, -0.17);
    g.add(boom);
  }

  // 雕塑流线垂直尾舵片（海军蓝 + 琥珀黄新能源拉花）
  const finShape = new THREE.Shape();
  finShape.moveTo(0, -0.05);
  finShape.lineTo(0.16, 0.16);
  finShape.lineTo(0.28, 0.16);
  finShape.lineTo(0.24, -0.10);
  finShape.lineTo(0.04, -0.10);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  finGeo.rotateY(Math.PI / 2);
  finGeo.translate(-0.009, 0, -0.24);

  const finMat = new THREE.MeshPhysicalMaterial({
    color: '#1E3A5C',
    roughness: 0.32,
    clearcoat: 0.65,
  });
  const fin = new THREE.Mesh(finGeo, finMat);
  g.add(fin);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.036, 0.16),
    new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.35 })
  );
  stripe.position.set(0, 0.075, -0.42);
  g.add(stripe);

  return g;
}

/** 构造 1N5819 肖特基全桥整流 + 5V 升压充电板 (36 × 24 mm 翠绿 1024px 丝印 PCB) */
export function buildRectifierBoostPcb() {
  const g = new THREE.Group();
  const pcb = buildSilkscreenPcb(
    0.36,
    0.24,
    0.016,
    '#0F6E52',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('SCHOTTKY BRIDGE', 42, 54);
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 21px monospace';
      ctx.fillText('4x 1N5819 -> 5V BOOST', 42, 92);
      ctx.fillStyle = '#E0F2FE';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('GEN IN', 54, h - 28);
      ctx.fillText('5V OUT', w - 210, h - 28);
    },
    { edgeHex: '#0A4E39', traceColor: 'rgba(150, 235, 200, 0.24)', traceSeed: 61 }
  );
  g.add(pcb);

  // 左侧输入蓝端子 (GEN IN) & 右侧输出绿端子 (5V OUT)
  const inTerm = buildScrewTerminal(2, 0.0508, false);
  inTerm.position.set(-0.115, 0.016, 0.072);
  const outTerm = buildScrewTerminal(2, 0.0508, true);
  outTerm.rotation.y = Math.PI;
  outTerm.position.set(0.115, 0.016, 0.072);
  g.add(inTerm, outTerm);

  // 4 颗 1N5819 肖特基二极管（黑体 + 银色阴极环清晰可见！）
  for (let i = 0; i < 4; i++) {
    const dz = -0.072 + i * 0.028;
    const diode = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.068, 12), MAT.blackPlastic);
    diode.rotation.z = Math.PI / 2;
    diode.position.set(-0.085, 0.028, dz);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0116, 0.0116, 0.014, 12), MAT.silverMetal);
    band.rotation.z = Math.PI / 2;
    band.position.set(-0.064, 0.028, dz);
    g.add(diode, band);
  }

  // 升压磁环电感 + 铜线圈 + 充电绿灯
  const ind = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.052, 20), MAT.matteChip);
  ind.position.set(0.065, 0.042, -0.045);
  const copper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.046, 0.022, 20),
    new THREE.MeshStandardMaterial({ color: '#B45309', metalness: 0.8, roughness: 0.28 })
  );
  copper.position.set(0.065, 0.042, -0.045);
  const chgLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.012, 0.014),
    new THREE.MeshStandardMaterial({ color: '#22C55E', emissive: '#16A34A', emissiveIntensity: 0.4, roughness: 0.25 })
  );
  chgLed.position.set(0.135, 0.022, -0.068);
  g.add(ind, copper, chgLed);
  g.userData.chgLedMat = chgLed.material;

  return g;
}

/** 构造双联 5.5V 4.0F (总 8.0F) 法拉超级电容储能模块 (38 × 24 mm 蓝色丝印板 + 双颗湖蓝金属法拉大电容!) */
export function buildSupercapBank() {
  const g = new THREE.Group();
  const pcb = buildSilkscreenPcb(
    0.38,
    0.24,
    0.016,
    '#1E40AF',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('SUPERCAP 8.0F 5.5V', 40, 56);
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('ENERGY STORAGE BANK', 40, h - 26);
    },
    { edgeHex: '#1E3A8A', traceColor: 'rgba(147, 197, 253, 0.24)', traceSeed: 77 }
  );
  g.add(pcb);

  // 两颗湖蓝金属皮 4.0F 法拉大圆柱电容 + 顶部十字防爆铝顶盖
  const capMat = new THREE.MeshPhysicalMaterial({
    color: '#0284C7',
    roughness: 0.26,
    metalness: 0.35,
    clearcoat: 0.7,
  });
  for (const cx of [-0.10, 0.04]) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.145, 24), capMat);
    body.position.set(cx, 0.088, 0.01);
    const aluTop = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.006, 24), MAT.brushedAlu);
    aluTop.position.set(cx, 0.162, 0.01);
    // 负极银白竖条
    const negStripe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.010), MAT.whitePlastic);
    negStripe.position.set(cx, 0.088, 0.070);
    g.add(body, aluTop, negStripe);
  }

  // 右侧绿色 2P 充放电端子 + 后侧 2 针电容电量采样排针 (CAP+ / GND)
  const term = buildScrewTerminal(2, 0.0508, true);
  term.rotation.y = Math.PI / 2;
  term.position.set(0.142, 0.016, 0.02);
  const adcPins = buildPinHeaderRow(2, 0.0254, 'black', true);
  adcPins.position.set(0.135, 0.016, -0.078);
  g.add(term, adcPins);

  return g;
}

/** 构造 0–25V 5:1 精密电阻分压发电测功模块 (26 × 18 mm) */
export function buildVoltageSensorModule() {
  const g = new THREE.Group();
  const pcb = buildSilkscreenPcb(
    0.26,
    0.18,
    0.016,
    '#1D4ED8',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px monospace';
      ctx.fillText('0-25V 5:1', 120, 74);
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 28px monospace';
      ctx.fillText('VCC GND   S  -', 80, h - 38);
    },
    { edgeHex: '#1E3A8A', traceSeed: 29 }
  );
  g.add(pcb);

  const term = buildScrewTerminal(2, 0.0508, false);
  term.rotation.y = Math.PI;
  term.position.set(-0.052, 0.016, 0.036);
  const hdr = buildPinHeaderRow(3, 0.0254, 'black', true);
  hdr.position.set(0.068, 0.016, 0.048);
  // 精密 30kΩ + 7.5kΩ 贴片分压电阻
  for (const rz of [-0.048, -0.022]) {
    const rChip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.010, 0.016), MAT.matteChip);
    rChip.position.set(0.03, 0.021, rz);
    g.add(rChip);
  }
  g.add(term, hdr);
  return g;
}

/** 构造 D4184 MOSFET 路灯调光 & 过速电子刹车模块 (34 × 22 mm) */
export function buildMosfetBrakeModule() {
  const g = new THREE.Group();
  const pcb = buildSilkscreenPcb(
    0.34,
    0.22,
    0.016,
    '#1D4ED8',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 25px monospace';
      ctx.fillText('MOSFET LOAD/BRK', 160, 56);
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('VIN+  VIN-', 36, 44);
      ctx.fillText('OUT+  OUT-', 36, h - 24);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillText('PWM  G', w - 160, h - 36);
    },
    { edgeHex: '#1E3A8A', traceColor: 'rgba(147, 197, 253, 0.25)', traceSeed: 53 }
  );
  g.add(pcb);

  const vinTerm = buildScrewTerminal(2, 0.0508, false);
  vinTerm.position.set(-0.085, 0.016, -0.072);
  const outTerm = buildScrewTerminal(2, 0.0508, false);
  outTerm.rotation.y = Math.PI;
  outTerm.position.set(-0.085, 0.016, 0.072);
  g.add(vinTerm, outTerm);

  for (const mz of [-0.036, 0.036]) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.008, 0.056), MAT.silverMetal);
    tab.position.set(0.025, 0.020, mz);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.022, 0.052), MAT.matteChip);
    chip.position.set(0.022, 0.030, mz);
    g.add(tab, chip);
  }

  const trigLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.010, 0.014),
    new THREE.MeshStandardMaterial({ color: '#F97316', emissive: '#EA580C', emissiveIntensity: 0.35, roughness: 0.25 })
  );
  trigLed.position.set(0.095, 0.021, -0.054);
  g.add(trigLed);
  g.userData.trigLedMat = trigLed.material;

  const sigPins = buildPinHeaderRow(2, 0.0254, 'black', true);
  sigPins.position.set(0.115, 0.016, 0.058);
  g.add(sigPins);

  return g;
}

/** 构造机舱 3144 霍尔磁敏转速传感器模块 (18 × 14 mm 蓝板 + 黑色 TO-92S 霍尔探头芯片) */
export function buildHallRpmSensor() {
  const g = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.016, 0.14),
    new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.45 })
  );
  pcb.position.y = 0.008;
  g.add(pcb);

  // 黑色 3144 霍尔传感头朝向左前方 (-X/+Z) 对准风轮毂磁铁
  const hallHead = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.034), MAT.matteChip);
  hallHead.position.set(-0.088, 0.018, 0.045);
  const pulseLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.010, 0.012),
    new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#059669', emissiveIntensity: 0.5 })
  );
  pulseLed.position.set(0.02, 0.020, 0.03);
  g.add(hallHead, pulseLed);

  // 3 针向下排针 (方便 3 芯穿塔线直下穿入塔心！)
  const hdr = buildPinHeaderRow(3, 0.0254, 'black', true);
  hdr.rotation.x = Math.PI;
  hdr.position.set(0.035, 0.00, -0.038);
  g.add(hdr);

  g.userData.pulseLedMat = pulseLed.material;
  return g;
}

/** 构造桌面微型拉丝铝合金鹅颈 LED 智慧路灯负载 (底面 y=0，总高 74 mm，带实时调光暖金发光灯头与光晕!) */
export function buildLedStreetlamp() {
  const g = new THREE.Group();

  // 1. 圆形阳极氧化深灰灯座 + 2P 接线端子
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.084, 0.038, 24), MAT.darkSteel);
  base.position.y = 0.019;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.034, 20), MAT.brushedAlu);
  collar.position.y = 0.052;
  g.add(base, collar);

  // 2. 拉丝铝鹅颈弯臂灯杆 (TubeGeometry 平滑弯曲伸向左前方照亮甲板！)
  const polePts = [
    new THREE.Vector3(0, 0.05, 0),
    new THREE.Vector3(0, 0.44, 0),
    new THREE.Vector3(-0.01, 0.62, -0.01),
    new THREE.Vector3(-0.08, 0.70, -0.05),
    new THREE.Vector3(-0.18, 0.69, -0.09),
  ];
  const poleCurve = new THREE.CatmullRomCurve3(polePts);
  const pole = new THREE.Mesh(new THREE.TubeGeometry(poleCurve, 32, 0.016, 12, false), MAT.brushedAlu);
  g.add(pole);

  // 3. 现代极简铝合金路灯灯罩 + 高光效暖金发光面 + 点光源柔光氛围
  const headGroup = new THREE.Group();
  headGroup.position.set(-0.20, 0.685, -0.10);
  headGroup.rotation.y = 0.48;

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.026, 0.082), MAT.darkSteel);
  hood.position.y = 0.012;

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#FEF3C7',
    emissive: '#FBBF24',
    emissiveIntensity: 0.25,
    roughness: 0.18,
  });
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.120, 0.012, 0.062), bulbMat);
  lens.position.y = -0.004;

  // 地面柔光灯晕精灵（不消耗昂贵阴影，开灯瞬间氛围感拉满！）
  const glowC = document.createElement('canvas');
  glowC.width = 128;
  glowC.height = 128;
  const gctx = glowC.getContext('2d');
  const grd = gctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grd.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
  grd.addColorStop(0.45, 'rgba(251, 191, 36, 0.35)');
  grd.addColorStop(1, 'rgba(251, 191, 36, 0.0)');
  gctx.fillStyle = grd;
  gctx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(glowC);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  const haloMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.1, depthWrite: false });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, -0.04, 0);
  halo.scale.set(0.32, 0.32, 1);
  halo.userData.noPick = true;
  halo.renderOrder = 9;

  headGroup.add(hood, lens, halo);
  g.add(headGroup);

  g.userData.setLampLevel = (level01) => {
    const lv = THREE.MathUtils.clamp(level01, 0, 1);
    bulbMat.emissiveIntensity = 0.12 + lv * 2.4;
    bulbMat.color.set(lv > 0.08 ? '#FEF08A' : '#CBD5E1');
    haloMat.opacity = lv * 0.82;
    const sc = 0.22 + lv * 0.38;
    halo.scale.set(sc, sc, 1);
  };

  return g;
}

/** 构造 8 珠横排 WS2812B 风电功率等级灯条 (34 × 10 mm 哑光黑 PCB，每颗 5050 灯珠独立控制！) */
export function buildWs2812PowerBar() {
  const g = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.016, 0.095),
    new THREE.MeshStandardMaterial({ color: '#181C24', roughness: 0.42 })
  );
  pcb.position.y = 0.008;
  g.add(pcb);

  const ledMats = [];
  for (let i = 0; i < 8; i++) {
    const lx = -0.14 + i * 0.040;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.028), MAT.whitePlastic);
    h.position.set(lx, 0.022, 0.012);
    const lMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      emissive: '#10B981',
      emissiveIntensity: 0.0,
      roughness: 0.22,
    });
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.007, 12), lMat);
    lens.position.set(lx, 0.028, 0.012);
    g.add(h, lens);
    ledMats.push(lMat);
  }

  // 右端 3 针向上排针 (DIN / 5V / GND)
  const hdr = buildPinHeaderRow(3, 0.0254, 'black', true);
  hdr.rotation.y = Math.PI / 2;
  hdr.position.set(0.165, 0.016, -0.012);
  g.add(hdr);

  g.userData.setPowerBar = ({ litCount = 4, brakeAlarm = false, blinkOn = true }) => {
    ledMats.forEach((m, i) => {
      if (brakeAlarm) {
        m.color.set(blinkOn ? '#EF4444' : '#334155');
        m.emissive.set('#EF4444');
        m.emissiveIntensity = blinkOn ? 2.0 : 0.05;
      } else if (i < litCount) {
        const hex = i < 4 ? '#10B981' : i < 6 ? '#F59E0B' : '#F97316';
        m.color.set(hex);
        m.emissive.set(hex);
        m.emissiveIntensity = 1.45;
      } else {
        m.color.set('#334155');
        m.emissive.set('#000000');
        m.emissiveIntensity = 0;
      }
    });
  };

  return g;
}

/** 构造 0.96" I²C OLED 风电功率仪表盘 + 25° 前倾透明支架 (实时刷新 RPM / 功率 / 电压 / 电容电量!) */
export function buildWindmillOledWithCradle() {
  const g = new THREE.Group();
  const cradleMat = createAcrylicWallMaterial();

  const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.13), cradleMat);
  baseFoot.position.set(0, 0.012, 0);
  baseFoot.userData.noShadow = true;
  g.add(baseFoot);

  for (const sx of [-0.115, 0.115]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.17, 0.10), cradleMat);
    cheek.position.set(sx, 0.095, -0.01);
    cheek.rotation.x = -0.42;
    cheek.userData.noShadow = true;
    g.add(cheek);
  }

  const screenPivot = new THREE.Group();
  screenPivot.position.set(0, 0.155, 0.008);
  screenPivot.rotation.x = -0.42;
  g.add(screenPivot);

  const pcb = buildSilkscreenPcb(
    0.275,
    0.275,
    0.016,
    '#1E40AF',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GND  VCC  SCL  SDA', w / 2, 58);
      ctx.fillStyle = '#93C5FD';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('0.96" WIND METER', w / 2, h - 32);
    },
    { edgeHex: '#1E3A8A', traceSeed: 73 }
  );
  pcb.rotation.x = Math.PI / 2;
  pcb.position.z = -0.008;
  screenPivot.add(pcb);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.252, 0.162, 0.014), MAT.blackGloss);
  bezel.position.set(0, -0.012, 0.008);
  screenPivot.add(bezel);

  const oledCanvas = document.createElement('canvas');
  oledCanvas.width = 256;
  oledCanvas.height = 128;
  const octx = oledCanvas.getContext('2d');
  const oledTex = new THREE.CanvasTexture(oledCanvas);
  oledTex.colorSpace = THREE.SRGBColorSpace;
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.228, 0.118), new THREE.MeshBasicMaterial({ map: oledTex }));
  screenMesh.position.set(0, -0.012, 0.016);
  screenPivot.add(screenMesh);

  const hdr = buildPinHeaderRow(4, 0.0254, 'black', true);
  hdr.rotation.x = -Math.PI / 2;
  hdr.position.set(0, 0.106, -0.012);
  screenPivot.add(hdr);

  const drawOled = ({ powerMw = 320, rpm = 480, genV = 5.4, capPct = 68, mode = 1, brakeAlarm = false, pitchFault = false } = {}) => {
    octx.fillStyle = '#060A14';
    octx.fillRect(0, 0, 256, 128);

    octx.fillStyle = brakeAlarm ? '#F87171' : pitchFault ? '#FB923C' : '#FACC15';
    octx.font = 'bold 19px monospace';
    const modeNames = ['CHARGE', 'AUTO LAMP', 'MAX LOAD', 'E-BRAKE'];
    const headLeft = brakeAlarm ? '! OVERSPEED !' : pitchFault ? '! STALL 65° !' : modeNames[mode] || 'AUTO LAMP';
    octx.fillText(headLeft, 8, 22);
    octx.textAlign = 'right';
    octx.fillText(`${Math.round(rpm)}RPM`, 248, 22);
    octx.textAlign = 'left';

    octx.strokeStyle = '#1E3A5F';
    octx.lineWidth = 2;
    octx.beginPath();
    octx.moveTo(4, 30);
    octx.lineTo(252, 30);
    octx.stroke();

    octx.fillStyle = brakeAlarm ? '#FCA5A5' : '#34D399';
    octx.font = 'bold 40px monospace';
    octx.fillText(`${Math.round(powerMw)}mW`, 8, 80);

    octx.fillStyle = '#BAE6FD';
    octx.font = 'bold 17px monospace';
    octx.fillText(`GEN:${genV.toFixed(1)}V`, 154, 58);
    octx.fillText(`CAP:${Math.round(capPct)}%`, 154, 82);

    // 底部 8.0F 法拉电容储能进度条
    octx.strokeStyle = '#38BDF8';
    octx.lineWidth = 2;
    octx.strokeRect(8, 98, 240, 18);
    const barW = Math.max(4, Math.round((THREE.MathUtils.clamp(capPct, 0, 100) / 100) * 234));
    octx.fillStyle = brakeAlarm ? '#EF4444' : capPct < 20 ? '#F59E0B' : '#10B981';
    octx.fillRect(11, 101, barW, 12);

    oledTex.needsUpdate = true;
  };
  drawOled();

  g.userData.drawOled = drawOled;
  g.userData.screenPivot = screenPivot;
  return g;
}

/** 构造第 1 步及余料扣减展示用：12× 黄铜立柱包 (4×136 塔柱 + 4×26 甲板柱 + 4×10 主控柱) */
export function buildWindmillStandoffKit() {
  const g = new THREE.Group();
  const groups = { s136: [], s26: [], s10: [] };
  for (let i = 0; i < 4; i++) {
    const st = buildHexStandoff(1.36);
    st.rotation.z = Math.PI / 2;
    st.position.set(0.68, 0.028, -0.18 + i * 0.072);
    g.add(st);
    groups.s136.push(st);
  }
  for (let i = 0; i < 4; i++) {
    const st = buildHexStandoff(0.26);
    st.rotation.z = Math.PI / 2;
    st.position.set(0.14, 0.028, 0.14 + i * 0.072);
    g.add(st);
    groups.s26.push(st);
  }
  for (let i = 0; i < 4; i++) {
    const st = buildHexStandoff(0.10);
    st.rotation.z = Math.PI / 2;
    st.position.set(-0.24, 0.028, 0.14 + i * 0.072);
    g.add(st);
    groups.s10.push(st);
  }
  g.userData.setRemaining = ({ s136 = 4, s26 = 4, s10 = 4 }) => {
    groups.s136.forEach((m, idx) => (m.visible = idx < s136));
    groups.s26.forEach((m, idx) => (m.visible = idx < s26));
    groups.s10.forEach((m, idx) => (m.visible = idx < s10));
  };
  return g;
}

/** 复用工业级预焊热缩线束、按键、开关、DC 插头、蜂鸣器与紧固件构造器 */
export function buildBenchWindBuzzerHarness(board = 'esp32') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.092, 24), MAT.blackPlastic);
  body.position.set(0.16, 0.046, 0);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 16), MAT.darkBore);
  hole.position.set(0.16, 0.091, 0);
  g.add(body, hole);

  const shrinks = [];
  const mk = (zOff, hex) => {
    const lg = new THREE.Group();
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0074, 0.0074, 0.28, 8),
      new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.36, clearcoat: 0.5 })
    );
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0.01, 0.018, zOff);
    const sock = buildAxisAlignedDupontSocket(1, new THREE.Vector3(1, 0, 0));
    sock.position.set(-0.25, 0.018, zOff);
    lg.add(tube, sock);
    return lg;
  };
  if (board === 'esp32') {
    g.add(mk(-0.045, '#DC2626'), mk(0, '#EC4899'), mk(0.045, '#1B1F27'));
    const npn = buildTo92Transistor();
    npn.rotation.z = Math.PI / 2;
    npn.position.set(0.06, 0.022, 0);
    const hs = buildHeatShrinkTube(0.11, 0.024);
    hs.rotation.z = Math.PI / 2;
    hs.position.set(0.04, 0.022, 0);
    g.add(npn, hs);
    shrinks.push(hs);
  } else {
    g.add(mk(-0.026, '#EC4899'), mk(0.026, '#1B1F27'));
    const hs = buildHeatShrinkTube(0.07, 0.016);
    hs.rotation.z = Math.PI / 2;
    hs.position.set(0.08, 0.018, -0.026);
    g.add(hs);
    shrinks.push(hs);
  }
  g.userData.heatShrinks = shrinks;
  return g;
}

export function buildBenchCapDividerHarness() {
  const g = new THREE.Group();
  const r1 = buildAxialResistor(['#7C2D12', '#111827', '#DC2626', '#EAB308']);
  r1.position.set(-0.04, 0.020, -0.020);
  const r2 = buildAxialResistor(['#DC2626', '#111827', '#DC2626', '#EAB308']);
  r2.position.set(0.04, 0.020, 0.020);
  const hs1 = buildHeatShrinkTube(0.13, 0.020);
  hs1.rotation.z = Math.PI / 2;
  hs1.position.set(-0.04, 0.020, -0.020);
  const hs2 = buildHeatShrinkTube(0.13, 0.020);
  hs2.rotation.z = Math.PI / 2;
  hs2.position.set(0.04, 0.020, 0.020);
  g.add(r1, r2, hs1, hs2);

  for (const [px, pz, col, ax] of [
    [-0.18, -0.020, '#14B8A6', new THREE.Vector3(1, 0, 0)],
    [0.18, -0.020, '#14B8A6', new THREE.Vector3(-1, 0, 0)],
    [0.18, 0.020, '#1B1F27', new THREE.Vector3(-1, 0, 0)],
  ]) {
    const s = buildAxisAlignedDupontSocket(1, ax);
    s.position.set(px, 0.020, pz);
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0072, 0.0072, 0.08, 8),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.36, clearcoat: 0.5 })
    );
    seg.rotation.z = Math.PI / 2;
    seg.position.set(px * 0.55, 0.020, pz);
    g.add(s, seg);
  }
  g.userData.heatShrinks = [hs1, hs2];
  return g;
}
