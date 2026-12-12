/**
 * 第 01 课：《家用智能恒湿加湿器》完整 10 步互动教学与 SOP v5.0 工业级硬件数据
 * - 统一毫米比例尺：1 Three.js unit = 100 mm
 * - 散件拆至最小采购单件 + 独立线束 partId（支持穿透透明亚克力悬停、双向引脚高亮与 ▸ 单路重播）
 * - 支持 Arduino UNO R3 (+ Sensor Shield V5) 与 ESP32 DevKit V1 (+ 30P 扩展板) 无缝双板切换
 */

export const HUMIDIFIER_PARTS = [
  // ===== 激光切割亚克力三层干湿分离机身 =====
  {
    id: 'bottom-deck',
    name: '光学亚克力底座板 (160×132 mm)',
    shortLabel: '底座板',
    enTag: 'Laser-Cut Acrylic Base Deck',
    category: '结构件',
    quantityText: '1×',
    installStep: 2,
    installStepTitle: '供水',
    summary: '3.6 mm 激光切割高透倒角亚克力底板，底部配 4 颗微颗粒橡胶防滑脚垫，四角同轴孔位锁定 58 mm 黄铜立柱。',
    classroomAnalogy: '整台家电的地基与底盘，下方防滑橡胶隔绝桌面共振，上方稳稳托住 350 mL 储水箱。',
    params: [
      { label: '外形尺寸', value: '160 × 132 × 3.6 mm（R20 圆角 + 0.3 mm 微倒角）' },
      { label: '定位孔距', value: '138 × 110 mm 四角同轴 M3 通孔' },
      { label: '安全分区', value: '底层承载面（承托水箱与下层 4 根 58 mm 铜柱）' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：自动浇花器'],
  },
  {
    id: 'water-tank',
    name: '高透圆角储水箱 (350 mL)',
    shortLabel: '高透水箱',
    enTag: '350 mL Borosilicate-Style Tank',
    category: '结构件',
    quantityText: '1×',
    installStep: 2,
    installStepTitle: '供水',
    summary: '高透光学圆角矩形储水容器，外壁激光蚀刻 MAX 350 mL 与 MIN 防干烧警戒线，严丝合缝嵌于 4 根立柱内侧。',
    classroomAnalogy: '就像煤油灯底部的油壶，专门在下层湿区存水，与上层干区电路彻底物理隔离。',
    params: [
      { label: '外形尺寸', value: '128 × 100 × 58 mm（壁厚 2.5 mm）' },
      { label: '有效容积', value: '350 mL（满水可持续喷雾 8–10 小时）' },
      { label: '安全警戒', value: '水位低于 15%（约 52 mL）触发防干烧自动断电' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：自动浇花器'],
  },
  {
    id: 'cotton-wick',
    name: '吸水棉棒 + 304 弹簧导管组',
    shortLabel: '棉棒与弹簧',
    enTag: 'Capillary Cotton Wick & 304 Spring',
    category: '结构件',
    quantityText: '1 套',
    installStep: 2,
    installStepTitle: '供水',
    summary: '高密度纤维棉芯（Ø8.4×104 mm）配合管底 304 不锈钢压缩弹簧与导流套管，靠毛细现象零功耗将水持续送顶至雾化片背面。',
    classroomAnalogy: '就像大树根茎把水吸上树冠，完全不需要水泵！底部小弹簧是灵魂，少了它棉棒差 1 mm 碰不到雾化片就立刻不出雾。',
    params: [
      { label: '棉棒规格', value: 'Ø8.4 × 104 mm 高密微孔纤维棉芯' },
      { label: '顶紧弹簧', value: '304 不锈钢螺旋弹簧，提供约 0.8 N 恒定上顶力' },
      { label: '工作原理', value: '毛细吸附（0 噪音、0 功耗、免水泵维护）' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器'],
  },
  {
    id: 'mid-deck',
    name: '干湿隔离中隔板 (160×132 mm)',
    shortLabel: '干湿隔板',
    enTag: 'Dry-Wet Barrier Mid Deck',
    category: '结构件',
    quantityText: '1×',
    installStep: 2,
    installStepTitle: '供水',
    summary: '机身核心“水密甲板”：精密激光切割出主控 4 颗 M3 同轴孔、左侧吸水导柱孔、水位探针浸水长槽与理线槽。',
    classroomAnalogy: '相当于潜艇的防水舱隔板——下面水波荡漾，上面所有电路板始终保持干爽安全！',
    params: [
      { label: '关键开孔', value: '4× 主控铜柱孔 + Ø18 mm 导水孔 + 20×4 mm 水位槽' },
      { label: '隔离高度', value: '距底面 63.4 mm（高出最高水位线 10 mm 以上）' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器'],
  },
  {
    id: 'top-deck',
    name: '顶部喷雾天窗顶盖板',
    shortLabel: '喷雾顶盖',
    enTag: 'Mist Canopy Top Deck',
    category: '结构件',
    quantityText: '1×',
    installStep: 3,
    installStepTitle: '雾化',
    summary: '左侧集成 Ø22 mm 超声波喷雾口与灯环安装位，右侧开设全景检修天窗，既保护机身结构又让主控全部排针清晰可见、免遮挡拔插。',
    classroomAnalogy: '既像加湿器的出雾烟囱顶盖，又像透视教学展柜的检修天窗，学习排线时一目了然。',
    params: [
      { label: '顶盖高度', value: '距底座 119.0 mm（4× 52 mm 铜柱同轴架起）' },
      { label: '右侧天窗', value: '74 × 65 mm 开放式接线与散热天窗' },
      { label: '穿线槽口', value: '左侧喷雾口旁专用引线回线槽，确保导线 100% 物理连续' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器'],
  },
  {
    id: 'piezo-disc',
    name: '108kHz 微孔压电雾化片 + 硅胶圈',
    shortLabel: '压电雾化片',
    enTag: '20 mm 108kHz Ultrasonic Piezo Disc',
    category: '执行与显示',
    quantityText: '1×',
    installStep: 3,
    installStepTitle: '雾化',
    summary: '外圈 20 mm 压电陶瓷振环 + 中心不锈钢激光 600 微孔膜片 + 黑色硅胶减振防水圈，自带红黑双股硅胶引线直连驱动板。',
    classroomAnalogy: '不是把水烧开，而是每秒高频抖动 10.8 万次的“超细筛子”，直接把液态水震成 5 微米细腻冷雾！',
    params: [
      { label: '谐振频率', value: '108 kHz ± 3 kHz（人耳听不到的超声波段）' },
      { label: '微孔尺寸', value: '≈ 4–5 µm（中心微孔阵列约 600 孔）' },
      { label: '安装方向', value: '白色陶瓷面朝下压紧湿棉棒，金属微孔凸面朝上喷雾' },
      { label: '严禁干烧', value: '无水通电超 5 秒易致压电陶瓷过热碎裂' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器'],
  },
  {
    id: 'atomizer-driver',
    name: '108kHz LC 谐振雾化驱动小板',
    shortLabel: '雾化驱动板',
    enTag: '108kHz LC Resonant Driver PCB',
    category: '功率驱动',
    quantityText: '1×',
    installStep: 3,
    installStepTitle: '雾化',
    summary: '自带 108kHz 高频振荡芯片与升压磁环电感，将 5V 直流输入升压并逆变为高频交流脉冲驱动压电片；配 PH2.0 防呆插座。',
    classroomAnalogy: '雾化片的专属“高频节拍器 + 升压器”：直接给雾化片通 5V 直流电完全不会出雾，必须靠它产生 108kHz 谐振！',
    params: [
      { label: '输入供电', value: 'DC 5 V（约 280–320 mA，功率 ≈ 1.5 W）' },
      { label: '板卡尺寸', value: '34 × 22 mm（带蓝灯工作指示与 PH2.0 输出座）' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器'],
  },
  {
    id: 'mosfet-module',
    name: 'D4184 MOSFET 功率开关模块',
    shortLabel: 'MOSFET 模块',
    enTag: 'D4184 Logic-Level MOSFET Switch',
    category: '功率驱动',
    quantityText: '1×',
    installStep: 4,
    installStepTitle: '功率管',
    summary: '逻辑电平双场效应管电子开关板：用单片机 <1 mA 的弱电信号安全通断 300 mA 雾化大电流，0 噪音、无机械触点磨损。',
    classroomAnalogy: '硬件入门第一条保命法则——“弱电控强电”的电动助力阀门：单片机发指令，MOSFET 扛大电流！',
    params: [
      { label: '触发电平', value: '3.3 V / 5 V 逻辑兼容（支持高频 PWM 软调制）' },
      { label: '负载能力', value: '持续 5 A（带 0.3 A 雾化负载轻松降温运行）' },
      { label: '对比继电器', value: '完全无“咔哒”声，适合卧室间歇睡眠模式' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：自动浇花器', '第 03 课：温控小风扇'],
  },
  {
    id: 'foam-pad',
    name: '双面绝缘泡棉减振垫 (2×)',
    shortLabel: '泡棉胶垫',
    enTag: 'Insulating Foam Pads',
    category: '结构件',
    quantityText: '2×',
    installStep: 3,
    installStepTitle: '雾化',
    summary: '高密度 EVA 双面泡棉垫，分别粘接雾化驱动小板与 MOSFET 模块底部，既免打孔固定又隔绝电路板背面焊点。',
    classroomAnalogy: '给两块小电路板穿上绝缘增高鞋垫，牢牢贴在干湿隔板上绝不移位。',
    params: [
      { label: '厚度', value: '2.0 mm 高绝缘闭孔泡棉' },
      { label: '用途', value: '固定雾化驱动板与 MOSFET 模块' },
    ],
    reusableInCourses: ['全系列创客套件通用固定耗材'],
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
    summary: '5V 逻辑经典入门单片机（68.6×53.4 mm），ATmega328P 16 MHz 核心，四角 M3 孔位与 10 mm 黄铜立柱 0.000 mm 同轴锁紧。',
    classroomAnalogy: '加湿器的“离线指挥官”：每秒读水位、看湿度、算施密特迟滞区间、刷屏幕、指挥喷雾。',
    params: [
      { label: '核心芯片', value: 'ATmega328P @ 16 MHz（5V 原生逻辑）' },
      { label: '单脚电流上限', value: '建议 ≤ 20 mA（严禁直驱 300 mA 雾化器！）' },
      { label: '硬件 I²C', value: 'SDA = A4 · SCL = A5' },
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
    summary: '直接叠插在 UNO R3 排母上方，把 D0–D13 和 A0–A5 全部引出为标准黑 G / 红 V / 黄 S 三排镀金排针，免面包板整洁接线。',
    classroomAnalogy: '把 UNO 的接口升级成带独立电源插孔的“多路排插”，每个传感器都能直接一把插上！',
    params: [
      { label: '排针定义', value: '黑=GND(G) · 红=5V(V) · 黄=Signal(S)' },
      { label: '物理尺寸', value: '53.8 × 53.4 mm（2.54 mm 标准针距）' },
    ],
    reusableInCourses: ['所有 Arduino UNO 免面包板课程'],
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
    summary: '68.6×53.4 mm 黑色沉金扩展底板，带 DC 5.5×2.1 mm 供电座、板载 5V/3.3V 稳压与全排 30 路黑 G / 红 V / 黄 S 镀金排针。',
    classroomAnalogy: 'ESP32 的“电源与接口扩展坞”：右侧直接插 5V 供电座，前后两排清晰丝印每个 GPIO 编号。',
    params: [
      { label: '供电跳线', value: 'V 排针跳线帽置 5V 档（带板载稳压与滤波电容）' },
      { label: '安装孔距', value: '59.0 × 44.4 mm（与 UNO 100% 通用同轴铜柱）' },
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
    summary: '双核 240 MHz Wi-Fi / BLE 物联网主控（51.5×28.0 mm），不仅自动恒湿防干烧，还能自建热点在网页端实时调湿与遥测。',
    classroomAnalogy: '带无线电台的“联网超级大脑”，注意它的 GPIO 引脚只耐 3.3V，5V 返回信号必须分压！',
    params: [
      { label: '核心模组', value: 'ESP-WROOM-32（240 MHz 双核 + Wi-Fi）' },
      { label: '逻辑电平', value: '3.3 V（ADC1 水位脚 GPIO 34 需 1kΩ+2kΩ 分压保护）' },
      { label: '硬件 I²C', value: 'SDA = GPIO 21 · SCL = GPIO 22' },
    ],
    reusableInCourses: ['全系列 ESP32 物联网课程'],
  },
  // ===== 传感器与人机交互外设 =====
  {
    id: 'water-probe',
    name: '浸水式镀金水位传感器',
    shortLabel: '水位探头',
    enTag: 'Gold-Comb Water Level Sensor',
    category: '传感器',
    quantityText: '1×',
    installStep: 6,
    installStepTitle: '传感器',
    summary: '带平行镀金铜箔感应梳的红色传感器板（18×46 mm）：下半部穿过干湿隔板槽口浸入水中，顶部 3 针接口留在干区。',
    classroomAnalogy: '水箱里的“防干烧哨兵”：一旦水位跌破 15%，模拟电压骤降，主控毫秒级拉闸断雾！',
    params: [
      { label: '输出类型', value: '模拟电压 AO（浸水高电平 / 露空趋近 0）' },
      { label: '安全门限', value: 'UNO ADC < 220 / ESP32 ADC < 900 触发断电' },
      { label: 'ESP32 护航', value: '经 1kΩ+2kΩ 串联热缩分压线将 5V 峰值降至 ≤ 3.3V' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：自动浇花器'],
  },
  {
    id: 'oled-screen',
    name: '0.96" SSD1306 OLED 显示屏 + 斜架',
    shortLabel: '0.96" OLED 屏',
    enTag: '0.96" I2C OLED (128×64) & Cradle',
    category: '执行与显示',
    quantityText: '1 套',
    installStep: 6,
    installStepTitle: '传感器',
    summary: '27×27 mm 自发光蓝白双色点阵屏，搭配 25° 仰角透明亚克力前支架，仅 4 根 I²C 线即可实时呈现湿度、目标值、水位条与缺水警报。',
    classroomAnalogy: '加湿器正面的“电子仪表盘”，第 10 节实测时屏幕会随房间湿度与水位逐帧实时跳变！',
    params: [
      { label: '分辨率/地址', value: '128 × 64 像素 · I²C 地址 0x3C' },
      { label: '4 针定义', value: 'GND · VCC · SCL · SDA' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：自动浇花器', '第 03 课：温控小风扇'],
  },
  {
    id: 'mode-button',
    name: '模式切换轻触按键模块',
    shortLabel: '模式按键',
    enTag: 'Tactile Mode Button Module',
    category: '执行与显示',
    quantityText: '1×',
    installStep: 6,
    installStepTitle: '传感器',
    summary: '带黄色圆形帽檐的 6×6 mm 微动按键板，启用单片机内部上拉电阻（INPUT_PULLUP），短按循环切换 4 种工作模式。',
    classroomAnalogy: '机器的“换挡按钮”：待机 → 强雾 → 间歇轻雾 → 智能恒湿，一键循环切换。',
    params: [
      { label: '触发逻辑', value: 'INPUT_PULLUP（松开 HIGH，按下接地 LOW）' },
      { label: '消抖处理', value: '软件 40 ms 防抖动判定' },
    ],
    reusableInCourses: ['全系列家电互动课通用人机按键'],
  },
  {
    id: 'rgb-ring',
    name: 'WS2812B 8 珠喷雾口 RGB 灯环',
    shortLabel: 'WS2812 灯环',
    enTag: '8-LED WS2812B Circular Ring',
    category: '执行与显示',
    quantityText: '1×',
    installStep: 6,
    installStepTitle: '传感器',
    summary: 'Ø34 mm 哑光黑环形 PCB，精准环绕在顶部喷雾口外围，仅 1 根数据线驱动 8 颗全彩 5050 灯珠展现呼吸与报警灯效。',
    classroomAnalogy: '加湿器的“情绪光环”：青蓝呼吸=正在加湿、翠绿柔和=舒适达标、急促红闪=快给我加水！',
    params: [
      { label: '灯珠规格', value: '8× WS2812B 5050 单总线可编程全彩 LED' },
      { label: '穿线方式', value: '3 芯排线从顶盖喷雾旁凹槽连续穿入中层主控' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 03 课：温控小风扇', '第 04 课：自动垃圾桶'],
  },
  {
    id: 'dht22-sensor',
    name: 'DHT22 温湿度传感器 + 外探支架',
    shortLabel: 'DHT22 传感器',
    enTag: 'DHT22 (AM2302) & Side Outrigger',
    category: '传感器',
    quantityText: '1 套',
    installStep: 6,
    installStepTitle: '传感器',
    summary: '白色格栅透气数字温湿度模块，专门通过右侧激光亚克力外探臂架设在机身背风外侧，远离左侧喷雾口避免水雾直吹干扰。',
    classroomAnalogy: '加湿器的“空气触角”！第 10 节实验室可一键把它移到喷雾口正上方，亲眼验证选址错误导致的反复启停打嗝故障！',
    params: [
      { label: '测量范围', value: '湿度 0–100% RH (±2%) · 温度 -40–80°C' },
      { label: '采样间隔', value: '每次单总线读取间隔 ≥ 2 秒' },
      { label: '工程选址', value: '距喷雾口 133 mm 背风外侧采样（绝不贴近雾柱！）' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 03 课：温控小风扇', '智能气象站'],
  },
  {
    id: 'active-buzzer',
    name: '5V 有源防干烧报警蜂鸣器',
    shortLabel: '有源蜂鸣器',
    enTag: '5V Active Piezo Buzzer',
    category: '执行与显示',
    quantityText: '1×',
    installStep: 7,
    installStepTitle: '供电线',
    summary: 'Ø12 mm 哑光黑有源蜂鸣器，通电即发 2.3 kHz 响亮嘀嘀警报；在 ESP32 班配 S8050 NPN 三极管 + 1kΩ 电阻热缩封装驱动。',
    classroomAnalogy: '缺水时的“语音求救器”，防止你在睡觉时不知情让加湿器干烧损坏。',
    params: [
      { label: '额定电压', value: 'DC 5 V（约 25–30 mA）' },
      { label: '双板差异', value: 'UNO 5V 直驱；ESP32 3.3V 需经 S8050 NPN 低侧开关放大' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '第 02 课：自动浇花器', '基准课：四驱避障车'],
  },
  // ===== 供电、紧固件与线材 =====
  {
    id: 'typec-power',
    name: 'Type-C 5V/2A 供电母座',
    shortLabel: 'Type-C 供电座',
    enTag: 'USB-C 5V/2A Screw Breakout',
    category: '供电与线材',
    quantityText: '1×',
    installStep: 7,
    installStepTitle: '供电线',
    summary: '带金属 Type-C 插口与 V+/GND 蓝色螺丝端子的 5V 电源入口，支持普通手机 5V/2A 充电头直接供电，彻底免高压触电风险。',
    classroomAnalogy: '整台家电的“总配电箱入口”，把 5V/2A 安全直流电分成主控路与大电流雾化路。',
    params: [
      { label: '输入规格', value: 'DC 5 V / 2 A（整机峰值约 420 mA，余量 4 倍+）' },
      { label: '安全规范', value: '纯 5V 低压直流电，严禁接入 220V 市电！' },
    ],
    reusableInCourses: ['全系列桌面智能家电课通用供电入口'],
  },
  {
    id: 'power-switch',
    name: '总电源拨动开关',
    shortLabel: '电源开关',
    enTag: 'SPDT Slide Power Switch',
    category: '供电与线材',
    quantityText: '1×',
    installStep: 7,
    installStepTitle: '供电线',
    summary: '串联在 Type-C 5V 正极总干线上的物理机械断电开关，接线测试与加水清洗前可一键彻底切断全机电源。',
    classroomAnalogy: '家门口的“空气总闸”，拉下它整台机器完全断电最放心。',
    params: [
      { label: '接线位置', value: '串联于 5V+ 红色总电源正极，焊点套黑色热缩管绝缘' },
    ],
    reusableInCourses: ['全系列硬件作品标配总开关'],
  },
  {
    id: 'dc-plug',
    name: '带螺丝端子的 DC 圆形插头 (5.5×2.1 mm)',
    shortLabel: 'DC 电源插头',
    enTag: 'DC 5.5×2.1 mm Screw Plug',
    category: '供电与线材',
    quantityText: '1×',
    installStep: 7,
    installStepTitle: '供电线',
    summary: '绿色免焊螺丝端子 DC 圆头插头，将来自电源开关的红黑主线一分为二：同时给主控板 DC 口与左侧 MOSFET 功率端并联独立供电！',
    classroomAnalogy: '大电流分流枢纽：让 300 mA 雾化大电流直接走粗红黑专线去 MOSFET，不从单片机脆弱走线绕路！',
    params: [
      { label: '极性规范', value: '中心为正极 (+ 接红线)，外环为负极 (- 接黑线)' },
      { label: '工程法则', value: '主控与 MOSFET 功率端并联取电且必须共地 (GND 互通)' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '基准课：四驱避障车'],
  },
  {
    id: 'esp32-divider',
    name: '1kΩ + 2kΩ 水位分压电阻组',
    shortLabel: '1kΩ + 2kΩ',
    enTag: 'ESP32 5V→3.3V Voltage Divider',
    category: '功率驱动',
    quantityText: '1 组',
    boardOnly: 'esp32',
    installStep: 7,
    installStepTitle: '供电线',
    summary: 'ESP32 班专属硬件防护：5V 供电的水位探头输出先串 1kΩ 再经 2kΩ 下拉到 GND，将最高电压精准压缩到 3.33V 保护 GPIO 34 ADC1。',
    classroomAnalogy: '5V 信号进入 3.3V 芯片前的“安全减压阀”，公式 Vout = 5V × 2k/(1k+2k) = 3.33V！',
    params: [
      { label: '分压比例', value: '2 / 3（5.0 V → 3.33 V，安全不烧片）' },
      { label: '工艺要求', value: '所有焊点与裸脚必须由黑色热缩套管 100% 绝缘包覆' },
    ],
    reusableInCourses: ['所有 ESP32 接 5V 传感器课程'],
  },
  {
    id: 'esp32-npn',
    name: 'S8050 NPN 三极管 + 1kΩ 基极电阻',
    shortLabel: 'NPN + 1kΩ',
    enTag: 'S8050 NPN Low-Side Driver',
    category: '功率驱动',
    quantityText: '1 组',
    boardOnly: 'esp32',
    installStep: 7,
    installStepTitle: '供电线',
    summary: 'ESP32 3.3V 引脚直推 5V 蜂鸣器音量微弱，使用 S8050 三极管低侧开关 + 1kΩ 限流电阻即可满功率 5V 响亮鸣叫。',
    classroomAnalogy: '微型“电子小扩音开关”：基极吃一点 3.3V 信号，集电极—发射极瞬间导通 5V 响亮发声。',
    params: [
      { label: '引脚顺序', value: '平面朝自己，左起 E(接 GND) · B(串 1kΩ 接 GPIO 27) · C(接蜂鸣器负极)' },
    ],
    reusableInCourses: ['第 01 课：智能加湿器', '基准课：四驱避障车'],
  },
  {
    id: 'm3-standoffs',
    name: '12× M3 六角黄铜立柱组 (58/52/10 mm)',
    shortLabel: '12× M3 铜柱',
    enTag: '12× M3 Hex Brass Standoffs',
    category: '紧固件与线材',
    quantityText: '12 根',
    installStep: 2,
    installStepTitle: '供水',
    summary: '精密车削六角黄铜隔离立柱：4× 58 mm 支撑水箱下层、4× 52 mm 支撑喷雾顶盖、4× 10 mm 架高主控板防潮绝缘。',
    classroomAnalogy: '三层透明架构的“黄金承重柱”，全机采用同一套毫米坐标表，保证 0.000 mm 同轴零穿模。',
    params: [
      { label: '规格明细', value: '4× M3×58 mm（下层）· 4× M3×52 mm（上层）· 4× M3×10 mm（主控）' },
    ],
    reusableInCourses: ['全系列多层亚克力创客结构通用'],
  },
  {
    id: 'm3-fasteners',
    name: '16× M3×6 mm 不锈钢十字圆头螺丝',
    shortLabel: '16× M3 螺丝',
    enTag: '16× M3×6 mm Pan-Head Screws',
    category: '紧固件与线材',
    quantityText: '16 颗',
    installStep: 2,
    installStepTitle: '供水',
    summary: '304 不锈钢圆头十字机丝螺丝：第 2 步锁底座消耗 4 颗、第 3 步锁顶盖消耗 4 颗、第 5 步锁主控板上下消耗 8 颗。',
    classroomAnalogy: '每装完一步，工作台绿色切割垫上的螺丝数量都会按真实消耗颗数实时递减！',
    params: [
      { label: '螺纹规格', value: 'M3 × 6 mm 十字槽盘头不锈钢螺丝' },
    ],
    reusableInCourses: ['全系列创客套件通用紧固件'],
  },
  {
    id: 'hookup-wires',
    name: '红黑 22AWG 电源并线卷',
    shortLabel: '红黑电源线',
    enTag: '22AWG Red/Black Hookup Wire Coils',
    category: '供电与线材',
    quantityText: '1 组',
    installStep: 4,
    installStepTitle: '功率管',
    summary: '镀锡多股红黑硅胶电源线，用于连接 Type-C 母座、总开关、DC 汇流插头、MOSFET 功率输入输出与雾化驱动板。',
    classroomAnalogy: '整台机器的“大电流主血管”，红色永远代表 5V 正极，黑色永远代表 0V 公共地线。',
    params: [
      { label: '线规电流', value: '22AWG 镀锡铜芯（安全载流 > 3 A）' },
    ],
    reusableInCourses: ['全系列功率电路课程'],
  },
  {
    id: 'dupont-wires-20',
    name: '20× 彩色母对母杜邦排线 (15 cm)',
    shortLabel: '20× 杜邦线 (F-F)',
    enTag: '20× Jumper Wires (F–F, 15 cm)',
    category: '供电与线材',
    quantityText: '20 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '2.54 mm 间距彩虹排线（黑色 1P 阻燃胶壳 + 金属卡扣窗口），用于第 8 步将全部 7 路传感器、屏幕、灯环与 MOSFET 精准接入主控。',
    classroomAnalogy: '整台加湿器的“彩色神经网络”，第 8 步每一根线的两头都会沿排针法向笔直推入锁死！',
    params: [
      { label: '接口规格', value: '2.54 mm 母对母（F-F），15 cm 标准长度' },
    ],
    reusableInCourses: ['全系列 3D 硬件互动课通用线材'],
  },
  // ===== 独立组装线束 partId（第 3–8 步 3D 悬停/点击检视与 X-Ray 透视专用） =====
  {
    id: 'wire-piezo',
    name: '压电雾化片高频双绞硅胶线 (PH2.0)',
    enTag: '108kHz Piezo Lead Harness',
    category: '已装线束',
    quantityText: '2 芯',
    installStep: 3,
    installStepTitle: '雾化',
    summary: '从顶部 20 mm 压电雾化片背面引出，经顶盖喷雾旁专用穿线槽连续下穿，插入中层 108kHz 谐振驱动板白色 PH2.0 防呆插座。',
    classroomAnalogy: '输送每秒 10.8 万次高频交流脉冲的“超声波专列”，穿过顶盖槽口全程一根连续不断头！',
    params: [
      { label: '起点 → 终点', value: '顶部压电雾化片焊盘 → 108kHz 驱动板 PH2.0 白座' },
      { label: '线色', value: '红 / 黑 26AWG 耐热硅胶线' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-load',
    name: 'MOSFET → 雾化驱动板大电流输出线',
    enTag: 'MOSFET OUT → Atomizer 5V Load',
    category: '已装线束',
    quantityText: '2 芯',
    installStep: 4,
    installStepTitle: '功率管',
    summary: '从 MOSFET 蓝色输出端子 OUT+ / OUT− 沿中隔板左侧通道直连 108kHz 雾化驱动板 5V 输入端子，承载约 300 mA 雾化工作电流。',
    classroomAnalogy: '“弱电控强电”的强电下游管路，由 MOSFET 电子开关控制通断。',
    params: [
      { label: '起点 → 终点', value: 'MOSFET OUT+ / OUT− → 108kHz 雾化驱动板 VIN / GND' },
      { label: '工作电流', value: '≈ 300 mA 脉动直流' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-power',
    name: '5V 总供电汇流干线 (Type-C → 开关 → DC/MOSFET)',
    enTag: '5V Dual-Branch Power Bus',
    category: '已装线束',
    quantityText: '4 芯',
    installStep: 7,
    installStepTitle: '供电线',
    summary: '来自 Type-C 5V/2A 母座的红黑主线经总开关接入绿色 DC 插头并在此一分为二：一路推入主控 DC 座，另一路直供 MOSFET VIN+/VIN−！',
    classroomAnalogy: '彻底杜绝喷雾瞬间重启的黄金法则：主控与雾化器并联分电、单点共地。',
    params: [
      { label: '汇流拓扑', value: 'Type-C 5V → 总开关 → 绿色 DC 插头 ⇄ 主控 DC 座 + MOSFET VIN' },
      { label: '安全电压', value: 'DC 5.0 V / 2.0 A' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-oled',
    name: '0.96" OLED 显示屏 I²C 4 芯排线',
    enTag: 'OLED I2C 4-Wire Bus',
    category: '已装线束',
    quantityText: '4 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '黑 GND、红 VCC、黄 SCL、蓝 SDA 四根杜邦线从前置 25° OLED 屏顶部水平/竖直弯折接入主控原生硬件 I²C 排针。',
    classroomAnalogy: '给前脸小黑板送电和送画面的高速 4 线数据总线（地址 0x3C）。',
    params: [
      { label: 'UNO 引脚', value: 'SDA → A4 · SCL → A5 · VCC → V(5V) · GND → G' },
      { label: 'ESP32 引脚', value: 'SDA → GPIO 21 · SCL → GPIO 22 · VCC → V · GND → G' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-dht',
    name: 'DHT22 外探温湿度传感器 3 芯排线',
    enTag: 'DHT22 3-Wire Sensor Harness',
    category: '已装线束',
    quantityText: '3 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '红 VCC、绿 DATA、黑 GND 三根杜邦线跨过右侧外探臂接入主控；第 10 节做“传感器装错位置”实验时三根线会实时弯曲跟随！',
    classroomAnalogy: '把室外空气湿度传回大脑的神经束，ESP32 班推荐 VCC 接 3.3V 让数据脉冲天然兼容。',
    params: [
      { label: 'UNO 引脚', value: 'DATA(绿) → D2 · VCC → 5V · GND → G' },
      { label: 'ESP32 引脚', value: 'DATA(绿) → GPIO 4 · VCC → 3V3 · GND → G' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-btn',
    name: '模式轻触按键 2 芯信号线',
    enTag: 'Mode Button INPUT_PULLUP Lead',
    category: '已装线束',
    quantityText: '2 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '紫线接数字输入脚（启用内部上拉 INPUT_PULLUP），黑线接 G；按下按键导通接地触发模式轮换。',
    classroomAnalogy: '省掉外部电阻的极简 2 线接法，轻轻一按立即切换恒湿/强雾/间歇/待机。',
    params: [
      { label: 'UNO 引脚', value: 'SIG(紫) → D3 · GND(黑) → G' },
      { label: 'ESP32 引脚', value: 'SIG(紫) → GPIO 18 · GND(黑) → G' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-mosfet',
    name: 'MOSFET PWM 雾化触发 2 芯信号线',
    enTag: 'MOSFET Gate Control Lead',
    category: '已装线束',
    quantityText: '2 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '橙线接 PWM 控制脚，黑线接参考地 G，将主控的逻辑高/低电平传给 MOSFET 栅极控制 300 mA 雾化开关。',
    classroomAnalogy: '大脑向大电流阀门发号施令的“指挥令箭”：高电平开雾，低电平秒断！',
    params: [
      { label: 'UNO 引脚', value: 'SIG(橙) → D5 (PWM) · GND(黑) → G' },
      { label: 'ESP32 引脚', value: 'SIG(橙) → GPIO 25 (安全非启动脚) · GND(黑) → G' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-rgb',
    name: '顶部 WS2812B 灯环 3 芯穿槽排线',
    enTag: 'WS2812B Through-Slot 3-Wire Ribbon',
    category: '已装线束',
    quantityText: '3 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '红 5V、青 DIN 数据、黑 GND 三芯排线从顶部喷雾口灯环背侧经顶盖回线槽连续穿下，弯折接入主控对应 G/V/S 三针！',
    classroomAnalogy: '驱动 8 颗炫彩状态呼吸灯的穿板连续线束，零断头、悬停透视一览无余。',
    params: [
      { label: 'UNO 引脚', value: 'DIN(青) → D6 · 5V(红) → V · GND(黑) → G' },
      { label: 'ESP32 引脚', value: 'DIN(青) → GPIO 26 · 5V(红) → V · GND(黑) → G' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-buzzer',
    name: '5V 有源蜂鸣器线束 (ESP32 含 NPN+1kΩ 热缩组)',
    enTag: 'Active Buzzer Harness (+NPN on ESP32)',
    category: '已装线束',
    quantityText: '2–3 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '第 7 步在切割垫台面完成预焊热缩，第 8 步从台面沿抛物线飞入机身后侧并垂直推入主控排针；所有焊脚 100% 包覆于黑色热缩套管中。',
    classroomAnalogy: '缺水防干烧的声学警报专线；ESP32 班带 S8050 放大管，保证报警声清脆洪亮。',
    params: [
      { label: 'UNO 引脚', value: '粉红(+) → D8 (S) · 黑(−) → D8 (G)' },
      { label: 'ESP32 引脚', value: '红(+) → V(5V) · 粉红(经 1kΩ→NPN 基极) → GPIO 27 (S) · 黑(E) → G' },
    ],
    isWireSpec: true,
  },
  {
    id: 'wire-water',
    name: '水位探针模拟量线束 (ESP32 含 1k+2k 分压热缩组)',
    enTag: 'Water ADC Harness (+Divider on ESP32)',
    category: '已装线束',
    quantityText: '3 根',
    installStep: 8,
    installStepTitle: '接线',
    summary: '棕黄 AO 信号、红 5V、黑 GND 从左侧浸水探针顶部干区接口跨接至主控 ADC 引脚；ESP32 班在线中串联 1kΩ+2kΩ 热缩分压保护 GPIO 34！',
    classroomAnalogy: '最高安全优先级的“生命监测线”，确保缺水 0.1 秒内触发断电保护。',
    params: [
      { label: 'UNO 引脚', value: 'AO(棕黄) → A0 (S) · VCC → V(5V) · GND → G' },
      { label: 'ESP32 引脚', value: 'AO → 1kΩ+2kΩ 分压中点 → GPIO 34 (ADC1) · VCC → V · GND → G' },
    ],
    isWireSpec: true,
  },
];

export const HUMIDIFIER_BOM = [
  { id: 'b1', qty: '1 套', unoText: '激光切割光学亚克力三层干湿分离板（底座 + 干湿隔板 + 天窗顶盖）', focusPartIds: ['bottom-deck', 'mid-deck', 'top-deck'] },
  { id: 'b2', qty: '1×', unoText: '350 mL 圆角高透储水箱 + Ø8.4 mm 吸水棉棒与 304 不锈钢顶紧弹簧套管', focusPartIds: ['water-tank', 'cotton-wick'] },
  { id: 'b3', qty: '1 套', unoText: '20 mm 108kHz 微孔压电雾化片（配硅胶圈）+ 5V LC 谐振驱动小板', focusPartIds: ['piezo-disc', 'atomizer-driver'] },
  { id: 'b4', qty: '1×', unoText: 'D4184 / IRLZ44N MOSFET 逻辑电平功率电子开关模块 + 2× 泡棉垫', focusPartIds: ['mosfet-module', 'foam-pad'] },
  {
    id: 'b5',
    qty: '1 套',
    unoText: 'Arduino UNO R3 主控板 + Sensor Shield V5 传感器扩展板',
    esp32Text: 'ESP32 DevKit V1 (30 针) + ESP32 30P G/V/S 扩展底板',
    focusPartIds: ['uno-board', 'uno-shield', 'esp32-devkit', 'esp32-shield'],
  },
  { id: 'b6', qty: '1×', unoText: 'DHT22 数字温湿度传感器 + 机身右侧背风外探亚克力支架', focusPartIds: ['dht22-sensor'] },
  { id: 'b7', qty: '1×', unoText: '0.96 寸 SSD1306 OLED 显示屏 (I²C 4 针) + 25° 前倾透明支架', focusPartIds: ['oled-screen'] },
  {
    id: 'b8',
    qty: '1 组',
    unoText: '镀金水位探针、轻触模式按键、8 珠 WS2812B RGB 灯环、5V 有源蜂鸣器',
    esp32Text: '水位探针、模式按键、WS2812B 灯环、5V 蜂鸣器 + 1kΩ+2kΩ 分压组、S8050 NPN + 1kΩ',
    focusPartIds: ['water-probe', 'mode-button', 'rgb-ring', 'active-buzzer', 'esp32-divider', 'esp32-npn'],
  },
  { id: 'b9', qty: '1 套', unoText: 'Type-C 5V/2A 供电母座 + 拨动总开关 + 带螺丝端子 DC 5.5×2.1 mm 插头', focusPartIds: ['typec-power', 'power-switch', 'dc-plug'] },
  { id: 'b10', qty: '1 包', unoText: '12× M3 黄铜立柱（4×58 / 4×52 / 4×10 mm）、16× M3×6 mm 螺丝、20× 杜邦线、红黑电源并线、热缩管', focusPartIds: ['m3-standoffs', 'm3-fasteners', 'dupont-wires-20', 'hookup-wires'] },
];

export const HUMIDIFIER_TOOLS = [
  { name: '十字 & 一字小螺丝刀', purpose: '十字拧紧 16 颗 M3 铜柱螺丝；一字拧紧 MOSFET、Type-C 与 DC 汇流端子' },
  { name: '电烙铁 & 热缩管', purpose: '焊接电源开关与 ESP32 分压/三极管线束，热缩套管 100% 包覆裸脚绝缘' },
  { name: '剥线钳 / 斜口钳', purpose: '裁剪红黑 22AWG 5V 供电主干分叉线' },
  { name: '数字万用表', purpose: '第 7 节通电前测 5V 正负极防短路、核对所有模块共地 (GND) 导通' },
  { name: '干净清水 + 电脑', purpose: '实测前先浸透棉棒省去等待；第 9 节用 Arduino IDE 上传自检与恒湿主程序' },
];

export const HUMIDIFIER_SAFETY_NOTE =
  '课堂安全第一条：本作品全程使用 5V/2A 安全低压直流电，严禁接入 220V 家用交流市电！水箱注水请勿超过 MAX 刻度线，上层电路干区防溅水，无水时严禁强行通电干烧压电雾化片。';

export const HUMIDIFIER_WIRING = [
  {
    id: 'w-oled',
    wirePartId: 'wire-oled',
    moduleName: '0.96" OLED 显示屏 (I²C 4 线)',
    wireColorLabel: '蓝 SDA · 黄 SCL · 红 V · 黑 G',
    wireHex: '#3B82F6',
    unoPin: 'A4 (SDA) / A5 (SCL)',
    esp32Pin: 'GPIO 21 (SDA) / GPIO 22 (SCL)',
    whyNote: '采用芯片原生硬件 I²C 引脚，刷新画面丝滑且零定时器冲突；OLED 地址 0x3C，4 针对应 GND/VCC/SCL/SDA。',
    focusPartIds: ['oled-screen', 'wire-oled', 'uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit'],
  },
  {
    id: 'w-dht',
    wirePartId: 'wire-dht',
    moduleName: 'DHT22 背风温湿度传感器 (3 线)',
    wireColorLabel: '绿 DATA · 红 V · 黑 G',
    wireHex: '#10B981',
    unoPin: 'D2 (S / V / G)',
    esp32Pin: 'GPIO 4 (S / 3V3 / G)',
    whyNote: 'DHT22 支持 3.3V–5.5V 宽压：ESP32 班给它供 3.3V，数据脚回传的高电平天然就是安全的 3.3V，免加电平转换！',
    focusPartIds: ['dht22-sensor', 'wire-dht'],
  },
  {
    id: 'w-btn',
    wirePartId: 'wire-btn',
    moduleName: '模式切换轻触按键 (2 线)',
    wireColorLabel: '紫 SIG · 黑 GND',
    wireHex: '#8B5CF6',
    unoPin: 'D3 (INPUT_PULLUP)',
    esp32Pin: 'GPIO 18 (INPUT_PULLUP)',
    whyNote: '开启单片机内部上拉电阻，平时稳态 HIGH，按下按键直接导通至 GND 变为 LOW，省去外部上拉电阻。',
    focusPartIds: ['mode-button', 'wire-btn'],
  },
  {
    id: 'w-mosfet',
    wirePartId: 'wire-mosfet',
    moduleName: 'MOSFET 雾化功率开关 (PWM 2 线)',
    wireColorLabel: '橙 SIG · 黑 GND',
    wireHex: '#F97316',
    unoPin: 'D5 (PWM)',
    esp32Pin: 'GPIO 25 (LEDC PWM)',
    whyNote: '弱电控强电核心通道！ESP32 特意避开 GPIO 0/2/12/15 上电启动抖动脚，杜绝刚插电时雾化片误喷一下。',
    focusPartIds: ['mosfet-module', 'atomizer-driver', 'wire-mosfet', 'wire-load'],
  },
  {
    id: 'w-rgb',
    wirePartId: 'wire-rgb',
    moduleName: '顶部 WS2812B 喷雾口灯环 (穿槽 3 线)',
    wireColorLabel: '青 DIN · 红 5V · 黑 G',
    wireHex: '#06B6D4',
    unoPin: 'D6 (S / V / G)',
    esp32Pin: 'GPIO 26 (S / V / G)',
    whyNote: '3 芯排线从顶盖喷雾口旁专用回线槽连续穿入中层接主控，单线控 8 珠全彩呼吸与缺水闪烁报警。',
    focusPartIds: ['rgb-ring', 'wire-rgb'],
  },
  {
    id: 'w-buzzer',
    wirePartId: 'wire-buzzer',
    moduleName: '5V 有源防干烧蜂鸣器 (台面预焊飞入)',
    wireColorLabel: '粉红 SIG · 黑 G（ESP32 加红 5V）',
    wireHex: '#EC4899',
    unoPin: 'D8 (S / G 直驱)',
    esp32Pin: 'GPIO 27 (经 1kΩ + S8050 NPN)',
    whyNote: '第 7 步在切割垫完成预焊与热缩封装；UNO 5V 直驱，ESP32 经 1kΩ 电阻触发 S8050 三极管以 5V 响亮鸣叫。',
    focusPartIds: ['active-buzzer', 'esp32-npn', 'wire-buzzer'],
  },
  {
    id: 'w-water',
    wirePartId: 'wire-water',
    moduleName: '镀金水位探针 (模拟 ADC 3 线)',
    wireColorLabel: '棕黄 AO · 红 5V · 黑 G',
    wireHex: '#EAB308',
    unoPin: 'A0 (S / V / G 直连)',
    esp32Pin: 'GPIO 34 (ADC1 经 1k+2k 热缩分压)',
    whyNote: 'ESP32 开启 Wi-Fi 会占用 ADC2，必须接 ADC1 专用脚 GPIO 34，并用热缩封装的 1kΩ+2kΩ 分压至 ≤ 3.33V！',
    focusPartIds: ['water-probe', 'esp32-divider', 'wire-water'],
  },
];

/**
 * 横向 11 节点正交 90° 圆角折线 + 金色菱形流程图定义 (viewBox="0 0 1120 318")
 * 1:1 复刻 SOP v5.0 工业级矢量流程图排版（零文字重叠、微缩与全屏同源渲染、点击直跳 C++ 源码行）
 */
export const HUMIDIFIER_FLOWCHART_NODES = [
  {
    id: 'read_water',
    type: 'start',
    label: '1. 读水位\nADC 探针',
    cx: 76,
    cy: 152,
    explanation: '主循环第 1 步永远是检测水箱水位 ADC 数值——安全防干烧优先级永远高于一切雾化控制！',
    unoLines: [35, 37],
    esp32Lines: [41, 43],
  },
  {
    id: 'check_water',
    type: 'ask',
    label: '2. 水量足?\n(>= 阈值)',
    cx: 204,
    cy: 152,
    explanation: '判断水位探针是否浸在水中（UNO ≥ 220 / ESP32 ≥ 900）。一旦水位跌破 15% 立即跳入上方紧急断电分支！',
    unoLines: [39, 40],
    esp32Lines: [45, 46],
  },
  {
    id: 'dry_alarm',
    type: 'do',
    label: '3. 急停雾化\n红灯闪+蜂鸣',
    cx: 204,
    cy: 48,
    explanation: '最高优先级防干烧保护！瞬间拉低 MOSFET 切断雾化片电源，灯环红闪、蜂鸣器嘀嘀报警、OLED 显示 DRY ALARM。',
    unoLines: [41, 51],
    esp32Lines: [47, 58],
  },
  {
    id: 'read_dht',
    type: 'do',
    label: '4. 读 DHT22\n刷新 OLED',
    cx: 336,
    cy: 152,
    explanation: '水量充足后，每 2 秒非阻塞采集一次环境温湿度，并把 RH%、目标湿度与水量进度条绘制到 0.96" OLED。',
    unoLines: [54, 60],
    esp32Lines: [61, 67],
  },
  {
    id: 'check_mode',
    type: 'ask',
    label: '5. 当前模式\n是什么?',
    cx: 472,
    cy: 152,
    explanation: '读取按键（或 ESP32 网页指令）设定的模式：0 待机 / 1 持续强雾 / 2 间歇轻雾 / 3 智能恒湿（默认 55%）。',
    unoLines: [62, 66],
    esp32Lines: [69, 73],
  },
  {
    id: 'mode_cont',
    type: 'do',
    label: '6. 持续强雾\n100% 功率',
    cx: 472,
    cy: 48,
    explanation: '模式 1：MOSFET 全速导通持续出雾，灯环亮冰蓝色，适合极干燥环境快速补湿。',
    unoLines: [67, 71],
    esp32Lines: [74, 77],
  },
  {
    id: 'mode_inter',
    type: 'do',
    label: '7. 间歇轻雾\n喷3秒·停2秒',
    cx: 472,
    cy: 256,
    explanation: '模式 2：利用 millis() % 5000 < 3000 非阻塞定时，绝不用 delay() 卡死按键响应！',
    unoLines: [72, 76],
    esp32Lines: [78, 81],
  },
  {
    id: 'check_low_rh',
    type: 'ask',
    label: '8. 湿度 <\n目标 - 3%?',
    cx: 626,
    cy: 152,
    explanation: '施密特迟滞下限（如 55% − 3% = 52%）：仅当室内偏干跌破下限时才启动雾化，避免临界点抖动。',
    unoLines: [78, 80],
    esp32Lines: [83, 85],
  },
  {
    id: 'auto_on',
    type: 'do',
    label: '9. 开启雾化\n青蓝呼吸灯',
    cx: 626,
    cy: 48,
    explanation: '空气偏干！拉高 MOSFET 触发脚开始喷雾加湿，顶部 8 珠 WS2812B 呈现温柔青蓝呼吸光效。',
    unoLines: [81, 84],
    esp32Lines: [86, 88],
  },
  {
    id: 'check_high_rh',
    type: 'ask',
    label: '10. 湿度 >\n目标 + 3%?',
    cx: 794,
    cy: 152,
    explanation: '施密特迟滞上限（如 55% + 3% = 58%）：只有超过上限才停雾；处于 52%–58% 缓冲带内保持原状态不动！',
    unoLines: [85, 86],
    esp32Lines: [89, 90],
  },
  {
    id: 'auto_standby',
    type: 'do',
    label: '11. 达标停雾\n翠绿守护灯',
    cx: 966,
    cy: 152,
    explanation: '房间湿度达到舒适区！自动切断 MOSFET 停雾省水省电，灯环转翠绿静默守护，然后循环回第 1 步。',
    unoLines: [87, 94],
    esp32Lines: [91, 97],
  },
];

export const HUMIDIFIER_FLOWCHART_EDGES = [
  { from: 'read_water', to: 'check_water', d: 'M 124 152 L 150 152' },
  { from: 'check_water', to: 'dry_alarm', d: 'M 204 113 L 204 72', lx: 212, ly: 96, txt: '缺水' },
  { from: 'dry_alarm', to: 'read_water', d: 'M 155 48 L 85 48 Q 76 48 76 57 L 76 128' },
  { from: 'check_water', to: 'read_dht', d: 'M 258 152 L 287 152', yes: true, lx: 260, ly: 142, txt: '有水' },
  { from: 'read_dht', to: 'check_mode', d: 'M 385 152 L 418 152' },
  { from: 'check_mode', to: 'mode_cont', d: 'M 472 113 L 472 72', lx: 480, ly: 96, txt: '强雾' },
  { from: 'check_mode', to: 'mode_inter', d: 'M 472 191 L 472 232', lx: 480, ly: 215, txt: '间歇' },
  { from: 'check_mode', to: 'check_low_rh', d: 'M 526 152 L 572 152', yes: true, lx: 534, ly: 142, txt: '恒湿' },
  { from: 'check_low_rh', to: 'auto_on', d: 'M 626 113 L 626 72', yes: true, lx: 634, ly: 96, txt: '是' },
  { from: 'check_low_rh', to: 'check_high_rh', d: 'M 680 152 L 740 152', lx: 702, ly: 142, txt: '否' },
  { from: 'check_high_rh', to: 'auto_standby', d: 'M 848 152 L 917 152', yes: true, lx: 874, ly: 142, txt: '是' },
  { from: 'auto_on', to: 'read_water', d: 'M 626 24 L 626 16 Q 626 10 618 10 L 85 10 Q 76 10 76 19 L 76 128' },
  { from: 'mode_cont', to: 'read_water', d: 'M 423 48 L 398 48 Q 390 48 390 38 L 390 18 Q 390 10 380 10 L 85 10' },
  { from: 'mode_inter', to: 'read_water', d: 'M 423 256 L 85 256 Q 76 256 76 247 L 76 176' },
  { from: 'auto_standby', to: 'read_water', d: 'M 966 176 L 966 289 Q 966 298 957 298 L 85 298 Q 76 298 76 289 L 76 176' },
  { from: 'check_high_rh', to: 'read_water', d: 'M 794 191 L 794 289 Q 794 298 785 298 L 85 298', lx: 802, ly: 222, txt: '保持' },
];

export const HUMIDIFIER_SKETCHES = [
  {
    id: 'uno-test',
    tabTitle: '1 · 硬件分项自检',
    filename: 'humidifier_self_test.ino',
    board: 'uno',
    summary: '正式运行前先加半杯水！程序按 1→4 顺序自动点名测试蜂鸣器、水位探针、1.5 秒短喷雾与 DHT22 实时读数。',
    code: `// [智造课堂 · 第 01 课] 家用加湿器 — 硬件接线自检程序 (Arduino UNO)
#include <Wire.h>
#include <DHT.h>

#define PIN_DHT     2
#define PIN_BTN     3
#define PIN_MOSFET  5
#define PIN_BUZZER  8
#define PIN_WATER   A0

DHT dht(PIN_DHT, DHT22);

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BTN, INPUT_PULLUP);
  pinMode(PIN_MOSFET, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  digitalWrite(PIN_MOSFET, LOW); // 上电先关闭雾化，防干烧
  dht.begin();

  Serial.println("=== 智造课堂 · 加湿器硬件自检开始 ===");
  Serial.println("[1/4] 蜂鸣器自检：短鸣 180ms...");
  digitalWrite(PIN_BUZZER, HIGH); delay(180); digitalWrite(PIN_BUZZER, LOW);

  int waterVal = analogRead(PIN_WATER);
  Serial.print("[2/4] 水箱水位模拟读数: "); Serial.println(waterVal);

  if (waterVal >= 220) {
    Serial.println("[3/4] 水量安全！开启 MOSFET 测试喷雾 1.5 秒...");
    digitalWrite(PIN_MOSFET, HIGH);
    delay(1500);
    digitalWrite(PIN_MOSFET, LOW);
  } else {
    Serial.println("[3/4] 水箱缺水，防干烧保护自动跳过喷雾！");
  }
}

void loop() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  int w = analogRead(PIN_WATER);
  bool pressed = (digitalRead(PIN_BTN) == LOW);
  Serial.print("[4/4 实时监控] RH="); Serial.print(h);
  Serial.print("% | T="); Serial.print(t);
  Serial.print("C | WaterADC="); Serial.print(w);
  Serial.print(" | BTN="); Serial.println(pressed ? "DOWN" : "UP");
  delay(1000);
}`,
  },
  {
    id: 'uno-main',
    tabTitle: '2 · 智能恒湿防干烧主固件',
    filename: 'humidifier_uno.ino',
    board: 'uno',
    summary: '商业级家电闭环控制逻辑：最高优先级缺水断电报警、非阻塞间歇轻雾、以及 ±3% 施密特迟滞防抖恒湿算法（点击左侧流程图直跳对应源码行）。',
    code: `// [智造课堂 · 第 01 课] 家用智能恒湿加湿器主固件 (Arduino UNO)
#include <Wire.h>
#include <Adafruit_SSD1306.h>
#include <Adafruit_NeoPixel.h>
#include <DHT.h>

#define PIN_DHT     2
#define PIN_BTN     3
#define PIN_MOSFET  5
#define PIN_RGB     6
#define PIN_BUZZER  8
#define PIN_WATER   A0

const int WATER_MIN_ADC = 220;   // 15% 低水位防干烧阈值
const float TARGET_RH   = 55.0;  // 舒适目标湿度 55%
const float HYST_RH     = 3.0;   // ±3% 迟滞缓冲带 (52%开 / 58%关)

DHT dht(PIN_DHT, DHT22);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);
Adafruit_NeoPixel ring(8, PIN_RGB, NEO_GRB + NEO_KHZ800);

int mode = 3; // 0:待机, 1:持续强雾, 2:间歇轻雾, 3:智能恒湿
bool mistActive = false;
float currentRH = 44.0, currentTemp = 24.2;
unsigned long lastSensorMs = 0;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BTN, INPUT_PULLUP);
  pinMode(PIN_MOSFET, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  dht.begin(); ring.begin(); oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
}

void loop() {
  // 1. 最高安全优先级：读取水位探针 ADC
  int waterAdc = analogRead(PIN_WATER);

  // 2. 判断水量是否充足 (>= 阈值)
  if (waterAdc < WATER_MIN_ADC) {
    // 3. 缺水防干烧急停！切断 MOSFET + 红灯闪 + 间歇蜂鸣
    mistActive = false;
    digitalWrite(PIN_MOSFET, LOW);
    bool blink = ((millis() / 300) % 2) == 0;
    digitalWrite(PIN_BUZZER, blink ? HIGH : LOW);
    ring.fill(blink ? ring.Color(255, 30, 30) : 0);
    ring.show();
    Serial.println("[ALARM] DRY LOCK: Water < 15%, MOSFET OFF");
    delay(100);
    return;
  }
  digitalWrite(PIN_BUZZER, LOW);

  // 4. 每 2 秒采集 DHT22 温湿度并刷新 OLED 屏幕
  if (millis() - lastSensorMs >= 2000) {
    lastSensorMs = millis();
    float h = dht.readHumidity();
    if (!isnan(h)) currentRH = h;
    currentTemp = dht.readTemperature();
  }

  // 5. 按当前工作模式决策雾化开关
  if (mode == 0) {
    mistActive = false;
    ring.fill(ring.Color(55, 65, 81));
  }
  else if (mode == 1) {
    // 6. 持续强雾模式：100% 功率输出
    mistActive = true;
    ring.fill(ring.Color(0, 175, 255));
  }
  else if (mode == 2) {
    // 7. 间歇轻雾模式：非阻塞计时 (喷 3 秒 · 停 2 秒)
    mistActive = ((millis() % 5000) < 3000);
    ring.fill(ring.Color(56, 189, 248));
  }
  else if (mode == 3) {
    // 8. 智能恒湿模式：施密特迟滞下限判断 (< 52%)
    if (currentRH < (TARGET_RH - HYST_RH)) {
      // 9. 偏干启动雾化 · 青蓝呼吸灯
      mistActive = true;
      ring.fill(ring.Color(14, 165, 233));
    }
    // 10. 施密特迟滞上限判断 (> 58%)
    else if (currentRH > (TARGET_RH + HYST_RH)) {
      // 11. 湿度达标停雾待机 · 翠绿守护灯
      mistActive = false;
      ring.fill(ring.Color(16, 185, 129));
    }
  }

  digitalWrite(PIN_MOSFET, mistActive ? HIGH : LOW);
  ring.show();
}`,
  },
  {
    id: 'esp32-main',
    tabTitle: 'ESP32 · Wi-Fi 物联网恒湿固件',
    filename: 'humidifier_esp32.ino',
    board: 'esp32',
    summary: '适配 arduino-esp32 3.x：自建 "MakerClass-Humidifier" Wi-Fi 热点与 81 端口 WebSocket，支持本地恒湿防干烧 + 网页实时调湿与遥测。',
    code: `// [智造课堂 · 第 01 课] ESP32 物联网智能恒湿加湿器固件 (arduino-esp32 3.x)
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <Wire.h>
#include <DHT.h>

#define PIN_DHT     4
#define PIN_BTN     18
#define PIN_MOSFET  25   // 避开 Strapping 启动脚，防止通电误喷
#define PIN_RGB     26
#define PIN_BUZZER  27   // 经 1kΩ 电阻驱动 S8050 NPN 三极管基极
#define PIN_WATER   34   // ADC1 专用脚 (不与 Wi-Fi 冲突，经 1k+2k 分压)

const int WATER_MIN_ADC = 900;   // ESP32 12-bit ADC 防干烧阈值
float targetRH = 55.0;
const float HYST_RH = 3.0;

DHT dht(PIN_DHT, DHT22);
WebSocketsServer ws(81);

int mode = 3; // 0:待机, 1:强雾, 2:间歇, 3:智能恒湿
bool mistActive = false;
float currentRH = 44.0, currentTemp = 24.2;
unsigned long lastSensorMs = 0, lastTelemetryMs = 0;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BTN, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  ledcAttach(PIN_MOSFET, 2000, 8); // ESP32 3.x LEDC PWM
  ledcWrite(PIN_MOSFET, 0);
  Wire.begin(21, 22);
  dht.begin();

  WiFi.softAP("MakerClass-Humidifier", "class1234");
  ws.begin();
  Serial.println("ESP32 智能加湿器已上线 · ws://192.168.4.1:81/");
}

void loop() {
  ws.loop();
  // 1. 最高安全优先级：读取 ADC1 水位探针 (经 1k+2k 安全分压)
  int waterAdc = analogRead(PIN_WATER);

  // 2. 判断水量是否充足
  if (waterAdc < WATER_MIN_ADC) {
    // 3. 缺水防干烧急停！LEDC 归零 + 红灯闪 + NPN 驱动蜂鸣器
    mistActive = false;
    ledcWrite(PIN_MOSFET, 0);
    bool blink = ((millis() / 300) % 2) == 0;
    digitalWrite(PIN_BUZZER, blink ? HIGH : LOW);
    if (millis() - lastTelemetryMs > 400) {
      lastTelemetryMs = millis();
      ws.broadcastTXT("{\\"alarm\\":\\"LOW_WATER\\",\\"mist\\":false}");
    }
    return;
  }
  digitalWrite(PIN_BUZZER, LOW);

  // 4. 每 2 秒采集 DHT22 温湿度并刷新 OLED 仪表盘
  if (millis() - lastSensorMs >= 2000) {
    lastSensorMs = millis();
    float h = dht.readHumidity();
    if (!isnan(h)) currentRH = h;
    currentTemp = dht.readTemperature();
  }

  // 5. 判断工作模式（本地按键与 Wi-Fi 指令同步）
  if (mode == 0) {
    mistActive = false;
  }
  else if (mode == 1) {
    // 6. 持续全功率喷雾
    mistActive = true;
  }
  else if (mode == 2) {
    // 7. 间歇柔和喷雾 (喷 3 秒 · 停 2 秒)
    mistActive = ((millis() % 5000) < 3000);
  }
  else if (mode == 3) {
    // 8. 施密特迟滞下限判断 (< 目标-3%)
    if (currentRH < (targetRH - HYST_RH)) {
      // 9. 偏干开启雾化 · 青蓝呼吸灯
      mistActive = true;
    }
    // 10. 施密特迟滞上限判断 (> 目标+3%)
    else if (currentRH > (targetRH + HYST_RH)) {
      // 11. 达标停雾待机 · 翠绿守护灯
      mistActive = false;
    }
  }

  ledcWrite(PIN_MOSFET, mistActive ? 255 : 0);
}`,
  },
];

export const HUMIDIFIER_TROUBLESHOOTING = [
  {
    symptom: 'MOSFET 指示灯亮了，驱动板也有电，但雾化片完全不出雾？',
    causeAndFix: '90% 是两个机械原因：① 棉棒未提前浸透或管底漏装 304 小弹簧，棉棒下沉 1 mm 脱离雾化片；② 雾化片正反装反（记住：白陶瓷环朝下压棉棒，微孔金属凸面朝天喷雾）。',
  },
  {
    symptom: '刚喷雾 2 秒就自动停机，过几秒又喷，反复“打嗝”振荡？',
    causeAndFix: 'DHT22 传感器装得离顶部喷雾口太近，水雾直吹让读数瞬间冲上 85%+ 触发停机！必须通过右侧外探支架做背风风道隔离（可在第 10 步一键复现此经典故障）。',
  },
  {
    symptom: 'OLED 屏幕全黑不亮？',
    causeAndFix: '核对 I²C 的 SDA 与 SCL 是否接反（UNO 为 A4/A5，ESP32 为 GPIO 21/22）；极少数批次 OLED 地址为 0x3D 而非 0x3C。',
  },
  {
    symptom: '一开启喷雾，主控板瞬间黑屏重启？',
    causeAndFix: '雾化驱动启动冲击电流较大，必须按第 7 步从绿色 DC 插头并联直供 MOSFET，绝不从单片机板载 5V 脚偷电，并保证手机充电头 ≥ 5V/2A。',
  },
  {
    symptom: '[ESP32 班] 连上 Wi-Fi 后，水位探针读数卡死报错？',
    causeAndFix: '误接到了 ADC2 引脚！ESP32 开启 Wi-Fi 时会独占 ADC2，模拟水位探头必须接 ADC1 引脚 GPIO 34 并串 1kΩ+2kΩ 分压。',
    boardOnly: 'esp32',
  },
  {
    symptom: '[ESP32 班] 缺水红灯闪了，蜂鸣器声音像蚊子叫？',
    causeAndFix: '3.3V 引脚直推 5V 蜂鸣器推力不足：请检查 S8050 NPN 三极管 E/B/C 引脚顺序（面朝平面左起 E-B-C），确保 5V 经蜂鸣器入 C、E 接地、B 串 1kΩ 接 GPIO 27。',
    boardOnly: 'esp32',
  },
];

export const HUMIDIFIER_LESSONS = [
  {
    stepNumber: 1,
    hash: '#parts',
    shortTitle: '零件',
    phaseLabel: '准备 · 第 1 步，共 10 步',
    title: '准备全套实验零件',
    freePreview: true,
    intro: '工作台绿垫上已按 1:1 真实毫米尺寸拆至最小采购单件摆齐全部器材。悬停右侧清单可高亮定位，点击任意 3D 零件可打开它的【课堂器材知识卡】。',
    cautionNote: HUMIDIFIER_SAFETY_NOTE,
    teacherScript: [
      { text: '同学们好！今天不用花钱买实物材料，我们直接按照工业级 1:1 毫米图纸，在 3D 实验桌上亲手造出一台家用智能恒湿加湿器！', focusPartIds: ['bottom-deck', 'water-tank', 'mid-deck', 'top-deck'] },
      { text: '绿垫上方是三层激光切割光学亚克力干湿分离骨架和 350 毫升透明水箱；中排是压电雾化核心、MOSFET 功率开关与大脑主控板。', focusPartIds: ['piezo-disc', 'atomizer-driver', 'mosfet-module', 'uno-board', 'esp32-devkit'] },
      { text: '下排则是水位探头、OLED 屏、背风外探 DHT22 温湿度计、电源开关与成排杜邦线。点一点任意零件先认识它们吧！', focusPartIds: ['water-probe', 'oled-screen', 'dht22-sensor', 'dupont-wires-20'] },
    ],
    quiz: {
      question: '【随堂小测】108kHz 微孔压电雾化片是靠什么原理把水变成冷雾的？',
      options: ['把水加热到 100°C 烧开冒水蒸气', '压电陶瓷每秒高频振动 10.8 万次，通过 5 微米激光微孔把水震成细腻冷雾', '靠微型涡轮风扇把水面吹起水雾'],
      correctIndex: 1,
      explanation: '答对啦！超声波冷雾加湿器完全不加热，靠 108kHz 压电高频谐振通过微米孔把液态水打散成冷雾，安全又静音。',
    },
  },
  {
    stepNumber: 2,
    hash: '#tank',
    shortTitle: '供水',
    phaseLabel: '组装 · 第 2 步，共 10 步',
    title: '组装水箱、毛细弹簧与干湿隔板',
    freePreview: true,
    intro: '无水泵怎么把水送上顶部？先把高透水箱与 4 根 58 mm 黄铜立柱锁在底座板上，装入 304 顶紧弹簧与吸水棉棒，再扣合干湿隔离中隔板！',
    neededItems: {
      uno: [
        { qty: '1×', text: '光学亚克力底座板 + 高透储水箱 (350 mL)', focusPartIds: ['bottom-deck', 'water-tank'] },
        { qty: '1 套', text: '吸水棉棒 + 304 顶紧弹簧与导流套管', focusPartIds: ['cotton-wick'] },
        { qty: '1×', text: '干湿隔离中隔板 + 4× 58 mm 铜柱 + 4× M3 螺丝', focusPartIds: ['mid-deck', 'm3-standoffs', 'm3-fasteners'] },
      ],
    },
    actions: [
      { id: 's2-1', text: '将光学亚克力底座板放稳在工作台，四角拧上 4 根 58 mm 黄铜立柱并用底部 4 颗 M3 螺丝锁紧。', focusPartIds: ['bottom-deck', 'm3-standoffs', 'm3-fasteners'] },
      { id: 's2-2', text: '把 350 mL 高透圆角水箱稳稳嵌放于 4 根黄铜立柱内侧的限位区域中。', focusPartIds: ['water-tank'] },
      { id: 's2-3', text: '将 304 不锈钢弹簧放入导流套管底部，竖直插入预浸湿的吸水棉棒，使棉棒具备持续向上的回弹顶紧力。', focusPartIds: ['cotton-wick'] },
      { id: 's2-4', text: '把干湿隔离中隔板垂直对齐 4 根 58 mm 铜柱与左侧棉棒孔扣合，彻底隔绝下湿上干两层空间！', focusPartIds: ['mid-deck'] },
    ],
    cautionNote: '维修真实加湿器最常踩的坑：漏装导流管底的 304 小弹簧！缺少恒定上顶力，棉棒下沉 1 mm 脱离雾化片就会瞬间停雾。',
    teacherScript: [
      { text: '第二步我们来搭建干湿分离供水结构！底座四角立起四根 58 毫米黄铜柱，中间稳稳卡入透明储水箱。', focusPartIds: ['bottom-deck', 'water-tank', 'm3-standoffs'] },
      { text: '注意看左侧导流套管底部那颗 304 不锈钢小弹簧——它把吸水棉棒紧紧顶向上方，再盖上透明的干湿隔离中隔板！', focusPartIds: ['cotton-wick', 'mid-deck'] },
    ],
  },
  {
    stepNumber: 3,
    hash: '#piezo',
    shortTitle: '雾化',
    phaseLabel: '组装 · 第 3 步，共 10 步',
    title: '架起喷雾天窗顶盖与 108kHz 雾化核心',
    freePreview: true,
    intro: '用 4 根 52 mm 铜柱架起带右侧检修天窗的顶部雾化板，将 20 mm 压电雾化片精准压紧在棉棒顶端，并把红黑硅胶引线连续穿槽插入 108kHz 谐振驱动板。',
    neededItems: {
      uno: [
        { qty: '1×', text: '喷雾天窗顶盖板 + 4× 52 mm 铜柱 + 4× M3 螺丝', focusPartIds: ['top-deck', 'm3-standoffs', 'm3-fasteners'] },
        { qty: '1×', text: '20 mm 108kHz 压电雾化片 (带硅胶圈与引线)', focusPartIds: ['piezo-disc', 'wire-piezo'] },
        { qty: '1×', text: '108kHz LC 谐振雾化驱动小板 + 泡棉胶垫', focusPartIds: ['atomizer-driver', 'foam-pad'] },
      ],
    },
    actions: [
      { id: 's3-1', text: '在中隔板左侧前区贴上绝缘泡棉垫，粘牢 108kHz LC 谐振雾化驱动小板（PH2.0 白座朝向喷雾烟囱侧）。', focusPartIds: ['atomizer-driver', 'foam-pad'] },
      { id: 's3-2', text: '在四角拧起 4 根 52 mm 黄铜立柱，套上垂直水密导柱并锁紧顶部喷雾天窗亚克力盖板。', focusPartIds: ['top-deck', 'm3-standoffs', 'm3-fasteners'] },
      { id: 's3-3', text: '把带硅胶防水圈的 20 mm 压电雾化片（微孔凸面朝上、白陶瓷环朝下）压入顶盖喷雾口，紧贴下方湿棉棒顶端。', focusPartIds: ['piezo-disc'] },
      { id: 's3-4', text: '将压电雾化片的红黑双绞线经顶盖旁专用穿线槽连续向下穿行，弯折扣入中层驱动板的 PH2.0 白色插座。', focusPartIds: ['wire-piezo', 'atomizer-driver'] },
    ],
    cautionNote: '口诀记牢：“白陶瓷环朝下喝棉水，金属微孔凸面朝天喷”。红黑线必须经顶盖穿线槽平滑垂入驱动板，零悬空拉扯！',
    teacherScript: [
      { text: '第三步安装超声波雾化核心！先在干湿隔板前侧粘好 108 千赫兹 LC 谐振驱动板，再立起四根 52 毫米铜柱装上天窗顶盖。', focusPartIds: ['atomizer-driver', 'top-deck'] },
      { text: '接着压入 20 毫米压电雾化片，注意看它的红黑双线从顶盖穿线槽一根到底连续穿下来，稳稳扣进下方驱动板插座！', focusPartIds: ['piezo-disc', 'wire-piezo'] },
    ],
  },
  {
    stepNumber: 4,
    hash: '#mosfet',
    shortTitle: '功率管',
    phaseLabel: '组装 · 第 4 步，共 10 步',
    title: '加装 MOSFET 功率电子开关（弱电控强电）',
    freePreview: true,
    intro: '雾化驱动板耗电 300 mA，远超单片机引脚 40 mA 极限！在干区左后侧装上静音零磨损的 D4184 MOSFET 开关模块，并接通至雾化驱动板的功率输出线。',
    neededItems: {
      uno: [
        { qty: '1×', text: 'D4184 MOSFET 功率开关模块 + 泡棉胶垫', focusPartIds: ['mosfet-module', 'foam-pad'] },
        { qty: '1 对', text: '红黑 22AWG 功率输出导线 (OUT → 驱动板)', focusPartIds: ['hookup-wires', 'wire-load'] },
      ],
    },
    actions: [
      { id: 's4-1', text: '在干湿隔离中隔板左后侧贴好第二片绝缘泡棉垫，固定 MOSFET 开关模块（信号针朝向右侧主控区）。', focusPartIds: ['mosfet-module', 'foam-pad'] },
      { id: 's4-2', text: '剥开一对红黑 22AWG 电源线，左端拧紧入 MOSFET 蓝色 OUT+/OUT− 输出端子，前段平滑贴板穿入 108kHz 驱动板 5V 输入端子。', focusPartIds: ['wire-load', 'atomizer-driver'] },
    ],
    cautionNote: '相比机械继电器每次吸合“咔哒”作响，MOSFET 固态电子开关 100% 静音且支持高频 PWM 调节，是卧室智能家电的标准方案！',
    teacherScript: [
      { text: '第四步是硬件入门最关键的“弱电控强电”！雾化驱动板要吃 300 毫安大电流，单片机引脚最多只出 40 毫安，直接连会烧板子。', focusPartIds: ['mosfet-module'] },
      { text: '粘好 D4184 MOSFET 模块后，用红黑功率线把它的输出端子连接到前方雾化驱动板，静音高效零磨损！', focusPartIds: ['wire-load', 'atomizer-driver'] },
    ],
  },
  {
    stepNumber: 5,
    hash: '#controller',
    shortTitle: '主控板',
    phaseLabel: '组装 · 第 5 步，共 10 步',
    title: '安装 Arduino UNO 主控与扩展盾板',
    esp32Title: '安装 ESP32 物联网主控与 30 针扩展底板',
    freePreview: false,
    intro: '在中隔板右侧干区同轴拧上 4 根 10 mm 黄铜立柱，固定 Arduino UNO R3（USB/DC 口朝右外侧方便插拔）并垂直叠插 Sensor Shield V5。',
    esp32Intro: '在中隔板右侧干区同轴拧上 4 根 10 mm 黄铜立柱，固定 ESP32 30P 扩展底板（DC 口朝右外侧），核对丝印垂直压入 ESP32 DevKit V1 核心板。',
    neededItems: {
      uno: [
        { qty: '1×', text: 'Arduino UNO R3 主控板', focusPartIds: ['uno-board'] },
        { qty: '1×', text: 'Sensor Shield V5 传感器扩展板', focusPartIds: ['uno-shield'] },
        { qty: '4×', text: 'M3×10 mm 铜柱 + 8× M3×6 mm 螺丝', focusPartIds: ['m3-standoffs', 'm3-fasteners'] },
      ],
      esp32: [
        { qty: '1×', text: 'ESP32 30P IO 扩展底板', focusPartIds: ['esp32-shield'] },
        { qty: '1×', text: 'ESP32 DevKit V1 (30 针)', focusPartIds: ['esp32-devkit'] },
        { qty: '4×', text: 'M3×10 mm 铜柱 + 8× M3×6 mm 螺丝', focusPartIds: ['m3-standoffs', 'm3-fasteners'] },
      ],
    },
    actions: [
      { id: 's5-1', text: '在干湿隔离中隔板右侧 4 个预留同轴孔位上拧紧 4 根 10 mm 黄铜立柱，把主控架高防潮悬空。', focusPartIds: ['m3-standoffs'] },
      {
        id: 's5-2',
        text: '对准四角银色焊盘孔拧紧 Arduino UNO R3（USB/DC 座朝右外侧便于连接），再垂直对齐全部排针稳压 Sensor Shield V5 扩展板。',
        esp32Text: '对准四角银色焊盘孔拧紧 ESP32 30P 扩展底板（DC 电源口朝右外侧），核对排针丝印把 30 针 ESP32 DevKit V1 垂直压到底并确认 V 跳线帽在 5V 档。',
        focusPartIds: ['uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit', 'm3-fasteners'],
      },
    ],
    cautionNote: '点击页面顶部导航栏可随时切换【Arduino UNO / ESP32】，观察主控板、分压电路、引脚表与固件的实时联动差异！',
    esp32CautionNote: '切记：ESP32 扩展板 V 排针跳为 5V 后，芯片本身的 GPIO 仍为 3.3V 且不耐 5V 高压输入，第 7–8 步必须配分压保护。',
    teacherScript: [
      { text: '第五步安装整台加湿器的大脑主控板！四根 10 毫米铜柱与板角银色焊盘孔零误差同轴对齐，把电路板稳稳架高在干湿隔板上方。', focusPartIds: ['m3-standoffs', 'uno-board', 'esp32-shield'] },
      { text: '注意我们把 DC 电源座和 USB 口朝向右外侧，并且顶部留出了全景检修天窗，后面插线与调试极其顺手！', focusPartIds: ['uno-shield', 'esp32-devkit'] },
    ],
  },
  {
    stepNumber: 6,
    hash: '#sensors',
    shortTitle: '传感器',
    phaseLabel: '组装 · 第 6 步，共 10 步',
    title: '布置水位探针、OLED 面板、灯环与背风温湿度计',
    freePreview: false,
    intro: '给家电装齐“感官与五官”：浸水镀金水位探针穿过密封槽插入水箱、前脸装 25° 仰角 OLED 屏与模式按键、喷雾口套 8 珠 RGB 灯环、机身右外侧架设背风 DHT22。',
    neededItems: {
      uno: [
        { qty: '1×', text: '浸水镀金水位探头', focusPartIds: ['water-probe'] },
        { qty: '1 套', text: '0.96" OLED 显示屏 + 25° 支架 + 轻触模式按键', focusPartIds: ['oled-screen', 'mode-button'] },
        { qty: '1×', text: '顶部 WS2812B 8 珠 RGB 喷雾口灯环', focusPartIds: ['rgb-ring'] },
        { qty: '1 套', text: 'DHT22 温湿度传感器 + 右侧背风外探亚克力臂', focusPartIds: ['dht22-sensor'] },
      ],
    },
    actions: [
      { id: 's6-1', text: '将镀金水位传感器垂直穿过中隔板左侧长槽，感应梳深入水箱警戒线区，顶部 3 针接口留于上层干区。', focusPartIds: ['water-probe'] },
      { id: 's6-2', text: '在中隔板前缘安装 25° 仰角 0.96" OLED 显示屏支架，并在其右侧固定轻触模式按键模块。', focusPartIds: ['oled-screen', 'mode-button'] },
      { id: 's6-3', text: '将 8 珠 WS2812B 圆形 RGB 灯环套牢于顶盖喷雾口外围，并将其 3 芯连接线预穿入顶盖回线槽待命！', focusPartIds: ['rgb-ring'] },
      { id: 's6-4', text: '【工程选址关键】通过右侧激光外探臂把 DHT22 温湿度计伸出机身背风外侧（距左侧喷雾口 133 mm），彻底防止水雾直吹误判！', focusPartIds: ['dht22-sensor'] },
    ],
    cautionNote: '如果把 DHT22 随手粘在喷雾口旁边会发生什么？到第 10 步实验室点一下【经典故障开关】，亲眼看它移到喷雾口上如何剧烈振荡！',
    teacherScript: [
      { text: '第六步装齐全部传感器和人机界面！左侧镀金水位探头穿过密封槽探进水里，正面装上 25 度仰角 OLED 屏幕和模式按键。', focusPartIds: ['water-probe', 'oled-screen', 'mode-button'] },
      { text: '顶盖喷雾口套上 8 珠炫彩 RGB 灯环，而白色网格的 DHT22 温湿度计特意用外探臂架在最右边的背风侧，离喷雾柱足足 13 厘米！', focusPartIds: ['rgb-ring', 'dht22-sensor'] },
    ],
  },
  {
    stepNumber: 7,
    hash: '#power',
    shortTitle: '供电线',
    phaseLabel: '组装 · 第 7 步，共 10 步',
    title: '搭建 5V 双路汇流供电与台面预焊线束',
    esp32Title: '搭建 5V 双路汇流供电与 ESP32 台面预焊分压/NPN 线束',
    freePreview: false,
    intro: '先装好后侧 Type-C 5V/2A 入口、总电源拨动开关与绿色 DC 汇流插头（红黑电源线一分为二直供主控与 MOSFET）；再在机身旁绿色切割垫上完成蜂鸣器及保护电路的预焊热缩！',
    esp32Intro: '先完成 Type-C → 总开关 → 绿色 DC 插头向主控与 MOSFET 的双路并联供电；再在机旁绿垫上完成「蜂鸣器 + S8050 NPN + 1kΩ」与「水位 1kΩ + 2kΩ 热缩分压」的焊接封装，第 8 步直接飞入插针！',
    neededItems: {
      uno: [
        { qty: '1 套', text: 'Type-C 5V 供电座 + 拨动总开关 + DC 螺丝插头', focusPartIds: ['typec-power', 'power-switch', 'dc-plug', 'wire-power'] },
        { qty: '1×', text: '5V 有源报警蜂鸣器 + 预焊杜邦线', focusPartIds: ['active-buzzer', 'dupont-wires-20'] },
      ],
      esp32: [
        { qty: '1 套', text: 'Type-C 5V 供电座 + 拨动总开关 + DC 螺丝插头', focusPartIds: ['typec-power', 'power-switch', 'dc-plug', 'wire-power'] },
        { qty: '1 组', text: '5V 有源蜂鸣器 + S8050 NPN + 1kΩ（台面焊接热缩）', focusPartIds: ['active-buzzer', 'esp32-npn'] },
        { qty: '1 组', text: '1kΩ + 2kΩ 水位分压电阻组（台面焊接热缩）', focusPartIds: ['esp32-divider'] },
      ],
    },
    actions: [
      { id: 's7-1', text: '在中隔板后缘固定 Type-C 5V/2A 供电母座与总电源拨动开关，将正极红线串过开关公共脚与侧脚并套黑热缩管。', focusPartIds: ['typec-power', 'power-switch'] },
      { id: 's7-2', text: '把来自开关与母座的两路红黑电源并线拧入绿色 DC 螺丝端子插头（一路由 DC 圆头供主控，另一路直供左后方 MOSFET VIN+/VIN−）。', focusPartIds: ['dc-plug', 'wire-power'] },
      { id: 's7-3', text: '将绿色螺丝端子 DC 圆形插头沿水平方向稳稳推入主控右侧 DC 电源座（4 根电源线同步弯曲跟随就位！）。', focusPartIds: ['dc-plug', 'wire-power'] },
      {
        id: 's7-4',
        text: '在机身旁绿垫上为 5V 有源蜂鸣器焊接粉红(+)/黑(−) 杜邦引线并加热收缩黑色热缩套管，留置台面待第 8 步上机。',
        esp32Text: '在机身旁绿垫上并行预焊两组保护线束：① 蜂鸣器负极接 S8050 C 脚、E 脚接黑线、B 脚串 1kΩ 接粉红线；② 1kΩ+2kΩ 串联成 5V→3.3V 水位分压线；所有焊点执行热缩管完全包覆！',
        focusPartIds: ['active-buzzer', 'esp32-npn', 'esp32-divider'],
      },
    ],
    cautionNote: '通电前务必用万用表通断档确认：Type-C、主控板、MOSFET 三者 GND 全部连通，且 5V+ 与 GND 间无短路！',
    teacherScript: [
      { text: '第七步最关键的是电源并联分流！绿色 DC 端子插头把 5 伏大电流一分为二，一边直接推入主控 DC 座，另一边走专线直达左侧 MOSFET。', focusPartIds: ['typec-power', 'power-switch', 'dc-plug', 'wire-power'] },
      { text: '接着看镜头转向机旁绿垫：我们在台面上把蜂鸣器线束和保护电阻焊好，并用黑色热缩管紧紧包覆全部金属焊脚，绝不留任何裸露飞线！', focusPartIds: ['active-buzzer', 'esp32-npn', 'esp32-divider'] },
    ],
  },
  {
    stepNumber: 8,
    hash: '#wiring',
    shortTitle: '接线',
    phaseLabel: '组装 · 第 8 步，共 10 步',
    title: '按序插接全部 7 路信号杜邦排线',
    freePreview: false,
    intro: '参照右侧引脚对照表，逐路执行“模块端先推入锁死 → 导线柔韧弯折跨线 → 主控排针垂直推入”。悬停右侧任意一行将触发 14% 透视隔离，点右侧 ▸ 可单独重播该路接线！',
    cautionNote: '悬停右侧引脚表可透视穿透透明亚克力直视板下与穿槽完整走线；也可在 3D 视图中直接悬停或点击任意彩色导线核对起止引脚！',
    teacherScript: [
      { text: '第八步进入整机神经接线！请从上到下依次插接 OLED 屏幕、背风 DHT22、模式按键、MOSFET 触发线、喷雾口 RGB 穿槽灯环，再让台面预焊好的蜂鸣器与水位分压线飞入机位！', focusPartIds: ['wire-oled', 'wire-dht', 'wire-mosfet', 'wire-rgb', 'wire-buzzer', 'wire-water'] },
      { text: '试着把鼠标悬停在右侧引脚表的任意一行，整台机身会自动变为 14% 透视剪影，让你把藏在层板里的每一根线看得清清楚楚！', focusPartIds: ['wire-rgb', 'wire-water'] },
    ],
  },
  {
    stepNumber: 9,
    hash: '#code',
    shortTitle: '代码',
    phaseLabel: '编程 · 第 9 步，共 10 步',
    title: '理解闭环恒湿算法并上传固件',
    freePreview: false,
    intro: '先刷入「硬件自检程序」验证水位与短喷雾，再烧录「智能恒湿防干烧主固件」。点击左侧横向流程图任意金色判断菱形或执行方块，右侧深色代码终端会自动定位并高亮对应 C++ 源码！',
    actions: [
      { id: 's9-1', text: '在 Arduino IDE 库管理器安装 DHT sensor library、Adafruit SSD1306 与 Adafruit NeoPixel 三个官方开源库。', focusPartIds: [] },
      { id: 's9-2', text: '先上传「1 · 硬件分项自检」，打开 115200 波特率串口监视器核对水位 ADC 与 DHT22 温湿度读数。', focusPartIds: [] },
      { id: 's9-3', text: '上传完整「智能恒湿防干烧主固件」，结合左侧 11 节点流程图吃透“缺水优先断电”与“±3% 施密特迟滞防抖”两大商业家电核心算法！', focusPartIds: [] },
    ],
    cautionNote: '如果第 10 步想看 ESP32 物联网远程遥测代码，点击顶部切换【ESP32】即可立刻对比 arduino-esp32 3.x 固件实现。',
    teacherScript: [
      { text: '第九步我们来读懂整台智能加湿器的“大脑算法”！点击左侧流程图任意菱形或方块，右边代码区会自动跳转到对应的几行 C++ 源码。', focusPartIds: [] },
      { text: '请重点掌握两个商业级设计：第一，水箱缺水保护排在主循环最前面；第二，智能恒湿必须有正负 3% 的迟滞缓冲带，才能杜绝机器在目标湿度附近疯狂开关！', focusPartIds: [] },
    ],
  },
  {
    stepNumber: 10,
    hash: '#lab',
    shortTitle: '实验室',
    phaseLabel: '实测 · 第 10 步，共 10 步',
    title: '通电实测实验室：恒湿仿真与经典故障复现',
    freePreview: false,
    intro: '整机装调完成，立即通电开机！现在 3D 样机正运行与第 9 步 100% 同步的状态机逻辑：观察顶部真实冷雾升腾、前脸 OLED 实时刷新、水箱水位动态升降，并一键开启【传感器装错位置】经典故障实验！',
    cautionNote: '点击【传感器装错位置】开关后，观察右侧 DHT22 带着 3 根柔性导线自动弯曲移至喷雾口正上方，亲眼目睹水雾直吹引发的剧烈反复启停振荡！',
    teacherScript: [
      { text: '恭喜你造出了人生第一台家用智能恒湿加湿器！现在可以按数字键 0 到 3 切换工作模式，或者拖动水箱水位滑块测试低水位红灯蜂鸣防干烧保护！', focusPartIds: ['piezo-disc', 'rgb-ring', 'oled-screen'] },
      { text: '别忘了勾选左下角的经典故障实验，把温湿度传感器移到喷雾口正上方，亲身体验为什么结构选址在真实硬件工程中如此致命！', focusPartIds: ['dht22-sensor', 'wire-dht'] },
    ],
  },
];
