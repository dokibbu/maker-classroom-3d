import * as THREE from 'three';
import {
  CTRL_MOUNT_HOLES_LOCAL,
  MAT,
  buildAxialResistor,
  buildDupontWire,
  buildHeatShrinkTube,
  buildHexStandoff,
  buildLaserAcrylicPlate,
  buildM3Bolt,
  buildM3HexNut,
  buildPinHeaderRow,
  buildScrewTerminal,
  buildSilkscreenPcb,
  buildTo92Transistor,
  circleHole,
  createAcrylicFillMaterial,
  createAcrylicWallMaterial,
  roundedPolygonShape,
  roundedRectShape,
  slotHole,
} from './PartBuilders.js';

/**
 * 四驱超声波避障漫游车（Rover Benchmark v3.0）1:1 真实毫米级同轴无穿模 CAD 零件库
 * 严格统一物理比例尺：1 Three.js 单位 = 10 cm (100 mm)，即 0.1 = 1 cm，0.01 = 1 mm
 *
 * 车体标准坐标系：
 * - X 轴：左右方向（-X 为车身左侧，+X 为车身右侧）
 * - Y 轴：垂直高度（车轮最底点触地 y = 0）
 * - Z 轴：前后方向（-Z 为车头超声波方向，+Z 为车尾电池方向）
 */

export const CHASSIS_COORDS = {
  wheelRadius: 0.325, // 65mm 车轮半径 -> 轴心高 y = 0.325
  plateThick: 0.036,  // 3.6mm 激光切割亚克力板厚
  bottomDeckY: 0.178, // 底板底面 y=0.178, 顶面 y=0.214 (严丝合缝托住 y=0.215 的 4 颗 TT 电机底面！)
  bottomTopY: 0.214,
  midDeckY: 0.464,    // 25mm 铜柱 (0.214 -> 0.464) 架起中层板，高出 0.435 电机顶面 2.9mm！
  midTopY: 0.500,     // 中层板顶面 y=0.500
  ctrlPcbY: 0.600,    // 10mm 铜柱 (0.500 -> 0.600) 托起控制板底面
  topDeckY: 0.650,    // 15mm 铜柱 (0.500 -> 0.650) 架起车尾顶板
  topTopY: 0.686,     // 顶板顶面 y=0.686

  // 四轮与四电机对称坐标 (电机白扁轴位于电机局部 z=+0.20，因此电机安装中心 z=±0.355 时输出轴严格同心对准 z=±0.555 轮轴！)
  motorX: 0.35,
  wheelX: 0.63,
  axleZ: 0.555,
  motorMountZ: 0.355,

  // 8 根 25mm 主层间铜柱 (底板 <-> 中层板 100% 同心打孔坐标)
  midStandoffs: [
    [-0.275, -0.895],
    [0.275, -0.895],
    [-0.36, -0.74],
    [0.36, -0.74],
    [-0.438, 0.0],
    [0.438, 0.0],
    [-0.42, 0.82],
    [0.42, 0.82],
  ],

  // 控制板中心与 4 根 10mm 铜柱 (中层板 <-> ESP32扩展板/UNO 四角孔 0.000mm 严格同轴！)
  ctrlCenter: { x: 0.0, z: -0.145 },
  ctrlStandoffs: CTRL_MOUNT_HOLES_LOCAL.map(([lx, lz]) => [lx, -0.145 + lz]),

  // 车尾顶板中心与 4 根 15mm 铜柱 (完全位于控制板 z=+0.122 后方与 x=±0.343 外侧，绝无任何穿模！)
  topCenterZ: 0.555,
  topStandoffs: [
    [-0.43, 0.19],
    [0.43, 0.19],
    [-0.43, 0.89],
    [0.43, 0.89],
  ],

  // L9110S 驱动板 (位于控制板左前方 z=-0.63，与控制板前端 z=-0.412 留有 7.2mm 宽裕净空！)
  driverPos: { x: -0.135, z: -0.63 },

  // 车头下沉式 SG90 舵机中心
  servoPos: { x: 0.0, z: -0.9 },
};

/** 构造原版 aa() 硫化微颗粒橡胶粗糙度贴图 + ra() 超声波编织防尘网贴图 + ea() SG90 烫金铭牌贴纸 */
function createRubberGrainTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#D8D8D8';
  ctx.fillRect(0, 0, 256, 256);
  let s = 42;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = 0; i < 4000; i++) {
    const v = 178 + Math.floor(rnd() * 75);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

function createSonarMeshTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1A1C20';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#3C4048';
  ctx.lineWidth = 2;
  for (let p = 0; p < 256; p += 8) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createSg90StickerMaterial() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#17181B';
  ctx.fillRect(0, 0, 512, 288);
  ctx.strokeStyle = '#D9B75A';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 484, 260);
  ctx.fillStyle = '#E6C56A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 90px "Arial Narrow", sans-serif';
  ctx.fillText('SG90', 256, 108);
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('MICRO SERVO 9 g', 256, 206);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 });
}

const _rubberTex = createRubberGrainTexture();
const _sonarTex = createSonarMeshTexture();
const _sg90StickerMat = createSg90StickerMaterial();

const M = {
  tireRubber: new THREE.MeshPhysicalMaterial({
    color: '#1C2026',
    roughness: 0.74,
    metalness: 0,
    roughnessMap: _rubberTex,
    sheen: 0.42,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color('#5A5E66'),
  }),
  tireTread: new THREE.MeshPhysicalMaterial({
    color: '#20242B',
    roughness: 0.68,
    metalness: 0,
    sheen: 0.5,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#606670'),
  }),
  wheelYellow: new THREE.MeshPhysicalMaterial({
    color: '#F6C23A',
    roughness: 0.34,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
  }),
  wheelRimShade: new THREE.MeshStandardMaterial({
    color: '#C99238',
    roughness: 0.5,
  }),
  ttYellow: new THREE.MeshPhysicalMaterial({
    color: '#F4B62C',
    roughness: 0.38,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
    sheen: 0.2,
  }),
  motorSeam: new THREE.MeshStandardMaterial({ color: '#D99A20', roughness: 0.5 }),
  motorStrap: new THREE.MeshPhysicalMaterial({
    color: '#F4F6D6',
    roughness: 0.25,
    transparent: true,
    opacity: 0.55,
    clearcoat: 0.6,
  }),
  motorSteel: new THREE.MeshStandardMaterial({ color: '#DFDFE6', metalness: 1.0, roughness: 0.2 }),
  endCapCream: new THREE.MeshStandardMaterial({ color: '#F1F2F4', roughness: 0.44 }),
  copperTab: new THREE.MeshStandardMaterial({ color: '#CF8428', metalness: 1.0, roughness: 0.28 }),
  nylonWhite: new THREE.MeshStandardMaterial({ color: '#F2F0EA', roughness: 0.44 }),
  foamMatte: new THREE.MeshStandardMaterial({ color: '#F2F0EB', roughness: 0.94 }),
  servoBlue: new THREE.MeshPhysicalMaterial({
    color: '#1F57B8',
    roughness: 0.36,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2,
  }),
  servoDark: new THREE.MeshStandardMaterial({ color: '#173E85', roughness: 0.5 }),
  bracketBlack: new THREE.MeshStandardMaterial({ color: '#22262E', roughness: 0.55 }),
  aluBright: new THREE.MeshStandardMaterial({ color: '#E2E7EE', metalness: 1.0, roughness: 0.2 }),
  meshDark: new THREE.MeshStandardMaterial({ map: _sonarTex, roughness: 0.8 }),
  cellBlue: new THREE.MeshPhysicalMaterial({
    color: '#1F78EC',
    roughness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  }),
  gasketWhite: new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 }),
  holderBlack: new THREE.MeshStandardMaterial({ color: '#15181F', roughness: 0.55 }),
  holeBlack: new THREE.MeshBasicMaterial({ color: '#050608' }),
};

/** 辅助：双侧平切圆截面 Shape */
function flatSidedCircleShape(radius, halfFlatWidth) {
  const s = new THREE.Shape();
  const hw = Math.min(radius * 0.96, halfFlatWidth);
  const ang = Math.acos(hw / radius);
  s.absarc(0, 0, radius, Math.PI / 2 - ang, Math.PI / 2 + ang, false);
  s.absarc(0, 0, radius, -Math.PI / 2 - ang, -Math.PI / 2 + ang, false);
  s.closePath();
  return s;
}

/** 1. 构造整站逆向级 65mm (Ø0.65, 宽 0.26) 5排×36齿微颗粒天鹅绒橡胶越野轮胎 + 双色深凹五辐金轮毂 */
export function buildWheel65mm() {
  const g = new THREE.Group();
  const R = 0.312;
  const W = 0.254;

  // 圆润肩部硫化橡胶主胎体
  const prof = [
    new THREE.Vector2(0.198, -0.106),
    new THREE.Vector2(0.208, -0.121),
    new THREE.Vector2(0.236, -0.126),
    new THREE.Vector2(0.268, -0.118),
    new THREE.Vector2(0.298, -0.098),
    new THREE.Vector2(R, -0.068),
    new THREE.Vector2(R, 0.068),
    new THREE.Vector2(0.298, 0.098),
    new THREE.Vector2(0.268, 0.118),
    new THREE.Vector2(0.236, 0.126),
    new THREE.Vector2(0.208, 0.121),
    new THREE.Vector2(0.198, 0.106),
    new THREE.Vector2(0.198, -0.106),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), M.tireRubber));

  // 两侧胎壁立体防擦凸环
  const beadGeo = new THREE.TorusGeometry(0.242, 0.0045, 8, 64);
  beadGeo.rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    const bead = new THREE.Mesh(beadGeo, M.tireRubber);
    bead.position.y = s * 0.125;
    g.add(bead);
  }

  // 原版 5 排 × 36 圈 = 180 颗倒角越野橡胶花纹块（含双斜排主齿、中央导轨齿与双肩齿！）
  const makeLugGeo = (lx, ly, lz) => {
    const sh = roundedRectShape(lx, ly, 0.006);
    const eg = new THREE.ExtrudeGeometry(sh, {
      depth: lz,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 1,
      curveSegments: 6,
    });
    eg.center();
    return eg;
  };
  const mainLug = makeLugGeo(0.036, 0.056, 0.022);
  const centerLug = makeLugGeo(0.031, 0.034, 0.02);
  const shoulderLug = makeLugGeo(0.034, 0.03, 0.02);

  const rows = [
    { geo: mainLug, y: -0.054, off: 0, tilt: 0.22, r: 0.316 },
    { geo: mainLug, y: 0.054, off: 0.5, tilt: -0.22, r: 0.316 },
    { geo: centerLug, y: 0, off: 0.25, tilt: 0, r: 0.314 },
    { geo: shoulderLug, y: -0.108, off: 0.5, tilt: 0, r: 0.298 },
    { geo: shoulderLug, y: 0.108, off: 0, tilt: 0, r: 0.298 },
  ];
  const dummy = new THREE.Object3D();
  for (const rw of rows) {
    const inst = new THREE.InstancedMesh(rw.geo, M.tireTread, 36);
    for (let i = 0; i < 36; i++) {
      const ang = ((i + rw.off) / 36) * Math.PI * 2;
      dummy.position.set(Math.cos(ang) * rw.r, rw.y, Math.sin(ang) * rw.r);
      dummy.rotation.set(0, -ang + Math.PI / 2, rw.tilt);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    g.add(inst);
  }

  // 双色深凹内轮辋 (rimShade) + 5 辐圆润倒角高光金轮毂 (wheelYellow)
  const innerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.198, 0.198, 0.21, 40, 1, true),
    M.wheelRimShade
  );
  g.add(innerDrum);

  const rimShape = new THREE.Shape();
  rimShape.absarc(0, 0, 0.204, 0, Math.PI * 2, false);
  for (let s = 0; s < 5; s++) {
    const a0 = (s / 5) * Math.PI * 2 + 0.145;
    const a1 = ((s + 1) / 5) * Math.PI * 2 - 0.145;
    const win = new THREE.Path();
    win.absarc(0, 0, 0.166, a0, a1, false);
    win.absarc(0, 0, 0.072, a1, a0, true);
    win.closePath();
    rimShape.holes.push(win);
  }
  rimShape.holes.push(circleHole(0, 0, 0.025));
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.135,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.009,
    bevelSegments: 2,
    curveSegments: 32,
  });
  rimGeo.rotateX(Math.PI / 2);
  rimGeo.translate(0, 0.068, 0);
  g.add(new THREE.Mesh(rimGeo, M.wheelYellow));

  const hubBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.064, 0.19, 24),
    M.wheelYellow
  );
  const dBore = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.196, 0.034), M.holeBlack);
  g.add(hubBoss, dBore);

  return g;
}

/**
 * 2A. 构造真实 T 形光学倒角激光切割透明亚克力电机支架
 * - vertical = false：平铺在切割垫上 (y ∈ [0, 0.032])
 * - vertical = true：从底板下方向上穿出夹持 TT 电机侧面（宽头卡在底板下防脱，窄颈带双 M3 孔夹紧齿轮箱！）
 */
export function buildTMotorBracket(vertical = false) {
  // 真实尺寸：下宽头 20mm (0.20) × 高 5mm (0.05)，上窄颈 10mm (0.10) × 高 24mm (0.24)，厚 3mm (0.03)
  if (!vertical) {
    const flat = new THREE.Shape();
    flat.moveTo(-0.1, -0.145);
    flat.lineTo(0.1, -0.145);
    flat.lineTo(0.1, -0.095);
    flat.lineTo(0.052, -0.095);
    flat.lineTo(0.052, 0.145);
    flat.lineTo(-0.052, 0.145);
    flat.lineTo(-0.052, -0.095);
    flat.lineTo(-0.1, -0.095);
    flat.closePath();
    flat.holes.push(circleHole(0, -0.025, 0.016));
    flat.holes.push(circleHole(0, 0.095, 0.016));
    return buildLaserAcrylicPlate(flat, 0.03);
  }

  // 装车竖立态：局部原点对齐电机中心 y=0 (即世界 y=0.325)
  // 底板底面在 y_rel = 0.178 - 0.325 = -0.147 -> T 形宽头在 [-0.195, -0.147]，窄颈向上到 +0.118！
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.1, -0.195);
  vShape.lineTo(0.1, -0.195);
  vShape.lineTo(0.1, -0.147);
  vShape.lineTo(0.052, -0.147);
  vShape.lineTo(0.052, 0.118);
  vShape.lineTo(-0.052, 0.118);
  vShape.lineTo(-0.052, -0.147);
  vShape.lineTo(-0.1, -0.147);
  vShape.closePath();
  // 与 TT 电机两颗 M3 安装孔 y = ±0.062 绝对同心！
  vShape.holes.push(circleHole(0, -0.062, 0.016));
  vShape.holes.push(circleHole(0, 0.062, 0.016));

  const bev = 0.0025;
  const geo = new THREE.ExtrudeGeometry(vShape, {
    depth: 0.03 - bev * 2,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 1,
    curveSegments: 16,
  });
  geo.translate(0, 0, -(0.03 - bev * 2) / 2);
  geo.rotateY(Math.PI / 2); // 厚度沿 X，宽沿 Z，高沿 Y

  const mesh = new THREE.Mesh(geo, [createAcrylicFillMaterial(), createAcrylicWallMaterial()]);
  mesh.userData.noShadow = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 2;
  const wrap = new THREE.Group();
  wrap.userData.noShadow = true;
  wrap.add(mesh);
  return wrap;
}

/**
 * 2B. 构造 1:1 真实毫米比例 TT 减速电机 (总长 70mm = 0.70, 高 22mm = 0.22, 宽 18.5mm = 0.185)
 * 局部坐标系：底面在 y = 0，轴心高 y = 0.110，输出白扁轴位于 z = +0.20 沿 X 轴横贯，后端 130 电机朝 -Z！
 */
export function buildTTMotor(withMountHardware = false, sideSign = 1) {
  const g = new THREE.Group();
  const axleY = 0.11;

  // 1. 圆角黄色减速齿轮箱 (长 37mm = 0.37, 高 22mm = 0.22, 宽 18.5mm = 0.185)，覆盖 z ∈ [-0.07, +0.30]
  const boxShape = roundedRectShape(0.37, 0.22, 0.036);
  const boxGeo = new THREE.ExtrudeGeometry(boxShape, {
    depth: 0.175,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    bevelSegments: 2,
    curveSegments: 16,
  });
  boxGeo.translate(0, 0, -0.0875);
  boxGeo.rotateY(Math.PI / 2);
  const gearBox = new THREE.Mesh(boxGeo, M.ttYellow);
  gearBox.position.set(0, axleY, 0.115);
  g.add(gearBox);

  // 合模接缝细槽 + 前端半圆挂耳
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.222, 0.35), M.motorSeam);
  seam.position.set(0, axleY, 0.115);
  g.add(seam);

  // 齿轮箱侧面标志性 3 颗深黑孔/轴销 (M3 双安装孔位于轴后 20mm 即 z = 0.00, y = axleY ± 0.062！)
  for (const [dy, hz, hr] of [
    [-0.062, 0.0, 0.0155],
    [0.062, 0.0, 0.0155],
    [-0.058, 0.22, 0.012],
  ]) {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, 0.192, 14), M.holeBlack);
    hole.rotation.z = Math.PI / 2;
    hole.position.set(0, axleY + dy, hz);
    g.add(hole);
  }

  // 双侧黄色轴套凸台 + 侧防转小圆凸起
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.2, 20), M.ttYellow);
  boss.rotation.z = Math.PI / 2;
  boss.position.set(0, axleY, 0.2);
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.198, 14), M.ttYellow);
  nub.rotation.z = Math.PI / 2;
  nub.position.set(0, axleY, 0.095);
  g.add(boss, nub);

  // 2. 双扁 (Double-Flat) 白色尼龙输出轴 (Ø5.5mm 扁宽 3.7mm，总宽 38mm 横贯两侧直插车轮 D 孔)
  const shaftShape = flatSidedCircleShape(0.0275, 0.0185);
  const shaftGeo = new THREE.ExtrudeGeometry(shaftShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelSize: 0.0015,
    bevelThickness: 0.0015,
    bevelSegments: 1,
    curveSegments: 18,
  });
  shaftGeo.translate(0, 0, -0.19);
  shaftGeo.rotateZ(Math.PI / 2);
  shaftGeo.rotateY(Math.PI / 2);
  const shaft = new THREE.Mesh(shaftGeo, M.nylonWhite);
  shaft.position.set(0, axleY, 0.2);
  g.add(shaft);

  // 3. 后端 130 扁圆拉丝铁壳直流电机 (z ∈ [-0.30, -0.07]，高 20mm，扁宽 15.4mm) + 半透明固定白扎带环
  const canShape = flatSidedCircleShape(0.098, 0.077);
  const canGeo = new THREE.ExtrudeGeometry(canShape, {
    depth: 0.23,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 1,
    curveSegments: 24,
  });
  canGeo.translate(0, 0, -0.23);
  const canMesh = new THREE.Mesh(canGeo, M.motorSteel);
  canMesh.position.set(0, axleY, -0.07);
  g.add(canMesh);

  // 4. 阶梯米白塑料尾盖 + 黄铜轴承套 + 双侧黄铜供电焊片 (总后端至 z = -0.355)
  const capShape = flatSidedCircleShape(0.094, 0.074);
  const capGeo = new THREE.ExtrudeGeometry(capShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 1,
    curveSegments: 22,
  });
  capGeo.translate(0, 0, -0.032);
  const endCap = new THREE.Mesh(capGeo, M.endCapCream);
  endCap.position.set(0, axleY, -0.3);

  const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.014, 18), MAT.brass);
  bushing.rotation.x = Math.PI / 2;
  bushing.position.set(0, axleY, -0.336);
  g.add(endCap, bushing);

  for (const sx of [-0.062, 0.062]) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.03, 0.032), M.copperTab);
    tab.position.set(sx, axleY, -0.346);
    g.add(tab);
  }

  // 半透明防脱塑胶绑带（原版标志性细节！）
  for (const sx of [-0.081, 0.081]) {
    const strapSide = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.058, 0.27), M.motorStrap);
    strapSide.position.set(sx, axleY, -0.205);
    g.add(strapSide);
  }

  // 5. 装车态附带：左右两片竖立 T 形光学亚克力支架 + 2 套同心 M3×30 穿心长螺栓与六角螺母
  if (withMountHardware) {
    for (const bx of [-0.11, 0.11]) {
      const brk = buildTMotorBracket(true);
      brk.position.set(bx, axleY, 0.0);
      brk.userData.subPartId = 'motor-brackets';
      g.add(brk);
    }
    // sideSign 表示电机局部坐标系中朝向车身外侧的 X 符号 (+1 或 -1)，确保圆拱螺栓头永远朝外、六角螺母贴紧内侧支架！
    for (const dy of [-0.062, 0.062]) {
      const bolt = buildM3Bolt(0.285);
      bolt.rotation.z = sideSign > 0 ? -Math.PI / 2 : Math.PI / 2;
      bolt.position.set(sideSign * 0.126, axleY + dy, 0.0);
      bolt.userData.subPartId = 'm3-fasteners';

      const nut = buildM3HexNut();
      nut.rotation.z = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      nut.position.set(-sideSign * 0.126, axleY + dy, 0.0);
      nut.userData.subPartId = 'm3-fasteners';
      g.add(bolt, nut);
    }
  }

  return g;
}

/**
 * 2C. 第 1–7 步大切割垫散件：支持逐颗独立隐藏已消耗螺丝/螺母/螺栓的 M3 紧固件阵列！
 * 返回 { group, nuts: Mesh[8], screws: Mesh[32], bolts: Mesh[8] }，以便步骤 2..7 精确扣减剩余颗数！
 */
export function buildFastenerKitKnolling() {
  const g = new THREE.Group();
  const nuts = [];
  const screws = [];
  const bolts = [];

  // 左后列：8 颗 M3 六角螺母 (步骤 2 用掉)
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      const nut = buildM3HexNut();
      nut.position.set(-0.42 + c * 0.086, 0.002, -0.36 + r * 0.086);
      g.add(nut);
      nuts.push(nut);
    }
  }

  // 右后方阵：32 颗 M3×6 短螺丝 (4 行 × 8 列：步骤 3 用掉前 24 颗，步骤 5 用掉 4 颗，步骤 7 用掉最后 4 颗！)
  for (let c = 0; c < 8; c++) {
    for (let r = 0; r < 4; r++) {
      const sc = buildM3Bolt(0.06);
      sc.rotation.x = -Math.PI / 2;
      sc.position.set(-0.18 + c * 0.084, 0.028, -0.38 + r * 0.096);
      g.add(sc);
      screws.push(sc);
    }
  }

  // 前排：8 颗 M3×30 穿心长螺栓 (步骤 2 用掉)
  for (let i = 0; i < 8; i++) {
    const bolt = buildM3Bolt(0.3);
    bolt.rotation.x = -Math.PI / 2;
    bolt.position.set(-0.34 + i * 0.092, 0.028, 0.12);
    g.add(bolt);
    bolts.push(bolt);
  }

  g.userData.fastenerPieces = { nuts, screws, bolts };
  return g;
}

/**
 * 3. 构造 1:1 真实轮廓与 100% 同轴孔位的高透光学倒角三层亚克力板（底板 / 中层板 / 顶板）
 */
export function buildRoverAcrylicDeck(kind = 'bottom') {
  const C = CHASSIS_COORDS;

  if (kind === 'top') {
    // 车尾顶板：宽 9.7 cm (x ∈ [-0.485, +0.485])，长 8.5 cm (局部 z ∈ [-0.425, +0.425]，装车中心 z = +0.555)
    const shape = roundedRectShape(0.97, 0.85, 0.085);
    // 4 颗 15mm 顶板铜柱严格同心孔
    for (const [tx, tz] of C.topStandoffs) {
      shape.holes.push(circleHole(tx, tz - C.topCenterZ, 0.0155));
    }
    // 两侧激光切割阵列预留圆孔 + 左缘黑色电池线穿线孔
    for (let z = -0.35; z <= 0.35; z += 0.14) {
      if (Math.abs(z - (0.19 - C.topCenterZ)) > 0.05 && Math.abs(z - (0.89 - C.topCenterZ)) > 0.05) {
        shape.holes.push(circleHole(-0.43, z, 0.0145));
        shape.holes.push(circleHole(0.43, z, 0.0145));
      }
    }
    shape.holes.push(circleHole(-0.41, -0.06, 0.032)); // 电池盒黑线下穿孔
    return buildLaserAcrylicPlate(shape, C.plateThick);
  }

  if (kind === 'bottom') {
    // 底板：宽 9.3 cm + 四处外缘 T 形支架卡口 (z = ±0.355 严格对齐电机安装孔！)，长 20.0 cm (z ∈ [-1.10, +0.90])
    const bracketInnerX = C.motorX - 0.11; // 0.24
    const bz = C.motorMountZ; // 0.355
    const pts = [
      [-0.29, -1.1, 0.07],
      [0.29, -1.1, 0.07],
      [0.29, -0.79, 0.05],
      [0.465, -0.7, 0.06],
      // 右前轮外侧 T 支架边缘卡槽
      [0.465, -bz - 0.056, 0.008],
      [0.442, -bz - 0.056, 0.004],
      [0.442, -bz + 0.056, 0.004],
      [0.465, -bz + 0.056, 0.008],
      // 右腰与右后轮外侧卡槽
      [0.465, bz - 0.056, 0.008],
      [0.442, bz - 0.056, 0.004],
      [0.442, bz + 0.056, 0.004],
      [0.465, bz + 0.056, 0.008],
      [0.465, 0.88, 0.07],
      [-0.465, 0.88, 0.07],
      // 左后轮外侧卡槽
      [-0.465, bz + 0.056, 0.008],
      [-0.442, bz + 0.056, 0.004],
      [-0.442, bz - 0.056, 0.004],
      [-0.465, bz - 0.056, 0.008],
      // 左前轮外侧卡槽
      [-0.465, -bz + 0.056, 0.008],
      [-0.442, -bz + 0.056, 0.004],
      [-0.442, -bz - 0.056, 0.004],
      [-0.465, -bz - 0.056, 0.008],
      [-0.465, -0.7, 0.06],
      [-0.29, -0.79, 0.05],
    ];
    const s = roundedPolygonShape(pts, 0.06);

    // 8 颗 25mm 铜柱严格同心孔
    for (const [sx, sz] of C.midStandoffs) {
      s.holes.push(circleHole(sx, sz, 0.0155));
    }
    // 4 颗电机内侧 T 形支架精确上穿矩形槽 (x = ±0.24, z = ±0.355)
    for (const sx of [-bracketInnerX, bracketInnerX]) {
      for (const sz of [-bz, bz]) {
        s.holes.push(slotHole(sx, sz, 0.036, 0.112, 0.005));
      }
    }
    // 中央引线椭圆槽与减重工艺槽（1:1 对齐真实四驱车底板镂空图案）
    s.holes.push(slotHole(0, 0, 0.095, 0.24, 0.045));
    for (const sx of [-0.16, 0.16]) {
      for (const sz of [-0.26, 0.26]) {
        s.holes.push(slotHole(sx, sz, 0.034, 0.15, 0.016));
      }
    }
    s.holes.push(circleHole(0, 0.74, 0.042));
    s.holes.push(circleHole(-0.19, -0.96, 0.016));
    s.holes.push(circleHole(0.19, -0.96, 0.016));
    return buildLaserAcrylicPlate(s, C.plateThick);
  }

  // 中层板 (kind === 'middle')：宽 9.7 cm (x ∈ [-0.485, +0.485])，长 18.8 cm (z ∈ [-0.95, +0.93])
  const midPts = [
    [-0.34, -0.955, 0.06],
    [0.34, -0.955, 0.06],
    [0.34, -0.84, 0.05],
    [0.485, -0.76, 0.07],
    [0.485, 0.93, 0.08],
    [-0.485, 0.93, 0.08],
    [-0.485, -0.76, 0.07],
    [-0.34, -0.84, 0.05],
  ];
  const mShape = roundedPolygonShape(midPts, 0.07);

  // 1) 8 颗 25mm 层间铜柱严格同心孔
  for (const [sx, sz] of C.midStandoffs) {
    mShape.holes.push(circleHole(sx, sz, 0.0155));
  }
  // 2) 4 颗 10mm 控制板铜柱严格同心孔 (0.000mm 对齐 ESP32 扩展板 & UNO！)
  for (const [cx, cz] of C.ctrlStandoffs) {
    mShape.holes.push(circleHole(cx, cz, 0.0155));
  }
  // 3) 4 颗 15mm 顶板铜柱严格同心孔
  for (const [tx, tz] of C.topStandoffs) {
    mShape.holes.push(circleHole(tx, tz, 0.0155));
  }
  // 4) 车头 SG90 舵机下沉嵌装矩形槽（右侧带原版同款 3P 排线下穿缺口！）+ 右侧板下排线回穿方槽 (x=0.205 避开右前电机零干涉！)
  const sgCut = new THREE.Path();
  const xL = -0.074;
  const xR = 0.164;
  const zF = -0.92;
  const zB = -0.79;
  // 顺时针 (CW) 内孔路径，右侧中间向外凸出 2.6mm × 5.6mm 排线护套下穿槽口（1:1 复刻原版 nc() 第 5962 行！）
  sgCut.moveTo(xL, zF);
  sgCut.lineTo(xL, zB);
  sgCut.lineTo(xR, zB);
  sgCut.lineTo(xR, -0.827);
  sgCut.lineTo(xR + 0.026, -0.827);
  sgCut.lineTo(xR + 0.026, -0.883);
  sgCut.lineTo(xR, -0.883);
  sgCut.lineTo(xR, zF);
  sgCut.closePath();
  mShape.holes.push(sgCut);
  mShape.holes.push(slotHole(0.205, -0.64, 0.052, 0.125, 0.018));

  // 5) 中央 8 根电机引线穿出椭圆长槽 (位于控制板与驱动板之间偏中：z = +0.04 -> 避开控制板 z=-0.145？注意！电机线必须从控制板前方或下方的椭圆槽穿出！)
  // 原版中层板椭圆长槽中心在 (0, +0.10) 并在第 3 步先穿出，第 4 步贴着中层板在控制板 10mm 铜柱下方净空穿行至前方 L9110S！
  mShape.holes.push(slotHole(0, 0.06, 0.096, 0.26, 0.046));
  mShape.holes.push(slotHole(-0.24, 0.56, 0.035, 0.18, 0.016));
  mShape.holes.push(slotHole(0.24, 0.56, 0.035, 0.18, 0.016));

  return buildLaserAcrylicPlate(mShape, C.plateThick);
}

/** 4A. 真实比例双面 PE 泡棉垫 (22.5 × 28.5 × 2.0 mm) */
export function buildFoamPad() {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.02, 0.285), M.foamMatte);
  mesh.position.y = 0.01;
  g.add(mesh);
  return g;
}

/**
 * 4B. 构造 1:1 真实毫米比例 L9110S 双路 H 桥驱动板 (23.0 × 29.2 mm -> 0.230 × 0.292)
 * - 装车姿态：左侧 (-X) 为 6P 弯排针，右侧 (+X, 朝车身中线) 为两组蓝色双位螺丝端子 (MOTOR-B 在前, MOTOR-A 在后)！
 */
export function buildL9110SDriver(withBottomFoam = true) {
  const g = new THREE.Group();
  let yOff = 0;

  if (withBottomFoam) {
    const foam = buildFoamPad();
    foam.userData.subPartId = 'foam-pad';
    g.add(foam);
    yOff = 0.02;
  }

  const pcb = buildSilkscreenPcb(
    0.23,
    0.292,
    0.016,
    '#C8231D',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFF2EE';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('L9110S', w * 0.52, h * 0.5);
      ctx.font = 'bold 28px monospace';
      ctx.fillText('MOTOR-B', w * 0.68, h * 0.24);
      ctx.fillText('MOTOR-A', w * 0.68, h * 0.76);
      ctx.font = 'bold 21px monospace';
      ['B-IA', 'B-IB', 'GND', 'VCC', 'A-IA', 'A-IB'].forEach((lbl, i) => {
        const py = ((i - 2.5) * 0.0254 + 0.146) / 0.292 * h;
        ctx.fillText(lbl, w * 0.24, py);
      });
    },
    {
      holeCoordsLocal: [
        [0.088, -0.095],
        [0.088, 0.095],
      ],
      padRingColor: '#D9D6D0',
      padHoleColor: '#450A0A',
      edgeHex: '#A31B16',
      traceColor: 'rgba(255, 145, 125, 0.30)',
      traceSeed: 9,
    }
  );
  pcb.position.y = yOff;
  g.add(pcb);

  // 右侧 (+X, 朝车身中心) 两组蓝色双位螺丝接线端子 MOTOR-B (-Z) 与 MOTOR-A (+Z)
  for (const tz of [-0.062, 0.062]) {
    const term = buildScrewTerminal(2, 0.0508, false);
    term.rotation.y = Math.PI / 2;
    term.position.set(0.068, yOff + 0.016, tz);
    g.add(term);
  }

  // 中部两颗 SOP-8 L9110S 驱动芯片 + 银色引脚
  for (const cz of [-0.052, 0.052]) {
    const ic = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.015, 0.052), MAT.matteChip);
    ic.position.set(-0.018, yOff + 0.024, cz);
    g.add(ic);
    for (let p = 0; p < 4; p++) {
      const pz = cz - 0.019 + p * 0.0127;
      for (const sx of [-0.044, 0.008]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.005, 0.0045), MAT.silverMetal);
        leg.position.set(sx, yOff + 0.019, pz);
        g.add(leg);
      }
    }
  }

  // 左侧 (-X) 6P 2.54mm 弯排针 (B-IA, B-IB, GND, VCC, A-IA, A-IB)
  const hdrBase = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.1524), MAT.headerBlack);
  hdrBase.position.set(-0.092, yOff + 0.0285, 0);
  g.add(hdrBase);

  const pinGeo = new THREE.BoxGeometry(0.058, 0.0064, 0.0064);
  const pinInst = new THREE.InstancedMesh(pinGeo, MAT.goldPin, 6);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 6; i++) {
    dummy.position.set(-0.118, yOff + 0.0285, -0.0635 + i * 0.0254);
    dummy.updateMatrix();
    pinInst.setMatrixAt(i, dummy.matrix);
  }
  g.add(pinInst);

  return g;
}

/** 5A. 构造 1:1 真实比例 HC-SR04 超声波传感器 (45.5 × 20.5 mm -> 0.455 × 0.205) */
export function buildHcSr04Only(pinsUp = false) {
  const g = new THREE.Group();

  const srPcb = buildSilkscreenPcb(
    0.455,
    0.205,
    0.016,
    '#1D4ED8',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px monospace';
      ctx.fillText('HC-SR04', w / 2 - 78, h / 2 + 12);
      ctx.font = 'bold 24px monospace';
      ctx.fillText('T', 58, h - 22);
      ctx.fillText('R', w - 84, h - 22);
    },
    { padRingColor: '#E2E8F0', padHoleColor: '#1E3A8A', edgeHex: '#1B3F9E' }
  );
  srPcb.rotation.x = Math.PI / 2;
  srPcb.position.set(0, 0.1025, 0);
  g.add(srPcb);

  for (const tx of [-0.13, 0.13]) {
    const barrelProf = [
      [0.08, 0.0],
      [0.08, 0.118],
      [0.074, 0.125],
      [0.066, 0.118],
      [0.066, 0.106],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const barrelGeo = new THREE.LatheGeometry(barrelProf, 36);
    barrelGeo.rotateX(-Math.PI / 2);
    const barrel = new THREE.Mesh(barrelGeo, M.aluBright);
    barrel.position.set(tx, 0.1025, -0.008);

    const meshScreen = new THREE.Mesh(new THREE.CircleGeometry(0.066, 28), M.meshDark);
    meshScreen.rotation.y = Math.PI;
    meshScreen.position.set(tx, 0.1025, -0.115);
    g.add(barrel, meshScreen);
  }

  const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.032, 0.036), MAT.silverMetal);
  xtal.position.set(0, pinsUp ? 0.165 : 0.04, -0.02);
  g.add(xtal);

  const pins = buildPinHeaderRow(4, 0.0254, 'black', true);
  if (pinsUp) {
    pins.position.set(0, 0.202, 0.008);
  } else {
    pins.rotation.x = Math.PI / 2;
    pins.position.set(0, 0.02, 0.015);
  }
  g.add(pins);

  return g;
}

/** 5B. 构造黑色双圆孔 L 形超声波云台支架（带侧三角加强筋与双 Ø16.5mm 圆孔！） */
export function buildSensorBracketOnly() {
  const g = new THREE.Group();

  const wallShape = roundedRectShape(0.455, 0.215, 0.018);
  wallShape.holes.push(circleHole(-0.13, 0.002, 0.082));
  wallShape.holes.push(circleHole(0.13, 0.002, 0.082));
  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: 0.02,
    bevelEnabled: false,
    curveSegments: 24,
  });
  wallGeo.translate(0, 0.1075, -0.01);
  g.add(new THREE.Mesh(wallGeo, M.bracketBlack));

  const baseShape = roundedRectShape(0.26, 0.16, 0.016);
  baseShape.holes.push(circleHole(0, 0, 0.018));
  const baseGeo = new THREE.ExtrudeGeometry(baseShape, { depth: 0.02, bevelEnabled: false });
  baseGeo.rotateX(Math.PI / 2);
  baseGeo.translate(0, 0.02, 0.07);
  g.add(new THREE.Mesh(baseGeo, M.bracketBlack));

  // 左右三角侧加强筋
  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(0, 0.02);
  gussetShape.lineTo(0, 0.14);
  gussetShape.lineTo(0.11, 0.02);
  gussetShape.closePath();
  const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, { depth: 0.014, bevelEnabled: false });
  gussetGeo.rotateY(-Math.PI / 2);
  for (const gx of [-0.118, 0.132]) {
    const gm = new THREE.Mesh(gussetGeo, M.bracketBlack);
    gm.position.set(gx, 0, 0);
    g.add(gm);
  }

  return g;
}

/**
 * 5C. 构造 1:1 真实比例 SG90 9g 微型舵机 (机身 23.1 × 12.2 × 22.7 mm，双侧耳朵总宽 32.0 mm)
 * - sunkenMount = false (第 1 步切割垫平放态：底面在 y = 0)
 * - sunkenMount = true  (第 6–10 步下沉嵌装态：双侧安装耳底面严格在 y = 0 贴合中层板上表面，15.9mm 蓝机身沉入板下矩形槽内，带 2 颗固定银螺丝！)
 */
export function buildSg90ServoOnly(withPigtail = true, sunkenMount = false) {
  const g = new THREE.Group();
  // 机身长 0.231 (沿 X 横放契合中层板横向开槽，或沿 Z 纵放 — 注意中层板槽 slotHole(0, -0.855, 0.238, 0.13)：宽 X=0.238，深 Z=0.13，输出轴偏车头或居中！)
  // 让耳朵沿 X 展开 (总宽 0.322)，机身宽 X=0.231、厚 Z=0.122，完美卡入 slotHole(0, -0.855, 0.238, 0.130)！
  const yBase = sunkenMount ? -0.159 : 0;

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.227, 0.122), M.servoBlue);
  body.position.set(0.045, yBase + 0.1135, 0);

  // SG90 标志性黑底烫金铭牌贴纸 (前后双侧可见)
  for (const sz of [-0.0616, 0.0616]) {
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.185, 0.096), _sg90StickerMat);
    sticker.position.set(0.045, yBase + 0.108, sz);
    if (sz < 0) sticker.rotation.y = Math.PI;
    g.add(sticker);
  }

  const seam1 = new THREE.Mesh(new THREE.BoxGeometry(0.232, 0.004, 0.124), M.servoDark);
  seam1.position.set(0.045, yBase + 0.042, 0);
  const seam2 = seam1.clone();
  seam2.position.y = yBase + 0.186;

  const ears = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.122), M.servoBlue);
  ears.position.set(0.045, yBase + 0.159 + 0.0125, 0);

  // 输出大齿轮圆塔精准位于局部 (0, *, 0) 车身中轴线上！
  const topY = yBase + 0.227;
  const tower1 = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 24), M.servoBlue);
  tower1.position.set(0, topY + 0.02, 0);
  const tower2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 18), M.servoBlue);
  tower2.position.set(0.062, topY + 0.015, 0);
  const spline = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 18), M.nylonWhite);
  spline.position.set(0, topY + 0.052, 0);
  // 机身右侧底部黑色橡胶三线出线护套（1:1 复刻原版 rs() 第 5230 行！）
  const grommet = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.048), MAT.blackPlastic);
  grommet.position.set(0.163, yBase + 0.032, 0);
  g.add(body, seam1, seam2, ears, tower1, tower2, spline, grommet);

  if (sunkenMount) {
    // 两颗将舵机耳朵锁在中层板顶面的小螺丝！
    for (const ex of [-0.093, 0.183]) {
      const sc = buildM3Bolt(0.045);
      sc.scale.setScalar(0.6);
      sc.position.set(ex, 0.026, 0);
      g.add(sc);
    }
  }

  if (withPigtail) {
    const cols = ['#6E3F24', '#D82626', '#F27D16'];
    cols.forEach((hex, i) => {
      const offZ = (i - 1) * 0.013;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.16, yBase + 0.03, offZ),
        new THREE.Vector3(0.21, yBase + 0.014, offZ + 0.04),
        new THREE.Vector3(0.12, yBase + 0.014, offZ + 0.11),
        new THREE.Vector3(-0.08, yBase + 0.014, offZ + 0.11),
      ]);
      g.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 24, 0.0065, 8, false),
          new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.38, clearcoat: 0.4 })
        )
      );
    });
    const plug3p = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.025, 0.052), MAT.headerBlack);
    plug3p.position.set(-0.135, yBase + 0.014, 0.11);
    g.add(plug3p);
  }

  return g;
}

/** 5D. 构造白色尼龙单臂舵盘（带中心花键圆套与黑色轴心锁紧螺丝） */
export function buildServoHornOnly() {
  const g = new THREE.Group();
  const armShape = new THREE.Shape();
  armShape.absarc(0, 0, 0.036, 0, Math.PI, true);
  armShape.lineTo(-0.02, -0.155);
  armShape.absarc(0, -0.155, 0.02, Math.PI, 0, false);
  armShape.lineTo(0.036, 0);
  armShape.closePath();
  for (const hy of [-0.065, -0.095, -0.125, -0.152]) {
    armShape.holes.push(circleHole(0, hy, 0.006));
  }

  const armGeo = new THREE.ExtrudeGeometry(armShape, {
    depth: 0.015,
    bevelEnabled: false,
    curveSegments: 18,
  });
  armGeo.rotateX(Math.PI / 2);
  armGeo.translate(0, 0.024, 0);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.036, 0.024, 20), M.nylonWhite);
  hub.position.y = 0.012;
  const centerScrew = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12),
    MAT.darkSteel
  );
  centerScrew.position.y = 0.026;
  g.add(new THREE.Mesh(armGeo, M.nylonWhite), hub, centerScrew);
  return g;
}

/**
 * 5E. 第 6–10 步整车组装态：下沉嵌装 SG90 + 板下回穿三色舵机线 + 单臂白舵盘 + 双圆孔黑支架 + 倒装引脚朝上 HC-SR04！
 */
export function buildUltrasonicHeadAssembly() {
  const root = new THREE.Group();

  // SG90 垂直沉入中层板开槽：双侧蓝耳朵平贴中层板顶面 (y=0)，机身沉在板下！
  // 注意：25cm 三色扁排线由 RoverScene 在整车空间中以单根 6 阶段连续形变排线 (servoRibbon) 构建，从第 6 步穿孔折叠一直延续至第 8–10 步插入控制板，全程零断开！
  const servo = buildSg90ServoOnly(false, true);
  servo.position.set(0, 0, 0.045);
  servo.userData.subPartId = 'sg90-servo';
  root.add(servo);

  // 可旋转云台头部（严格绕 SG90 白色输出齿轴中心 (0, 0.115, 0.045) 左右摇头！）
  const panHead = new THREE.Group();
  panHead.position.set(0, 0.115, 0.045);

  const horn = buildServoHornOnly();
  horn.userData.subPartId = 'servo-horn';
  panHead.add(horn);

  const bracket = buildSensorBracketOnly();
  bracket.position.set(0, 0.024, -0.075);
  bracket.userData.subPartId = 'sensor-bracket';
  panHead.add(bracket);

  const hcsr = buildHcSr04Only(true);
  hcsr.position.set(0, 0.028, -0.095);
  hcsr.userData.subPartId = 'hc-sr04';
  panHead.add(hcsr);

  root.add(panHead);
  return { root, panHead, servo, horn, bracket, hcsr };
}

/** 6A. 构造 1:1 真实比例空双槽 18650 串联电池盒 (41.5 × 78.0 × 21.5 mm -> 0.415 × 0.780 × 0.215，含槽底白色 + 极标与镀镍螺旋弹簧！) */
export function build18650HolderEmpty(withSideWires = true) {
  const g = new THREE.Group();
  const W = 0.415;
  const L = 0.78;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.016, L), M.holderBlack);
  floor.position.y = 0.008;
  g.add(floor);

  for (const wx of [-W / 2 + 0.01, 0, W / 2 - 0.01]) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(wx === 0 ? 0.018 : 0.02, 0.125, L),
      M.holderBlack
    );
    wall.position.set(wx, 0.07, 0);
    g.add(wall);
  }
  for (const wz of [-L / 2 + 0.018, L / 2 - 0.018]) {
    const endW = new THREE.Mesh(new THREE.BoxGeometry(W, 0.205, 0.036), M.holderBlack);
    endW.position.set(0, 0.1025, wz);
    g.add(endW);
  }

  // 槽底醒目白色 + / - 极性十字标（1:1 还原原版第 7 步空电池盒内部白色 + 号！）
  const slotPol = [
    { cx: -0.103, posZ: -0.24, springZ: 0.35, dir: -1 },
    { cx: 0.103, posZ: 0.24, springZ: -0.35, dir: 1 },
  ];
  for (const sp of slotPol) {
    // 白色 + 十字标
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.003, 0.012), M.gasketWhite);
    p1.position.set(sp.cx, 0.017, sp.posZ);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.003, 0.05), M.gasketWhite);
    p2.position.set(sp.cx, 0.017, sp.posZ);
    // 白色 - 一字标
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.003, 0.012), M.gasketWhite);
    m1.position.set(sp.cx, 0.017, -sp.posZ);
    g.add(p1, p2, m1);

    // 螺旋负极弹簧
    const springPts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const ang = t * 4.5 * Math.PI * 2;
      const r = THREE.MathUtils.lerp(0.048, 0.022, t);
      springPts.push(
        new THREE.Vector3(
          sp.cx + Math.cos(ang) * r,
          0.105 + Math.sin(ang) * r,
          sp.springZ + sp.dir * t * 0.062
        )
      );
    }
    g.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 40, 0.005, 8, false),
        MAT.silverMetal
      )
    );

    const posTab = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.008), MAT.goldPin);
    posTab.position.set(sp.cx, 0.105, -sp.springZ);
    g.add(posTab);
  }

  if (withSideWires) {
    for (const [offX, hex] of [
      [-0.245, '#D82626'],
      [-0.27, '#181C24'],
    ]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.205, 0.05, -0.35),
        new THREE.Vector3(offX, 0.014, -0.28),
        new THREE.Vector3(offX, 0.014, 0.33),
      ]);
      const wm = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 20, 0.0085, 8, false),
        new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.38, clearcoat: 0.4 })
      );
      const tip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045, 0.0045, 0.04, 8),
        MAT.silverMetal
      );
      tip.rotation.x = Math.PI / 2;
      tip.position.set(offX, 0.014, 0.352);
      g.add(wm, tip);
    }
  }

  return g;
}

/** 6B. 构造 1:1 真实比例 18650 动力锂电池 (Ø18.4 × 65.5 mm -> r=0.092, L=0.655，带热缩卷边、正极滚槽、纯白绝缘垫圈与凸起银帽！) */
export function build18650Cell() {
  const g = new THREE.Group();
  const R = 0.092;
  const L = 0.65;

  const prof = [
    new THREE.Vector2(0.076, -L / 2),
    new THREE.Vector2(R, -L / 2 + 0.01),
    new THREE.Vector2(R, L / 2 - 0.072),
    new THREE.Vector2(R - 0.0045, L / 2 - 0.058),
    new THREE.Vector2(R, L / 2 - 0.044),
    new THREE.Vector2(R, L / 2 - 0.01),
    new THREE.Vector2(0.076, L / 2),
  ];
  const sleeveGeo = new THREE.LatheGeometry(prof, 36);
  sleeveGeo.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(sleeveGeo, M.cellBlue));

  for (const ez of [-L / 2 + 0.003, L / 2 - 0.003]) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.081, 0.0105, 12, 32), M.cellBlue);
    lip.position.z = ez;
    g.add(lip);
  }

  const whiteGasket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.079, 0.079, 0.007, 28),
    M.gasketWhite
  );
  whiteGasket.rotation.x = Math.PI / 2;
  whiteGasket.position.z = L / 2 - 0.001;

  const posButton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.036, 0.018, 22),
    MAT.silverMetal
  );
  posButton.rotation.x = Math.PI / 2;
  posButton.position.z = L / 2 + 0.008;

  const negPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.005, 26),
    MAT.silverMetal
  );
  negPlate.rotation.x = Math.PI / 2;
  negPlate.position.z = -L / 2 + 0.001;

  g.add(whiteGasket, posButton, negPlate);
  return g;
}

/** 6C. 组装态：双槽电池盒 + 2 节可单独控制显隐动画的 18650 电芯 */
export function buildPowerAndIndicators() {
  const g = new THREE.Group();
  const holder = build18650HolderEmpty(false);
  holder.userData.subPartId = 'battery-holder';
  g.add(holder);

  const cellL = build18650Cell();
  cellL.rotation.y = Math.PI;
  cellL.position.set(-0.103, 0.108, -0.01);
  cellL.userData.subPartId = 'batteries-18650';

  const cellR = build18650Cell();
  cellR.position.set(0.103, 0.108, 0.01);
  cellR.userData.subPartId = 'batteries-18650';

  g.add(cellL, cellR);
  g.userData.powerParts = { holder, cells: [cellL, cellR] };
  return g;
}

/** 7. 构造真实比例 SS-12D00 面板拨动电源开关 (金属外壳 8.6 × 4.4 × 4.4 mm + 黑色滑柄 + 3 根镀金焊脚) */
export function buildSlideSwitch(scale = 1.0) {
  const g = new THREE.Group();

  for (const px of [-0.022, 0, 0.022]) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.036, 0.008), MAT.goldPin);
    pin.position.set(px, 0.018, 0);
    g.add(pin);
  }

  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.044, 0.046), MAT.blackPlastic);
  lowerBody.position.y = 0.056;
  const silverShell = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.018, 0.05), MAT.silverMetal);
  silverShell.position.y = 0.084;
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.008, 0.052), MAT.silverMetal);
  flange.position.y = 0.094;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.004, 0.024), M.holeBlack);
  slot.position.y = 0.097;
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.042, 0.02), MAT.blackPlastic);
  knob.position.set(-0.012, 0.116, 0);

  g.add(lowerBody, silverShell, flange, slot, knob);
  if (scale !== 1) g.scale.setScalar(scale);
  return g;
}

/**
 * 8. 构造 1:1 真实比例螺丝端子免焊 DC 圆形插头 (总长 37mm = 0.37，宽 10mm = 0.10，高 12mm = 0.12)
 * 默认沿 +X 轴朝向：绿螺丝端子在左 (-X)，黑注塑圆颈在中，5.5×2.1mm 亮银金属圆插头朝右 (+X) 插入控制板左侧 DC 座！
 */
export function buildDcBarrelPlug() {
  const g = new THREE.Group();

  // 绿色双螺丝端子块 (-0.185 .. -0.035)
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.118, 0.102), MAT.greenTerminal);
  block.position.set(-0.11, 0.059, 0);
  g.add(block);

  for (const sz of [-0.0254, 0.0254]) {
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.008, 16),
      MAT.silverMetal
    );
    screw.position.set(-0.125, 0.12, sz);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.003, 0.004), MAT.darkSteel);
    slot.position.set(-0.125, 0.124, sz);
    const entry = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.032, 0.032), M.holeBlack);
    entry.position.set(-0.182, 0.048, sz);
    g.add(screw, slot, entry);
  }
  // 顶面白色 + / - 极性标记
  const plus1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.002, 0.004), M.gasketWhite);
  plus1.position.set(-0.07, 0.119, -0.0254);
  const plus2 = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.002, 0.02), M.gasketWhite);
  plus2.position.set(-0.07, 0.119, -0.0254);
  const minus = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.002, 0.004), M.gasketWhite);
  minus.position.set(-0.07, 0.119, 0.0254);
  g.add(plus1, plus2, minus);

  // 中部黑色注塑圆柱握柄 (-0.035 .. +0.055)
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.05, 0.09, 24),
    MAT.blackGloss
  );
  grip.rotation.z = -Math.PI / 2;
  grip.position.set(0.01, 0.059, 0);
  g.add(grip);

  // 前端 5.5mm 银色金属圆插头 (+0.055 .. +0.145) + 黑色绝缘分界环 + 2.1mm 中心内孔
  const tip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0275, 0.0275, 0.09, 24),
    MAT.silverMetal
  );
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(0.1, 0.059, 0);
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.012, 24),
    MAT.blackPlastic
  );
  ring.rotation.z = -Math.PI / 2;
  ring.position.set(0.125, 0.059, 0);
  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.0105, 16), M.holeBlack);
  bore.rotation.y = Math.PI / 2;
  bore.position.set(0.146, 0.059, 0);
  g.add(tip, ring, bore);

  return g;
}

/** 9. 构造 10mm (Ø0.10) 红色高透环氧圆顶 LED */
export function buildRedLed10mm(layHorizontal = false) {
  const pivot = new THREE.Group();
  const g = new THREE.Group();

  const ledMat = new THREE.MeshPhysicalMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 0.25,
    roughness: 0.12,
    transmission: 0.42,
    transparent: true,
    opacity: 0.92,
  });

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 24), ledMat);
  flange.position.y = 0.075;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.076, 24), ledMat);
  cyl.position.y = 0.118;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    ledMat
  );
  dome.position.y = 0.156;

  const legAnode = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.085, 8),
    MAT.silverMetal
  );
  legAnode.position.set(0.014, 0.032, 0);
  const legCathode = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.066, 8),
    MAT.silverMetal
  );
  legCathode.position.set(-0.014, 0.041, 0);

  g.add(flange, cyl, dome, legAnode, legCathode);

  if (layHorizontal) {
    g.rotation.z = Math.PI / 2;
    g.position.set(0.1, 0.055, 0);
    g.rotation.x = Math.PI / 2;
  }

  pivot.add(g);
  return { group: pivot, ledMat };
}

/** 10. 构造 1:1 真实比例 5V 有源电磁蜂鸣器 (Ø12 × 9.5 mm -> r=0.060, h=0.095) */
export function buildActiveBuzzer() {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.095, 32), MAT.blackGloss);
  body.position.y = 0.055;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0035, 8, 32), MAT.blackGloss);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.102;
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.005, 20), M.holeBlack);
  hole.position.y = 0.1025;
  // 顶面白色 + 十字标
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.002, 0.004), M.gasketWhite);
  p1.position.set(0.034, 0.103, 0);
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.002, 0.016), M.gasketWhite);
  p2.position.set(0.034, 0.103, 0);
  g.add(body, rim, hole, p1, p2);

  for (const px of [-0.038, 0.038]) {
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0035, 0.0035, 0.025, 8),
      MAT.silverMetal
    );
    pin.position.set(px, 0.01, 0);
    g.add(pin);
  }
  return g;
}

/**
 * 11. 第 7 步车旁切割垫台面预焊线束 A：10mm 红 LED + 串联 220Ω 色环电阻 + 热缩套管 + 红/黑半截母头杜邦线！
 * （局部坐标系：经过 benchHarnessesGroup 旋转 ry=-π/2 后，局部 +X 朝车尾 +Z，局部 +Z 朝前景外侧 -X，5 根导线平行零重叠！）
 */
export function buildBenchLedHarness() {
  const g = new THREE.Group();
  const { group: led, ledMat } = buildRedLed10mm(false);
  // 旋转使红色圆顶朝前景外侧 (+Z_local -> -X_world)，引脚朝内侧 (-Z_local) 接 220Ω 电阻后折弯向右 (+X_local)！
  led.rotation.x = Math.PI / 2;
  led.position.set(0.02, 0.055, 0.05);
  g.add(led);

  // 阳极串联 220Ω 色环电阻 + 热缩套管（沿 Z_local 纵向接在 LED 后方）
  const r220 = buildAxialResistor(['#C8242E', '#C8242E', '#6B3E1C', '#E5BD42'], 0.11);
  r220.rotation.y = Math.PI / 2;
  r220.position.set(0.034, 0.022, -0.02);

  const shrinkA = buildHeatShrinkTube(0.055, 0.013);
  shrinkA.rotation.x = Math.PI / 2;
  shrinkA.position.set(0.034, 0.022, -0.09);

  const shrinkB = buildHeatShrinkTube(0.055, 0.013);
  shrinkB.rotation.z = Math.PI / 2;
  shrinkB.position.set(0.075, 0.02, -0.035);
  g.add(r220, shrinkA, shrinkB);

  // 两根平行向右 (+X_local) 延伸的 6.8cm 红/黑半截母头杜邦线 (位于 z_local = -0.10 与 -0.035，绝不与蜂鸣器线重叠！)
  const redLead = buildDupontWire(
    [
      new THREE.Vector3(0.034, 0.022, -0.1),
      new THREE.Vector3(0.14, 0.016, -0.105),
      new THREE.Vector3(0.68, 0.015, -0.105),
    ],
    '#D82626',
    false,
    true
  );
  const blkLead = buildDupontWire(
    [
      new THREE.Vector3(0.006, 0.028, 0.01),
      new THREE.Vector3(0.1, 0.016, -0.038),
      new THREE.Vector3(0.68, 0.015, -0.038),
    ],
    '#1A1E26',
    false,
    true
  );
  g.add(redLead.group, blkLead.group);
  return { group: g, ledMat };
}

/**
 * 12. 第 7 步车旁切割垫台面预焊线束 B：5V 有源蜂鸣器 + (ESP32: TO-92 NPN 三极管 + 1kΩ + 热缩管) + 红/黑/橙母头杜邦线！
 * （平行排布在 z_local = +0.06 .. +0.20 区间，与 LED 双线保持清晰间距，1:1 复刻 final_step_244.png！）
 */
export function buildBenchBuzzerHarness(isEsp32 = true) {
  const g = new THREE.Group();
  const buz = buildActiveBuzzer();
  buz.position.set(0.84, 0, -0.01);
  g.add(buz);

  if (isEsp32) {
    const shrinkPack = buildHeatShrinkTube(0.135, 0.025);
    shrinkPack.rotation.x = Math.PI / 2;
    shrinkPack.rotation.z = 0.22;
    shrinkPack.position.set(0.86, 0.026, 0.12);
    g.add(shrinkPack);

    const redW = buildDupontWire(
      [
        new THREE.Vector3(0.84, 0.02, 0.02),
        new THREE.Vector3(0.74, 0.016, 0.065),
        new THREE.Vector3(0.18, 0.015, 0.065),
      ],
      '#D82626',
      false,
      true
    );
    const blkW = buildDupontWire(
      [
        new THREE.Vector3(0.85, 0.02, 0.14),
        new THREE.Vector3(0.74, 0.016, 0.13),
        new THREE.Vector3(0.15, 0.015, 0.13),
      ],
      '#1A1E26',
      false,
      true
    );
    const orgW = buildDupontWire(
      [
        new THREE.Vector3(0.87, 0.02, 0.17),
        new THREE.Vector3(0.75, 0.016, 0.195),
        new THREE.Vector3(0.22, 0.015, 0.195),
      ],
      '#F27D16',
      false,
      true
    );
    g.add(redW.group, blkW.group, orgW.group);
  } else {
    const redW = buildDupontWire(
      [
        new THREE.Vector3(0.84, 0.02, 0.02),
        new THREE.Vector3(0.72, 0.016, 0.075),
        new THREE.Vector3(0.18, 0.015, 0.075),
      ],
      '#D82626',
      false,
      true
    );
    const blkW = buildDupontWire(
      [
        new THREE.Vector3(0.82, 0.02, 0.04),
        new THREE.Vector3(0.72, 0.016, 0.14),
        new THREE.Vector3(0.18, 0.015, 0.14),
      ],
      '#1A1E26',
      false,
      true
    );
    g.add(redW.group, blkW.group);
  }

  return g;
}

/** 13. 第 1–3 步切割垫微距展示：16× M3 空心六角黄铜柱 (8×25mm + 4×15mm + 4×10mm) */
export function buildStandoffKitKnolling() {
  const g = new THREE.Group();
  const s25 = [];
  const s15 = [];
  const s10 = [];

  const items = [
    { x: -0.24, y: 0.029, len: 0.25, z0: -0.125, arr: s25 },
    { x: -0.17, y: 0.029, len: 0.25, z0: -0.125, arr: s25 },
    { x: -0.1, y: 0.029, len: 0.25, z0: -0.125, arr: s25 },
    { x: -0.03, y: 0.029, len: 0.25, z0: -0.125, arr: s25 },
    { x: 0.04, y: 0.029, len: 0.25, z0: -0.125, arr: s25 },
    { x: 0.11, y: 0.029, len: 0.15, z0: -0.025, arr: s15 },
    { x: 0.18, y: 0.029, len: 0.15, z0: -0.025, arr: s15 },
    { x: 0.25, y: 0.029, len: 0.1, z0: 0.025, arr: s10 },
    { x: -0.205, y: 0.08, len: 0.25, z0: -0.125, arr: s25 },
    { x: -0.135, y: 0.08, len: 0.25, z0: -0.125, arr: s25 },
    { x: -0.065, y: 0.08, len: 0.25, z0: -0.125, arr: s25 },
    { x: 0.005, y: 0.08, len: 0.15, z0: -0.025, arr: s15 },
    { x: 0.075, y: 0.08, len: 0.15, z0: -0.025, arr: s15 },
    { x: 0.145, y: 0.08, len: 0.1, z0: 0.025, arr: s10 },
    { x: 0.215, y: 0.08, len: 0.1, z0: 0.025, arr: s10 },
    { x: 0.32, y: 0.029, len: 0.1, z0: 0.025, arr: s10 },
  ];

  for (const it of items) {
    const st = buildHexStandoff(it.len);
    st.rotation.x = Math.PI / 2;
    st.position.set(it.x, it.y, it.z0);
    g.add(st);
    it.arr.push(st);
  }
  g.userData.standoffPieces = { s25, s15, s10 };
  return g;
}

/** 14. 多圈盘绕红/黑连接线圈 + 镀锡银线头 */
export function buildHookupWireCoils() {
  const g = new THREE.Group();
  for (const c of [
    { cx: -0.08, cz: -0.13, hex: '#D82626' },
    { cx: 0.05, cz: 0.16, hex: '#181E26' },
  ]) {
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const a = t * 2.4 * Math.PI * 2;
      const r = 0.125 + Math.sin(t * Math.PI * 3) * 0.007;
      pts.push(
        new THREE.Vector3(c.cx + Math.cos(a) * r, 0.012 + t * 0.014, c.cz + Math.sin(a) * r)
      );
    }
    const last = pts[pts.length - 1];
    pts.push(new THREE.Vector3(last.x + 0.05, 0.014, last.z + 0.032));
    const wm = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 68, 0.009, 8, false),
      new THREE.MeshPhysicalMaterial({ color: c.hex, roughness: 0.38, clearcoat: 0.4 })
    );
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, 0.035, 8),
      MAT.silverMetal
    );
    tip.rotation.z = Math.PI / 2;
    tip.rotation.y = -0.55;
    tip.position.set(last.x + 0.066, 0.014, last.z + 0.042);
    g.add(wm, tip);
  }
  return g;
}

/** 15. 20× 母对母彩虹杜邦排线 (15 cm = 1.50，支持按步骤隐藏已剪用的排线根数！) */
export function buildDupontRibbon20() {
  const g = new THREE.Group();
  const rainbow10 = [
    '#6B3E26',
    '#D82626',
    '#EA580C',
    '#EAB308',
    '#16A34A',
    '#2563EB',
    '#7C3AED',
    '#64748B',
    '#F1F5F9',
    '#1E293B',
  ];
  const pitchZ = 0.028;
  const startZ = -((20 - 1) * pitchZ) / 2;
  const wireLen = 1.25;
  const wires = [];

  for (let i = 0; i < 20; i++) {
    const z = startZ + i * pitchZ;
    const row = new THREE.Group();
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0085, 0.0085, wireLen, 8),
      new THREE.MeshPhysicalMaterial({
        color: rainbow10[i % 10],
        roughness: 0.36,
        clearcoat: 0.4,
      })
    );
    wire.rotation.z = Math.PI / 2;
    wire.position.set(0, 0.013, z);
    row.add(wire);

    for (const px of [-(wireLen / 2 + 0.062), wireLen / 2 + 0.062]) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.025, 0.025), MAT.headerBlack);
      h.position.set(px, 0.013, z);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.004, 0.01), MAT.silverMetal);
      win.position.set(px, 0.026, z);
      row.add(h, win);
    }
    g.add(row);
    wires.push(row);
  }
  g.userData.jumperRows = wires;
  return g;
}

/** 16A. ESP32 专属：1 kΩ + 2 kΩ 色环电阻对 */
export function buildEsp32DividerPair() {
  const g = new THREE.Group();
  const r1k = buildAxialResistor(['#6B3E1C', '#111827', '#C8242E', '#E5BD42'], 0.18);
  r1k.position.set(0, 0.016, -0.032);
  const r2k = buildAxialResistor(['#C8242E', '#111827', '#C8242E', '#E5BD42'], 0.18);
  r2k.position.set(0, 0.016, 0.032);
  g.add(r1k, r2k);
  return g;
}

/** 16B. ESP32 专属：TO-92 NPN 三极管 + 1 kΩ 基极电阻 */
export function buildEsp32NpnKit() {
  const g = new THREE.Group();
  const r1k = buildAxialResistor(['#6B3E1C', '#111827', '#C8242E', '#E5BD42'], 0.18);
  r1k.position.set(-0.07, 0.016, 0.015);

  const npn = buildTo92Transistor(0.085);
  npn.rotation.z = Math.PI * 0.43;
  npn.rotation.y = -0.35;
  npn.position.set(0.1, 0.028, -0.015);
  g.add(r1k, npn);
  return g;
}
