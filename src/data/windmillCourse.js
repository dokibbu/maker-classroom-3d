/**
 * 第 02 课：《桌面智能风力发电机（风车储能测功站）》完整 10 步互动教学与 SOP v5.0 工业级硬件数据
 * - 严格统一物理比例尺：1 Three.js unit = 100 mm
 * - 涵盖真实新能源工程链路：三叶翼型气动捕风 → 永磁微电机发电 → 肖特基全桥整流升压 → 法拉超级电容储能 → 电压测功 / 霍尔测速 → MOSFET 智能路灯与过速电子刹车保护！
 * - 支持 Arduino UNO R3 (+ Sensor Shield V5) 与 ESP32 DevKit V1 (+ 30P 扩展板) 无缝双板切换
 */

export const WINDMILL_PARTS = [
  // ===== 激光切割光学亚克力骨架与塔架 =====
  {
    id: 'bottom-deck',
    name: '光学亚克力测功底座板 (176×132 mm)',
    shortLabel: '底座板',
    enTag: 'Laser-Cut Acrylic Base Plate',
    category: '结构件',
    quantityText: '1×',
    installStep: 2,
    installStepTitle: '塔架',
    summary: '3.6 mm 激光切割高透微倒角亚克力底板，底部配 4 颗微颗粒硫化橡胶防滑减振脚垫，吸收高风速旋转共振。',
    classroomAnalogy: '整座风力发电场的“混凝土地基”，下面减振防滑，上面通过 4 根 136 mm 黄铜塔柱稳稳拉住高空机舱！',
    params: [
      { label: '外形尺寸', value: '176 × 132 × 3.6 mm（R18 圆角 + 0.3 mm 光学倒角）' },
      { label: '塔基孔距', value: '44 × 44 mm 正方格构塔基同轴 M3 通孔' },
    ],
    reusableInCourses: ['第 02 课：风力发电机', '第 01 课：智能加湿器'],
  },
  {
    id: 'mid-deck',
    name: '中层仪表配电甲板 (176×132 mm)',
    shortLabel: '配电甲板',
    enTag: 'Instrument & Power Mid Deck',
    category: '结构件',
    quantityText: '1×',
    installStep: 2,
    installStepTitle: '塔架',
    summary: '距底板 26 mm 架起的透明电路承载层，集成主控 4 颗 M3 同轴孔、塔心 Ø16 mm 穿线过孔与前缘智能路灯固定孔。',
    classroomAnalogy: '风电场塔底的“升压变电站机房”，所有整流、储能、测功与单片机大脑都整齐排布在这块甲板上！',
    params: [
      { label: '关键开孔', value: '4× 塔柱过孔 + Ø16 mm 穿塔走线孔 + 4× 主控铜柱孔' },
      { label: '离地高度', value: '31.6 mm（下方形成整洁隐蔽理线空腔）' },
    ],
    reusableInCourses: ['第 02 课：风力发电机'],
  },
  {
    id: 'tower-brace',
    name: '高空塔架中腰抗扭环 + 机舱平台',
    shortLabel: '塔腰与机舱板',
    enTag: 'Tower Mid-Brace & Nacelle Deck',
    category: '结构件',
    quantityText: '1 套',
    installStep: 2,
    installStepTitle: '塔架',
    summary: '由 62×62 mm 中腰抗扭环与 76×64 mm 顶部机舱平台组成，穿套于 4 根 136 mm 黄铜塔柱上，确保高风速下机舱零晃动，并留出中央穿线导向孔。',
    classroomAnalogy: '就像埃菲尔铁塔腰间的横向拉筋和塔顶观景台，让 14 cm 高的塔架既通透轻盈又纹丝不动！',
    params: [
      { label: '机舱高度', value: '140 mm（保证 Ø140 mm 叶轮最低叶尖距甲板 >55 mm 安全净空）' },
      { label: '走线通道', value: '机舱后槽 → 中腰导向孔 → 甲板塔心孔，全链路连续穿塔' },
    ],
    reusableInCourses: ['第 02 课：风力发电机'],
  },
  // ===== 气动捕风与电磁发电核心 =====
  {
    id: 'dc-generator',
    name: 'RF-500 永磁直流微发电机 + U 型支架',
    shortLabel: '永磁发电机',
    enTag: 'RF-500 Permanent-Magnet Generator',
    category: '核心执行与发电',
    quantityText: '1 套',
    installStep: 3,
    installStepTitle: '机舱',
    summary: '拉丝铝合金机身、内置钕铁硼永磁定子与多极铜线转子，低启动力矩（微风 2.2 m/s 即可起转），空载输出 0–12V 直流电。',
    classroomAnalogy: '电动机倒过来转就是发电机！靠法拉第电磁感应定律，把风吹动线圈切割磁感线的机械能直接变成电能。',
    params: [
      { label: '机身规格', value: 'Ø32 × 48 mm · 不锈钢 Ø3 mm 出力轴' },
      { label: '输出范围', value: 'DC 0–12 V（额定 500–800 mW，微风即有电压输出）' },
      { label: '固定方式', value: '双片激光亚克力 U 型抱箍同轴锁定于机舱顶板' },
    ],
    reusableInCourses: ['第 02 课：风力发电机', '手摇应急发电实验'],
  },
  {
    id: 'rotor-blades',
    name: '三叶 NACA 扭转翼型叶轮 (Ø140 mm)',
    shortLabel: '三叶风车轮',
    enTag: '3-Blade Twisted Airfoil Rotor',
    category: '核心执行与发电',
    quantityText: '1 套',
    installStep: 3,
    installStepTitle: '机舱',
    summary: '流线整流罩配合三片带 18° 最佳攻角（桨距角）的 NACA 翼型叶片，利用伯努利升力差高效捕风，远超平板扇叶效率！',
    classroomAnalogy: '就像三把旋转的微型飞机机翼！第 10 步实验室可一键把叶片扭歪至 65° 失速角，亲眼验证功率瞬间暴跌 90%！',
    params: [
      { label: '扫风直径', value: 'Ø140 mm（单叶长 70 mm，3×120° 动平衡分布）' },
      { label: '最佳攻角', value: '18° 空气动力升力倾角（偏至 65° 将进入失速低效区）' },
    ],
    reusableInCourses: ['第 02 课：风力发电机'],
  },
  {
    id: 'tail-vane',
    name: '空气动力尾舵风向标组件',
    shortLabel: '机舱尾舵',
    enTag: 'Aerodynamic Tail Vane Fin',
    category: '结构件',
    quantityText: '1 套',
    installStep: 3,
    installStepTitle: '机舱',
    summary: '双黄铜尾梁配流线垂尾舵面，装于机舱正后方，用于平衡前置叶轮力矩并在真实风场中自动对风（偏航迎风）。',
    classroomAnalogy: '就像箭羽和风向标，保证风车永远把“脸”迎着风来的方向！',
    params: [
      { label: '尾梁材质', value: '双根 M3 黄铜杆 + 亚克力翼型垂尾片' },
    ],
    reusableInCourses: ['第 02 课：风力发电机'],
  },
  // ===== 能量调理：整流升压 + 法拉超级电容储能 =====
  {
    id: 'rectifier-module',
    name: '肖特基全桥整流 + 5V 升压充电板',
    shortLabel: '整流升压板',
    enTag: 'Schottky Bridge Rectifier & Boost',
    category: '功率驱动',
    quantityText: '1×',
    installStep: 4,
    installStepTitle: '整流储能',
    summary: '4 颗低压降 1N5819 肖特基二极管组成全桥整流（防反接 + 防电容倒灌电烧电机！），再经升压电感把微风 2.5–9V 稳压为 5.0V 充电。',
    classroomAnalogy: '电能的“单向防倒流闸门 + 自动水泵”：不管风怎么吹，电只许流进电容不许倒流回电机，微风低压也能抬高到 5V！',
    params: [
      { label: '整流器件', value: '4× 1N5819 肖特基二极管（正向压降仅 0.3 V）' },
      { label: '稳压输出', value: 'DC 5.0 V 稳压（宽输入 2.0–12.0 V，带绿色发电指示灯）' },
    ],
    reusableInCourses: ['第 02 课：风力发电机', '太阳能追光储能站'],
  },
  {
    id: 'supercap-bank',
    name: '双联 5.5V 4.0F 法拉超级电容储能组',
    shortLabel: '法拉电容组',
    enTag: '2× 5.5V 4.0F Supercapacitor Bank',
    category: '供电与储能',
    quantityText: '1 套',
    installStep: 4,
    installStepTitle: '整流储能',
    summary: '两颗 4 法拉超大容量法拉电容并联（总计 8.0F）带均压电阻：大风来时毫秒级吞吐快充，无风停转时像“电力蓄水池”继续点亮路灯！',
    classroomAnalogy: '风力忽大忽小不稳定，法拉电容就是“秒充蓄水池”——无寿命焦虑（可充放 50 万次），风停后还能稳稳亮灯几十秒！',
    params: [
      { label: '总电容量', value: '8.0 Farad @ 5.5 V（内置过压均压泄放保护）' },
      { label: '充放寿命', value: '> 500,000 次循环，零锂电鼓包起火风险' },
    ],
    reusableInCourses: ['第 02 课：风力发电机', '手摇发电储能实验'],
  },
  {
    id: 'mosfet-load',
    name: 'D4184 MOSFET 路灯与电子刹车模块',
    shortLabel: 'MOSFET 刹车板',
    enTag: 'D4184 Load & Overspeed Brake MOSFET',
    category: '功率驱动',
    quantityText: '1×',
    installStep: 4,
    installStepTitle: '整流储能',
    summary: '复用第 01 课核心积木！此处一板两用：平时 PWM 无级调光点亮桌面路灯，遭遇台风过速 (>12 m/s) 时接通泄荷电阻实施电子电磁刹车！',
    classroomAnalogy: '既当路灯的“无级调光开关”，又当风车的“电磁ABS急刹卡钳”——大台风来了立刻拉闸限速保机舱！',
    params: [
      { label: '核心芯片', value: 'D4184 逻辑电平双 MOSFET（3.3V / 5V 通用）' },
      { label: '泄荷保护', value: '过速 >900 RPM 自动导通电磁阻尼泄荷制动' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：风力发电机', '第 03 课：温控小风扇'],
  },
  // ===== 双主板（UNO / ESP32 各自独立散件） =====
  {
    id: 'uno-board',
    name: 'Arduino UNO R3 主控板',
    shortLabel: 'Arduino UNO',
    enTag: 'Arduino UNO R3 (ATmega328P)',
    category: '主控与扩展',
    quantityText: '1×',
    boardOnly: 'uno',
    installStep: 5,
    installStepTitle: '主控板',
    summary: '5V 经典入门单片机，负责高频采集发电电压 ADC、计算霍尔转速 RPM、估算实时功率 mW、刷新 OLED 与执行过速刹车！',
    classroomAnalogy: '风力发电站的“离线调度员”，毫秒级监控转速、电压、电容电量与路灯开关。',
    params: [
      { label: 'ADC 分辨率', value: '10-bit (0–1023)，接 5:1 分压模块可测 0–25V' },
      { label: '硬件中断', value: 'D2 外部中断实时捕捉叶轮霍尔脉冲算 RPM' },
    ],
    reusableInCourses: ['全系列 15+ 门课程通用基础主控'],
  },
  {
    id: 'uno-shield',
    name: 'Sensor Shield V5 传感器扩展板',
    shortLabel: 'Sensor Shield V5',
    enTag: 'UNO Sensor Shield V5.0',
    category: '主控与扩展',
    quantityText: '1×',
    boardOnly: 'uno',
    installStep: 5,
    installStepTitle: '主控板',
    summary: '直接叠插在 UNO 上方引出全套黑 G / 红 V / 黄 S 三排镀金排针，让风电测功站全部 7 路传感器免面包板直接稳固插线。',
    classroomAnalogy: '让主控每个引脚自带电源和地线的“模块化排插”，零散线缠绕。',
    params: [
      { label: '排针定义', value: '黑 G(GND) · 红 V(5V) · 黄 S(Signal)' },
    ],
    reusableInCourses: ['全系列 Arduino UNO 免面包板课程'],
  },
  {
    id: 'esp32-shield',
    name: 'ESP32 30P IO 扩展底板',
    shortLabel: 'ESP32 扩展底板',
    enTag: 'ESP32 30-Pin Expansion Board',
    category: '主控与扩展',
    quantityText: '1×',
    boardOnly: 'esp32',
    installStep: 5,
    installStepTitle: '主控板',
    summary: '68.6×53.4 mm 黑色沉金扩展底板，带 DC 5.5×2.1 mm 供电座与 30 路清晰丝印 G/V/S 镀金排针。',
    classroomAnalogy: 'ESP32 的标准扩展底座，与 UNO 共用 59.0×44.4 mm 四角同轴铜柱孔位。',
    params: [
      { label: '供电选择', value: 'V 跳线帽设 5V，为 OLED 与 WS2812 功率条供电' },
    ],
    reusableInCourses: ['全系列 ESP32 物联网课程'],
  },
  {
    id: 'esp32-devkit',
    name: 'ESP32 DevKit V1 核心板 (30 针)',
    shortLabel: 'ESP32 DevKit V1',
    enTag: 'ESP32-WROOM-32 DevKit V1',
    category: '主控与扩展',
    quantityText: '1×',
    boardOnly: 'esp32',
    installStep: 5,
    installStepTitle: '主控板',
    summary: '双核 240 MHz 物联网主控，不仅精准测算风电功率曲线，还能开启 Wi-Fi 热点把实时发电量推上网页监控大屏！',
    classroomAnalogy: '带无线遥测电台的“云端风电管家”，注意 ADC 模拟脚需选 ADC1 (GPIO 34) 并做好 ≤3.3V 分压。',
    params: [
      { label: 'ADC1 通道', value: '12-bit (0–4095) · GPIO 34 测电压 / GPIO 35 测电容' },
      { label: '外部中断', value: 'GPIO 4 捕获机舱霍尔测速脉冲计算 RPM' },
    ],
    reusableInCourses: ['全系列 ESP32 物联网课程'],
  },
  // ===== 传感、屏显、功率条与路灯负载 =====
  {
    id: 'voltage-sensor',
    name: '0–25V 精密电阻分压测功模块',
    shortLabel: '电压测功板',
    enTag: '0-25V Precision Voltage Divider',
    category: '传感器',
    quantityText: '1×',
    installStep: 6,
    installStepTitle: '传感与负载',
    summary: '板载 30kΩ + 7.5kΩ 精密 5:1 电阻分压网络，把风力发电机最高 15V 电压安全缩小 5 倍进单片机 ADC，实时换算发电电压与功率 mW！',
    classroomAnalogy: '风车的“安全电表降压镜”：把 12V 强风电压缩小 5 倍变成 2.4V 告诉单片机，彻底保护芯片不被高压击穿！',
    params: [
      { label: '分压系数', value: '5 : 1（7.5kΩ / (30kΩ + 7.5kΩ) = 0.2）' },
      { label: '安全量程', value: 'UNO 0–25 V · ESP32 0–16.5 V（天然 ≤3.3V 安全）' },
    ],
    reusableInCourses: ['第 02 课：风力发电机', '智能电池内阻测试仪'],
  },
  {
    id: 'rpm-sensor',
    name: '机舱霍尔磁敏转速传感器 (RPM)',
    shortLabel: '霍尔测速头',
    enTag: 'Hall-Effect Rotor RPM Sensor',
    category: '传感器',
    quantityText: '1×',
    installStep: 6,
    installStepTitle: '传感与负载',
    summary: '安装在机舱叶轮毂侧方 3 mm 处，每当叶轮背面的小磁铁扫过一次就输出一个数字低脉冲，通过单片机中断算出精确转速 (RPM)！',
    classroomAnalogy: '风车的“非接触式码表”，就像自行车辐条上的磁铁传感器，零摩擦测出每分钟转几百圈！',
    params: [
      { label: '检测方式', value: '3144 霍尔开关（每圈 1 脉冲，触发硬件中断）' },
      { label: '走线路径', value: '3 芯排线从机舱沿塔心孔与发电机线并行连续下穿' },
    ],
    reusableInCourses: ['第 02 课：风力发电机', '第 03 课：温控小风扇'],
  },
  {
    id: 'oled-screen',
    name: '0.96" OLED 风电功率仪表盘 + 斜架',
    shortLabel: '0.96" OLED 屏',
    enTag: '0.96" I2C Power Telemetry OLED',
    category: '执行与显示',
    quantityText: '1 套',
    installStep: 6,
    installStepTitle: '传感与负载',
    summary: '复用第 01 课同款 I²C 自发光屏与 25° 前倾透明支架，实时跳动显示发电功率 mW、转速 RPM、电压 V、电容电量条与过速刹车警告！',
    classroomAnalogy: '风力发电站的“实时发电监控屏”，风一大一吹就能看到功率数字蹭蹭往上涨。',
    params: [
      { label: '分辨率/地址', value: '128 × 64 像素 · I²C 地址 0x3C' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：风力发电机', '第 03 课：温控小风扇'],
  },
  {
    id: 'led-streetlamp',
    name: '桌面微型铝合金 LED 智慧路灯负载',
    shortLabel: '微型 LED 路灯',
    enTag: 'Desktop Gooseneck LED Streetlamp',
    category: '核心执行与发电',
    quantityText: '1×',
    installStep: 6,
    installStepTitle: '传感与负载',
    summary: '拉丝铝合金鹅颈灯杆 + 暖金色高光效贴片 LED 灯头，由法拉电容经 MOSFET 供电点亮，把无形的风能转化成眼前温暖真实的灯光！',
    classroomAnalogy: '整套风力发电系统的“能量终点站”：微风亮微光、大风满亮度、停风靠电容续航缓暗！',
    params: [
      { label: '额定负载', value: '5 V / 60 mA（0.3 W 暖金 3200K 高效 LED）' },
      { label: '灯杆高度', value: '72 mm 拉丝铝弯臂（内藏正负供电导线）' },
    ],
    reusableInCourses: ['第 02 课：风力发电机', '光控智慧路灯课'],
  },
  {
    id: 'rgb-gauge',
    name: 'WS2812B 8 珠横排风电功率灯条',
    shortLabel: 'WS2812 功率条',
    enTag: '8-LED WS2812B Power Meter Bar',
    category: '执行与显示',
    quantityText: '1×',
    installStep: 6,
    installStepTitle: '传感与负载',
    summary: '装在塔基正前方的 8 珠可编程全彩灯条：随实时发电功率从左至右逐格点亮（绿微风 → 橙满发 → 红闪台风过速刹车）！',
    classroomAnalogy: '像音响电平表一样的“风电能量进度条”，隔着桌子一眼就能看懂风力有多猛！',
    params: [
      { label: '灯珠排列', value: '8× 5050 WS2812B 单线串行（长 54 mm）' },
    ],
    reusableInCourses: ['第 02 课：风力发电机', '第 01 课：智能加湿器'],
  },
  {
    id: 'mode-button',
    name: '负载与刹车模式轻触按键模块',
    shortLabel: '模式按键',
    enTag: 'Load & Brake Mode Tactile Button',
    category: '执行与显示',
    quantityText: '1×',
    installStep: 6,
    installStepTitle: '传感与负载',
    summary: '复用第 01 课轻触按键模块（INPUT_PULLUP），短按循环切换：自动并网路灯 / 强制满载 / 纯电容储能 / 强制电子刹车。',
    classroomAnalogy: '风电场的“调度换挡键”，一键体验空载高速旋转与接通刹车负载瞬间降速的电磁阻尼感！',
    params: [
      { label: '触发方式', value: 'INPUT_PULLUP 低电平触发' },
    ],
    reusableInCourses: ['全系列家电互动课通用人机按键'],
  },
  {
    id: 'active-buzzer',
    name: '5V 有源过速与满电报警蜂鸣器',
    shortLabel: '有源蜂鸣器',
    enTag: '5V Active Overspeed Buzzer',
    category: '执行与显示',
    quantityText: '1×',
    installStep: 7,
    installStepTitle: '供电与刹车',
    summary: '遭遇超强阵风 (>12 m/s) 触发电磁刹车时发出急促滴滴警报；在 ESP32 班经 S8050 NPN 三极管 + 1kΩ 热缩包驱动。',
    classroomAnalogy: '风车遭遇狂风时的“安全警报哨”，提醒值班员已自动介入电磁减速！',
    params: [
      { label: '工作电压', value: 'DC 5 V（ESP32 配 S8050 NPN 放大驱动）' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：风力发电机', '基准课：四驱避障车'],
  },
  // ===== 供电切换、保护件与紧固线材 =====
  {
    id: 'power-switch',
    name: '储能 / 外部调试电源拨动开关',
    shortLabel: '总电源开关',
    enTag: 'SPDT Power Select Switch',
    category: '供电与储能',
    quantityText: '1×',
    installStep: 7,
    installStepTitle: '供电与刹车',
    summary: '用于切换单片机供电来源或一键切断全站总电源，焊脚套黑色热缩套管完全绝缘。',
    classroomAnalogy: '配电室的“并网/脱网刀闸开关”。',
    params: [{ label: '接线方式', value: '串联于 5V 储能总母线正极' }],
    reusableInCourses: ['全系列硬件作品标配开关'],
  },
  {
    id: 'dc-plug',
    name: '带螺丝端子的 DC 汇流插头 (5.5×2.1 mm)',
    shortLabel: 'DC 汇流插头',
    enTag: 'DC 5.5×2.1 mm Screw Plug',
    category: '供电与储能',
    quantityText: '1×',
    installStep: 7,
    installStepTitle: '供电与刹车',
    summary: '把超级电容 5V 稳压输出一分为二：一路推入主控 DC 座为其供电，另一路直供 MOSFET 路灯与泄荷刹车支路！',
    classroomAnalogy: '复用基准课汇流理念：储能母线并联分流 + 全机严格单点共地。',
    params: [{ label: '极性规范', value: '中心 + 接红线，外环 − 接黑线' }],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：风力发电机', '基准课：四驱避障车'],
  },
  {
    id: 'esp32-npn',
    name: 'S8050 NPN 三极管 + 1kΩ 电阻组',
    shortLabel: 'NPN + 1kΩ',
    enTag: 'S8050 NPN Buzzer Driver Kit',
    category: '功率驱动',
    quantityText: '1 组',
    boardOnly: 'esp32',
    installStep: 7,
    installStepTitle: '供电与刹车',
    summary: 'ESP32 班专属驱动组件：用 3.3V GPIO 27 经 1kΩ 基极电阻驱动 S8050 开关 5V 蜂鸣器，第 7 步在绿垫台面预焊热缩包覆。',
    classroomAnalogy: '3.3V 弱信号推动 5V 洪亮警报声的“袖珍继电器”。',
    params: [{ label: '引脚顺序', value: '面朝平面左起 E(GND) · B(1kΩ→GPIO27) · C(蜂鸣器−)' }],
    reusableInCourses: ['全系列 ESP32 进阶课程'],
  },
  {
    id: 'esp32-divider',
    name: '1kΩ + 2kΩ 电容电量分压电阻组',
    shortLabel: '1kΩ + 2kΩ',
    enTag: 'ESP32 Supercap 5V→3.3V Divider',
    category: '功率驱动',
    quantityText: '1 组',
    boardOnly: 'esp32',
    installStep: 7,
    installStepTitle: '供电与刹车',
    summary: '把超级电容满电 5.0V 电压按 2/3 比例降压至 3.33V 送入 ESP32 ADC1 (GPIO 35)，实时测出储能百分比且 100% 保护芯片！',
    classroomAnalogy: '5V 储能池进入 3.3V 大脑前的“安全比例尺”。',
    params: [{ label: '安全电压', value: '5.0 V × 2k / (1k + 2k) = 3.33 V ≤ 3.3V 上限' }],
    reusableInCourses: ['全系列 ESP32 5V 传感课'],
  },
  {
    id: 'm3-standoffs',
    name: '12× M3 黄铜塔柱与立柱组 (136/26/10 mm)',
    shortLabel: '12× M3 铜柱',
    enTag: '12× M3 Brass Tower & Deck Standoffs',
    category: '紧固件与线材',
    quantityText: '12 根',
    installStep: 2,
    installStepTitle: '塔架',
    summary: '4 根 136 mm 细长六角黄铜塔架主柱 + 4 根 26 mm 底座支撑柱 + 4 根 10 mm 主控防潮铜柱，全站同源坐标 0.000 mm 同轴！',
    classroomAnalogy: '撑起整座高空风车塔架的金色钢骨。',
    params: [{ label: '明细', value: '4×136 mm（塔架）· 4×26 mm（甲板）· 4×10 mm（主控）' }],
    reusableInCourses: ['全系列多层结构创客课'],
  },
  {
    id: 'm3-fasteners',
    name: '16× M3×6 mm 不锈钢圆头螺丝',
    shortLabel: '16× M3 螺丝',
    enTag: '16× M3×6 mm Pan-Head Screws',
    category: '紧固件与线材',
    quantityText: '16 颗',
    installStep: 2,
    installStepTitle: '塔架',
    summary: '304 不锈钢十字盘头机丝螺丝，按每一步真实用量自动从绿色切割垫上递减消耗。',
    classroomAnalogy: '每拧上一颗螺丝，工作台散件区的余料就减少一颗，与真实手工组装 100% 同步！',
    params: [{ label: '规格', value: 'M3 × 6 mm 304 不锈钢' }],
    reusableInCourses: ['全系列创客套件通用紧固件'],
  },
  {
    id: 'hookup-wires',
    name: '红黑 22AWG 功率输电线卷',
    shortLabel: '红黑输电线',
    enTag: '22AWG Red/Black Power Wire Coils',
    category: '供电与储能',
    quantityText: '1 组',
    installStep: 3,
    installStepTitle: '机舱',
    summary: '低内阻镀锡多股红黑硅胶线，用于机舱穿塔主干、整流板至法拉电容快充线以及路灯/刹车功率干线。',
    classroomAnalogy: '风力发电机的“高压输电铁塔电缆”，线够粗才不会白白发热浪费宝贵风能！',
    params: [{ label: '载流能力', value: '22AWG 镀锡软硅胶线 (>3 A)' }],
    reusableInCourses: ['全系列功率电路课'],
  },
  {
    id: 'dupont-wires-20',
    name: '20× 彩色母对母杜邦排线 (15 cm)',
    shortLabel: '20× 杜邦线 (F-F)',
    enTag: '20× Jumper Wires (F–F, 15 cm)',
    category: '供电与储能',
    quantityText: '20 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '标准 2.54 mm 间距彩虹排线，第 8 步逐根双端沿排针法向笔直推入，打通全站 7 路测功与控制信号！',
    classroomAnalogy: '连接风车感官与单片机大脑的彩色神经网络。',
    params: [{ label: '接口', value: '2.54 mm F-F，15 cm' }],
    reusableInCourses: ['全系列 3D 硬件互动课通用线材'],
  },
  // ===== 独立组装线束 partId（悬停透视 / 穿透亚克力点击详情卡专用） =====
  {
    id: 'wire-gen',
    name: '机舱永磁发电机穿塔连续输电主线',
    enTag: 'Down-Tower Continuous Generator Bus',
    category: '已装线束',
    quantityText: '2 芯',
    installStep: 3,
    installStepTitle: '机舱',
    summary: '从顶部 RF-500 发电机尾部焊耳出发，经机舱后槽 → 中腰抗扭环导孔 → 中甲板塔心孔一路物理连续直抵下方肖特基整流板输入端子！',
    classroomAnalogy: '真正风力发电机塔筒里的主输电电缆：一根连续到底、绝无中途断头！',
    params: [
      { label: '路径', value: '机舱发电机 +/− → 穿塔导孔 → 整流板 AC/GEN IN' },
      { label: '线规', value: '红 / 黑 22AWG 软硅胶线' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-charge',
    name: '整流升压板 → 法拉超级电容快充母线',
    enTag: 'Rectifier 5V → Supercap Charge Bus',
    category: '已装线束',
    quantityText: '2 芯',
    installStep: 4,
    installStepTitle: '整流储能',
    summary: '将肖特基整流升压后的稳定 5V 直流电贴板输送至前侧双联 8.0F 法拉电容储能端子，并同步引出测功采样点。',
    classroomAnalogy: '把风车发出的电送入“超级电容蓄水池”的粗水管。',
    params: [{ label: '路径', value: '整流板 5V OUT → 法拉电容组 +/− 端子' }],
    isWireSpec: true,
  },
  {
    id: 'wire-lamp',
    name: 'MOSFET → 桌面 LED 智慧路灯功率线',
    enTag: 'MOSFET OUT → LED Streetlamp Load',
    category: '已装线束',
    quantityText: '2 芯',
    installStep: 6,
    installStepTitle: '传感与负载',
    summary: '从后右 MOSFET 负载输出端子沿甲板右侧通道直连前右铝合金 LED 路灯底座，实现 PWM 无级亮度控制与过速泄荷。',
    classroomAnalogy: '受单片机指挥的点灯电力专线。',
    params: [{ label: '路径', value: 'MOSFET OUT+/OUT− → LED 智慧路灯正负极' }],
    isWireSpec: true,
  },
  {
    id: 'wire-power',
    name: '5V 储能总汇流干线 (电容 → 开关 → DC/MOSFET)',
    enTag: '5V Storage Power Distribution Bus',
    category: '已装线束',
    quantityText: '4 芯',
    installStep: 7,
    installStepTitle: '供电与刹车',
    summary: '法拉电容储能 5V 经总开关汇入绿色 DC 螺丝端子插头，一分为二并联直供主控 DC 座与 MOSFET VIN 功率端，全站单点共地！',
    classroomAnalogy: '大电流路灯/刹车回路与单片机独立并联取电，杜绝大风刹停时主控欠压重启。',
    params: [{ label: '拓扑', value: '法拉电容 5V → 总开关 → DC 插头 ⇄ 主控 + MOSFET VIN' }],
    isWireSpec: true,
  },
  {
    id: 'wire-oled',
    name: '0.96" OLED 风电功率屏 I²C 4 芯排线',
    enTag: 'OLED I2C 4-Wire Telemetry Bus',
    category: '已装线束',
    quantityText: '4 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '黑 GND、红 VCC、黄 SCL、蓝 SDA 四根排线从前倾 OLED 屏背面垂直/弧形接入主控原生硬件 I²C 引脚。',
    classroomAnalogy: '把风速、转速、功率、电量实时推送到前脸小黑板的 4 线高速总线。',
    params: [
      { label: 'UNO 引脚', value: 'SDA → A4 · SCL → A5 · V → 5V · G → GND' },
      { label: 'ESP32 引脚', value: 'SDA → GPIO 21 · SCL → GPIO 22 · V → 5V · G → GND' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-rpm',
    name: '机舱霍尔测速传感器 3 芯穿塔排线',
    enTag: 'Down-Tower Hall RPM 3-Wire Ribbon',
    category: '已装线束',
    quantityText: '3 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '绿 OUT 脉冲、红 V、黑 G 三芯排线从高空机舱霍尔传感器出发，顺塔心防磨导孔一路连续下穿直插主控外部中断引脚！',
    classroomAnalogy: '高空风车叶轮每秒几百次脉冲信号传回地面大脑的“转速神经”，全程一根穿塔零断头！',
    params: [
      { label: 'UNO 引脚', value: 'OUT(绿) → D2 (INT0 外部中断) · V → 5V · G → GND' },
      { label: 'ESP32 引脚', value: 'OUT(绿) → GPIO 4 (外部中断) · V → 3V3 · G → GND' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-volt',
    name: '0–25V 精密发电电压测功 2 芯线',
    enTag: 'Generator Voltage ADC Sensing Lead',
    category: '已装线束',
    quantityText: '2 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '棕黄 S 信号与黑 G 地线把 5:1 分压后的发电机实时电压送入主控 ADC 通道，精准换算风电电压 (V) 与实时发电功率 (mW)。',
    classroomAnalogy: '让单片机“看懂”风力发电机此刻到底发了多少伏电！',
    params: [
      { label: 'UNO 引脚', value: 'S(棕黄) → A0 · G(黑) → GND' },
      { label: 'ESP32 引脚', value: 'S(棕黄) → GPIO 34 (ADC1 安全通道) · G(黑) → GND' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-cap',
    name: '法拉电容储能电量采样线 (ESP32 含 1k+2k 分压)',
    enTag: 'Supercap Level ADC Lead (+Divider on ESP32)',
    category: '已装线束',
    quantityText: '2 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '监测法拉电容当前储电压 (0–5.0V → 0–100%)；ESP32 班经热缩包覆的 1kΩ+2kΩ 分压网络降压至 ≤3.33V 接入 GPIO 35！',
    classroomAnalogy: '超级电容的“电量油表线”，精确判断风停后还能亮灯多久。',
    params: [
      { label: 'UNO 引脚', value: 'CAP+(青绿) → A1 · GND → G' },
      { label: 'ESP32 引脚', value: 'CAP+ → 1kΩ+2kΩ 热缩分压 → GPIO 35 (ADC1)' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-mosfet',
    name: 'MOSFET 智能路灯 & 电子刹车 PWM 2 芯线',
    enTag: 'MOSFET PWM Load & Brake Lead',
    category: '已装线束',
    quantityText: '2 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '橙色 PWM 信号线与黑色参考地连接主控与 MOSFET 栅极，同时承担“路灯无级调光”与“台风过速全功率电磁刹车”双重重任！',
    classroomAnalogy: '既控制路灯柔和亮暗，又能在狂风中拉满电磁阻尼刹停风车！',
    params: [
      { label: 'UNO 引脚', value: 'SIG(橙) → D5 (PWM) · GND → G' },
      { label: 'ESP32 引脚', value: 'SIG(橙) → GPIO 25 (LEDC PWM 安全脚) · GND → G' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-rgb',
    name: 'WS2812B 8 珠横排功率灯条 3 芯排线',
    enTag: 'WS2812B 8-LED Power Bar Harness',
    category: '已装线束',
    quantityText: '3 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '青色 DIN 数据线、红 5V、黑 G 从前缘 8 珠功率灯条平滑接入主控，实时以灯珠格数展示 0–600 mW 发电功率！',
    classroomAnalogy: '风力大小的可视化光效仪表线。',
    params: [
      { label: 'UNO 引脚', value: 'DIN(青) → D6 · 5V(红) → V · GND(黑) → G' },
      { label: 'ESP32 引脚', value: 'DIN(青) → GPIO 26 · 5V(红) → V · GND(黑) → G' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-btn',
    name: '模式切换按键 + 台面预焊蜂鸣器线束',
    enTag: 'Mode Button & Pre-Soldered Buzzer Harness',
    category: '已装线束',
    quantityText: '4–5 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '紫色模式按键线接入内部上拉输入脚；第 7 步在绿垫台面焊接热缩好的 5V 有源蜂鸣器（ESP32 含 S8050+1kΩ）沿抛物线飞入机身后右并插针！',
    classroomAnalogy: '负责听懂你的模式切换指令，并在台风超速时立刻吹响安全警报！',
    params: [
      { label: 'UNO 引脚', value: '按键(紫) → D3 · 蜂鸣器(粉红) → D8' },
      { label: 'ESP32 引脚', value: '按键(紫) → GPIO 18 · 蜂鸣器(粉红经 1k+NPN) → GPIO 27' },
    ],
    isWireSpec: true,
  },
];

export const WINDMILL_BOM = [
  { id: 'wb1', qty: '1 套', unoText: '激光切割光学亚克力风车骨架（测功底座 + 配电甲板 + 塔腰抗扭环 + 机舱顶板）', focusPartIds: ['bottom-deck', 'mid-deck', 'tower-brace'] },
  { id: 'wb2', qty: '1 套', unoText: 'RF-500 永磁微发电机 + 双片 U 型抱箍 + Ø140 mm 三叶扭转翼型叶轮 + 尾舵', focusPartIds: ['dc-generator', 'rotor-blades', 'tail-vane'] },
  { id: 'wb3', qty: '1 套', unoText: '肖特基 1N5819 全桥整流 5V 升压板 + 双联 5.5V 4.0F 法拉超级电容储能组', focusPartIds: ['rectifier-module', 'supercap-bank'] },
  { id: 'wb4', qty: '1×', unoText: 'D4184 MOSFET 智能路灯与过速电磁刹车功率开关模块', focusPartIds: ['mosfet-load'] },
  {
    id: 'wb5',
    qty: '1 套',
    unoText: 'Arduino UNO R3 主控板 + Sensor Shield V5 传感器扩展板',
    esp32Text: 'ESP32 DevKit V1 (30 针) + ESP32 30P G/V/S 扩展底板',
    focusPartIds: ['uno-board', 'uno-shield', 'esp32-devkit', 'esp32-shield'],
  },
  { id: 'wb6', qty: '1 组', unoText: '0–25V 5:1 精密电压测功板 + 机舱 3144 霍尔转速传感器 (RPM)', focusPartIds: ['voltage-sensor', 'rpm-sensor'] },
  { id: 'wb7', qty: '1 套', unoText: '0.96" I²C OLED 仪表盘 (带 25° 支架) + 桌面铝合金 LED 智慧路灯 + 8 珠 WS2812 功率条', focusPartIds: ['oled-screen', 'led-streetlamp', 'rgb-gauge'] },
  {
    id: 'wb8',
    qty: '1 组',
    unoText: '轻触模式按键、5V 有源蜂鸣器、总电源拨动开关、带螺丝端子 DC 汇流插头',
    esp32Text: '模式按键、5V 蜂鸣器、总开关、DC 汇流插头 + S8050 NPN+1kΩ、1kΩ+2kΩ 电容分压组',
    focusPartIds: ['mode-button', 'active-buzzer', 'power-switch', 'dc-plug', 'esp32-npn', 'esp32-divider'],
  },
  { id: 'wb9', qty: '1 包', unoText: '12× M3 黄铜柱（4×136 / 4×26 / 4×10 mm）、16× M3×6 螺丝、20× 杜邦线、红黑输电线、热缩管', focusPartIds: ['m3-standoffs', 'm3-fasteners', 'hookup-wires', 'dupont-wires-20'] },
];

export const WINDMILL_TOOLS = [
  { name: '十字 & 一字小螺丝刀', purpose: '十字紧固 4 根 136 mm 塔架主柱与主控螺丝；一字锁紧整流板、电容与 MOSFET 端子' },
  { name: '电烙铁 & 热缩管', purpose: '焊接发电机尾部引线、总开关及 ESP32 保护热缩管，100% 包覆裸露焊脚' },
  { name: '数字万用表', purpose: '吹动风车测量发电机空载电压、整流后 5.0V 稳压值与共地导通' },
  { name: '家用小风扇 / 吹风机冷风档', purpose: '实物实测时当人工风洞吹动叶轮（切勿用热风档烤变形叶片！）' },
  { name: '电脑 + Arduino IDE', purpose: '第 9 步上传发电测功与过速电子刹车保护固件' },
];

export const WINDMILL_SAFETY_NOTE =
  '风电实验安全守则：本作品输出为安全 5V–12V 低压直流电；切勿在高速旋转（>800 RPM）时用手直接阻挡三叶叶轮；实物测试请使用电风扇或吹风机【冷风档】，禁止热风直吹塑料/亚克力叶片！';

export const WINDMILL_WIRING = [
  {
    id: 'w-oled',
    wirePartId: 'wire-oled',
    moduleName: '0.96" OLED 风电功率屏 (I²C 4 线)',
    wireColorLabel: '蓝 SDA · 黄 SCL · 红 V · 黑 G',
    wireHex: '#3B82F6',
    unoPin: 'A4 (SDA) / A5 (SCL)',
    esp32Pin: 'GPIO 21 (SDA) / GPIO 22 (SCL)',
    whyNote: '原生硬件 I²C 总线刷新功率 (mW)、转速 (RPM)、发电电压 (V) 与超级电容储能条，地址 0x3C。',
    focusPartIds: ['oled-screen', 'wire-oled', 'uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit'],
  },
  {
    id: 'w-rpm',
    wirePartId: 'wire-rpm',
    moduleName: '机舱霍尔测速传感器 (穿塔 3 线)',
    wireColorLabel: '绿 OUT · 红 V · 黑 G',
    wireHex: '#10B981',
    unoPin: 'D2 (INT0 外部中断)',
    esp32Pin: 'GPIO 4 (外部中断)',
    whyNote: '3 芯排线与发电机电缆一起穿过机舱槽与塔心导孔一根到底！接入硬件中断脚实现零漏脉冲高速测 RPM。',
    focusPartIds: ['rpm-sensor', 'wire-rpm', 'rotor-blades'],
  },
  {
    id: 'w-volt',
    wirePartId: 'wire-volt',
    moduleName: '0–25V 发电电压测功板 (5:1 分压)',
    wireColorLabel: '棕黄 S · 黑 GND',
    wireHex: '#EAB308',
    unoPin: 'A0 (模拟输入)',
    esp32Pin: 'GPIO 34 (ADC1 只读脚)',
    whyNote: '5:1 电阻分压把 0–15V 发电电压安全降至 0–3.0V，ESP32 选用不与 Wi-Fi 冲突的 ADC1 脚 GPIO 34！',
    focusPartIds: ['voltage-sensor', 'wire-volt', 'rectifier-module'],
  },
  {
    id: 'w-cap',
    wirePartId: 'wire-cap',
    moduleName: '法拉电容储能电量采样 (ADC)',
    wireColorLabel: '青绿 CAP+ · 黑 GND',
    wireHex: '#14B8A6',
    unoPin: 'A1 (直测 0–5V)',
    esp32Pin: 'GPIO 35 (经 1k+2k 热缩分压)',
    whyNote: '实时读取 8.0F 超级电容剩余电量百分比；ESP32 班在线中串入热缩封装 1kΩ+2kΩ 将 5V 降压至 3.33V！',
    focusPartIds: ['supercap-bank', 'esp32-divider', 'wire-cap'],
  },
  {
    id: 'w-mosfet',
    wirePartId: 'wire-mosfet',
    moduleName: 'MOSFET 智慧路灯 & 过速刹车 (PWM)',
    wireColorLabel: '橙 SIG · 黑 GND',
    wireHex: '#F97316',
    unoPin: 'D5 (PWM)',
    esp32Pin: 'GPIO 25 (LEDC PWM)',
    whyNote: '平时按电容电量 PWM 柔光点亮前右 LED 路灯；狂风转速 >900 RPM 时拉满占空比启动电磁泄荷刹车！',
    focusPartIds: ['mosfet-load', 'led-streetlamp', 'wire-mosfet', 'wire-lamp'],
  },
  {
    id: 'w-rgb',
    wirePartId: 'wire-rgb',
    moduleName: 'WS2812B 8 珠横排功率条 (3 线)',
    wireColorLabel: '青 DIN · 红 5V · 黑 G',
    wireHex: '#06B6D4',
    unoPin: 'D6 (S / V / G)',
    esp32Pin: 'GPIO 26 (S / V / G)',
    whyNote: '单总线驱动 8 颗 5050 灯珠作为实时风电功率柱：微风亮绿格、强风亮金橙、台风过速整条红闪报警！',
    focusPartIds: ['rgb-gauge', 'wire-rgb'],
  },
  {
    id: 'w-btn',
    wirePartId: 'wire-btn',
    moduleName: '模式按键 + 台面预焊报警蜂鸣器',
    wireColorLabel: '紫 BTN · 粉红 BUZ · 黑 G',
    wireHex: '#EC4899',
    unoPin: '按键 D3 / 蜂鸣器 D8',
    esp32Pin: '按键 GPIO 18 / 蜂鸣器 GPIO 27 (+NPN)',
    whyNote: '按键启用 INPUT_PULLUP 切模式；第 7 步绿垫预焊的蜂鸣器（ESP32 带 S8050+1kΩ 热缩包）抛物线飞入机位接通！',
    focusPartIds: ['mode-button', 'active-buzzer', 'esp32-npn', 'wire-btn'],
  },
];

/**
 * 横向 11 节点正交 90° 圆角折线 + 金色判断菱形 SVG 流程图 (viewBox="0 0 1120 318")
 * 1:1 复刻 SOP v5.0 矢量排版标准，与第 9 步双板固件及第 10 步风洞实验室 100% 同步！
 */
export const WINDMILL_FLOWCHART_NODES = [
  {
    id: 'read_sensors',
    type: 'start',
    label: '1. 读转速 RPM\n电压与电容',
    cx: 76,
    cy: 152,
    explanation: '每次主循环先读取霍尔中断统计的叶轮 RPM、5:1 分压发电电压与法拉超级电容储能百分比，计算实时功率 (mW)。',
    unoLines: [38, 44],
    esp32Lines: [44, 50],
  },
  {
    id: 'check_overspeed',
    type: 'ask',
    label: '2. 狂风过速?\n(RPM > 900)',
    cx: 204,
    cy: 152,
    explanation: '风力发电机最高安全门禁！类似真风电场的“切出风速保护”：一旦叶轮超 900 RPM 或发电超 11V 立即走上方紧急刹车！',
    unoLines: [46, 47],
    esp32Lines: [52, 53],
  },
  {
    id: 'brake_alarm',
    type: 'do',
    label: '3. 电磁刹车\n红闪 + 蜂鸣',
    cx: 204,
    cy: 48,
    explanation: '拉满 MOSFET 泄荷占空比制造强电磁阻尼迫使叶轮减速，功率灯条全红闪烁、蜂鸣器急促鸣叫、OLED 示警 OVERSPEED！',
    unoLines: [48, 57],
    esp32Lines: [54, 62],
  },
  {
    id: 'calc_power',
    type: 'do',
    label: '4. 算功率 mW\n刷 OLED/灯条',
    cx: 336,
    cy: 152,
    explanation: '转速安全！计算实时风电功率 P = V² / R_eq，刷新 0.96" OLED 四项遥测数据并按功率格数点亮前排 8 珠 WS2812 灯条。',
    unoLines: [60, 67],
    esp32Lines: [65, 72],
  },
  {
    id: 'check_mode',
    type: 'ask',
    label: '5. 当前调度\n工作模式?',
    cx: 472,
    cy: 152,
    explanation: '根据按键切换 4 种模式：0 纯储能蓄电 / 1 自动并网路灯 / 2 强制满载亮灯 / 3 手动测试电子刹车。',
    unoLines: [69, 73],
    esp32Lines: [74, 78],
  },
  {
    id: 'mode_store',
    type: 'do',
    label: '6. 纯储能模式\n路灯关·快充',
    cx: 472,
    cy: 48,
    explanation: '模式 0：关闭路灯负载，让全部风电能 100% 灌入 8.0F 法拉超级电容快速充满！',
    unoLines: [71, 74],
    esp32Lines: [76, 79],
  },
  {
    id: 'mode_brake_manual',
    type: 'do',
    label: '7. 手动刹车\n体验电磁阻尼',
    cx: 472,
    cy: 256,
    explanation: '模式 3：人为接通泄荷电阻，让你亲眼感受“发电负载越重、风车转得越吃力”的能量守恒定律！',
    unoLines: [75, 78],
    esp32Lines: [80, 83],
  },
  {
    id: 'check_cap',
    type: 'ask',
    label: '8. 电容电量\n>= 20%?',
    cx: 626,
    cy: 152,
    explanation: '自动并网路灯模式下的欠压保护门槛：法拉电容电量 ≥20% 时才允许输出供电，防止深度欠压拉垮系统。',
    unoLines: [80, 82],
    esp32Lines: [85, 87],
  },
  {
    id: 'lamp_low_save',
    type: 'do',
    label: '9. 低电休眠\n关灯等风来',
    cx: 626,
    cy: 48,
    explanation: '风停太久且电容电量耗尽 (<20%)，自动熄灭路灯进入低功耗守候，等待下一阵微风再次蓄电。',
    unoLines: [83, 85],
    esp32Lines: [88, 90],
  },
  {
    id: 'check_wind_gen',
    type: 'ask',
    label: '10. 正在发电?\n(V > 2.2V)',
    cx: 794,
    cy: 152,
    explanation: '区分“有风直供+余电充电容”与“无风纯靠超级电容平稳续航”两种智能并网工况！',
    unoLines: [87, 89],
    esp32Lines: [92, 94],
  },
  {
    id: 'lamp_on',
    type: 'do',
    label: '11. 亮路灯 PWM\n稳压并网输出',
    cx: 966,
    cy: 152,
    explanation: '平稳驱动前右铝合金 LED 智慧路灯绽放暖金光芒！有风时高亮度并存余电，风停时由法拉电容柔光接力续航。',
    unoLines: [90, 99],
    esp32Lines: [95, 104],
  },
];

export const WINDMILL_FLOWCHART_EDGES = [
  { from: 'read_sensors', to: 'check_overspeed', d: 'M 124 152 L 150 152' },
  { from: 'check_overspeed', to: 'brake_alarm', d: 'M 204 113 L 204 72', lx: 212, ly: 96, txt: '超速!' },
  { from: 'brake_alarm', to: 'read_sensors', d: 'M 155 48 L 85 48 Q 76 48 76 57 L 76 128' },
  { from: 'check_overspeed', to: 'calc_power', d: 'M 258 152 L 287 152', yes: true, lx: 260, ly: 142, txt: '安全' },
  { from: 'calc_power', to: 'check_mode', d: 'M 385 152 L 418 152' },
  { from: 'check_mode', to: 'mode_store', d: 'M 472 113 L 472 72', lx: 480, ly: 96, txt: '纯储能' },
  { from: 'check_mode', to: 'mode_brake_manual', d: 'M 472 191 L 472 232', lx: 480, ly: 215, txt: '手刹' },
  { from: 'check_mode', to: 'check_cap', d: 'M 526 152 L 572 152', yes: true, lx: 534, ly: 142, txt: '并网' },
  { from: 'check_cap', to: 'lamp_low_save', d: 'M 626 113 L 626 72', lx: 634, ly: 96, txt: '欠压' },
  { from: 'check_cap', to: 'check_wind_gen', d: 'M 680 152 L 740 152', yes: true, lx: 696, ly: 142, txt: '充足' },
  { from: 'check_wind_gen', to: 'lamp_on', d: 'M 848 152 L 917 152', yes: true, lx: 868, ly: 142, txt: '点亮' },
  { from: 'lamp_low_save', to: 'read_sensors', d: 'M 626 24 L 626 16 Q 626 10 618 10 L 85 10 Q 76 10 76 19 L 76 128' },
  { from: 'mode_store', to: 'read_sensors', d: 'M 423 48 L 398 48 Q 390 48 390 38 L 390 18 Q 390 10 380 10 L 85 10' },
  { from: 'mode_brake_manual', to: 'read_sensors', d: 'M 423 256 L 85 256 Q 76 256 76 247 L 76 176' },
  { from: 'lamp_on', to: 'read_sensors', d: 'M 966 176 L 966 289 Q 966 298 957 298 L 85 298 Q 76 298 76 289 L 76 176' },
  { from: 'check_wind_gen', to: 'lamp_on', d: 'M 794 191 L 794 236 Q 794 245 803 245 L 957 245 Q 966 245 966 236 L 966 176', lx: 804, ly: 222, txt: '电容续航' },
];

export const WINDMILL_SKETCHES = [
  {
    id: 'uno-test',
    tabTitle: '1 · 发电测功自检',
    filename: 'windmill_self_test.ino',
    board: 'uno',
    summary: '先用嘴或小风扇吹动叶轮，打开 115200 串口验证霍尔转速 RPM、发电电压 V 与超级电容电压读数！',
    code: `// [智造课堂 · 第 02 课] 风力发电机 — 硬件测功自检程序 (Arduino UNO)
#define PIN_HALL    2
#define PIN_MOSFET  5
#define PIN_BUZZER  8
#define PIN_VOLT    A0
#define PIN_CAP     A1

volatile unsigned long pulseCount = 0;
void onHallPulse() { pulseCount++; }

void setup() {
  Serial.begin(115200);
  pinMode(PIN_HALL, INPUT_PULLUP);
  pinMode(PIN_MOSFET, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(PIN_HALL), onHallPulse, FALLING);

  Serial.println("=== 智造课堂 · 风力发电测功自检 ===");
  digitalWrite(PIN_BUZZER, HIGH); delay(150); digitalWrite(PIN_BUZZER, LOW);
  analogWrite(PIN_MOSFET, 180); delay(600); analogWrite(PIN_MOSFET, 0);
}

void loop() {
  noInterrupts();
  unsigned long cnt = pulseCount; pulseCount = 0;
  interrupts();
  float rpm = cnt * 60.0;
  float genV = (analogRead(PIN_VOLT) / 1023.0) * 5.0 * 5.0; // 5:1 分压还原
  float capV = (analogRead(PIN_CAP) / 1023.0) * 5.0;
  Serial.print("RPM="); Serial.print(rpm, 0);
  Serial.print(" | GenV="); Serial.print(genV, 2);
  Serial.print("V | CapV="); Serial.print(capV, 2); Serial.println("V");
  delay(1000);
}`,
  },
  {
    id: 'uno-main',
    tabTitle: '2 · 智能储能并网与刹车主固件',
    filename: 'windmill_uno.ino',
    board: 'uno',
    summary: '完整风电控制逻辑：外部中断测 RPM、5:1 分压算实时功率 mW、8 珠功率灯条、智能并网路灯与 >900 RPM 台风过速电子刹车！',
    code: `// [智造课堂 · 第 02 课] 桌面智能风力发电机主固件 (Arduino UNO)
#include <Wire.h>
#include <Adafruit_SSD1306.h>
#include <Adafruit_NeoPixel.h>

#define PIN_HALL    2
#define PIN_BTN     3
#define PIN_MOSFET  5
#define PIN_RGB     6
#define PIN_BUZZER  8
#define PIN_VOLT    A0
#define PIN_CAP     A1

const float RPM_BRAKE_LIMIT = 900.0; // 台风过速刹车阈值
const float R_EQ_OHM        = 65.0;  // 发电机等效负载内阻

Adafruit_SSD1306 oled(128, 64, &Wire, -1);
Adafruit_NeoPixel bar(8, PIN_RGB, NEO_GRB + NEO_KHZ800);

volatile unsigned long pulses = 0;
int mode = 1; // 0:纯储能, 1:自动并网路灯, 2:满载亮灯, 3:手动电子刹车
float rpm = 0, genV = 0, powerMw = 0, capPct = 60;
unsigned long lastRpmMs = 0;

void onHallPulse() { pulses++; }

void setup() {
  Serial.begin(115200);
  pinMode(PIN_HALL, INPUT_PULLUP);
  pinMode(PIN_BTN, INPUT_PULLUP);
  pinMode(PIN_MOSFET, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(PIN_HALL), onHallPulse, FALLING);
  bar.begin(); oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
}

void loop() {
  // 1. 采集转速 RPM、发电电压 (5:1) 与超级电容电量
  if (millis() - lastRpmMs >= 500) {
    noInterrupts(); unsigned long p = pulses; pulses = 0; interrupts();
    rpm = p * 120.0; lastRpmMs = millis();
  }
  genV = (analogRead(PIN_VOLT) / 1023.0) * 25.0;
  capPct = constrain((analogRead(PIN_CAP) / 1023.0) * 100.0, 0, 100);

  // 2. 最高安全门禁：判断狂风过速 (RPM > 900)
  if (rpm > RPM_BRAKE_LIMIT || genV > 11.2) {
    // 3. 紧急电磁刹车！拉满 MOSFET 泄荷阻尼 + 全红闪烁 + 蜂鸣报警
    analogWrite(PIN_MOSFET, 255);
    bool blink = ((millis() / 220) % 2) == 0;
    digitalWrite(PIN_BUZZER, blink ? HIGH : LOW);
    bar.fill(blink ? bar.Color(255, 25, 25) : 0);
    bar.show();
    Serial.println("[BRAKE] OVERSPEED! Dump-Load Active");
    delay(80);
    return;
  }
  digitalWrite(PIN_BUZZER, LOW);

  // 4. 计算实时风电功率 (mW) 并刷新 8 珠 WS2812 功率灯条
  powerMw = (genV * genV / R_EQ_OHM) * 1000.0;
  int lit = constrain((int)(powerMw / 80.0), 0, 8);
  bar.clear();
  for (int i = 0; i < lit; i++) {
    bar.setPixelColor(i, i < 5 ? bar.Color(16, 185, 129) : bar.Color(245, 158, 11));
  }
  bar.show();

  // 5. 根据工作模式调度智慧路灯与电子刹车
  int lampPwm = 0;
  if (mode == 0) {
    // 6. 纯储能模式：关闭路灯，全部风能灌入法拉超级电容
    lampPwm = 0;
  }
  else if (mode == 3) {
    // 7. 手动电子刹车模式：满载阻尼减速体验能量守恒
    lampPwm = 255;
  }
  else if (mode == 1) {
    // 8. 自动并网路灯：检查法拉电容电量是否 >= 20%
    if (capPct < 20.0) {
      // 9. 低电休眠保护：关灯等风来蓄电
      lampPwm = 0;
    } else {
      // 10. 区分有风直供与无风电容续航
      if (genV > 2.2) {
        // 11. 有风高亮并网 + 余电充电容
        lampPwm = 240;
      } else {
        lampPwm = 140; // 无风柔光续航
      }
    }
  } else {
    lampPwm = (capPct > 5.0) ? 255 : 0;
  }
  analogWrite(PIN_MOSFET, lampPwm);
}`,
  },
  {
    id: 'esp32-main',
    tabTitle: 'ESP32 · Wi-Fi 物联网风电监控固件',
    filename: 'windmill_esp32.ino',
    board: 'esp32',
    summary: '适配 arduino-esp32 3.x：开启 "MakerClass-WindFarm" Wi-Fi 热点，ADC1 双通道精密测功 + LEDC PWM 路灯/刹车控制与实时 JSON 遥测！',
    code: `// [智造课堂 · 第 02 课] ESP32 物联网风力发电监控固件 (arduino-esp32 3.x)
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <Wire.h>
#include <Adafruit_NeoPixel.h>

#define PIN_HALL    4    // 机舱霍尔外部中断引脚
#define PIN_BTN     18
#define PIN_MOSFET  25   // LEDC PWM 路灯调光 & 电磁刹车
#define PIN_RGB     26
#define PIN_BUZZER  27   // 经 1kΩ + S8050 NPN 驱动 5V 蜂鸣器
#define PIN_VOLT    34   // ADC1: 0-25V 5:1 分压发电电压
#define PIN_CAP     35   // ADC1: 经 1k+2k 分压监测法拉电容电量

const float RPM_BRAKE_LIMIT = 900.0;
const float R_EQ_OHM        = 65.0;

Adafruit_NeoPixel bar(8, PIN_RGB, NEO_GRB + NEO_KHZ800);
WebSocketsServer ws(81);

volatile unsigned long pulses = 0;
int mode = 1; // 0:纯储能, 1:并网路灯, 2:满载, 3:手刹
float rpm = 0, genV = 0, powerMw = 0, capPct = 60;
unsigned long lastRpmMs = 0;

void IRAM_ATTR onHallPulse() { pulses++; }

void setup() {
  Serial.begin(115200);
  pinMode(PIN_HALL, INPUT_PULLUP);
  pinMode(PIN_BTN, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  ledcAttach(PIN_MOSFET, 2000, 8);
  attachInterrupt(digitalPinToInterrupt(PIN_HALL), onHallPulse, FALLING);
  Wire.begin(21, 22); bar.begin();

  WiFi.softAP("MakerClass-WindFarm", "wind1234");
  ws.begin();
  Serial.println("ESP32 风力发电监控站上线 · ws://192.168.4.1:81/");
}

void loop() {
  ws.loop();
  // 1. 采集转速 RPM、发电电压与法拉电容储能百分比
  if (millis() - lastRpmMs >= 500) {
    noInterrupts(); unsigned long p = pulses; pulses = 0; interrupts();
    rpm = p * 120.0; lastRpmMs = millis();
  }
  genV = (analogRead(PIN_VOLT) / 4095.0) * 16.5;
  capPct = constrain((analogRead(PIN_CAP) / 4095.0) * 100.0, 0, 100);

  // 2. 最高安全门禁：检测狂风过速 (> 900 RPM)
  if (rpm > RPM_BRAKE_LIMIT || genV > 11.2) {
    // 3. 紧急电磁刹车！LEDC 拉满 255 泄荷 + 全红闪 + NPN 蜂鸣
    ledcWrite(PIN_MOSFET, 255);
    bool blink = ((millis() / 220) % 2) == 0;
    digitalWrite(PIN_BUZZER, blink ? HIGH : LOW);
    bar.fill(blink ? bar.Color(255, 25, 25) : 0);
    bar.show();
    ws.broadcastTXT("{\\"alarm\\":\\"OVERSPEED\\",\\"brake\\":true}");
    return;
  }
  digitalWrite(PIN_BUZZER, LOW);

  // 4. 计算实时发电功率 (mW) 并刷新 8 珠功率灯条
  powerMw = (genV * genV / R_EQ_OHM) * 1000.0;
  int lit = constrain((int)(powerMw / 80.0), 0, 8);
  bar.clear();
  for (int i = 0; i < lit; i++) {
    bar.setPixelColor(i, i < 5 ? bar.Color(16, 185, 129) : bar.Color(245, 158, 11));
  }
  bar.show();

  // 5. 根据工作模式调度路灯与电子刹车
  int pwm = 0;
  if (mode == 0) {
    // 6. 纯储能模式：关闭路灯全力充法拉电容
    pwm = 0;
  }
  else if (mode == 3) {
    // 7. 手动电子刹车模式：拉满泄荷阻尼减速
    pwm = 255;
  }
  else if (mode == 1) {
    // 8. 自动并网：检查电容电量 >= 20%
    if (capPct < 20.0) {
      // 9. 低电休眠：关灯静候微风
      pwm = 0;
    } else {
      // 10. 区分有风直供与无风电容接力续航
      if (genV > 2.2) {
        // 11. 有风高亮并网输出 + 余电充电
        pwm = 240;
      } else {
        pwm = 140;
      }
    }
  } else {
    pwm = (capPct > 5.0) ? 255 : 0;
  }
  ledcWrite(PIN_MOSFET, pwm);
}`,
  },
];

export const WINDMILL_TROUBLESHOOTING = [
  {
    symptom: '吹风机对着风车猛吹，叶轮却转得极慢、发电功率几乎为 0？',
    causeAndFix: '检查叶片安装攻角（桨距角）！NACA 翼型叶片应与旋转平面呈 15°–22° 迎风倾角；如果装偏成 65° 以上会进入气动失速区（可在第 10 步实验室一键模拟验证！）。',
  },
  {
    symptom: '叶轮一停转，法拉超级电容里的电 2 秒就掉光，而且叶轮自己反向倒转？',
    causeAndFix: '漏接肖特基整流桥（或二极管接反）！没有单向肖特基二极管阻隔，电容里的电会倒灌回直流永磁电机，直接把发电机当电动风扇吹空电量！',
  },
  {
    symptom: '一接通大负载路灯，风车转速立刻肉眼可见慢了一大截？',
    causeAndFix: '恭喜你亲眼验证了楞次定律与能量守恒！负载电流越大，发电机线圈产生的反向电磁转矩（电磁阻力）就越大——第 10 步的“狂风过速电子刹车”正是利用这一物理原理！',
  },
  {
    symptom: '霍尔转速始终显示 0 RPM？',
    causeAndFix: '霍尔 3144 对磁场极性有方向要求（通常仅感应 S 极），把叶轮背面的小磁铁翻个面，或调整霍尔探头距磁铁在 2–4 mm 内即可稳定计数。',
  },
  {
    symptom: '[ESP32 班] 开启 Wi-Fi 后，电压与电容电量读数卡死？',
    causeAndFix: 'ESP32 模拟采集必须走 ADC1 引脚（GPIO 32–39，本课用 GPIO 34 与 35），绝不能接 ADC2！',
    boardOnly: 'esp32',
  },
];

export const WINDMILL_LESSONS = [
  {
    stepNumber: 1,
    hash: '#parts',
    shortTitle: '零件',
    phaseLabel: '准备 · 第 1 步，共 10 步',
    title: '清点风力发电站全套实验零件',
    freePreview: true,
    intro: '工作台绿垫上已按 1:1 真实毫米比例平铺齐整套风力发电与储能测功器件。与第 01 课加湿器高达 70% 模块直接复用！悬停右侧清单可高亮定位，点击任意 3D 零件可打开【课堂器材卡】。',
    cautionNote: WINDMILL_SAFETY_NOTE,
    teacherScript: [
      { text: '欢迎来到第 02 课！今天我们在 3D 实验桌上亲手造出一座自带超级电容储能、功率仪表盘和台风电子刹车的桌面风力发电站！', focusPartIds: ['bottom-deck', 'mid-deck', 'tower-brace'] },
      { text: '你会惊喜地发现：主控板、OLED 屏、MOSFET 开关、按键和蜂鸣器全部直接复用上一课的积木，只需新认识永磁发电机、三叶翼型风轮、肖特基整流板和法拉超级电容！', focusPartIds: ['dc-generator', 'rotor-blades', 'rectifier-module', 'supercap-bank', 'led-streetlamp'] },
    ],
    quiz: {
      question: '【随堂小测】风力发电机和超级电容之间为什么要加“肖特基全桥整流板”？',
      options: ['为了让风车转得更快', '防止正反接烧板并单向隔离，杜绝风停后电容电量倒灌回发电机空耗', '为了让 LED 灯变色'],
      correctIndex: 1,
      explanation: '答对啦！直流永磁电机既能发电也能当马达，必须靠肖特基二极管单向导通，防止风停后超级电容倒灌电反推叶轮把电耗光！',
    },
  },
  {
    stepNumber: 2,
    hash: '#tower',
    shortTitle: '塔架',
    phaseLabel: '组装 · 第 2 步，共 10 步',
    title: '搭建双层配电底座与 140 mm 高空风车塔架',
    freePreview: true,
    intro: '先把防滑光学底座板与 4 根 26 mm 支撑柱架起配电甲板，再用 4 根 136 mm 黄铜塔柱垂直穿过底座、甲板、塔腰抗扭环与机舱顶板，构筑稳如磐石的高空塔架！',
    neededItems: {
      uno: [
        { qty: '1 套', text: '光学亚克力底座板 + 中层配电甲板', focusPartIds: ['bottom-deck', 'mid-deck'] },
        { qty: '1 套', text: '塔腰抗扭环 + 顶部机舱平台', focusPartIds: ['tower-brace'] },
        { qty: '8 根', text: '4× 26 mm 甲板铜柱 + 4× 136 mm 塔架主柱 + 8× 螺丝', focusPartIds: ['m3-standoffs', 'm3-fasteners'] },
      ],
    },
    actions: [
      { id: 'w2-1', text: '放稳光学亚克力底座板（底部 4 颗微颗粒橡胶脚垫防共振），在四角拧上 4 根 26 mm 黄铜支撑柱。', focusPartIds: ['bottom-deck', 'm3-standoffs'] },
      { id: 'w2-2', text: '将中层配电甲板扣合在 4 根 26 mm 铜柱上并锁紧底部螺丝，下方形成整洁理线夹层。', focusPartIds: ['mid-deck', 'm3-fasteners'] },
      { id: 'w2-3', text: '在左侧塔基 44×44 mm 孔位立起 4 根 136 mm 细长黄铜塔柱，确保垂直同轴零偏斜。', focusPartIds: ['m3-standoffs'] },
      { id: 'w2-4', text: '自上而下依次穿套中腰抗扭环与顶部机舱平台，拧紧顶部 4 颗 M3 螺丝锁死高空塔架！', focusPartIds: ['tower-brace', 'm3-fasteners'] },
    ],
    cautionNote: '为什么塔架要做到 140 mm 高？因为 Ø140 mm 三叶风轮高速旋转时，最低叶尖必须与下方电子甲板保持 >50 mm 绝对安全净空！',
    teacherScript: [
      { text: '第二步先搭起整座风力发电站的金色骨架构件！底座配橡胶脚垫吸收高风速振动，上面用四根 136 毫米长铜柱垂直拉起高空机舱平台。', focusPartIds: ['bottom-deck', 'mid-deck', 'tower-brace'] },
    ],
  },
  {
    stepNumber: 3,
    hash: '#nacelle',
    shortTitle: '机舱',
    phaseLabel: '组装 · 第 3 步，共 10 步',
    title: '安装永磁发电机、三叶扭转风轮与穿塔主电缆',
    freePreview: true,
    intro: '在 140 mm 高空机舱上用双片抱箍锁紧 RF-500 永磁发电机，前端压装 18° 攻角三叶 NACA 扭转叶轮、后端装配流线尾舵，并将红黑发电主线经塔心导孔一根到底连续穿至下方！',
    neededItems: {
      uno: [
        { qty: '1 套', text: 'RF-500 永磁微发电机 + 亚克力 U 型抱箍', focusPartIds: ['dc-generator'] },
        { qty: '1 套', text: 'Ø140 mm 三叶扭转翼型叶轮 + 流线整流罩', focusPartIds: ['rotor-blades'] },
        { qty: '1 套', text: '空气动力尾舵风向标 + 红黑穿塔主输电线', focusPartIds: ['tail-vane', 'hookup-wires', 'wire-gen'] },
      ],
    },
    actions: [
      { id: 'w3-1', text: '在机舱顶板装配双片 U 型亚克力抱箍，把拉丝铝 RF-500 永磁发电机水平锁牢（输出轴朝向正面 +Z）。', focusPartIds: ['dc-generator'] },
      { id: 'w3-2', text: '在机舱正后方安装双黄铜尾梁与流线空气动力尾舵片，平衡前部叶轮重心。', focusPartIds: ['tail-vane'] },
      { id: 'w3-3', text: '将三叶 NACA 扭转风轮（18° 最佳升力倾角）同轴压紧在 Ø3 mm 发电机不锈钢出力轴上，轻拨应顺滑无卡滞。', focusPartIds: ['rotor-blades'] },
      { id: 'w3-4', text: '从发电机尾部焊耳引出红黑 22AWG 主电缆，穿过机舱后槽 → 中腰抗扭环导孔 → 配电甲板塔心孔，一根连续下穿待接整流板！', focusPartIds: ['wire-gen'] },
    ],
    cautionNote: '注意观察穿塔红黑主电缆：它从 150 mm 高空顺着塔架正中心防磨导孔一路连续垂入底舱，绝不绕挂在旋转风轮前方！',
    teacherScript: [
      { text: '第三步装最帅的发电机机舱！永磁微电机稳稳抱在机舱上，前端压上带 18 度升力扭转角的三叶翼型风车轮，后方装上空气动力尾舵。', focusPartIds: ['dc-generator', 'rotor-blades', 'tail-vane'] },
      { text: '再看发电机尾部的红黑发电电缆，顺着塔心导孔垂直连续穿入底层配电室，整齐又安全！', focusPartIds: ['wire-gen'] },
    ],
  },
  {
    stepNumber: 4,
    hash: '#storage',
    shortTitle: '整流储能',
    phaseLabel: '组装 · 第 4 步，共 10 步',
    title: '装配肖特基整流升压、法拉电容与 MOSFET 刹车板',
    freePreview: true,
    intro: '构建新能源核心能源链：先用 4 颗 1N5819 肖特基二极管完成全桥整流并升压至 5V，再接入双联 8.0F 法拉超级电容蓄水池，并加装 MOSFET 兼任路灯调光与过速电磁刹车！',
    neededItems: {
      uno: [
        { qty: '1×', text: '肖特基 1N5819 全桥整流 + 5V 升压充电板', focusPartIds: ['rectifier-module', 'wire-gen'] },
        { qty: '1 套', text: '双联 5.5V 4.0F (总 8F) 法拉超级电容储能组', focusPartIds: ['supercap-bank', 'wire-charge'] },
        { qty: '1×', text: 'D4184 MOSFET 智能路灯 & 电子刹车模块', focusPartIds: ['mosfet-load'] },
      ],
    },
    actions: [
      { id: 'w4-1', text: '在塔基右侧后区固定肖特基全桥整流升压板，把第 3 步穿塔下来的红黑发电主电缆拧入 AC/GEN IN 蓝色输入端子。', focusPartIds: ['rectifier-module', 'wire-gen'] },
      { id: 'w4-2', text: '在塔基右侧前区固定双联 8.0F 法拉超级电容储能组，用红黑 22AWG 快充母线将整流板 5V OUT 接通至超级电容正负极！', focusPartIds: ['supercap-bank', 'wire-charge'] },
      { id: 'w4-3', text: '在甲板右后方固定 D4184 MOSFET 功率开关模块，准备驱动桌面智慧路灯并执行狂风过速电磁刹车。', focusPartIds: ['mosfet-load'] },
    ],
    cautionNote: '新能源铁律：绝对不要省掉肖特基整流板直接拿电机充电容！否则风一停，法拉电容会倒灌电流把风车当电风扇反吹放电！',
    teacherScript: [
      { text: '第四步搭起新能源最关键的“整流+储能+泄荷”铁三角！穿塔下来的风电先过肖特基全桥防倒灌并升压到 5 伏，再灌进两颗蓝色的 4 法拉超级电容蓄水池！', focusPartIds: ['rectifier-module', 'supercap-bank', 'mosfet-load'] },
    ],
  },
  {
    stepNumber: 5,
    hash: '#controller',
    shortTitle: '主控板',
    phaseLabel: '组装 · 第 5 步，共 10 步',
    title: '安装 Arduino UNO 测功主控与扩展盾板',
    esp32Title: '安装 ESP32 物联网风电主控与 30 针扩展板',
    freePreview: false,
    intro: '在配电甲板中央偏右拧上 4 根 10 mm 黄铜立柱，同轴锁定 Arduino UNO R3（USB/DC 朝右外侧便于接驳）并叠插 Sensor Shield V5 扩展板。',
    esp32Intro: '在配电甲板中央偏右拧上 4 根 10 mm 黄铜立柱，同轴锁定 ESP32 30P 扩展底板（DC 座朝右外侧），核对丝印垂直压入 30 针 ESP32 DevKit V1。',
    neededItems: {
      uno: [
        { qty: '1×', text: 'Arduino UNO R3 主控板 + Sensor Shield V5', focusPartIds: ['uno-board', 'uno-shield'] },
        { qty: '4×', text: 'M3×10 mm 主控铜柱 + 8× M3×6 mm 螺丝', focusPartIds: ['m3-standoffs', 'm3-fasteners'] },
      ],
      esp32: [
        { qty: '1×', text: 'ESP32 30P IO 扩展底板 + ESP32 DevKit V1', focusPartIds: ['esp32-shield', 'esp32-devkit'] },
        { qty: '4×', text: 'M3×10 mm 主控铜柱 + 8× M3×6 mm 螺丝', focusPartIds: ['m3-standoffs', 'm3-fasteners'] },
      ],
    },
    actions: [
      { id: 'w5-1', text: '在配电甲板右侧 4 个预留同轴孔位上拧紧 4 根 10 mm 黄铜立柱，架高主控板留出底部散热与走线净空。', focusPartIds: ['m3-standoffs'] },
      {
        id: 'w5-2',
        text: '拧紧 Arduino UNO R3（USB/DC 朝右外侧），垂直对准所有排母压入 Sensor Shield V5 传感器扩展板。',
        esp32Text: '拧紧 ESP32 30P 扩展底板（DC 电源座朝右外侧），对齐丝印垂直插到底 30 针 ESP32 DevKit V1，并将 V 供电跳线帽置 5V 档。',
        focusPartIds: ['uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit', 'm3-fasteners'],
      },
    ],
    cautionNote: '顶部导航随时支持【Arduino UNO / ESP32】热切换，对比两套主控在模拟量 ADC1 分压与 Wi-Fi 遥测上的工程区别！',
    teacherScript: [
      { text: '第五步安装整座风电测功站的大脑主控板！四根 10 毫米铜柱与四角银色焊盘孔零误差同轴锁紧，DC 口朝右外侧方便下一步汇流供电。', focusPartIds: ['uno-board', 'esp32-shield'] },
    ],
  },
  {
    stepNumber: 6,
    hash: '#sensors',
    shortTitle: '传感与负载',
    phaseLabel: '组装 · 第 6 步，共 10 步',
    title: '布置霍尔测速、电压测功、OLED、功率条与智慧路灯',
    freePreview: false,
    intro: '给风力发电站装齐全部感官与能量输出：高空机舱旁装霍尔测速头、甲板后侧装 0–25V 分压测功板、前缘装 8 珠 WS2812 功率条、25° OLED 屏、模式按键以及拉丝铝 LED 智慧路灯！',
    neededItems: {
      uno: [
        { qty: '1 组', text: '机舱 3144 霍尔测速头 + 0–25V 电压测功板', focusPartIds: ['rpm-sensor', 'voltage-sensor'] },
        { qty: '1 套', text: '0.96" OLED 屏 + 8 珠 WS2812 功率条 + 模式按键', focusPartIds: ['oled-screen', 'rgb-gauge', 'mode-button'] },
        { qty: '1×', text: '桌面微型铝合金 LED 智慧路灯 + 负载导线', focusPartIds: ['led-streetlamp', 'wire-lamp'] },
      ],
    },
    actions: [
      { id: 'w6-1', text: '在机舱叶轮毂右侧 3 mm 处固定 3144 霍尔磁敏转速传感器（非接触感应旋转磁铁脉冲）；在甲板后中区固定 0–25V 5:1 电压测功板。', focusPartIds: ['rpm-sensor', 'voltage-sensor'] },
      { id: 'w6-2', text: '在塔基正前方固定 8 珠横排 WS2812B 功率灯条，并在甲板前中固定 25° 仰角 OLED 仪表盘与轻触模式按键。', focusPartIds: ['rgb-gauge', 'oled-screen', 'mode-button'] },
      { id: 'w6-3', text: '在甲板前右角垂直锁紧拉丝铝合金 LED 智慧路灯杆，把路灯供电红黑线沿右缘穿接至后右 MOSFET OUT+/OUT− 端子！', focusPartIds: ['led-streetlamp', 'wire-lamp'] },
    ],
    cautionNote: '路灯灯杆位于甲板最右前方（x = +68 mm），距离左侧三叶风轮旋转平面有充足安全间距，绝不碰叶！',
    teacherScript: [
      { text: '第六步装齐风电监控五官与智慧路灯！高空机舱旁装上霍尔测速头捕捉每一圈转速，前排依次落座 8 珠炫彩功率灯条、OLED 屏幕、模式按键和那盏拉丝铝鹅颈 LED 智慧路灯！', focusPartIds: ['rpm-sensor', 'oled-screen', 'rgb-gauge', 'led-streetlamp'] },
    ],
  },
  {
    stepNumber: 7,
    hash: '#power',
    shortTitle: '供电与刹车',
    phaseLabel: '组装 · 第 7 步，共 10 步',
    title: '铺设 5V 储能汇流干线与台面预焊保护线束',
    esp32Title: '铺设 5V 储能汇流干线与 ESP32 台面预焊分压/NPN 线束',
    freePreview: false,
    intro: '先装好总电源开关与绿色 DC 汇流插头（水平推入主控 DC 座，同步形变分流 4 根 5V 干线直供主控与 MOSFET）；再在机身旁绿垫完成蜂鸣器与保护电阻的热缩预焊！',
    esp32Intro: '先完成法拉电容 5V → 总开关 → 绿色 DC 汇流插头向主控与 MOSFET 的并联分电；再在机旁绿垫完成「蜂鸣器 + S8050 NPN + 1kΩ」与「电容 1kΩ + 2kΩ 分压」的热缩封装，留置台面待第 8 步飞入！',
    neededItems: {
      uno: [
        { qty: '1 套', text: '总电源开关 + 绿色 DC 汇流插头 + 红黑电源干线', focusPartIds: ['power-switch', 'dc-plug', 'wire-power'] },
        { qty: '1×', text: '5V 有源过速蜂鸣器（台面预焊热缩）', focusPartIds: ['active-buzzer', 'dupont-wires-20'] },
      ],
      esp32: [
        { qty: '1 套', text: '总电源开关 + 绿色 DC 汇流插头 + 红黑电源干线', focusPartIds: ['power-switch', 'dc-plug', 'wire-power'] },
        { qty: '1 组', text: '5V 有源蜂鸣器 + S8050 NPN + 1kΩ（台面热缩）', focusPartIds: ['active-buzzer', 'esp32-npn'] },
        { qty: '1 组', text: '1kΩ + 2kΩ 电容电量分压组（台面热缩）', focusPartIds: ['esp32-divider'] },
      ],
    },
    actions: [
      { id: 'w7-1', text: '在配电甲板后缘固定总电源拨动开关，串联于法拉电容 5V 正极输出主线上。', focusPartIds: ['power-switch'] },
      { id: 'w7-2', text: '将来自电容/开关与去往 MOSFET VIN+/VIN− 的两对红黑线拧紧入绿色 DC 螺丝端子插头（并联取电 + 单点共地）。', focusPartIds: ['dc-plug', 'wire-power'] },
      { id: 'w7-3', text: '将绿色 DC 汇流插头沿水平方向推入主控右侧 DC 电源座，4 根储能主干电源线同步弯曲随动就位！', focusPartIds: ['dc-plug', 'wire-power'] },
      {
        id: 'w7-4',
        text: '在机身右侧绿垫上为 5V 有源蜂鸣器焊好杜邦引线并热缩绝缘，保持原位等待第 8 步飞入机位。',
        esp32Text: '在机身右侧绿垫上并行预焊两组保护线束：① 蜂鸣器 + S8050 NPN + 1kΩ；② 超级电容 1kΩ + 2kΩ 5V→3.3V 分压线；所有焊点执行热缩管完全包覆！',
        focusPartIds: ['active-buzzer', 'esp32-npn', 'esp32-divider'],
      },
    ],
    cautionNote: '通电前用万用表确认：整流板、超级电容、主控板、MOSFET 四者的 GND 全部共地导通，且无短路！',
    teacherScript: [
      { text: '第七步打通 5 伏储能总干线！绿色 DC 端子插头水平推入主控电源座，同步把超级电容的电力兵分两路直达主控和 MOSFET 路灯/刹车端；右侧绿垫完成蜂鸣器与分压热缩封装！', focusPartIds: ['dc-plug', 'wire-power', 'active-buzzer'] },
    ],
  },
  {
    stepNumber: 8,
    hash: '#wiring',
    shortTitle: '接线',
    phaseLabel: '组装 · 第 8 步，共 10 步',
    title: '按序插接全部 7 路测功、传感与控制排线',
    freePreview: false,
    intro: '参照右侧引脚对照表，逐路执行“模块端先推入锁死 → 柔韧弯折跨线 → 主控排针垂直推入”。悬停任意一行立即触发 14% 透视隔离直视穿塔走线，点右侧 ▸ 可单独重播！',
    cautionNote: '特别悬停第 2 行【机舱霍尔测速传感器】：通过 14% 透视剪影可以完整看清 3 芯排线如何从高空机舱一根连续穿塔下至主控中断脚！',
    teacherScript: [
      { text: '第八步进入全站 7 路神经接线！悬停右侧任意一行引脚表，车身会立刻进入 14% 透视状态，让你把藏在塔心和板下的每一根彩线走向看得一清二楚！', focusPartIds: ['wire-oled', 'wire-rpm', 'wire-volt', 'wire-cap', 'wire-mosfet', 'wire-rgb', 'wire-btn'] },
    ],
  },
  {
    stepNumber: 9,
    hash: '#code',
    shortTitle: '代码',
    phaseLabel: '编程 · 第 9 步，共 10 步',
    title: '读懂风电测功与过速刹车算法并上传固件',
    freePreview: false,
    intro: '先刷入「发电测功自检」验证吹风 RPM 与电压读数，再烧录完整「智能储能并网与刹车主固件」。点击左侧 11 节点横向正交流程图任意菱形或方块，右侧深色代码终端自动跳行高亮！',
    actions: [
      { id: 'w9-1', text: '在 Arduino IDE 安装 Adafruit SSD1306 与 Adafruit NeoPixel 开源库。', focusPartIds: [] },
      { id: 'w9-2', text: '上传「1 · 发电测功自检」，吹动叶轮在 115200 串口确认霍尔 RPM 与 5:1 电压还原准确。', focusPartIds: [] },
      { id: 'w9-3', text: '上传完整主固件，点击左侧流程图吃透“>900 RPM 过速电磁刹车优先”与“超级电容欠压保护并网续航”两大风电核心算法！', focusPartIds: [] },
    ],
    cautionNote: '点击顶部【Arduino UNO / ESP32】即可立刻切换对比两套主板的硬件中断（IRAM_ATTR）与 LEDC 3.x PWM 实现！',
    teacherScript: [
      { text: '第九步读懂风力发电站的软件大脑！点击左侧流程图任意金色菱形，右侧源码终端立刻高亮对应代码。请牢记风电第一铁律：狂风过速电磁刹车优先级永远排在最前面！', focusPartIds: [] },
    ],
  },
  {
    stepNumber: 10,
    hash: '#lab',
    shortTitle: '风洞实验',
    phaseLabel: '实测 · 第 10 步，共 10 步',
    title: '通电风洞实验室：气动捕风、电容续航与台风刹车',
    freePreview: false,
    intro: '整座风力发电站通电上线！拖动风速滑块亲历从微风起转 (2.5 m/s) → 满功率点亮智慧路灯 → 停风超级电容接力续航 → 15 m/s 台风狂吹触发电磁刹车红闪报警，并一键体验【叶片攻角装偏失速】经典故障！',
    cautionNote: '点击左下角【经典故障实验：叶片桨距角装偏至 65° 失速】，仔细观察 3 片叶轮实时扭转角度，即使 10 m/s 强风吹拂发电功率也会瞬间暴跌！',
    teacherScript: [
      { text: '恭喜你造出了自己的桌面智能风力发电站！快拖动风速滑块或点一键台风测试，看三叶风轮狂飙、8 珠功率条涨满、智慧路灯亮起，还能把风切到 0 观察法拉电容如何稳稳续航！', focusPartIds: ['rotor-blades', 'led-streetlamp', 'rgb-gauge', 'oled-screen'] },
    ],
  },
];
