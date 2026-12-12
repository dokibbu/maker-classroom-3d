import * as THREE from 'three';
import {
  CTRL_MOUNT_HOLES_LOCAL,
  MAT,
  buildAxialResistor,
  buildAxisAlignedDupontSocket,
  buildHeatShrinkTube,
  buildHexStandoff,
  buildLaserAcrylicPlate,
  buildM3Bolt,
  buildM3Screw,
  buildPinHeaderRow,
  buildScrewTerminal,
  buildSilkscreenPcb,
  buildTo92Transistor,
  circleHole,
  createAcrylicFillMaterial,
  createAcrylicWallMaterial,
  roundedRectShape,
  slotHole,
} from './PartBuilders.js';

/**
 * 第 01 课《家用智能恒湿加湿器》v5.0 — 1:1 真实毫米级同轴无穿模 CAD 零件库
 * 严格统一物理比例尺：1 Three.js unit = 100 mm (0.1 = 10 mm, 0.01 = 1 mm)
 *
 * 单一真相坐标系 (HUMIDIFIER_COORDS)：
 * - X 轴：-X 左侧喷雾与功率区，+X 右侧主控与背风外探传感区
 * - Y 轴：橡胶防滑脚垫触地 y = 0.000
 * - Z 轴：+Z 正面 (OLED 显示屏 & 按键朝向观众)，-Z 背面 (Type-C 供电 & 开关)
 */
export const HUMIDIFIER_COORDS = {
  plateW: 1.60,
  plateD: 1.32,
  plateCornerR: 0.20,
  plateThick: 0.036, // 3.6 mm 倒角激光亚克力

  footHeight: 0.020,
  bottomDeckY: 0.020,
  bottomTopY: 0.056,

  tankH: 0.580,       // 58 mm 下层水箱高
  midDeckY: 0.636,    // 0.056 + 0.580
  midTopY: 0.672,     // 0.636 + 0.036

  upperH: 0.520,      // 52 mm 上层电子舱高
  topDeckY: 1.192,    // 0.672 + 0.520
  topTopY: 1.228,     // 1.192 + 0.036

  ctrlPcbY: 0.772,    // 10 mm 铜柱 (0.672 -> 0.772) 架高主控防潮绝缘

  // 4 颗四角同轴 M3 立柱 (底板 <-> 58mm铜柱 <-> 干湿隔板 <-> 52mm铜柱 <-> 喷雾顶盖)
  cornerStandoffs: [
    [-0.69, -0.55],
    [0.69, -0.55],
    [-0.69, 0.55],
    [0.69, 0.55],
  ],

  // 底部 4 颗橡胶防滑脚垫
  rubberFeet: [
    [-0.58, -0.46],
    [0.58, -0.46],
    [-0.58, 0.46],
    [0.58, 0.46],
  ],

  // 350 mL 圆角高透水箱外形（与四角铜柱保持 11.5 mm 安全净空）
  tankW: 1.28,
  tankD: 1.00,
  tankR: 0.18,
  tankWall: 0.024,

  // 左侧喷雾核心轴心 (棉棒 + 304 弹簧 + 密封烟囱 + 20mm 压电雾化片 + 8珠 WS2812 灯环)
  nozzlePos: { x: -0.45, z: 0.10 },
  piezoSlot: { x: -0.35, z: 0.30 }, // 顶盖压电片引线连续下穿槽
  rgbSlot: { x: -0.27, z: 0.02 },   // 顶盖灯环 3 芯排线连续下穿槽

  // 干湿隔板左侧功率区
  driverPos: { x: -0.42, z: 0.43 }, // 108kHz LC 谐振驱动小板
  mosfetPos: { x: -0.42, z: -0.38 }, // D4184 MOSFET 功率开关
  waterProbePos: { x: -0.57, z: -0.13 }, // 浸水镀金水位传感器槽位

  // 右侧主控区 (旋转 180°：USB/DC 口朝右外侧 +X，前排排针朝 +Z 面向观众！)
  ctrlCenter: { x: 0.18, z: -0.02 },
  ctrlStandoffs: CTRL_MOUNT_HOLES_LOCAL.map(([lx, lz]) => [0.18 - lx, -0.02 - lz]),

  // 顶盖右侧全景接线天窗（完整避开所有主控排针与杜邦插头）
  skylight: { cx: 0.21, cz: -0.02, w: 0.86, h: 0.78, r: 0.08 },

  // 正面人机交互区 (+Z 面向观众)
  oledPos: { x: 0.16, z: 0.49 },
  buttonPos: { x: 0.50, z: 0.49 },

  // 背面供电与报警区 (-Z)
  typecPos: { x: 0.02, z: -0.52 },
  switchPos: { x: 0.30, z: -0.52 },
  buzzerPos: { x: 0.52, z: -0.49 },

  // 右外侧背风 DHT22 温湿度计（正常位 vs 第 10 步故障实验位）
  dhtNormalPos: { x: 0.91, y: 0.78, z: -0.24 },
  dhtFaultPos: { x: -0.45, y: 1.40, z: -0.04 },
};

/** 生成微颗粒硫化橡胶粗糙度贴图（用于防滑脚垫与雾化片硅胶密封圈，对齐 SOP Gate #8） */
let _rubberMatCache = null;
function getMicroGrainRubberMat() {
  if (_rubberMatCache) return _rubberMatCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#D4D4D4';
  ctx.fillRect(0, 0, 256, 256);
  let s = 97;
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

/** 构造激光切割光学亚克力底座板 / 干湿隔离中隔板 / 天窗顶盖板 */
export function buildHumidifierDeck(kind = 'bottom') {
  const { plateW, plateD, plateCornerR, plateThick, cornerStandoffs, ctrlStandoffs, nozzlePos, waterProbePos, piezoSlot, rgbSlot, skylight } = HUMIDIFIER_COORDS;
  const shape = roundedRectShape(plateW, plateD, plateCornerR);

  // 四角同轴 M3 通孔 (Ø3.4 mm)
  for (const [cx, cz] of cornerStandoffs) {
    shape.holes.push(circleHole(cx, cz, 0.017));
  }

  if (kind === 'bottom') {
    // 底部四个橡胶脚垫定位小孔 + 水箱中央限位浅槽孔
    shape.holes.push(circleHole(nozzlePos.x, nozzlePos.z, 0.022));
  } else if (kind === 'mid') {
    // 中央吸水棉棒与烟囱导孔 (Ø17 mm)
    shape.holes.push(circleHole(nozzlePos.x, nozzlePos.z, 0.085));
    // 水位传感器垂直浸水密封长槽 (4 × 19 mm)
    shape.holes.push(slotHole(waterProbePos.x, waterProbePos.z, 0.034, 0.19, 0.014));
    // 主控板 4 颗 10mm 铜柱严格同轴 M3 孔
    for (const [cx, cz] of ctrlStandoffs) {
      shape.holes.push(circleHole(cx, cz, 0.017));
    }
    // 后部走线整理长槽
    shape.holes.push(slotHole(-0.18, -0.34, 0.06, 0.14, 0.025));
    shape.holes.push(slotHole(-0.18, 0.36, 0.06, 0.14, 0.025));
  } else if (kind === 'top') {
    // 顶部喷雾口 (Ø20 mm)
    shape.holes.push(circleHole(nozzlePos.x, nozzlePos.z, 0.102));
    // 压电片红黑双线穿线槽
    shape.holes.push(slotHole(piezoSlot.x, piezoSlot.z, 0.072, 0.036, 0.014));
    // WS2812 灯环 3 芯穿线槽
    shape.holes.push(slotHole(rgbSlot.x, rgbSlot.z, 0.048, 0.076, 0.018));
    // 右侧全景接线天窗（完整露空主控与所有排针，零遮挡、零穿模！）
    shape.holes.push(slotHole(skylight.cx, skylight.cz, skylight.w, skylight.h, skylight.r));
  }

  const deck = buildLaserAcrylicPlate(shape, plateThick);

  if (kind === 'bottom') {
    // 底座下方 4 颗微颗粒橡胶防滑脚垫 (y = -0.020 .. 0)
    const rubberMat = getMicroGrainRubberMat();
    const footGeo = new THREE.CylinderGeometry(0.056, 0.062, 0.020, 22);
    for (const [fx, fz] of HUMIDIFIER_COORDS.rubberFeet) {
      const foot = new THREE.Mesh(footGeo, rubberMat);
      foot.position.set(fx, -0.010, fz);
      deck.add(foot);
    }
  }
  return deck;
}

/** 构造 350 mL 高透圆角储水箱（含透明动态水位液柱与激光刻度标尺） */
export function buildWaterTankAssembly() {
  const g = new THREE.Group();
  const { tankW, tankD, tankR, tankWall, tankH } = HUMIDIFIER_COORDS;

  // 1. 透明水箱底部封底板 (2.5 mm)
  const botShape = roundedRectShape(tankW, tankD, tankR);
  const botPlate = buildLaserAcrylicPlate(botShape, 0.024);
  g.add(botPlate);

  // 2. 高透中空圆角矩形水箱立壁 (DoubleSide, depthWrite: false, 无圆孔伪影)
  const wallShape = roundedRectShape(tankW, tankD, tankR);
  const innerPath = roundedRectShape(tankW - tankWall * 2, tankD - tankWall * 2, tankR - tankWall);
  wallShape.holes.push(innerPath);

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: tankH - 0.024,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 1,
    curveSegments: 24,
  });
  wallGeo.rotateX(Math.PI / 2);
  wallGeo.translate(0, tankH, 0);

  const glassBodyMat = new THREE.MeshPhysicalMaterial({
    color: '#F4FAFF',
    roughness: 0.04,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.6,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  glassBodyMat.userData = { isAcrylicFill: true };
  const glassRimMat = createAcrylicWallMaterial();

  const wallMesh = new THREE.Mesh(wallGeo, [glassRimMat, glassBodyMat]);
  wallMesh.userData.noShadow = true;
  wallMesh.castShadow = false;
  wallMesh.receiveShadow = false;
  wallMesh.renderOrder = 3;
  g.add(wallMesh);

  // 3. 外壁正面高清水位刻度激光蚀刻丝印贴片 (MAX 350mL / 50% / MIN 15%)
  const gaugeC = document.createElement('canvas');
  gaugeC.width = 256;
  gaugeC.height = 512;
  const gctx = gaugeC.getContext('2d');
  gctx.clearRect(0, 0, 256, 512);
  gctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  gctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  gctx.lineWidth = 5;
  gctx.font = 'bold 28px monospace';
  const marks = [
    { y: 78, lbl: 'MAX 350mL', color: '#0284C7' },
    { y: 240, lbl: '50% 175mL', color: '#334155' },
    { y: 416, lbl: 'MIN 15%', color: '#DC2626' },
  ];
  for (const m of marks) {
    gctx.strokeStyle = m.color;
    gctx.fillStyle = m.color;
    gctx.beginPath();
    gctx.moveTo(18, m.y);
    gctx.lineTo(74, m.y);
    gctx.stroke();
    gctx.fillText(m.lbl, 86, m.y + 10);
  }
  const gaugeTex = new THREE.CanvasTexture(gaugeC);
  gaugeTex.colorSpace = THREE.SRGBColorSpace;
  const gaugeMat = new THREE.MeshBasicMaterial({
    map: gaugeTex,
    transparent: true,
    depthWrite: false,
  });
  const gaugePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.52), gaugeMat);
  gaugePlane.position.set(0.36, tankH * 0.52, tankD / 2 + 0.004);
  gaugePlane.userData.noShadow = true;
  gaugePlane.renderOrder = 4;
  g.add(gaugePlane);

  // 4. 动态透蓝水体（按 waterPct 0..1 沿 Y 轴缩放高度，带弯月高光顶面）
  const waterShape = roundedRectShape(tankW - tankWall * 2 - 0.012, tankD - tankWall * 2 - 0.012, tankR - tankWall - 0.006);
  const maxWaterH = tankH - 0.085;
  const waterGeo = new THREE.ExtrudeGeometry(waterShape, {
    depth: maxWaterH,
    bevelEnabled: false,
    curveSegments: 20,
  });
  waterGeo.rotateX(Math.PI / 2);
  waterGeo.translate(0, maxWaterH, 0);

  const waterSideMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
    clearcoat: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const waterTopMat = new THREE.MeshPhysicalMaterial({
    color: '#7DD3FC',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.12,
    roughness: 0.04,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const waterMesh = new THREE.Mesh(waterGeo, [waterTopMat, waterSideMat]);
  waterMesh.position.y = 0.028;
  waterMesh.userData.noShadow = true;
  waterMesh.castShadow = false;
  waterMesh.renderOrder = 1;
  g.add(waterMesh);

  g.userData.waterMesh = waterMesh;
  g.userData.waterTopMat = waterTopMat;
  g.userData.waterSideMat = waterSideMat;
  g.userData.setWaterPct = (pct) => {
    const p = THREE.MathUtils.clamp(pct / 100, 0.02, 1.0);
    waterMesh.scale.y = p;
    waterMesh.visible = pct > 1;
  };
  g.userData.setWaterPct(78);

  return g;
}

/** 构造 304 不锈钢螺旋顶紧弹簧 + 开槽亚克力导流套管 + 白色纤维吸水棉棒 + 上层密封烟囱管 */
export function buildCottonWickAssembly(includeUpperChimney = true) {
  const g = new THREE.Group();

  // 1. 管底 304 不锈钢螺旋压缩弹簧 (y = 0.008 .. 0.145)
  const springPts = [];
  const turns = 6.5;
  const segs = 90;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = u * Math.PI * 2 * turns;
    springPts.push(new THREE.Vector3(Math.cos(ang) * 0.036, 0.010 + u * 0.135, Math.sin(ang) * 0.036));
  }
  const springCurve = new THREE.CatmullRomCurve3(springPts);
  const springMesh = new THREE.Mesh(
    new THREE.TubeGeometry(springCurve, 96, 0.0055, 8, false),
    MAT.silverMetal
  );
  g.add(springMesh);

  // 2. 白色高密度微孔纤维棉棒 (Ø8.4 mm, y = 0.085 .. 1.158 严丝合缝顶紧顶部雾化片背面!)
  const wickCanvas = document.createElement('canvas');
  wickCanvas.width = 128;
  wickCanvas.height = 256;
  const wctx = wickCanvas.getContext('2d');
  wctx.fillStyle = '#F8FAFC';
  wctx.fillRect(0, 0, 128, 256);
  wctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  wctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 6) {
    wctx.beginPath();
    wctx.moveTo(0, y);
    wctx.lineTo(128, y + 3);
    wctx.stroke();
  }
  const wickTex = new THREE.CanvasTexture(wickCanvas);
  wickTex.wrapS = THREE.RepeatWrapping;
  wickTex.wrapT = THREE.RepeatWrapping;
  const wickMat = new THREE.MeshStandardMaterial({
    color: '#F4F7FA',
    map: wickTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const wickLen = includeUpperChimney ? 1.075 : 0.56;
  const wickMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, wickLen, 20), wickMat);
  wickMesh.position.y = 0.085 + wickLen / 2;
  g.add(wickMesh);

  // 3. 下层透明亚克力吸水导流套管 (y = 0.015 .. 0.580)
  const sleeveMat = createAcrylicFillMaterial();
  const sleeveRimMat = createAcrylicWallMaterial();
  const lowerSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, 0.565, 22, 1, true),
    sleeveMat
  );
  lowerSleeve.position.y = 0.015 + 0.565 / 2;
  lowerSleeve.userData.noShadow = true;
  lowerSleeve.renderOrder = 2;
  g.add(lowerSleeve);

  // 套管底部不锈钢滤水卡环
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 10, 24), MAT.silverMetal);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.020;
  g.add(collar);

  // 4. 上层干湿隔绝垂直透明雾化烟囱护管 (y = 0.616 .. 1.136，独立子节点方便第 3 步单独显隐)
  if (includeUpperChimney) {
    const upperGroup = new THREE.Group();
    const chimneyWall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.086, 0.520, 24, 1, true),
      sleeveMat
    );
    chimneyWall.position.y = 0.616 + 0.260;
    chimneyWall.userData.noShadow = true;
    chimneyWall.renderOrder = 2;

    // 上下白色硅胶水密防漏法兰圈
    for (const ry of [0.624, 1.128]) {
      const flange = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 12, 24), sleeveRimMat);
      flange.rotation.x = Math.PI / 2;
      flange.position.y = ry;
      upperGroup.add(flange);
    }
    upperGroup.add(chimneyWall);
    g.add(upperGroup);
    g.userData.upperChimney = upperGroup;
  }

  return g;
}

/** 构造 20 mm 108kHz 微孔压电陶瓷雾化片 + 微颗粒黑色硅胶密封圈 */
export function buildPiezoAtomizerDisc() {
  const g = new THREE.Group();

  // 1. 黑色微颗粒减振防水硅胶密封圈 (外径 23 mm, 内径 16 mm)
  const rubberMat = getMicroGrainRubberMat();
  const gasketShape = new THREE.Shape();
  gasketShape.absarc(0, 0, 0.115, 0, Math.PI * 2, false);
  gasketShape.holes.push(circleHole(0, 0, 0.082));
  const gasketGeo = new THREE.ExtrudeGeometry(gasketShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 28,
  });
  gasketGeo.rotateX(Math.PI / 2);
  gasketGeo.translate(0, 0.024, 0);
  const gasket = new THREE.Mesh(gasketGeo, rubberMat);
  g.add(gasket);

  // 2. 底部白色压电陶瓷振环 (PZT 陶瓷)
  const ceramic = new THREE.Mesh(
    new THREE.CylinderGeometry(0.096, 0.096, 0.008, 28),
    MAT.whitePlastic
  );
  ceramic.position.y = 0.008;
  g.add(ceramic);

  // 3. 顶部 20 mm 拉丝黄铜电极片 + 中心 600 微孔银色微拱雾化网膜
  const discCanvas = document.createElement('canvas');
  discCanvas.width = 512;
  discCanvas.height = 512;
  const ctx = discCanvas.getContext('2d');
  // 金属黄铜外环
  const grad = ctx.createRadialGradient(256, 256, 70, 256, 256, 250);
  grad.addColorStop(0, '#E2E8F0');
  grad.addColorStop(0.36, '#CBD5E1');
  grad.addColorStop(0.38, '#F8FAFC');
  grad.addColorStop(0.66, '#E9BF5F');
  grad.addColorStop(1, '#C59B38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  // 中心微孔阵列纹理
  ctx.fillStyle = '#475569';
  for (let r = 10; r <= 76; r += 11) {
    const cnt = Math.max(6, Math.round((r / 11) * 6));
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const discTex = new THREE.CanvasTexture(discCanvas);
  discTex.colorSpace = THREE.SRGBColorSpace;
  const discTopMat = new THREE.MeshStandardMaterial({
    map: discTex,
    metalness: 0.9,
    roughness: 0.22,
  });

  const brassPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.092, 0.005, 28),
    [MAT.brass, discTopMat, MAT.whitePlastic]
  );
  brassPlate.position.y = 0.015;
  g.add(brassPlate);

  // 中心微凸起不锈钢微孔穹顶
  const microDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.35),
    MAT.silverMetal
  );
  microDome.scale.set(1, 0.32, 1);
  microDome.position.y = 0.008;
  g.add(microDome);

  // 侧边红黑焊锡点
  for (const [sx, sz] of [[0.055, 0.068], [0.072, 0.052]]) {
    const solder = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), MAT.silverMetal);
    solder.position.set(sx, 0.018, sz);
    g.add(solder);
  }

  return g;
}

/** 构造 108kHz LC 谐振超声波雾化驱动小板 (34 × 22 mm, 1024px 铜箔丝印 + 升压磁环电感 + PH2.0 白色插座) */
export function buildAtomizerDriverPcb() {
  const g = new THREE.Group();
  const pcb = buildSilkscreenPcb(
    0.34,
    0.22,
    0.016,
    '#0F6E52',
    (ctx, w, h) => {
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 28px monospace';
      ctx.fillText('108kHz ULTRASONIC', 46, 56);
      ctx.font = 'bold 22px monospace';
      ctx.fillStyle = '#FDE047';
      ctx.fillText('LC DRIVER 5V', 46, 94);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('PH2.0 OUT', w - 260, 56);
      ctx.fillText('5V+   GND', 52, h - 28);
    },
    {
      edgeHex: '#094E3A',
      traceColor: 'rgba(150, 235, 200, 0.22)',
      traceSeed: 41,
    }
  );
  g.add(pcb);

  // 升压高频磁环电感 + 漆包铜线圈
  const coilCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.052, 20),
    MAT.matteChip
  );
  coilCore.position.set(-0.075, 0.042, -0.01);
  const coilBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.046, 0.022, 20),
    new THREE.MeshStandardMaterial({ color: '#B45309', metalness: 0.78, roughness: 0.28 })
  );
  coilBand.position.set(-0.075, 0.042, -0.01);
  g.add(coilCore, coilBand);

  // 108kHz 驱动 SOP-8 IC 芯片 + 贴片电容 + 蓝色指示灯
  const ic = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 0.046), MAT.matteChip);
  ic.position.set(0.02, 0.024, 0.01);
  const statusLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.010, 0.014),
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.5,
      roughness: 0.25,
    })
  );
  statusLed.position.set(0.02, 0.021, -0.068);
  g.add(ic, statusLed);
  g.userData.statusLedMat = statusLed.material;

  // 右后侧白色 PH2.0 2P 防呆输出插座 (接收来自顶部压电雾化片的连续双线！)
  const phSock = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.056, 0.052), MAT.whitePlastic);
  phSock.position.set(0.088, 0.044, -0.062);
  const phSlot = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.026, 0.032), MAT.darkBore);
  phSlot.position.set(0.088, 0.062, -0.062);
  g.add(phSock, phSlot);

  // 左侧 2P 蓝色 5V 输入螺丝端子（接收来自 MOSFET OUT+/OUT- 的大电流导线）
  const inTerm = buildScrewTerminal(2, 0.0508, false);
  inTerm.rotation.y = Math.PI; // 螺孔朝向 -Z（正对后方 MOSFET！）
  inTerm.position.set(-0.09, 0.016, -0.078);
  g.add(inTerm);

  return g;
}

/** 构造 D4184 双场效应管逻辑电平 MOSFET 功率电子开关模块 (34 × 22 mm) */
export function buildMosfetModule() {
  const g = new THREE.Group();
  const pcb = buildSilkscreenPcb(
    0.34,
    0.22,
    0.016,
    '#1D4ED8',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('D4184 MOSFET', 220, 56);
      ctx.font = 'bold 20px monospace';
      ctx.fillStyle = '#FDE047';
      ctx.fillText('VIN+  VIN-', 38, 44);
      ctx.fillText('OUT+  OUT-', 38, h - 24);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillText('PWM', w - 120, h * 0.45);
      ctx.fillText('GND', w - 120, h * 0.68);
    },
    {
      edgeHex: '#1E3A8A',
      traceColor: 'rgba(147, 197, 253, 0.25)',
      traceSeed: 53,
    }
  );
  g.add(pcb);

  // 后侧 (-Z) 蓝色 2P 电源输入端子 (VIN+ / VIN-)
  const vinTerm = buildScrewTerminal(2, 0.0508, false);
  vinTerm.position.set(-0.085, 0.016, -0.074);
  g.add(vinTerm);

  // 前侧 (+Z) 蓝色 2P 负载输出端子 (OUT+ / OUT- 面向前方雾化驱动板)
  const outTerm = buildScrewTerminal(2, 0.0508, false);
  outTerm.rotation.y = Math.PI;
  outTerm.position.set(-0.085, 0.016, 0.074);
  g.add(outTerm);

  // 两颗并联 TO-252 (DPAK) D4184 黑色功率 MOSFET + 金属散热片
  for (const mz of [-0.036, 0.036]) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.008, 0.056), MAT.silverMetal);
    tab.position.set(0.028, 0.020, mz);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.022, 0.052), MAT.matteChip);
    chip.position.set(0.024, 0.030, mz);
    g.add(tab, chip);
  }

  // 触发状态绿灯
  const trigLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.010, 0.014),
    new THREE.MeshStandardMaterial({
      color: '#22C55E',
      emissive: '#16A34A',
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  trigLed.position.set(0.09, 0.021, -0.056);
  g.add(trigLed);
  g.userData.trigLedMat = trigLed.material;

  // 右侧 (+X) 2 针竖直信号排针 (SIG / GND，位于 local x = +0.132, z = ±0.0127)
  const sigPins = buildPinHeaderRow(2, 0.0254, 'black', true);
  sigPins.rotation.y = Math.PI / 2;
  sigPins.position.set(0.132, 0.016, 0.012);
  g.add(sigPins);

  return g;
}

/** 构造浸水式镀金水位传感器 (18 × 46 mm 竖直红色 PCB，下半部平行镀金感应梳，顶部 3 针排针) */
export function buildWaterLevelProbe() {
  const g = new THREE.Group();
  // 本地 Y: 0 在最底端（水箱底部上方），+Y 向上，顶部 y = 0.56 在干区！
  const w = 0.16;
  const h = 0.52;
  const thick = 0.016;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 768;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(0, 0, 256, 768);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 748);

  // 顶部丝印文字与三针标注
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WATER LVL', 128, 74);
  ctx.fillStyle = '#FDE047';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('S   +   -', 128, 122);

  // 下半部 10 条平行浸金感应铜箔梳
  for (let i = 0; i < 10; i++) {
    const gx = 28 + i * 21.5;
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(gx, 210, 11, 520);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.44, metalness: 0.25 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: '#7F1D1D', roughness: 0.65 });

  // 注意 Box 厚度沿 X 轴 (thick)，宽度沿 Z 轴 (w)，高度沿 Y 轴 (h) -> 左右面 (+X/-X) 展示镀金梳！
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(thick, h, w),
    [faceMat, faceMat, edgeMat, edgeMat, edgeMat, edgeMat]
  );
  board.position.y = h / 2;
  g.add(board);

  // 干区放大三极管 + 红色贴片电源灯
  const q1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.024), MAT.matteChip);
  q1.position.set(0.014, h - 0.075, 0.025);
  const pLed = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.018, 0.012), MAT.smdLedRed);
  pLed.position.set(0.012, h - 0.075, -0.032);
  g.add(q1, pLed);

  // 顶部 3 针向上镀金排针 (沿 Z 轴排列：S=-0.0254, V=0, G=+0.0254，底座 y = h)
  const hdr = buildPinHeaderRow(3, 0.0254, 'black', true);
  hdr.rotation.y = Math.PI / 2;
  hdr.position.set(0, h, 0);
  g.add(hdr);

  return g;
}

/** 构造 0.96" I²C SSD1306 OLED 显示屏模块 + 25° 仰角透明亚克力前支架 + 实时刷新动态屏幕画布 */
export function buildOledWithCradle() {
  const g = new THREE.Group();

  // 1. 25° 仰角激光切割透明亚克力前支架 (底面 y = 0)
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

  // 2. 倾斜屏幕装配体 (仰角 24° 朝向观众 +Z)
  const screenPivot = new THREE.Group();
  screenPivot.position.set(0, 0.155, 0.008);
  screenPivot.rotation.x = -0.42; // 略微仰视 24°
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
      ctx.fillText('0.96" SSD1306 I2C', w / 2, h - 32);
    },
    {
      edgeHex: '#1E3A8A',
      traceColor: 'rgba(147, 197, 253, 0.25)',
      traceSeed: 73,
    }
  );
  // buildSilkscreenPcb 顶面在 +Y，旋转 +90° 绕 X 使正面丝印朝向观众 +Z！
  pcb.rotation.x = Math.PI / 2;
  pcb.position.z = -0.008;
  screenPivot.add(pcb);

  // 黑色玻璃边框
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.252, 0.162, 0.014), MAT.blackGloss);
  bezel.position.set(0, -0.012, 0.008);
  screenPivot.add(bezel);

  // 动态 OLED CanvasTexture (256 × 128 蓝白双色自发光点阵)
  const oledCanvas = document.createElement('canvas');
  oledCanvas.width = 256;
  oledCanvas.height = 128;
  const octx = oledCanvas.getContext('2d');
  const oledTex = new THREE.CanvasTexture(oledCanvas);
  oledTex.colorSpace = THREE.SRGBColorSpace;
  const oledScreenMat = new THREE.MeshBasicMaterial({ map: oledTex });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.228, 0.118), oledScreenMat);
  screenMesh.position.set(0, -0.012, 0.016);
  screenPivot.add(screenMesh);

  // 顶部 4 针向后排针 (GND, VCC, SCL, SDA 沿局部 X 排列: -0.0381, -0.0127, +0.0127, +0.0381)
  const hdr = buildPinHeaderRow(4, 0.0254, 'black', true);
  hdr.rotation.x = -Math.PI / 2; // 金针朝背面 (-Z) 伸出，方便背接 4 根 I²C 杜邦母头！
  hdr.position.set(0, 0.106, -0.012);
  screenPivot.add(hdr);

  // 提供实时画屏 API（第 10 步实测逐帧同步真实状态！）
  const drawOled = ({ rh = 44.0, target = 55, waterPct = 78, mode = 3, mistOn = false, alarm = false } = {}) => {
    octx.fillStyle = '#060A14';
    octx.fillRect(0, 0, 256, 128);

    // 顶部黄色状态栏 (经典黄蓝双色 SSD1306 分区)
    octx.fillStyle = alarm ? '#F87171' : '#FACC15';
    octx.font = 'bold 20px monospace';
    const modeNames = ['STANDBY', 'MAX MIST', 'INTERVAL', 'AUTO RH'];
    octx.fillText(alarm ? '! DRY LOCK !' : modeNames[mode] || 'AUTO RH', 8, 22);
    octx.textAlign = 'right';
    octx.fillText(mistOn ? 'MIST ON' : 'IDLE', 248, 22);
    octx.textAlign = 'left';

    octx.strokeStyle = '#1E3A5F';
    octx.lineWidth = 2;
    octx.beginPath();
    octx.moveTo(4, 30);
    octx.lineTo(252, 30);
    octx.stroke();

    // 中部大号亮青色当前湿度读数
    octx.fillStyle = alarm ? '#FCA5A5' : '#38BDF8';
    octx.font = 'bold 44px monospace';
    octx.fillText(`${rh.toFixed(1)}%`, 8, 82);

    // 右侧目标湿度与水位百分比
    octx.fillStyle = '#BAE6FD';
    octx.font = 'bold 17px monospace';
    octx.fillText(`TGT:${target}%`, 164, 58);
    octx.fillText(`H2O:${Math.round(waterPct)}%`, 164, 82);

    // 底部水箱进度条
    octx.strokeStyle = '#38BDF8';
    octx.lineWidth = 2;
    octx.strokeRect(8, 98, 240, 18);
    const barW = Math.max(4, Math.round((THREE.MathUtils.clamp(waterPct, 0, 100) / 100) * 234));
    octx.fillStyle = alarm ? '#EF4444' : '#0EA5E9';
    octx.fillRect(11, 101, barW, 12);

    oledTex.needsUpdate = true;
  };
  drawOled({ rh: 44.0, target: 55, waterPct: 78, mode: 3, mistOn: true, alarm: false });

  g.userData.drawOled = drawOled;
  g.userData.screenPivot = screenPivot;
  return g;
}

/** 构造轻触模式切换按键模块 (17 × 15 mm 蓝板 + 6×6 mm 轻触微动 + 醒目黄色圆帽 + 3 针排针) */
export function buildModeButtonModule() {
  const g = new THREE.Group();
  const pcb = buildSilkscreenPcb(
    0.17,
    0.15,
    0.016,
    '#1D4ED8',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 40px monospace';
      ctx.fillText('MODE', 340, 130);
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 34px monospace';
      ctx.fillText('S  V  G', 290, h - 55);
    },
    { edgeHex: '#1E3A8A', traceSeed: 13 }
  );
  g.add(pcb);

  // 6×6 mm 轻触微动金属框 + 黄色圆形按帽
  const swBase = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.068), MAT.blackPlastic);
  swBase.position.set(0, 0.034, 0.015);
  const swCap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.034, 20), MAT.headerYellow);
  swCap.position.set(0, 0.066, 0.015);
  g.add(swBase, swCap);

  // 后侧 (-Z) 2 针/3 针竖直排针 (x = -0.0254, 0, +0.0254)
  const hdr = buildPinHeaderRow(3, 0.0254, 'black', true);
  hdr.position.set(0, 0.016, -0.052);
  g.add(hdr);

  g.userData.buttonCap = swCap;
  return g;
}

/** 构造 Ø37 mm 哑光黑 8 珠 WS2812B 喷雾口圆形 RGB 状态灯环 (每颗 5050 灯珠独立可控发光！) */
export function buildWs2812RgbRing() {
  const g = new THREE.Group();
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, 0.184, 0, Math.PI * 2, false);
  ringShape.holes.push(circleHole(0, 0, 0.122));
  const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.016,
    bevelEnabled: false,
    curveSegments: 36,
  });
  ringGeo.rotateX(Math.PI / 2);
  ringGeo.translate(0, 0.016, 0);

  const ringPcbMat = new THREE.MeshStandardMaterial({
    color: '#181C24',
    roughness: 0.42,
    metalness: 0.12,
  });
  const ringBoard = new THREE.Mesh(ringGeo, ringPcbMat);
  g.add(ringBoard);

  // 8 颗 5050 白框透明灯珠 + 独立发光透镜
  const ledMats = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lx = Math.cos(a) * 0.153;
    const lz = Math.sin(a) * 0.153;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.014, 0.034), MAT.whitePlastic);
    housing.position.set(lx, 0.023, lz);
    housing.rotation.y = -a;

    const lMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0EA5E9',
      emissiveIntensity: 0.35,
      roughness: 0.22,
    });
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12), lMat);
    lens.position.set(lx, 0.029, lz);
    g.add(housing, lens);
    ledMats.push(lMat);
  }

  // 右侧引线焊盘 (DI / 5V / GND 朝向 top-deck rgbSlot)
  for (let k = -1; k <= 1; k++) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.005, 10), MAT.goldPin);
    pad.position.set(0.165, 0.017, k * 0.0254);
    g.add(pad);
  }

  g.userData.setRingColor = (hex, intensity = 0.9) => {
    for (const m of ledMats) {
      m.color.set(hex);
      m.emissive.set(hex);
      m.emissiveIntensity = intensity;
    }
  };

  return g;
}

/** 构造白色格栅透气 DHT22 数字温湿度传感器模块 + 激光切割右侧外探亚克力臂 */
export function buildDht22WithBracket(withBracket = true) {
  const g = new THREE.Group();

  // 1. 白色多孔透气格栅外壳 (15 × 20 × 7.5 mm)
  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = 256;
  gridCanvas.height = 320;
  const ctx = gridCanvas.getContext('2d');
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#1E293B';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillRect(34 + c * 50, 44 + r * 46, 32, 28);
    }
  }
  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('AM2302 / DHT22', 128, 298);
  const gridTex = new THREE.CanvasTexture(gridCanvas);
  gridTex.colorSpace = THREE.SRGBColorSpace;
  const frontMat = new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.45 });

  // 传感器转接蓝小板 (18 × 26 mm，竖直面向右侧 +X 采样外部空气!)
  const modGroup = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.25, 0.17),
    new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.48 })
  );
  pcb.position.set(-0.022, 0.02, 0);
  modGroup.add(pcb);

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.20, 0.145),
    [frontMat, MAT.whitePlastic, MAT.whitePlastic, MAT.whitePlastic, MAT.whitePlastic, MAT.whitePlastic]
  );
  housing.position.set(0.022, 0.03, 0);
  modGroup.add(housing);

  // 底部 3 根向内 (-X) 折弯排针 (VCC, DATA, GND 沿 Z 排列：-0.0254, 0, +0.0254)
  const hdr = buildPinHeaderRow(3, 0.0254, 'black', true);
  hdr.rotation.set(0, -Math.PI / 2, Math.PI / 2); // 沿 Z 展开，金针笔直沿 -X 指向主控板！
  hdr.position.set(-0.032, -0.068, 0);
  modGroup.add(hdr);

  g.add(modGroup);
  g.userData.sensorBody = modGroup;

  // 2. 激光切割光学亚克力右侧外探支架臂 (固定在中隔板右缘 x = +0.74 .. +0.90)
  if (withBracket) {
    const armShape = roundedRectShape(0.24, 0.15, 0.035);
    armShape.holes.push(circleHole(-0.08, 0, 0.017));
    const arm = buildLaserAcrylicPlate(armShape, 0.032);
    arm.position.set(-0.11, -0.108, 0);
    g.add(arm);
    g.userData.outriggerArm = arm;
  }

  return g;
}

/** 构造 Type-C 5V/2A 带螺丝端子电源母座模块 (22 × 18 mm) */
export function buildTypeCPowerModule() {
  const g = new THREE.Group();
  const pcb = buildSilkscreenPcb(
    0.22,
    0.18,
    0.016,
    '#0E7490',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px monospace';
      ctx.fillText('USB-C 5V/2A', 120, 74);
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 32px monospace';
      ctx.fillText('V+    GND', 200, h - 38);
    },
    { edgeHex: '#155E75', traceSeed: 88 }
  );
  g.add(pcb);

  // 拉丝金属 Type-C 插口 (朝后 -Z 外露方便插手机充电线)
  const portShell = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.034, 0.074), MAT.silverMetal);
  portShell.position.set(0, 0.033, -0.056);
  const portHole = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.020, 0.012), MAT.darkBore);
  portHole.position.set(0, 0.033, -0.091);
  g.add(portShell, portHole);

  // 前侧 (+Z) 蓝色 2P 螺丝端子 (V+ / GND)
  const term = buildScrewTerminal(2, 0.0508, true);
  term.rotation.y = Math.PI;
  term.position.set(0, 0.016, 0.052);
  g.add(term);

  return g;
}

/** 构造拨动电源总开关 */
export function buildSlidePowerSwitch() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.055), MAT.blackPlastic);
  body.position.y = 0.028;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.012, 0.058), MAT.silverMetal);
  collar.position.y = 0.056;
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.044, 0.032), MAT.blackGloss);
  knob.position.set(-0.020, 0.078, 0);
  g.add(body, collar, knob);

  for (let i = -1; i <= 1; i++) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.034), MAT.silverMetal);
    leg.position.set(i * 0.028, 0.020, 0.042);
    g.add(leg);
  }
  return g;
}

/** 构造绿色螺丝端子 DC 5.5×2.1 mm 圆形汇流插头（水平插针朝 -X 插入主控右侧 DC 座！） */
export function buildDcScrewPlug() {
  const g = new THREE.Group();
  const greenBlock = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.095, 0.125), MAT.greenTerminal);
  greenBlock.position.set(0.055, 0.048, 0);
  const bodyBlack = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.085, 0.088), MAT.blackGloss);
  bodyBlack.position.set(-0.048, 0.046, 0);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0275, 0.0275, 0.095, 18), MAT.silverMetal);
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(-0.145, 0.046, 0);
  const tipRing = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 16), MAT.headerYellow);
  tipRing.rotation.z = Math.PI / 2;
  tipRing.position.set(-0.190, 0.046, 0);
  g.add(greenBlock, bodyBlack, barrel, tipRing);

  for (const sz of [-0.028, 0.028]) {
    const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.010, 12), MAT.silverMetal);
    scr.position.set(0.055, 0.096, sz);
    g.add(scr);
  }
  return g;
}

/** 构造 5V 有源防干烧报警蜂鸣器 (Ø12 mm 哑光黑圆柱 + 顶部 + 标识与发声孔) */
export function buildActiveBuzzer() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.092, 24), MAT.blackPlastic);
  body.position.y = 0.046;
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 16), MAT.darkBore);
  hole.position.y = 0.091;
  const plusMark = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.003, 0.005), MAT.whitePlastic);
  plusMark.position.set(0.032, 0.093, 0);
  const plusMark2 = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.003, 0.020), MAT.whitePlastic);
  plusMark2.position.set(0.032, 0.093, 0);
  g.add(body, hole, plusMark, plusMark2);
  return g;
}

/** 构造第 7 步切割垫台面预焊好的蜂鸣器线束（支持 UNO 2线 / ESP32 3线含 S8050+1kΩ 热缩套管径向收缩！） */
export function buildBenchBuzzerHarness(board = 'esp32') {
  const g = new THREE.Group();
  const buz = buildActiveBuzzer();
  buz.position.set(0.16, 0, 0);
  g.add(buz);

  const shrinks = [];
  const makeStraightLead = (zOff, hex) => {
    const leadG = new THREE.Group();
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0074, 0.0074, 0.28, 8),
      new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.36, clearcoat: 0.5 })
    );
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0.01, 0.018, zOff);
    const sock = buildAxisAlignedDupontSocket(1, new THREE.Vector3(1, 0, 0));
    sock.position.set(-0.25, 0.018, zOff);
    leadG.add(tube, sock);
    return leadG;
  };

  if (board === 'esp32') {
    g.add(makeStraightLead(-0.045, '#DC2626')); // 5V 红
    g.add(makeStraightLead(0.0, '#EC4899'));    // GPIO 27 粉红（经 1kΩ + S8050）
    g.add(makeStraightLead(0.045, '#1B1F27'));  // GND 黑

    // S8050 NPN 三极管 + 1kΩ 电阻完全封装在黑色热缩套管内（零裸露金属丝！）
    const npn = buildTo92Transistor();
    npn.rotation.z = Math.PI / 2;
    npn.position.set(0.06, 0.022, 0.0);
    g.add(npn);

    const hsMain = buildHeatShrinkTube(0.11, 0.024);
    hsMain.rotation.z = Math.PI / 2;
    hsMain.position.set(0.04, 0.022, 0.0);
    g.add(hsMain);
    shrinks.push(hsMain);
  } else {
    g.add(makeStraightLead(-0.026, '#EC4899')); // D8 粉红
    g.add(makeStraightLead(0.026, '#1B1F27'));  // GND 黑
    const hs = buildHeatShrinkTube(0.07, 0.016);
    hs.rotation.z = Math.PI / 2;
    hs.position.set(0.08, 0.018, -0.026);
    g.add(hs);
    shrinks.push(hs);
  }

  g.userData.heatShrinks = shrinks;
  return g;
}

/** 构造第 7 步切割垫台面预焊好的 ESP32 水位 1kΩ+2kΩ 分压热缩线束 */
export function buildBenchWaterDividerHarness() {
  const g = new THREE.Group();
  const res1k = buildAxialResistor(['#7C2D12', '#111827', '#DC2626', '#EAB308']);
  res1k.position.set(-0.04, 0.020, -0.020);
  const res2k = buildAxialResistor(['#DC2626', '#111827', '#DC2626', '#EAB308']);
  res2k.position.set(0.04, 0.020, 0.020);
  g.add(res1k, res2k);

  // 两根主黑热缩管 100% 包覆全部电阻与三通节点
  const hs1 = buildHeatShrinkTube(0.13, 0.020);
  hs1.rotation.z = Math.PI / 2;
  hs1.position.set(-0.04, 0.020, -0.020);
  const hs2 = buildHeatShrinkTube(0.13, 0.020);
  hs2.rotation.z = Math.PI / 2;
  hs2.position.set(0.04, 0.020, 0.020);
  g.add(hs1, hs2);

  // 3 根出线 + 杜邦母头
  const leads = [
    [-0.18, -0.020, '#EAB308', new THREE.Vector3(1, 0, 0)],
    [0.18, -0.020, '#F59E0B', new THREE.Vector3(-1, 0, 0)],
    [0.18, 0.020, '#1B1F27', new THREE.Vector3(-1, 0, 0)],
  ];
  for (const [px, pz, col, ax] of leads) {
    const s = buildAxisAlignedDupontSocket(1, ax);
    s.position.set(px, 0.020, pz);
    g.add(s);
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0072, 0.0072, 0.08, 8),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.36, clearcoat: 0.5 })
    );
    seg.rotation.z = Math.PI / 2;
    seg.position.set(px * 0.55, 0.020, pz);
    g.add(seg);
  }

  g.userData.heatShrinks = [hs1, hs2];
  return g;
}

/** 构造第 1 步平铺展示用：2× 绝缘泡棉胶垫 */
export function buildFoamPadsPair() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.88 });
  for (const sx of [-0.12, 0.12]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.018, 0.14), mat);
    pad.position.set(sx, 0.009, 0);
    g.add(pad);
  }
  return g;
}

/** 构造第 1 步平铺展示用：ESP32 1kΩ+2kΩ 分压电阻散件对 */
export function buildEsp32DividerKnolling() {
  const g = new THREE.Group();
  const r1 = buildAxialResistor(['#7C2D12', '#111827', '#DC2626', '#EAB308']);
  r1.position.set(0, 0.016, -0.045);
  const r2 = buildAxialResistor(['#DC2626', '#111827', '#DC2626', '#EAB308']);
  r2.position.set(0, 0.016, 0.045);
  g.add(r1, r2);
  return g;
}

/** 构造第 1 步平铺展示用：ESP32 S8050 NPN 三极管 + 1kΩ 电阻散件 */
export function buildEsp32NpnKnolling() {
  const g = new THREE.Group();
  const npn = buildTo92Transistor();
  npn.rotation.x = Math.PI / 2;
  npn.position.set(-0.07, 0.022, 0);
  const r1 = buildAxialResistor(['#7C2D12', '#111827', '#DC2626', '#EAB308']);
  r1.position.set(0.06, 0.016, 0);
  g.add(npn, r1);
  return g;
}

/** 构造第 1 步平铺展示用：红黑 22AWG 电源并线双线圈 */
export function buildHookupCoils() {
  const g = new THREE.Group();
  for (const [cx, hex] of [[-0.10, '#DC2626'], [0.10, '#1B1F27']]) {
    const mat = new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.38, clearcoat: 0.4 });
    for (let k = 0; k < 3; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072 - k * 0.008, 0.0085, 8, 28), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx, 0.009 + k * 0.014, 0);
      g.add(ring);
    }
  }
  return g;
}

/** 构造第 1 步及第 2–7 步余料递减展示用：12× M3 黄铜立柱包 (4×58 + 4×52 + 4×10 mm) */
export function buildStandoffKitKnolling() {
  const g = new THREE.Group();
  const groups = { s58: [], s52: [], s10: [] };
  for (let i = 0; i < 4; i++) {
    const st = buildHexStandoff(0.58, 0.028);
    st.rotation.z = Math.PI / 2;
    st.position.set(0.29, 0.028, -0.18 + i * 0.072);
    g.add(st);
    groups.s58.push(st);
  }
  for (let i = 0; i < 4; i++) {
    const st = buildHexStandoff(0.52, 0.028);
    st.rotation.z = Math.PI / 2;
    st.position.set(0.26, 0.028, 0.14 + i * 0.072);
    g.add(st);
    groups.s52.push(st);
  }
  for (let i = 0; i < 4; i++) {
    const st = buildHexStandoff(0.10, 0.028);
    st.rotation.z = Math.PI / 2;
    st.position.set(-0.34, 0.028, -0.12 + i * 0.08);
    g.add(st);
    groups.s10.push(st);
  }
  g.userData.setRemaining = ({ s58 = 4, s52 = 4, s10 = 4 }) => {
    groups.s58.forEach((m, idx) => (m.visible = idx < s58));
    groups.s52.forEach((m, idx) => (m.visible = idx < s52));
    groups.s10.forEach((m, idx) => (m.visible = idx < s10));
  };
  return g;
}

/** 构造第 1 步及第 2–7 步余料递减展示用：16× M3×6 mm 十字圆头不锈钢螺丝阵列 */
export function buildFastenerKitKnolling() {
  const g = new THREE.Group();
  const screws = [];
  for (let i = 0; i < 16; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const sc = buildM3Screw(0.06);
    sc.rotation.z = Math.PI / 2;
    sc.position.set(-0.15 + col * 0.10, 0.028, -0.12 + row * 0.08);
    g.add(sc);
    screws.push(sc);
  }
  g.userData.setRemaining = (count = 16) => {
    screws.forEach((m, idx) => (m.visible = idx < count));
  };
  return g;
}

/** 构造第 1 步及第 2–7 步余料递减展示用：20× 彩色母对母杜邦排线扁带 (15 cm) */
export function buildDupontRibbon20() {
  const g = new THREE.Group();
  const palette = [
    '#1B1F27', '#78350F', '#DC2626', '#EA580C', '#EAB308',
    '#16A34A', '#2563EB', '#7C3AED', '#64748B', '#F8FAFC',
  ];
  const strands = [];
  for (let i = 0; i < 20; i++) {
    const row = new THREE.Group();
    const z = (i - 9.5) * 0.0254;
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0074, 0.0074, 1.24, 8),
      new THREE.MeshPhysicalMaterial({ color: palette[i % 10], roughness: 0.36, clearcoat: 0.45 })
    );
    wire.rotation.z = Math.PI / 2;
    wire.position.set(0, 0.015, z);
    const sL = buildAxisAlignedDupontSocket(1, new THREE.Vector3(1, 0, 0));
    sL.position.set(-0.74, 0.015, z);
    const sR = buildAxisAlignedDupontSocket(1, new THREE.Vector3(-1, 0, 0));
    sR.position.set(0.74, 0.015, z);
    row.add(wire, sL, sR);
    g.add(row);
    strands.push(row);
  }
  g.userData.setRemaining = (count = 20) => {
    strands.forEach((s, idx) => (s.visible = idx < count));
  };
  return g;
}
