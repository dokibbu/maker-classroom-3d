import * as THREE from 'three';

/**
 * 工业级高精度 3D 电子元器件与激光切割光学亚克力程序化 CAD 建模库 (v3.0 真实毫米级无穿模版)
 * 严格统一物理比例尺：1 Three.js 单位 = 10 cm (100 mm)，即 0.1 = 1 cm，0.01 = 1 mm！
 *
 * 逆向对齐核心光学与几何标准：
 * 1. 光学倒角亚克力：不使用会产生圆孔竖纹伪影的 EdgesGeometry 线框，采用 0.3mm 微倒角 ExtrudeGeometry +
 *    [clearcoat 玻璃顶底面, 自折射冰白倒角切边] 双 MeshPhysicalMaterial，且强制 noShadow=true, renderOrder=2。
 * 2. 真实 1:1 物理尺寸 PCB：
 *    - ESP32 Expansion Board: 68.6 × 53.4 mm (0.686 × 0.534)，四角螺丝孔 (±0.295, ±0.222) 与 10mm 铜柱严格同轴
 *    - ESP32 DevKit V1: 51.5 × 28.0 mm (0.515 × 0.280)，2.54mm (0.0254) 真实针距
 *    - Arduino UNO R3: 68.6 × 53.4 mm (0.686 × 0.534)
 *    - Sensor Shield V5: 53.8 × 53.4 mm (0.538 × 0.534)
 */

export const MAT = {
  goldPin: new THREE.MeshStandardMaterial({ color: '#E5BD42', metalness: 1.0, roughness: 0.24 }),
  silverMetal: new THREE.MeshStandardMaterial({ color: '#DFE4EC', metalness: 1.0, roughness: 0.2 }),
  brushedAlu: new THREE.MeshStandardMaterial({ color: '#DCE3EC', metalness: 0.92, roughness: 0.24 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: '#7D8796', metalness: 1.0, roughness: 0.32 }),
  tinMetal: new THREE.MeshStandardMaterial({ color: '#C9CED6', metalness: 1.0, roughness: 0.34 }),
  darkBore: new THREE.MeshBasicMaterial({ color: '#080B10' }),
  brass: new THREE.MeshStandardMaterial({ color: '#E9BF5F', metalness: 1.0, roughness: 0.22 }),
  blackPlastic: new THREE.MeshStandardMaterial({ color: '#161A22', roughness: 0.52 }),
  blackGloss: new THREE.MeshPhysicalMaterial({ color: '#141518', roughness: 0.3, clearcoat: 0.6 }),
  headerBlack: new THREE.MeshStandardMaterial({ color: '#1A1E26', roughness: 0.5 }),
  headerYellow: new THREE.MeshStandardMaterial({ color: '#F0BF30', roughness: 0.48 }),
  headerRed: new THREE.MeshStandardMaterial({ color: '#C82222', roughness: 0.5 }),
  matteChip: new THREE.MeshStandardMaterial({ color: '#1C2026', roughness: 0.42 }),
  blueTerminal: new THREE.MeshPhysicalMaterial({ color: '#2A6FD6', roughness: 0.4, clearcoat: 0.3 }),
  greenTerminal: new THREE.MeshPhysicalMaterial({ color: '#3C9A4E', roughness: 0.44, clearcoat: 0.3 }),
  whitePlastic: new THREE.MeshStandardMaterial({ color: '#F1F3F6', roughness: 0.42 }),
  resistorBeige: new THREE.MeshStandardMaterial({ color: '#DCC6A0', roughness: 0.52 }),
  heatShrink: new THREE.MeshStandardMaterial({ color: '#17181B', roughness: 0.45 }),
  tanCap: new THREE.MeshStandardMaterial({ color: '#C09A6B', roughness: 0.58 }),
  smdLedRed: new THREE.MeshStandardMaterial({
    color: '#F44336',
    emissive: '#D32F2F',
    emissiveIntensity: 0.6,
    roughness: 0.3,
  }),
};

/** 创建高透光学亚克力上下表面材质（无阴影遮挡、高反射清漆层） */
export function createAcrylicFillMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.03,
    metalness: 0,
    transparent: true,
    opacity: 0.16,
    envMapIntensity: 1.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    specularIntensity: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  m.userData = { isAcrylicFill: true };
  return m;
}

/** 创建激光切割亚克力 0.3mm 倒角与内孔立壁冰白折射材质（自然发光描边，零锯齿！） */
export function createAcrylicWallMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#F4FCFF',
    emissive: '#DFF3FC',
    emissiveIntensity: 0.24,
    roughness: 0.06,
    transparent: true,
    opacity: 0.94,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  m.userData = { isAcrylicWall: true };
  return m;
}

/** 创建幽灵透视材质（用于子步骤演示或悬停“你需要”时淡化无关车身部件！） */
export function createGhostMaterial() {
  return new THREE.MeshStandardMaterial({
    color: '#C9D3DC',
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    roughness: 1.0,
  });
}

/** 控制板 4 颗 M3 安装孔局部精确坐标（ESP32 扩展底板与 UNO 共用同轴铜柱孔距：59.0 × 44.4 mm） */
export const CTRL_MOUNT_HOLES_LOCAL = [
  [-0.295, -0.222],
  [0.295, -0.222],
  [-0.295, 0.222],
  [0.295, 0.222],
];

/** 创建圆角矩形 Shape */
export function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const cr = Math.min(r, w / 2 - 0.0005, h / 2 - 0.0005);
  s.moveTo(x + cr, y);
  s.lineTo(x + w - cr, y);
  s.quadraticCurveTo(x + w, y, x + w, y + cr);
  s.lineTo(x + w, y + h - cr);
  s.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
  s.lineTo(x + cr, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - cr);
  s.lineTo(x, y + cr);
  s.quadraticCurveTo(x, y, x + cr, y);
  return s;
}

/** 按多边形顶点列表与圆角半径生成平滑激光切割轮廓 Shape */
export function roundedPolygonShape(points2D, defaultRadius = 0.08) {
  const s = new THREE.Shape();
  const n = points2D.length;
  for (let i = 0; i < n; i++) {
    const prev = points2D[(i - 1 + n) % n];
    const curr = points2D[i];
    const next = points2D[(i + 1) % n];
    const v1 = new THREE.Vector2(curr[0] - prev[0], curr[1] - prev[1]);
    const v2 = new THREE.Vector2(next[0] - curr[0], next[1] - curr[1]);
    const len1 = v1.length();
    const len2 = v2.length();
    const r = Math.min(curr[2] ?? defaultRadius, len1 * 0.45, len2 * 0.45);
    v1.normalize();
    v2.normalize();
    const pStart = [curr[0] - v1.x * r, curr[1] - v1.y * r];
    const pEnd = [curr[0] + v2.x * r, curr[1] + v2.y * r];
    if (i === 0) s.moveTo(pStart[0], pStart[1]);
    else s.lineTo(pStart[0], pStart[1]);
    s.quadraticCurveTo(curr[0], curr[1], pEnd[0], pEnd[1]);
  }
  s.closePath();
  return s;
}

/** 创建正六边形 Shape（acrossFlats 为对边宽，如 M3 铜柱 5.0mm = 0.050，M3 螺母 5.5mm = 0.055） */
export function regularHexagonShape(radius) {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) s.moveTo(px, py);
    else s.lineTo(px, py);
  }
  s.closePath();
  return s;
}

export function circleHole(cx, cy, r) {
  const p = new THREE.Path();
  p.absarc(cx, cy, r, 0, Math.PI * 2, true);
  return p;
}

export function slotHole(cx, cy, w, h, r) {
  const p = new THREE.Path();
  const x = cx - w / 2;
  const y = cy - h / 2;
  const cr = Math.min(r ?? Math.min(w, h) / 2, w / 2 - 0.0002, h / 2 - 0.0002);
  p.moveTo(x + cr, y);
  p.lineTo(x + w - cr, y);
  p.quadraticCurveTo(x + w, y, x + w, y + cr);
  p.lineTo(x + w, y + h - cr);
  p.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
  p.lineTo(x + cr, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - cr);
  p.lineTo(x, y + cr);
  p.quadraticCurveTo(x, y, x + cr, y);
  return p;
}

/**
 * 生成高透光学倒角激光切割亚克力板（底面严格在 y=0，顶面在 y=thickness）
 * 核心突破：0.3mm 微倒角 + 双物理清漆材质 + 禁用阴影投射，彻底消除浑浊白影与圆孔竖条锯齿！
 */
export function buildLaserAcrylicPlate(shape, thickness = 0.036) {
  const group = new THREE.Group();
  const bev = 0.003;
  const bodyDepth = Math.max(0.01, thickness - bev * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: bodyDepth,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 1,
    curveSegments: 24,
  });
  // rotateX(-90°) 将 Shape (x, y) 映射到水平 (x, -z) 或用 rotateX(+90°) 映射到 (x, +z)
  // 保持与底盘坐标系 (Shape x -> X, Shape y -> Z) 完全一致：
  geo.rotateX(Math.PI / 2);
  geo.translate(0, bodyDepth + bev, 0); // 底面严格在 y = 0，顶面在 y = thickness！

  const fillMat = createAcrylicFillMaterial();
  const wallMat = createAcrylicWallMaterial();
  const mesh = new THREE.Mesh(geo, [fillMat, wallMat]);
  mesh.userData.noShadow = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 2;
  group.userData.noShadow = true;
  group.add(mesh);
  return group;
}

/** 生成带 45° 仿真铜箔暗纹、高清丝印与精准定位焊盘孔的工业级 PCB 板（底面 y=0，顶面 y=h） */
export function drawPcbCopperTraces(ctx, w, h, strokeStyle, count = 42, seed = 19, lineW = 3) {
  let s = seed;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < count; i++) {
    let x = 24 + rnd() * (w - 48);
    let y = 24 + rnd() * (h - 48);
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < segs; k++) {
      const len = 28 + rnd() * 95;
      const dir = Math.floor(rnd() * 8) * (Math.PI / 4);
      x = Math.max(18, Math.min(w - 18, x + Math.cos(dir) * len));
      y = Math.max(18, Math.min(h - 18, y + Math.sin(dir) * len));
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, lineW * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = strokeStyle;
    ctx.fill();
  }
  ctx.restore();
}

export function buildSilkscreenPcb(w, d, h, bgHex, drawFn, opts = {}) {
  const {
    holeCoordsLocal = null, // [[x, z], ...] 精确物理孔位！不传则默认四角
    cornerPads = true,
    padRingColor = '#D6DBE3',
    padHoleColor = '#080B10',
    edgeHex = null,
    traceColor = 'rgba(255,255,255,0.08)',
    traceSeed = 23,
  } = opts;

  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.max(256, Math.round(1024 * (d / w)));
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, edgeHex || bgHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  if (traceColor) {
    drawPcbCopperTraces(ctx, c.width, c.height, traceColor, 44, traceSeed, 3.5);
  }

  ctx.strokeStyle = 'rgba(235, 242, 250, 0.46)';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

  if (drawFn) drawFn(ctx, c.width, c.height);

  // 将物理孔位精确映射到 Canvas 像素，确保丝印银环与 3D 铜柱/螺丝 100% 同心！
  const pads =
    holeCoordsLocal ||
    (cornerPads
      ? [
          [-w / 2 + 0.032, -d / 2 + 0.032],
          [w / 2 - 0.032, -d / 2 + 0.032],
          [-w / 2 + 0.032, d / 2 - 0.032],
          [w / 2 - 0.032, d / 2 - 0.032],
        ]
      : []);

  const rOuterPx = Math.max(16, Math.round((0.029 / w) * c.width));
  const rInnerPx = Math.max(9, Math.round((0.0155 / w) * c.width));
  for (const [lx, lz] of pads) {
    const px = ((lx + w / 2) / w) * c.width;
    const py = ((lz + d / 2) / d) * c.height;
    ctx.beginPath();
    ctx.arc(px, py, rOuterPx, 0, Math.PI * 2);
    ctx.fillStyle = padRingColor;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, rInnerPx, 0, Math.PI * 2);
    ctx.fillStyle = padHoleColor;
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  const sideMat = new THREE.MeshStandardMaterial({ color: edgeHex || bgHex, roughness: 0.58 });
  const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.46, metalness: 0.05 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    sideMat,
    sideMat,
    topMat,
    sideMat,
    sideMat,
    sideMat,
  ]);
  mesh.position.y = h / 2;
  const wrap = new THREE.Group();
  wrap.add(mesh);
  return wrap;
}

/** 生成真实 2.54mm (0.0254 单位) 公排针 */
export function buildPinHeaderRow(count, pitch = 0.0254, plasticColor = 'black', vertical = true) {
  const g = new THREE.Group();
  const baseMat =
    plasticColor === 'red'
      ? MAT.headerRed
      : plasticColor === 'yellow'
      ? MAT.headerYellow
      : MAT.headerBlack;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(count * pitch, 0.025, 0.025),
    baseMat
  );
  base.position.y = 0.0125;
  g.add(base);

  const pinGeo = new THREE.BoxGeometry(0.0064, 0.062, 0.0064);
  const inst = new THREE.InstancedMesh(pinGeo, MAT.goldPin, count);
  const dummy = new THREE.Object3D();
  const startX = -((count - 1) * pitch) / 2;
  for (let i = 0; i < count; i++) {
    dummy.position.set(startX + i * pitch, 0.042, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  g.add(inst);
  if (!vertical) g.rotation.x = Math.PI / 2;
  return g;
}

/** 生成真实 2.54mm (0.0254 单位) 黑色高排母插座（高度 8.5mm = 0.085，顶部带方形深孔） */
export function buildFemaleHeaderRow(count, pitch = 0.0254, height = 0.085) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(count * pitch, height, 0.025),
    MAT.headerBlack
  );
  body.position.y = height / 2;
  g.add(body);

  const holeGeo = new THREE.PlaneGeometry(0.011, 0.011);
  holeGeo.rotateX(-Math.PI / 2);
  const holeInst = new THREE.InstancedMesh(holeGeo, MAT.darkBore, count);
  const dummy = new THREE.Object3D();
  const startX = -((count - 1) * pitch) / 2;
  for (let i = 0; i < count; i++) {
    dummy.position.set(startX + i * pitch, height + 0.0005, 0);
    dummy.updateMatrix();
    holeInst.setMatrixAt(i, dummy.matrix);
  }
  g.add(holeInst);
  return g;
}

/** 生成真实比例螺丝接线端子台（pitch = 5.08mm = 0.0508） */
export function buildScrewTerminal(poles = 2, pitch = 0.0508, isGreen = false) {
  const g = new THREE.Group();
  const w = poles * pitch + 0.008;
  const h = 0.095;
  const d = 0.076;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    isGreen ? MAT.greenTerminal : MAT.blueTerminal
  );
  body.position.y = h / 2;
  g.add(body);

  const startX = -((poles - 1) * pitch) / 2;
  for (let i = 0; i < poles; i++) {
    const x = startX + i * pitch;
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.008, 16),
      MAT.silverMetal
    );
    screw.position.set(x, h + 0.003, 0);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.003, 0.004), MAT.darkSteel);
    slot.position.set(x, h + 0.007, 0);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.03, 0.012), MAT.darkBore);
    hole.position.set(x, 0.036, d / 2 - 0.002);
    hole.userData.noPick = true;
    g.add(screw, slot, hole);
  }
  return g;
}

/**
 * 生成带真实 M3 中心螺纹黑孔的六角黄铜铜柱（对边宽 5.0mm -> 外接圆半径 0.029）
 * 底面严格在 y = 0，顶面严格在 y = height
 */
export function buildHexStandoff(height = 0.25) {
  const g = new THREE.Group();
  const hexR = 0.05 / Math.sqrt(3); // 5.0 mm 对边六角黄铜柱
  const hexShape = regularHexagonShape(hexR);
  hexShape.holes.push(circleHole(0, 0, 0.013));

  const bev = 0.002;
  const bodyDepth = Math.max(0.015, height - bev * 2);
  const geo = new THREE.ExtrudeGeometry(hexShape, {
    depth: bodyDepth,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 1,
    curveSegments: 14,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, bodyDepth + bev, 0);
  g.add(new THREE.Mesh(geo, MAT.brass));

  // 两端及孔壁深色螺纹孔
  const bore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0132, 0.0132, height * 0.96, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: '#1A140B', roughness: 0.85, side: THREE.BackSide })
  );
  bore.position.y = height / 2;
  g.add(bore);

  return g;
}

/** 生成带中心通孔的真实比例 M3 六角螺母（对边宽 5.5mm，厚 2.4mm = 0.024，底面 y=0） */
export function buildM3HexNut() {
  const g = new THREE.Group();
  const hexR = 0.055 / Math.sqrt(3);
  const hexShape = regularHexagonShape(hexR);
  hexShape.holes.push(circleHole(0, 0, 0.013));

  const geo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
    curveSegments: 14,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.022, 0);
  g.add(new THREE.Mesh(geo, MAT.silverMetal));

  const bore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0132, 0.0132, 0.022, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8, side: THREE.BackSide })
  );
  bore.position.y = 0.012;
  g.add(bore);
  return g;
}

/** 生成带真实车削圆拱盘头与波纹螺纹杆的 M3 机械螺丝/长螺栓（头宽 5.6mm -> r=0.028，杆径 3.0mm -> r=0.015） */
const _boltShaftCache = new Map();
const _panHeadGeo = new THREE.LatheGeometry(
  [
    [0, 0],
    [0.028, 0],
    [0.028, 0.007],
    [0.0265, 0.015],
    [0.022, 0.0205],
    [0.014, 0.0235],
    [0, 0.024],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  24
);

export function buildM3Bolt(shaftLen = 0.3) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(_panHeadGeo, MAT.silverMetal));

  // 顶部十字深槽
  for (const ry of [0, Math.PI / 2]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.005, 0.0065), MAT.darkBore);
    slot.position.y = 0.0225;
    slot.rotation.y = ry;
    g.add(slot);
  }

  if (shaftLen > 0) {
    const key = shaftLen.toFixed(3);
    if (!_boltShaftCache.has(key)) {
      const pts = [new THREE.Vector2(0, 0)];
      const ridges = Math.max(3, Math.round(shaftLen / 0.007));
      for (let i = 0; i <= ridges; i++) {
        pts.push(new THREE.Vector2(i % 2 ? 0.0128 : 0.015, -(i / ridges) * shaftLen));
      }
      pts.push(new THREE.Vector2(0.012, -shaftLen - 0.002), new THREE.Vector2(0, -shaftLen - 0.002));
      _boltShaftCache.set(key, new THREE.LatheGeometry(pts, 14));
    }
    g.add(new THREE.Mesh(_boltShaftCache.get(key), MAT.darkSteel));
  }
  return g;
}

export function buildM3Screw(shaftLen = 0.06) {
  return buildM3Bolt(shaftLen);
}

/** 生成 1/4W 哑铃形四色环直插电阻（瓷体长 6.2mm = 0.062，直径 2.6mm = 0.026） */
export function buildAxialResistor(
  bands = ['#C8242E', '#C8242E', '#6B3E1C', '#E5BD42'],
  leadSpan = 0.16
) {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.001, -0.032),
    new THREE.Vector2(0.011, -0.031),
    new THREE.Vector2(0.0145, -0.025),
    new THREE.Vector2(0.0145, -0.016),
    new THREE.Vector2(0.0122, -0.008),
    new THREE.Vector2(0.0122, 0.008),
    new THREE.Vector2(0.0145, 0.016),
    new THREE.Vector2(0.0145, 0.025),
    new THREE.Vector2(0.011, 0.031),
    new THREE.Vector2(0.001, 0.032),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 18);
  bodyGeo.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(bodyGeo, MAT.resistorBeige));

  const bandOffsets = [
    { x: -0.02, r: 0.0149 },
    { x: -0.008, r: 0.0127 },
    { x: 0.004, r: 0.0127 },
    { x: 0.019, r: 0.0149 },
  ];
  bands.slice(0, 4).forEach((hex, idx) => {
    const bp = bandOffsets[idx];
    const isGold = idx === 3;
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(bp.r, bp.r, 0.0055, 18),
      new THREE.MeshStandardMaterial({
        color: hex,
        metalness: isGold ? 0.9 : 0.06,
        roughness: isGold ? 0.22 : 0.42,
      })
    );
    ring.rotation.z = Math.PI / 2;
    ring.position.x = bp.x;
    g.add(ring);
  });

  if (leadSpan > 0) {
    const lead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0028, 0.0028, leadSpan, 8),
      MAT.silverMetal
    );
    lead.rotation.z = Math.PI / 2;
    g.add(lead);
  }
  return g;
}

/** 生成真实 D 形切面 TO-92 封装三极管（宽 4.6mm = 0.046，高 4.6mm，3 根 1.27mm 间距引脚） */
export function buildTo92Transistor(leadLen = 0.075) {
  const g = new THREE.Group();
  const r = 0.024;
  const dShape = new THREE.Shape();
  const cutAngle = 0.24 * Math.PI;
  dShape.absarc(0, 0, r, -cutAngle, Math.PI + cutAngle, false);
  dShape.closePath();

  const headGeo = new THREE.ExtrudeGeometry(dShape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0018,
    bevelSegments: 1,
    curveSegments: 20,
  });
  headGeo.rotateX(-Math.PI / 2);
  g.add(new THREE.Mesh(headGeo, MAT.blackPlastic));

  for (const lx of [-0.0127, 0, 0.0127]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0026, 0.0026, leadLen, 8),
      MAT.silverMetal
    );
    leg.position.set(lx, -leadLen / 2, 0.002);
    g.add(leg);
  }
  return g;
}

/** 生成黑色热缩套管圆柱 */
export function buildHeatShrinkTube(length = 0.08, radius = 0.016) {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 14),
    MAT.heatShrink
  );
}

/**
 * 构造严格沿排针法向轴对齐的 2.54mm 黑色杜邦母头胶壳（1P 或 3P 连体）
 * - 原点位于排针底座接触面，胶壳沿局部 +Y 向上延伸 14.0 mm (0.140)
 * - spanAxis 指定多针连体插头（如 SG90 3P）的展开方向
 */
export function buildAxisAlignedDupontSocket(poles = 1, axis = new THREE.Vector3(0, 1, 0), spanDir = null) {
  const wrap = new THREE.Group();
  const len = 0.14;
  const wSpan = 0.0254 * poles - 0.0014;
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, len, wSpan),
    MAT.headerBlack
  );
  housing.position.y = len / 2 - 0.015;
  wrap.add(housing);

  for (let i = 0; i < poles; i++) {
    const zOff = (i - (poles - 1) / 2) * 0.0254;
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.0248, 0.024, 0.009),
      MAT.silverMetal
    );
    win.position.set(0, 0.036, zOff);
    wrap.add(win);
  }

  const up = new THREE.Vector3(0, 1, 0);
  const nAxis = axis.clone().normalize();
  if (spanDir && poles > 1) {
    const zAxis = spanDir.clone().normalize();
    const xAxis = new THREE.Vector3().crossVectors(nAxis, zAxis).normalize();
    const orthoZ = new THREE.Vector3().crossVectors(xAxis, nAxis).normalize();
    const m4 = new THREE.Matrix4().makeBasis(xAxis, nAxis, orthoZ);
    wrap.quaternion.setFromRotationMatrix(m4);
  } else if (nAxis.lengthSq() > 1e-6) {
    wrap.quaternion.setFromUnitVectors(up, nAxis);
  }
  return wrap;
}

/**
 * 整站逆向级精准排针插接导线构造器：
 * - 两端杜邦黑胶壳严格沿排针自身法向（控制板/超声波为垂直 +Y，L9110S 为水平 -X）笔直插合，绝不歪斜！
 * - 导线严格从杜邦胶壳顶端中心沿轴向直出 4.8mm 切线茎后再走自然圆弧，彻底消灭折角与凌乱穿插！
 */
export function buildPinAlignedLead({
  startPos,
  startAxis = new THREE.Vector3(0, 1, 0),
  endPos,
  endAxis = new THREE.Vector3(0, 1, 0),
  midPoints = [],
  hexColor = '#D82626',
  startSocketPoles = 1,
  endSocketPoles = 1,
  wireRadius = 0.0076,
}) {
  const g = new THREE.Group();
  const sAx = startAxis.clone().normalize();
  const eAx = endAxis.clone().normalize();

  const sExit =
    startSocketPoles > 0
      ? startPos.clone().addScaledVector(sAx, 0.122)
      : startPos.clone();
  const sStem =
    startSocketPoles > 0
      ? startPos.clone().addScaledVector(sAx, 0.172)
      : startPos.clone().addScaledVector(sAx, 0.042);

  const eExit =
    endSocketPoles > 0
      ? endPos.clone().addScaledVector(eAx, 0.122)
      : endPos.clone();
  const eStem =
    endSocketPoles > 0
      ? endPos.clone().addScaledVector(eAx, 0.174)
      : endPos.clone().addScaledVector(eAx, 0.042);

  const curvePts = [sExit, sStem, ...midPoints, eStem, eExit];
  const curve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.35);
  const wireMat = new THREE.MeshPhysicalMaterial({
    color: hexColor,
    roughness: 0.36,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
  });
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(36, curvePts.length * 12), wireRadius, 8, false),
    wireMat
  );
  tube.userData.isWireTube = true;
  g.add(tube);

  if (startSocketPoles > 0) {
    const sockA = buildAxisAlignedDupontSocket(startSocketPoles, sAx);
    sockA.position.copy(startPos);
    g.add(sockA);
  }
  if (endSocketPoles > 0) {
    const sockB = buildAxisAlignedDupontSocket(endSocketPoles, eAx);
    sockB.position.copy(endPos);
    g.add(sockB);
  }

  return { group: g, wireMat, tube };
}

/**
 * 整站逆向级零 GC 平行输运可变体导线管引擎 (1:1 复刻原版 Ga / Ja / Ya)：
 * - 预分配固定顶点数 BufferGeometry，支持任意多阶段曲线 (stages) 之间 60fps 丝滑形变（穿孔、折叠、悬停对针、垂直推入、随云台旋转弯曲）！
 * - 自动保持平行输运法线标架（零扭结伪影），并驱动两端 1P/3P 杜邦母头或热缩管同步跟随端点轴向运动！
 */
const _RADIAL_SEGS = 7;
const _RING_CIRCLE = Array.from({ length: _RADIAL_SEGS + 1 }, (_, i) => {
  const a = (i / _RADIAL_SEGS) * Math.PI * 2;
  return [-Math.cos(a), Math.sin(a)];
});

function sampleCurveEvenly(controlPts, ringCount) {
  const curve = new THREE.CatmullRomCurve3(controlPts, false, 'centripetal', 0.35);
  return curve.getSpacedPoints(ringCount - 1);
}

function writeParallelTransportTube(geo, pts, radius) {
  const ringCount = pts.length;
  const posArr = geo.attributes.position.array;
  const nrmArr = geo.attributes.normal.array;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  let ptr = 0;

  for (let i = 0; i < ringCount; i++) {
    const p = pts[i];
    const prev = i > 0 ? pts[i - 1] : p;
    const next = i < ringCount - 1 ? pts[i + 1] : p;
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    let tz = next.z - prev.z;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    if (i === 0) {
      const ax = Math.abs(tx);
      const ay = Math.abs(ty);
      const az = Math.abs(tz);
      nx = ax <= ay && ax <= az ? 1 : 0;
      ny = nx ? 0 : ay <= az ? 1 : 0;
      nz = nx || ny ? 0 : 1;
    }

    const dot = nx * tx + ny * ty + nz * tz;
    nx -= dot * tx;
    ny -= dot * ty;
    nz -= dot * tz;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;

    const bx = ty * nz - tz * ny;
    const by = tz * nx - tx * nz;
    const bz = tx * ny - ty * nx;

    for (let k = 0; k <= _RADIAL_SEGS; k++) {
      const [ca, sa] = _RING_CIRCLE[k];
      const rx = ca * nx + sa * bx;
      const ry = ca * ny + sa * by;
      const rz = ca * nz + sa * bz;
      nrmArr[ptr] = rx;
      nrmArr[ptr + 1] = ry;
      nrmArr[ptr + 2] = rz;
      posArr[ptr] = p.x + radius * rx;
      posArr[ptr + 1] = p.y + radius * ry;
      posArr[ptr + 2] = p.z + radius * rz;
      ptr += 3;
    }
  }

  geo.attributes.position.needsUpdate = true;
  geo.attributes.normal.needsUpdate = true;
  geo.computeBoundingSphere();
}

export function buildMorphableWireTube({
  stageControlPoints,
  hexColor = '#D82626',
  wireRadius = 0.0074,
  rings = 52,
}) {
  const g = new THREE.Group();
  const vertCount = rings * (_RADIAL_SEGS + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertCount * 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vertCount * 3), 3));

  const indices = [];
  for (let r = 0; r < rings - 1; r++) {
    for (let c = 0; c < _RADIAL_SEGS; c++) {
      const i0 = r * (_RADIAL_SEGS + 1) + c;
      const i1 = i0 + (_RADIAL_SEGS + 1);
      indices.push(i0, i1, i0 + 1, i1, i1 + 1, i0 + 1);
    }
  }
  geo.setIndex(indices);

  const wireMat = new THREE.MeshPhysicalMaterial({
    color: hexColor,
    roughness: 0.36,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
  });
  const tube = new THREE.Mesh(geo, wireMat);
  tube.userData.isWireTube = true;
  tube.frustumCulled = false;
  g.add(tube);

  let sampledStages = stageControlPoints.map((pts) => sampleCurveEvenly(pts, rings));
  const workPts = Array.from({ length: rings }, () => new THREE.Vector3());
  let lastStage = -999;

  const setStage = (stageFloat, force = false) => {
    const maxIdx = Math.max(0, sampledStages.length - 1);
    const clamped = Math.max(0, Math.min(maxIdx, stageFloat));
    if (!force && Math.abs(clamped - lastStage) < 1e-4) return workPts;
    lastStage = clamped;

    if (maxIdx === 0) {
      for (let i = 0; i < rings; i++) workPts[i].copy(sampledStages[0][i]);
    } else {
      const i0 = Math.min(maxIdx - 1, Math.floor(clamped));
      const f = clamped - i0;
      const s0 = sampledStages[i0];
      const s1 = sampledStages[i0 + 1];
      for (let i = 0; i < rings; i++) {
        workPts[i].lerpVectors(s0[i], s1[i], f);
      }
    }
    writeParallelTransportTube(geo, workPts, wireRadius);
    return workPts;
  };

  const replaceStagePoints = (stageIdx, newControlPts) => {
    sampledStages[stageIdx] = sampleCurveEvenly(newControlPts, rings);
    setStage(lastStage < 0 ? sampledStages.length - 1 : lastStage, true);
  };

  setStage(sampledStages.length - 1, true);
  return { group: g, tube, wireMat, setStage, replaceStagePoints, rings };
}

/**
 * 整站逆向级多阶段排针插接形变导线（支持：双端按序先后推入排针、工作台预焊飞入上车、以及第 10 步超声波转头实时跟随弯曲！）
 * 每个 stage 描述：{ startPos, startAxis, endPos, endAxis, midPoints, startSpanDir, endSpanDir }
 */
export function buildMorphablePinLead({
  stages,
  hexColor = '#D82626',
  startSocketPoles = 1,
  endSocketPoles = 1,
  wireRadius = 0.0076,
  rings = 52,
}) {
  const buildCtrlPts = (st) => {
    const sAx = st.startAxis.clone().normalize();
    const eAx = st.endAxis.clone().normalize();
    const sExit =
      startSocketPoles > 0 ? st.startPos.clone().addScaledVector(sAx, 0.122) : st.startPos.clone();
    const sStem =
      startSocketPoles > 0
        ? st.startPos.clone().addScaledVector(sAx, 0.172)
        : st.startPos.clone().addScaledVector(sAx, 0.042);
    const eExit =
      endSocketPoles > 0 ? st.endPos.clone().addScaledVector(eAx, 0.122) : st.endPos.clone();
    const eStem =
      endSocketPoles > 0
        ? st.endPos.clone().addScaledVector(eAx, 0.174)
        : st.endPos.clone().addScaledVector(eAx, 0.042);
    return [sExit, sStem, ...(st.midPoints || []), eStem, eExit];
  };

  const stageSpecs = stages.map((s) => ({
    startPos: s.startPos.clone(),
    startAxis: s.startAxis.clone().normalize(),
    endPos: s.endPos.clone(),
    endAxis: s.endAxis.clone().normalize(),
    midPoints: (s.midPoints || []).map((p) => p.clone()),
    startSpanDir: s.startSpanDir ? s.startSpanDir.clone().normalize() : null,
    endSpanDir: s.endSpanDir ? s.endSpanDir.clone().normalize() : null,
  }));

  const morph = buildMorphableWireTube({
    stageControlPoints: stageSpecs.map(buildCtrlPts),
    hexColor,
    wireRadius,
    rings,
  });

  const sockA =
    startSocketPoles > 0
      ? buildAxisAlignedDupontSocket(
          startSocketPoles,
          stageSpecs[0].startAxis,
          stageSpecs[0].startSpanDir
        )
      : null;
  const sockB =
    endSocketPoles > 0
      ? buildAxisAlignedDupontSocket(
          endSocketPoles,
          stageSpecs[0].endAxis,
          stageSpecs[0].endSpanDir
        )
      : null;

  if (sockA) morph.group.add(sockA);
  if (sockB) morph.group.add(sockB);

  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpPos = new THREE.Vector3();
  const tmpAx = new THREE.Vector3();
  const tmpSpan = new THREE.Vector3();

  const orientSocket = (sock, poles, pos, axis, spanDir) => {
    sock.position.copy(pos);
    const nAx = axis.clone().normalize();
    if (spanDir && poles > 1) {
      const zAx = spanDir.clone().normalize();
      const xAx = new THREE.Vector3().crossVectors(nAx, zAx).normalize();
      const orthoZ = new THREE.Vector3().crossVectors(xAx, nAx).normalize();
      sock.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, nAx, orthoZ));
    } else if (nAx.lengthSq() > 1e-6) {
      sock.quaternion.setFromUnitVectors(upVec, nAx);
    }
  };

  let curStage = -999;
  const setStage = (u, force = false) => {
    const maxIdx = Math.max(0, stageSpecs.length - 1);
    const clamped = Math.max(0, Math.min(maxIdx, u));
    if (!force && Math.abs(clamped - curStage) < 1e-4) return;
    curStage = clamped;
    morph.setStage(clamped, force);

    const i0 = Math.min(Math.max(0, maxIdx - 1), Math.floor(clamped));
    const f = maxIdx === 0 ? 0 : clamped - i0;
    const st0 = stageSpecs[i0];
    const st1 = stageSpecs[Math.min(maxIdx, i0 + 1)];

    if (sockA) {
      tmpPos.lerpVectors(st0.startPos, st1.startPos, f);
      tmpAx.lerpVectors(st0.startAxis, st1.startAxis, f).normalize();
      const sp =
        st0.startSpanDir && st1.startSpanDir
          ? tmpSpan.lerpVectors(st0.startSpanDir, st1.startSpanDir, f).normalize()
          : st1.startSpanDir || st0.startSpanDir;
      orientSocket(sockA, startSocketPoles, tmpPos, tmpAx, sp);
    }
    if (sockB) {
      tmpPos.lerpVectors(st0.endPos, st1.endPos, f);
      tmpAx.lerpVectors(st0.endAxis, st1.endAxis, f).normalize();
      const sp =
        st0.endSpanDir && st1.endSpanDir
          ? tmpSpan.lerpVectors(st0.endSpanDir, st1.endSpanDir, f).normalize()
          : st1.endSpanDir || st0.endSpanDir;
      orientSocket(sockB, endSocketPoles, tmpPos, tmpAx, sp);
    }
  };

  const updateFinalStart = (newStartPos, newMidPoints = null) => {
    const lastIdx = stageSpecs.length - 1;
    stageSpecs[lastIdx].startPos.copy(newStartPos);
    if (newMidPoints) {
      stageSpecs[lastIdx].midPoints = newMidPoints.map((p) => p.clone());
    }
    morph.replaceStagePoints(lastIdx, buildCtrlPts(stageSpecs[lastIdx]));
    setStage(curStage < 0 ? lastIdx : curStage, true);
  };

  setStage(stageSpecs.length - 1, true);
  return {
    group: morph.group,
    tube: morph.tube,
    wireMat: morph.wireMat,
    sockA,
    sockB,
    setStage,
    updateFinalStart,
    stageCount: stageSpecs.length,
  };
}

/**
 * 生成通用多控制点清漆导线（兼容无插头焊接引线与常规连接线）
 */
export function buildDupontWire(
  pointsVec3,
  hexColor,
  withStartPlug = true,
  withEndPlug = true,
  wireRadius = 0.0076
) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(pointsVec3, false, 'centripetal', 0.28);
  const wireMat = new THREE.MeshPhysicalMaterial({
    color: hexColor,
    roughness: 0.36,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
  });
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(28, pointsVec3.length * 10), wireRadius, 8, false),
    wireMat
  );
  tube.userData.isWireTube = true;
  g.add(tube);

  if (withStartPlug && pointsVec3.length >= 2) {
    const dir0 = pointsVec3[1].clone().sub(pointsVec3[0]).normalize();
    const s0 = buildAxisAlignedDupontSocket(1, dir0);
    s0.position.copy(pointsVec3[0]).addScaledVector(dir0, -0.06);
    g.add(s0);
  }
  if (withEndPlug && pointsVec3.length >= 2) {
    const n = pointsVec3.length;
    const dirN = pointsVec3[n - 2].clone().sub(pointsVec3[n - 1]).normalize();
    const sN = buildAxisAlignedDupontSocket(1, dirN);
    sN.position.copy(pointsVec3[n - 1]).addScaledVector(dirN, -0.06);
    g.add(sN);
  }
  return { group: g, wireMat, tube };
}

/** ESP32 30P 扩展板前后两排真实引脚丝印表（左端 -X 为 USB/DC 侧 i=0，右端 +X 为天线侧 i=14） */
export const ESP32_FRONT_PINS = [
  'VIN', 'GND', '13', '12', '14', '27', '26', '25', '33', '32', '35', '34', 'VN', 'VP', 'EN',
];
export const ESP32_REAR_PINS = [
  '3V3', 'GND', '15', '2', '4', 'RX2', 'TX2', '5', '18', '19', '21', 'RX0', 'TX0', '22', '23',
];

/**
 * 查询控制板（ESP32 扩展板 或 UNO+Sensor Shield V5）上任意精确引脚的局部三维插接底座坐标
 * - pinName: 如 '13', '26', '27', '33', '25', '32', '35', '21', '23' (ESP32) 或 'D13', 'D12', 'D11', 'D6', 'D5', 'D4', 'D3', 'A0', 'A5' (UNO)
 * - rowType: 'G' (黑排针) | 'V' (红排针) | 'S' (黄排针)
 */
export function getControllerPinLocal(board, pinName, rowType = 'S') {
  const rowAbsZ = rowType === 'G' ? 0.1912 : rowType === 'V' ? 0.2166 : 0.242;

  if (board === 'esp32') {
    const hdrCenterX = 0.055;
    let idx = ESP32_FRONT_PINS.indexOf(String(pinName));
    if (idx >= 0) {
      return new THREE.Vector3(hdrCenterX + (idx - 7) * 0.0254, 0.041, -rowAbsZ);
    }
    idx = ESP32_REAR_PINS.indexOf(String(pinName));
    if (idx >= 0) {
      return new THREE.Vector3(hdrCenterX + (idx - 7) * 0.0254, 0.041, rowAbsZ);
    }
    return new THREE.Vector3(hdrCenterX, 0.041, -rowAbsZ);
  }

  // Arduino UNO + Sensor Shield V5 (Shield 叠在 UNO 局部偏移 (0.068, 0.101, 0) 上)
  const sxOff = 0.068;
  const syOff = 0.101 + 0.041;
  const pStr = String(pinName).toUpperCase();
  if (pStr.startsWith('A')) {
    // 后排 A0..A5 (i = 0..5)
    const aNum = Math.max(0, Math.min(5, Number(pStr.slice(1)) || 0));
    const lx = sxOff + 0.115 + (aNum - 2.5) * 0.0254;
    return new THREE.Vector3(lx, syOff, rowAbsZ);
  }
  // 前排 D13..D0 (左起 i=0 为 D13，右至 i=13 为 D0，与真实 UNO 数字排母完全对齐！)
  const dNum = Math.max(0, Math.min(13, Number(pStr.replace(/^D/, '')) || 0));
  const col = 13 - dNum;
  const lx = sxOff + 0.025 + (col - 6.5) * 0.0254;
  return new THREE.Vector3(lx, syOff, -rowAbsZ);
}

/**
 * 单独构造 1:1 真实毫米比例 ESP32 30P 扩展底板 (68.6 × 53.4 mm -> 0.686 × 0.534)
 * - 局部 X 为长边 68.6mm（-X 左端为 DC 电源座，+X 右端为天线侧）
 * - 局部 Z 为宽边 53.4mm（两侧 z = ±0.127 为 15P 黑色高排母，外侧依次为黑G/红V/黄S 2.54mm 排针）
 * - 4 颗螺丝定位孔严格位于 CTRL_MOUNT_HOLES_LOCAL = (±0.295, ±0.222)，与车体 4 根 10mm 铜柱零误差同轴！
 */
export function buildEsp32ExpansionBoard() {
  const g = new THREE.Group();
  const hdrCenterX = 0.055;

  const basePcb = buildSilkscreenPcb(
    0.686,
    0.534,
    0.016,
    '#22272F',
    (ctx, w, h) => {
      const toPxX = (lx) => ((lx + 0.343) / 0.686) * w;
      const toPxZ = (lz) => ((lz + 0.267) / 0.534) * h;

      ctx.fillStyle = '#E9EEF5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 21px monospace';

      // 逐列丝印全部 30 颗真实引脚编号（微距推近可直接核对每根杜邦线针位！）
      ESP32_FRONT_PINS.forEach((lbl, i) => {
        ctx.fillText(lbl, toPxX(hdrCenterX + (i - 7) * 0.0254), toPxZ(-0.162));
      });
      ESP32_REAR_PINS.forEach((lbl, i) => {
        ctx.fillText(lbl, toPxX(hdrCenterX + (i - 7) * 0.0254), toPxZ(0.162));
      });

      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 22px monospace';
      for (const side of [-1, 1]) {
        ctx.fillText('G', toPxX(hdrCenterX - 7 * 0.0254 - 0.034), toPxZ(side * 0.1912));
        ctx.fillText('V', toPxX(hdrCenterX - 7 * 0.0254 - 0.034), toPxZ(side * 0.2166));
        ctx.fillText('S', toPxX(hdrCenterX - 7 * 0.0254 - 0.034), toPxZ(side * 0.242));
      }
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 23px sans-serif';
      ctx.fillText('V: 5V ⇄ 3V3', toPxX(-0.255), toPxZ(-0.155));
    },
    {
      holeCoordsLocal: CTRL_MOUNT_HOLES_LOCAL,
      padRingColor: '#C5CBD3',
      padHoleColor: '#07080A',
      edgeHex: '#171A20',
      traceColor: 'rgba(130, 145, 165, 0.22)',
      traceSeed: 31,
    }
  );
  g.add(basePcb);

  // 中央两排 15P 黑色高排母插座 (z = ±0.127, 间距 25.4mm)
  for (const sz of [-0.127, 0.127]) {
    const fem = buildFemaleHeaderRow(15, 0.0254, 0.085);
    fem.position.set(hdrCenterX, 0.016, sz);
    g.add(fem);
  }

  // 排母外侧三排 15P 镀金排针：G(黑 0.1912) · V(红 0.2166) · S(黄 0.2420)
  for (const side of [-1, 1]) {
    const rows = [
      [0.1912, 'black'],
      [0.2166, 'red'],
      [0.242, 'yellow'],
    ];
    for (const [rz, col] of rows) {
      const hdr = buildPinHeaderRow(15, 0.0254, col, true);
      hdr.position.set(hdrCenterX, 0.016, side * rz);
      g.add(hdr);
    }
  }

  // 左端 (-X = -0.295, z = 0) 黑色 DC 5.5×2.1mm 电源插座
  const dcJack = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.105, 0.09), MAT.blackGloss);
  dcJack.position.set(-0.285, 0.068, 0);
  const dcBore = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 18), MAT.darkBore);
  dcBore.rotation.z = Math.PI / 2;
  dcBore.position.set(-0.348, 0.068, 0);
  const dcPin = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 12), MAT.silverMetal);
  dcPin.rotation.z = Math.PI / 2;
  dcPin.position.set(-0.32, 0.068, 0);
  g.add(dcJack, dcBore, dcPin);

  // AMS1117 稳压器 + 滤波电容 + V 电源选择 3 针与黄色 5V 跳线帽
  const reg = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.03, 0.055), MAT.matteChip);
  reg.position.set(-0.26, 0.031, 0.11);
  const regTab = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.035), MAT.silverMetal);
  regTab.position.set(-0.22, 0.024, 0.11);
  g.add(reg, regTab);

  for (const cz of [-0.14, 0.155]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.055, 16), MAT.silverMetal);
    cap.position.set(-0.205, 0.044, cz);
    g.add(cap);
  }

  const jmpPins = buildPinHeaderRow(3, 0.0254, 'black', true);
  jmpPins.position.set(-0.275, 0.016, -0.105);
  const jumper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.052, 0.026), MAT.headerYellow);
  jumper.position.set(-0.288, 0.052, -0.105);
  jumper.name = 'v5-jumper';
  g.add(jmpPins, jumper);

  return g;
}

/**
 * 单独构造 1:1 真实毫米比例 ESP32 DevKit V1 核心板 (51.5 × 28.0 mm -> 0.515 × 0.280)
 * - 左端 (-X) 探出银色 Micro-USB 口 + EN / BOOT 微动按键 + CP2102
 * - 右端 (+X) 拉丝银 ESP-WROOM-32 屏蔽罩 + 金色蛇形 PCB 天线
 */
export function buildEsp32DevKitV1(withDownPins = false) {
  const g = new THREE.Group();

  const devPcb = buildSilkscreenPcb(
    0.515,
    0.28,
    0.016,
    '#141820',
    (ctx, w, h) => {
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('ESP32 DEVKIT V1', 88, h / 2 + 8);
      ctx.fillStyle = '#E5BD42';
      for (let i = 0; i < 15; i++) {
        const px = 66 + i * 27;
        ctx.beginPath();
        ctx.arc(px, 18, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, h - 18, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { cornerPads: false }
  );
  g.add(devPcb);

  // 左端外探拉丝银 Micro-USB 口
  const usb = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.028, 0.078), MAT.silverMetal);
  usb.position.set(-0.235, 0.03, 0);
  const usbSlot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.056), MAT.darkBore);
  usbSlot.position.set(-0.266, 0.03, 0);
  g.add(usb, usbSlot);

  // EN 与 BOOT 微动按键
  for (const sz of [-0.095, 0.095]) {
    const btnFrame = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.032), MAT.darkSteel);
    btnFrame.position.set(-0.195, 0.023, sz);
    const btnCap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), MAT.blackPlastic);
    btnCap.position.set(-0.195, 0.033, sz);
    g.add(btnFrame, btnCap);
  }

  // CP2102 QFN 芯片 + LDO 稳压管 + 状态贴片灯
  const cp2102 = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.052), MAT.matteChip);
  cp2102.position.set(-0.105, 0.022, 0.01);
  const ldo = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.016, 0.036), MAT.matteChip);
  ldo.position.set(-0.03, 0.024, 0.082);
  const pwrLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.006, 0.01), MAT.smdLedRed);
  pwrLed.position.set(-0.15, 0.019, -0.08);
  g.add(cp2102, ldo, pwrLed);

  // ESP-WROOM-32 子模组底板 + 拉丝金属镌刻屏蔽罩 + 蛇形 PCB 天线
  const modSub = new THREE.Mesh(new THREE.BoxGeometry(0.252, 0.008, 0.18), MAT.blackPlastic);
  modSub.position.set(0.125, 0.02, 0);
  g.add(modSub);

  const canCanvas = document.createElement('canvas');
  canCanvas.width = 256;
  canCanvas.height = 224;
  const cctx = canCanvas.getContext('2d');
  cctx.fillStyle = '#DCE3EC';
  cctx.fillRect(0, 0, 256, 224);
  cctx.strokeStyle = '#94A3B8';
  cctx.lineWidth = 5;
  cctx.strokeRect(10, 10, 236, 204);
  cctx.fillStyle = '#334155';
  cctx.font = 'bold 25px monospace';
  cctx.fillText('ESP-WROOM-32', 24, 108);
  cctx.font = '18px monospace';
  cctx.fillText('240MHz Wi-Fi', 44, 146);
  const canTex = new THREE.CanvasTexture(canCanvas);
  canTex.colorSpace = THREE.SRGBColorSpace;
  const canMat = new THREE.MeshStandardMaterial({ map: canTex, metalness: 0.76, roughness: 0.28 });
  const shieldCan = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.028, 0.16), [
    MAT.brushedAlu,
    MAT.brushedAlu,
    canMat,
    MAT.brushedAlu,
    MAT.brushedAlu,
    MAT.brushedAlu,
  ]);
  shieldCan.position.set(0.088, 0.038, 0);
  g.add(shieldCan);

  for (let i = 0; i < 4; i++) {
    const ant = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 0.003, 0.12 - i * 0.02),
      MAT.goldPin
    );
    ant.position.set(0.196 + i * 0.013, 0.025, 0);
    g.add(ant);
  }

  if (withDownPins) {
    for (const sz of [-0.127, 0.127]) {
      const baseBar = new THREE.Mesh(new THREE.BoxGeometry(0.381, 0.025, 0.025), MAT.headerBlack);
      baseBar.position.set(0, -0.0125, sz);
      g.add(baseBar);
      const pinGeo = new THREE.BoxGeometry(0.0064, 0.06, 0.0064);
      const inst = new THREE.InstancedMesh(pinGeo, MAT.goldPin, 15);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 15; i++) {
        dummy.position.set((i - 7) * 0.0254, -0.045, sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      g.add(inst);
    }
  }

  return g;
}

/** 叠插组合态：ESP32 DevKit V1 精准插入 30P 扩展底板（零穿模！） */
export function buildEsp32WithShield() {
  const g = new THREE.Group();
  const shield = buildEsp32ExpansionBoard();
  shield.userData.subPartId = 'esp32-shield';
  const devkit = buildEsp32DevKitV1(true);
  devkit.position.set(0.055, 0.126, 0);
  devkit.userData.subPartId = 'esp32-devkit';
  g.add(shield, devkit);
  g.userData.espParts = { shield, devkit };
  return g;
}

/** 单独构造 1:1 真实毫米比例 Arduino UNO R3 (68.6 × 53.4 mm -> 0.686 × 0.534) */
export function buildUnoBoardOnly() {
  const g = new THREE.Group();

  const unoPcb = buildSilkscreenPcb(
    0.686,
    0.534,
    0.016,
    '#0E7490',
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText('UNO', w - 165, h / 2 - 4);
      ctx.font = 'bold 18px monospace';
      ctx.fillText('ARDUINO R3', w - 185, h / 2 + 24);
      ctx.font = '16px monospace';
      ctx.fillText('DIGITAL (PWM~)', 110, 38);
      ctx.fillText('POWER   ANALOG IN', 110, h - 22);
    },
    {
      holeCoordsLocal: CTRL_MOUNT_HOLES_LOCAL,
      padRingColor: '#F8FAFC',
      padHoleColor: '#083344',
      edgeHex: '#0D5E75',
    }
  );
  g.add(unoPcb);

  // 左端 (-X) 大号银色 USB-B 方口 & 黑色 DC 电源插座
  const usbB = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.108, 0.12), MAT.silverMetal);
  usbB.position.set(-0.288, 0.07, -0.125);
  const dc = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.105, 0.09), MAT.blackGloss);
  dc.position.set(-0.295, 0.068, 0.155);
  const dcHole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 16), MAT.darkBore);
  dcHole.rotation.z = Math.PI / 2;
  dcHole.position.set(-0.362, 0.068, 0.155);
  g.add(usbB, dc, dcHole);

  // ATmega328P-PU 28 脚直插长条芯片 + 银色双列引脚
  const dipSock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.092), MAT.blackPlastic);
  dipSock.position.set(0.125, 0.027, 0.115);
  const dipChip = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.024, 0.076), MAT.matteChip);
  dipChip.position.set(0.125, 0.048, 0.115);
  g.add(dipSock, dipChip);

  const legGeo = new THREE.BoxGeometry(0.007, 0.028, 0.012);
  const legInst = new THREE.InstancedMesh(legGeo, MAT.silverMetal, 28);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 14; i++) {
    for (const side of [-1, 1]) {
      dummy.position.set(0.125 - 0.155 + i * 0.0238, 0.032, 0.115 + side * 0.042);
      dummy.updateMatrix();
      legInst.setMatrixAt(side < 0 ? i : 14 + i, dummy.matrix);
    }
  }
  g.add(legInst);

  // 16MHz 晶振 + 两颗银色滤波电容 + 复位按键
  const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, 0.038), MAT.silverMetal);
  xtal.position.set(0.015, 0.03, 0.02);
  for (const cz of [0.05, 0.115]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.058, 18), MAT.silverMetal);
    cap.position.set(-0.185, 0.045, cz);
    g.add(cap);
  }
  const rst = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.024, 14), MAT.headerRed);
  rst.position.set(-0.275, 0.028, -0.205);
  g.add(xtal, rst);

  // 上下边缘黑色 2.54mm 排母条
  const femTop1 = buildFemaleHeaderRow(10, 0.0254, 0.085);
  femTop1.position.set(-0.045, 0.016, -0.238);
  const femTop2 = buildFemaleHeaderRow(8, 0.0254, 0.085);
  femTop2.position.set(0.205, 0.016, -0.238);
  const femBot1 = buildFemaleHeaderRow(8, 0.0254, 0.085);
  femBot1.position.set(0.005, 0.016, 0.238);
  const femBot2 = buildFemaleHeaderRow(6, 0.0254, 0.085);
  femBot2.position.set(0.228, 0.016, 0.238);
  g.add(femTop1, femTop2, femBot1, femBot2);

  return g;
}

/** 单独构造 1:1 真实毫米比例 Sensor Shield V5.0 (53.8 × 53.4 mm -> 0.538 × 0.534) */
export function buildSensorShieldV5Only() {
  const g = new THREE.Group();

  const shieldPcb = buildSilkscreenPcb(
    0.538,
    0.534,
    0.016,
    '#1C5F92',
    (ctx, w, h) => {
      const toPxX = (lx) => ((lx + 0.269) / 0.538) * w;
      const toPxZ = (lz) => ((lz + 0.267) / 0.534) * h;

      ctx.fillStyle = '#EEF6FB';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 22px monospace';
      for (let c = 0; c < 14; c++) {
        ctx.fillText(String(13 - c), toPxX(0.025 + (c - 6.5) * 0.0254), toPxZ(-0.158));
      }
      for (let a = 0; a < 6; a++) {
        ctx.fillText(`A${a}`, toPxX(0.115 + (a - 2.5) * 0.0254), toPxZ(0.156));
      }
      ctx.fillStyle = '#FACC15';
      for (const [lbl, rz] of [
        ['G', -0.1912],
        ['V', -0.2166],
        ['S', -0.242],
      ]) {
        ctx.fillText(lbl, toPxX(0.025 - 6.5 * 0.0254 - 0.032), toPxZ(rz));
      }
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText('SENSOR SHIELD V5', toPxX(0.03), toPxZ(0.01));
    },
    {
      cornerPads: false,
      edgeHex: '#154A76',
      traceColor: 'rgba(130, 190, 235, 0.25)',
      traceSeed: 17,
    }
  );
  g.add(shieldPcb);

  // 顶部 D0..D13 的 G/V/S 三色排针阵列
  for (const [rz, col] of [
    [-0.1912, 'black'],
    [-0.2166, 'red'],
    [-0.242, 'yellow'],
  ]) {
    const rTop = buildPinHeaderRow(14, 0.0254, col, true);
    rTop.position.set(0.025, 0.016, rz);
    g.add(rTop);
  }
  // 底部 A0..A5 的 G/V/S 三色排针阵列
  for (const [rz, col] of [
    [0.1912, 'black'],
    [0.2166, 'red'],
    [0.242, 'yellow'],
  ]) {
    const rBot = buildPinHeaderRow(6, 0.0254, col, true);
    rBot.position.set(0.115, 0.016, rz);
    g.add(rBot);
  }

  const pwrTerm = buildScrewTerminal(2, 0.0508, false);
  pwrTerm.position.set(-0.18, 0.016, 0.16);
  const selCap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.042, 0.026), MAT.headerBlack);
  selCap.position.set(-0.18, 0.036, 0.055);
  g.add(pwrTerm, selCap);

  return g;
}

/** 叠插组合态：Arduino UNO R3 + Sensor Shield V5 */
export function buildUnoWithShield() {
  const g = new THREE.Group();
  const uno = buildUnoBoardOnly();
  uno.userData.subPartId = 'uno-board';
  const shield = buildSensorShieldV5Only();
  shield.position.set(0.068, 0.101, 0);
  shield.userData.subPartId = 'uno-shield';
  g.add(uno, shield);
  g.userData.unoParts = { uno, shield };
  return g;
}
