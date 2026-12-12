/**
 * 四驱超声波摇头避障小车（10 步全闭环工业级打样基准课）
 * 所有文案均为独立原创中文工程教学表达，覆盖全部硬件参数、UNO / ESP32 双主控电平差异、13 节点避障状态机与排错指南
 */

export const ROVER_PARTS = [
  {
    id: 'bottom-deck',
    name: '亚克力底板',
    shortTag: '底板',
    hoverTag: '底板',
    enTag: 'Acrylic Bottom Deck',
    category: '底盘结构',
    installStep: 2,
    installStepTitle: '电机与车轮',
    summary: '3.5mm 激光切割高透亚克力下层承载底盘，预留四轮内凹避让口、8 处 T 形支架穿孔与中央椭圆走线长槽。',
    classroomAnalogy: '整台小车的“大梁车架”，负责扛住四颗减速电机与地面颠簸冲击。',
    params: [
      { label: '外形尺寸', value: '256 mm × 148 mm × 3.5 mm' },
      { label: '加工工艺', value: 'CO2 激光切割，M3 标准通孔与卡榫槽阵列' },
    ],
    reusableInCourses: ['四驱避障漫游车', '麦轮全向底盘车', '光电巡线竞速车'],
  },
  {
    id: 'middle-deck',
    name: '亚克力中层板',
    shortTag: '中层板',
    hoverTag: '中层板',
    enTag: 'Acrylic Middle Deck',
    category: '底盘结构',
    installStep: 3,
    installStepTitle: '叠装层板',
    summary: '由 8 根 25mm 铜柱架高在减速箱上方，中央开有椭圆形电机线束穿槽，车头预留 SG90 舵机沉孔与回线小槽。',
    classroomAnalogy: '二楼“电子机房地板”，把脆弱的电路板与下层旋转车轮安全隔开。',
    params: [
      { label: '离底板净高', value: '25 mm（高于 22 mm 的 TT 减速箱）' },
      { label: '专属开槽', value: '车头 SG90 矩形沉孔 + 中央椭圆走线长槽' },
    ],
    reusableInCourses: ['四驱避障漫游车', 'ROS 激光雷达小车'],
  },
  {
    id: 'top-deck',
    name: '亚克力顶板',
    shortTag: '顶板',
    hoverTag: '顶板',
    enTag: 'Acrylic Top Deck',
    category: '底盘结构',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: '后部电池托架，由四根 15 mm 铜柱支撑在中层板上方，承载双节 18650 电池盒、拨动电源开关与蜂鸣器。',
    classroomAnalogy: '车尾“油箱托架”，把沉重的动力电池压在后轴上方提升抓地力，也方便随时拆换充电。',
    params: [
      { label: '材质与尺寸', value: '激光切割透明亚克力 · 116 × 104 × 3.5 mm' },
      { label: '高度设计', value: '中层板上方 15 mm，左缘预留负极下穿圆孔' },
    ],
    reusableInCourses: ['四驱避障漫游车'],
  },
  {
    id: 'tt-motors',
    name: '4× TT 减速直流电机 (1:48)',
    shortTag: '4× TT 电机',
    hoverTag: 'TT 电机',
    enTag: '4× TT Gear Motor (1:48)',
    category: '动力传动',
    installStep: 2,
    installStepTitle: '电机与车轮',
    summary: '内部由扁圆铁壳 130 有刷直流电机驱动 1:48 多级塑料减速齿轮箱，通过双平面白色输出扁轴驱动四轮。',
    classroomAnalogy: '山地自行车的“低速爬坡档齿轮”，用转速换大力矩；左右轮组正反差速即可实现坦克原地掉头。',
    params: [
      { label: '额定电压', value: 'DC 3 – 6 V（推荐 PWM 限幅 ≤ 6 V）' },
      { label: '减速比 / 输出轴', value: '1 : 48 · 5.4 × 3.7 mm 双扁防滑轴' },
      { label: '工作电流', value: '空载 ≈ 150 mA · 堵转峰值 > 1.0 A / 颗' },
    ],
    reusableInCourses: ['四驱避障漫游车', '桌面传送带分拣机'],
  },
  {
    id: 'motor-brackets',
    name: '8× T 形激光切割亚克力电机支架',
    shortTag: '8× 电机支架',
    hoverTag: '电机支架',
    enTag: '8× T-Shape Acrylic Motor Bracket',
    category: '底盘结构',
    installStep: 2,
    installStepTitle: '电机与车轮',
    summary: '每颗 TT 电机使用内外两片 T 形透明亚克力夹板，顶部凸榫垂直卡入底板窄槽，下部双圆孔由 M3×30 长螺栓对穿锁紧。',
    classroomAnalogy: '把四颗电机牢牢抱在底盘大梁下方的“透明榫卯夹具”。',
    params: [
      { label: '板材厚度', value: '3.5 mm 高透浇铸亚克力' },
      { label: '安装配对', value: '每电机 2 片 × 4 轮 = 共 8 片' },
    ],
    reusableInCourses: ['四驱避障漫游车', '双轮巡线小车'],
  },
  {
    id: 'm3-fasteners',
    name: 'M3 长螺栓 (8×30mm)、六角螺母 (8×) 与盘头螺丝 (32×6mm)',
    shortTag: 'M3 螺栓、螺母、螺丝',
    hoverTag: 'M3 螺栓、螺母、螺丝',
    enTag: 'M3×30 Bolts, Hex Nuts & M3×6 Screws',
    category: '紧固与线束',
    installStep: 2,
    installStepTitle: '电机与车轮',
    summary: '8 套 M3×30 mm 穿心长螺栓配六角螺母用于横穿夹紧四颗 TT 电机；32 颗 M3×6 mm 十字盘头短螺丝用于锁紧全车 16 根铜柱与控制板。',
    classroomAnalogy: '把所有结构层板与传动件严丝合缝咬合成一体的“金属骨骼关节”。',
    params: [
      { label: '电机穿心螺栓', value: '8× M3 × 30 mm 机械长螺栓 + 8× M3 六角螺母' },
      { label: '层板/铜柱螺丝', value: '32× M3 × 6 mm 镀镍十字盘头螺丝' },
    ],
    reusableInCourses: ['全系列机械结构创客套件通用'],
  },
  {
    id: 'wheels-65',
    name: '4× 越野橡胶车轮 (65 mm)',
    shortTag: '4× 车轮, 65 mm',
    hoverTag: '车轮, 65 mm',
    enTag: '4× 65mm Rubber Tire Wheel',
    category: '动力传动',
    installStep: 2,
    installStepTitle: '电机与车轮',
    summary: '外圈为双排交错深花纹防滑黑橡胶胎皮，内圈为五辐镂空黄色注塑轮毂，中心双平面扁孔与 TT 电机轴紧配防打滑。',
    classroomAnalogy: '带防滑钉的越野跑鞋，双扁卡口设计确保急起急停时轮子绝不空转。',
    params: [
      { label: '外径 × 胎宽', value: '65 mm × 26 mm' },
      { label: '轴孔接口', value: '5.4 × 3.7 mm 双平面防滑扁孔' },
      { label: '单圈周长', value: 'π × 6.5 cm ≈ 20.4 cm' },
    ],
    reusableInCourses: ['四驱避障漫游车', '两轮自平衡小车'],
  },
  {
    id: 'foam-pad',
    name: '双面 PE 减震绝缘泡棉胶垫',
    shortTag: '泡棉垫',
    hoverTag: '泡棉垫',
    enTag: 'Double-Sided PE Foam Pad',
    category: '紧固与线束',
    installStep: 4,
    installStepTitle: '安装电机驱动板',
    summary: '贴在 L9110S 驱动板、电池盒与拨动开关底部，既能免打孔稳固粘接在中层/顶层亚克力板上，又能隔离底部焊点防短路。',
    classroomAnalogy: '既减震又绝缘的“双面软胶坐垫”，让小模块无需螺丝孔也能稳坐车上。',
    params: [
      { label: '尺寸厚度', value: '30 × 25 × 2.5 mm 高粘闭孔 PE 泡棉' },
      { label: '耐压绝缘', value: '有效垫高 PCB 背面直插引脚焊尖' },
    ],
    reusableInCourses: ['全系列创客套件通用'],
  },
  {
    id: 'l9110s-driver',
    name: 'L9110S 双路 H 桥电机驱动板',
    shortTag: 'L9110S 驱动板',
    hoverTag: 'L9110S 驱动板',
    enTag: 'L9110S Dual H-Bridge Driver',
    category: '功率驱动',
    installStep: 4,
    installStepTitle: '安装电机驱动板',
    summary: '板载两颗 SOP-8 封装 L9110S 功率 H 桥芯片与两组蓝色螺丝接线端子，用微弱单片机 PWM 信号安全控制左右两侧电机大电流正反转。',
    classroomAnalogy: '单片机的“液压方向盘与功率放大器”，扛住近 1A 电机电流并随时倒向刹车。',
    params: [
      { label: '供电电压', value: 'DC 2.5 – 12 V（由 7.4 V 锂电池组直供）' },
      { label: '单路持续电流', value: '800 mA（峰值 1.5 A）' },
      { label: '输入排针', value: '6P (B-IA · B-IB · GND · VCC · A-IA · A-IB)' },
    ],
    reusableInCourses: ['四驱避障漫游车', '智能电动推窗器'],
  },
  {
    id: 'esp32-shield',
    name: 'ESP32 30 针 G/V/S 传感器扩展底板',
    shortTag: 'ESP32 expansion board',
    hoverTag: 'ESP32 expansion board',
    enTag: 'ESP32 30-Pin IO Expansion Shield',
    category: '主控核心',
    boardOnly: 'esp32',
    installStep: 5,
    installStepTitle: '安装控制板',
    summary: '中央设双排 15P 黑色高排母插座承接 ESP32 核心板，外侧引出黄(S)/红(V)/黑(G)共 90 根镀金排针，板载 DC 圆口稳压电路与 5V/3.3V 供电跳线帽。',
    classroomAnalogy: '给核心芯片配备的“全接口航母甲板”，让每一条杜邦线都有独立的电源与地针，彻底告别面包板飞线。',
    params: [
      { label: '适配核心板', value: '30 针窄体/标准间距 ESP32 DevKit V1' },
      { label: 'DC 口输入', value: 'DC 6.5 – 12 V（板载 5V 大电流稳压）' },
      { label: 'V 排针跳线', value: '跳至 5V 档（驱动 SG90 舵机与 HC-SR04）' },
    ],
    reusableInCourses: ['全系列 ESP32 物联网智能硬件课'],
  },
  {
    id: 'esp32-devkit',
    name: 'ESP32 DevKit V1 双核 Wi-Fi / 蓝牙主控板',
    shortTag: 'ESP32 DevKit V1',
    hoverTag: 'ESP32 DevKit V1',
    enTag: 'ESP32 DevKit V1 (ESP-WROOM-32)',
    category: '主控核心',
    boardOnly: 'esp32',
    installStep: 5,
    installStepTitle: '安装控制板',
    summary: '搭载银色屏蔽罩 ESP-WROOM-32 双核 240MHz 模组、2.4GHz 蛇形 PCB 天线、CP2102 串口芯片与 EN/BOOT 双微动按键，支持网页 Wi-Fi 无线驾驶与自主避障。',
    classroomAnalogy: '自带无线图传电台的“联网智驾大脑”，手机电脑浏览器连上热点即可无线遥控真车。',
    params: [
      { label: '主频与无线', value: 'Xtensa 双核 240 MHz · 802.11 b/g/n Wi-Fi + BLE' },
      { label: 'GPIO 逻辑电平', value: '3.3 V（不耐 5V！Echo 回波必须经分压电阻输入）' },
    ],
    reusableInCourses: ['全系列 ESP32 物联网智能硬件课'],
  },
  {
    id: 'uno-board',
    name: 'Arduino UNO R3 主控开发板',
    shortTag: 'Arduino UNO R3',
    hoverTag: 'Arduino UNO R3',
    enTag: 'Arduino UNO R3 (ATmega328P)',
    category: '主控核心',
    boardOnly: 'uno',
    installStep: 5,
    installStepTitle: '安装控制板',
    summary: '搭载直插 28 脚 ATmega328P 微控制器、16MHz 晶振、大号银色 USB-B 编程口与 DC 7–12V 稳压电源座，原生 5V 逻辑电平与所有常见传感器直接兼容。',
    classroomAnalogy: '最经典皮实的“5V 离线行车电脑”，抗干扰强、即插即用无需电平转换。',
    params: [
      { label: '微控制器', value: 'ATmega328P @ 16 MHz · 5 V 逻辑电平' },
      { label: 'PWM 注意事项', value: 'Servo 库占用 Timer1，左右轮 PWM 须接 D11 与 D5' },
    ],
    reusableInCourses: ['全系列 15+ 门 Arduino 基础智能硬件课'],
  },
  {
    id: 'uno-shield',
    name: 'Arduino Sensor Shield V5.0 传感器扩展盾板',
    shortTag: 'Sensor Shield V5',
    hoverTag: 'Sensor Shield V5',
    enTag: 'Sensor Shield V5.0',
    category: '主控核心',
    boardOnly: 'uno',
    installStep: 5,
    installStepTitle: '安装控制板',
    summary: '直接叠插在 UNO R3 顶部排母上，把 D0–D13 与 A0–A5 全部扩展为标准黄(S)/红(V)/黑(G)三针防呆排针组，解决 UNO 原板 5V 接口不足的难题。',
    classroomAnalogy: '插在 UNO 头顶的“多分路电源与信号接线排”，舵机超声波直接插三针即可工作。',
    params: [
      { label: '排针制式', value: '标准 2.54 mm G / V(5V) / S 三线舵机序' },
      { label: '板载配置', value: '保留 SEL 跳线帽从 UNO 5V 总线取电' },
    ],
    reusableInCourses: ['全系列 Arduino 传感器与机械臂课程'],
  },
  {
    id: 'hc-sr04',
    name: 'HC-SR04 超声波测距传感器',
    shortTag: 'HC-SR04',
    hoverTag: 'HC-SR04',
    enTag: 'HC-SR04 Ultrasonic Ranger',
    category: '感知与执行',
    installStep: 6,
    installStepTitle: '传感器头',
    summary: '正面设两颗带金属声学防尘网的拉丝铝换能圆筒（T 发射 40kHz 声波脉冲、R 接收反射回波）及 4MHz 银色晶振，测量前方 2–400 cm 障碍距离。',
    classroomAnalogy: '小车车头的“蝙蝠声呐双眼”，哪怕在全黑房间里也能精准算出离前面纸箱还有几厘米。',
    params: [
      { label: '测距换算', value: '距离 (cm) = 回波高电平时间 (µs) ÷ 58' },
      { label: '量程与波束角', value: '2 cm – 400 cm · 约 15° 锥形声束' },
      { label: '引脚顺序', value: 'VCC(5V) · Trig · Echo · GND' },
    ],
    reusableInCourses: ['四驱避障漫游车', '感应自动开盖垃圾桶', '超声波坐姿提醒器'],
  },
  {
    id: 'sensor-bracket',
    name: 'HC-SR04 双圆孔 L 形超声波云台支架',
    shortTag: '传感器支架',
    hoverTag: '传感器支架',
    enTag: 'L-Shape Ultrasonic Mount Bracket',
    category: '底盘结构',
    installStep: 6,
    installStepTitle: '传感器头',
    summary: '黑色折弯支架：竖直正面精准镂空两颗 Ø16.5 mm 圆眼卡入超声波铝筒，水平底板通过中心螺丝锁紧在 SG90 白色单臂舵盘上。',
    classroomAnalogy: '把声呐眼睛稳稳架在舵机脖子上的“黑色镜框托架”。',
    params: [
      { label: '正面开孔', value: '双 Ø16.5 mm 换能器穿孔 + 四角固定孔' },
      { label: '安装朝向', value: '让 HC-SR04 排针朝上倒装，避免摇头缠线' },
    ],
    reusableInCourses: ['四驱避障漫游车', '桌面超声波雷达扫描仪'],
  },
  {
    id: 'sg90-servo',
    name: 'SG90 9g 微型角度舵机 (0°–180°)',
    shortTag: 'SG90 舵机',
    hoverTag: 'SG90 舵机',
    enTag: 'SG90 9g Micro Servo',
    category: '感知与执行',
    installStep: 6,
    installStepTitle: '传感器头',
    summary: '半透明钴蓝色壳体内含微型直流电机、多级减速齿轮组与位置反馈电位器，接收 50Hz PWM 脉宽信号即可精确转到 20°(右看)、90°(正前)、160°(左看)。',
    classroomAnalogy: '小车能精准控制转头角度的“灵活脖子”，遇障停车后左右扭头找哪边路更宽。',
    params: [
      { label: '控制脉宽', value: '50 Hz（500–2400 µs 对应 0°–180°）' },
      { label: '三色引线', value: '棕 (GND) · 红 (VCC 5V) · 橙 (Signal)' },
    ],
    reusableInCourses: ['四驱避障漫游车', '智能门锁舵机闩', '桌面四自由度机械臂'],
  },
  {
    id: 'servo-horn',
    name: 'SG90 白色尼龙单臂花键舵盘',
    shortTag: '舵盘',
    hoverTag: '舵盘',
    enTag: 'Single-Arm Nylon Servo Horn',
    category: '感知与执行',
    installStep: 6,
    installStepTitle: '传感器头',
    summary: '中心内带精密齿槽咬合 SG90 输出花键轴，水平悬臂带连杆细孔，用于承托黑色超声波云台支架随舵机同步摆动。',
    classroomAnalogy: '连接舵机转轴与传感器支架的“转向摇臂”，安装前必须先让舵机归中 90°！',
    params: [
      { label: '材质与齿口', value: '高韧性白色尼龙 · SG90 标准花键齿套' },
      { label: '对中要求', value: '90° 归中态下悬臂正指车头正前方' },
    ],
    reusableInCourses: ['四驱避障漫游车', '二自由度舵机云台'],
  },
  {
    id: 'battery-holder',
    name: '2 × 18650 串联电池盒（带螺旋弹簧与引线）',
    shortTag: '2 × 18650 电池盒',
    hoverTag: '2 × 18650 电池盒',
    enTag: '2S 18650 Series Battery Holder',
    category: '电源系统',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: '黑色阻燃 ABS 双槽电池座，内部通过反向镀镍螺旋负极弹簧与正极触片将两节 3.7V 锂电池串联，引出红(+)黑(−) 7.4V 总电源线。',
    classroomAnalogy: '把两节单电芯首尾相接串联升压到 7.4V 的“双联动力能量仓”。',
    params: [
      { label: '连接拓扑', value: '2S 两节串联（平头朝弹簧负极，凸头朝正极片）' },
      { label: '出线规格', value: '红线正极 (+) 串接开关 · 黑线负极 (−) 进 DC 头' },
    ],
    reusableInCourses: ['四驱避障漫游车', '大功率移动底盘'],
  },
  {
    id: 'batteries-18650',
    name: '2× 18650 带保护板动力锂离子电池',
    shortTag: '2× 18650 电池',
    hoverTag: '18650 电池',
    enTag: '2× Protected 18650 Li-ion Cell (3.7V)',
    category: '电源系统',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: 'Ø18 mm × 65+ mm 蓝色热缩皮圆柱锂电芯，正极端带纯白绝缘垫圈与凸起银色正极帽（Button-Top），内置过流/短路/过放保护板。',
    classroomAnalogy: '整台小车的“高能量密度动力电芯”，充一次电即可支撑四驱电机长时间满载巡航。',
    params: [
      { label: '单节/串联电压', value: '单节 3.7 V · 两节串联 7.4 V（满电 8.4 V）' },
      { label: '安全红线', value: '必须使用带凸头与保护板的电芯，严禁正负极直接短接' },
    ],
    reusableInCourses: ['四驱避障漫游车', '便携户外气象站'],
  },
  {
    id: 'power-switch',
    name: '面板式双耳金属框拨动总电源开关',
    shortTag: '电源开关',
    hoverTag: '电源开关',
    enTag: 'Panel Slide Toggle Switch (SS-12D00)',
    category: '电源系统',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: '黑色酚醛底座配银色双耳金属固定面板、竖立黑色滑柄与底部 3 根镀金焊脚（单刀双掷 SPDT），串联在电池盒红色正极干路上控制整车总电。',
    classroomAnalogy: '一键切断全车高压动力源的“总电闸”，调试烧录或换接线时随手一拨即可安全断电。',
    params: [
      { label: '触点接法', value: '电池红线焊中间公共脚，输出红线焊任一侧边脚' },
      { label: '绝缘处理', value: '焊接前先套入热缩管，焊后包覆全部裸露焊脚' },
    ],
    reusableInCourses: ['全系列独立锂电供电作品通用'],
  },
  {
    id: 'red-led-10mm',
    name: '10 mm 超大高亮红光指示 LED',
    shortTag: '10 mm LED',
    hoverTag: '10 mm LED',
    enTag: '10mm Red Diffused LED',
    category: '状态指示',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: '直径 10 mm 的醒目红色环氧圆顶发光二极管，内部可见银色电极反光杯，长引脚为阳极(+)、短引脚与底边平切口侧为阴极(−)。',
    classroomAnalogy: '小车车头的“红色急刹警示灯”，一旦超声波发现 22cm 内有障碍就立刻亮起红光！',
    params: [
      { label: '导通压降', value: '红光 VF ≈ 1.9 – 2.1 V' },
      { label: '极性识别', value: '长脚为正极 (+) 必须串接 220 Ω 限流电阻' },
    ],
    reusableInCourses: ['全系列状态反馈与故障报警模块'],
  },
  {
    id: 'resistor-220',
    name: '220 Ω 直插四色环限流电阻 (红-红-棕-金)',
    shortTag: '220 Ω',
    hoverTag: '220 Ω 电阻',
    enTag: '220 Ω 1/4W Axial Resistor',
    category: '状态指示',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: '1/4W 哑铃形米色碳膜色环电阻，四道色环依次为 红(2)-红(2)-棕(×10¹)-金(±5%) = 220 Ω，串联在 10mm 红 LED 正极防止大电流烧毁灯珠与引脚。',
    classroomAnalogy: '水管里的“精密限流阀”，把 LED 工作电流稳稳约束在安全的 6–14 mA。',
    params: [
      { label: '色环读数', value: '红(2) · 红(2) · 棕(×10) · 金(±5%) = 220 Ω' },
      { label: '电流核算', value: 'UNO 5V 下约 13.6 mA · ESP32 3.3V 下约 6.0 mA' },
    ],
    reusableInCourses: ['全系列 LED 指示与按键实验课'],
  },
  {
    id: 'active-buzzer',
    name: '5 V 有源电磁蜂鸣器 (TMB12A05)',
    shortTag: '有源蜂鸣器',
    hoverTag: '有源蜂鸣器',
    enTag: '5V Active Electromagnetic Buzzer',
    category: '状态指示',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: '黑色圆柱外壳顶面设中央圆形发声孔与 (+) 正极标志，内部自带震荡源电路，只要正负极通上 5V 直流电即可发出约 2.3 kHz 清脆鸣笛声。',
    classroomAnalogy: '汽车的“倒车雷达蜂鸣喇叭”，遇障急停瞬间发出“嘀！”声提醒。',
    params: [
      { label: '工作电压/电流', value: 'DC 5 V · 约 25–30 mA（长脚/标 + 侧为正极）' },
      { label: '驱动差异', value: 'UNO A0 可 5V 直驱；ESP32 经 NPN 三极管推 5V 更洪亮' },
    ],
    reusableInCourses: ['家用加湿器缺水报警', '智能烟雾温湿度报警器'],
  },
  {
    id: 'dc-plug',
    name: '螺丝端子免焊 DC 圆形电源公头 (5.5 × 2.1 mm)',
    shortTag: 'DC 插头',
    hoverTag: 'DC 插头',
    enTag: 'Screw-Terminal DC Barrel Plug (5.5×2.1mm)',
    category: '电源系统',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: '尾部设绿色双位一字螺丝压线端子（标有 + 与 −），前端为带黑色绝缘环的 5.5×2.1 mm 标准内正外负金属圆筒插头，同时汇流电池与电机驱动板电源线。',
    classroomAnalogy: '整车动力系统的“Y 形高压汇流总站”：电池与驱动板在这里直接并联，再插进主控板供电。',
    params: [
      { label: '接口极性', value: '5.5 × 2.1 mm · 标准内芯正极 (+) / 外壳负极 (−)' },
      { label: '汇流接法', value: '+ 端子同压电池开关红线与 L9110S 红线；− 端子同压双黑线' },
    ],
    reusableInCourses: ['所有带 DC 圆座的 UNO / ESP32 扩展板项目'],
  },
  {
    id: 'm3-standoffs',
    name: '16× M3 六角黄铜母对母铜柱套件',
    shortTag: '16× M3 铜柱',
    hoverTag: 'M3 铜柱',
    enTag: '16× M3 Brass Hex Standoffs',
    category: '紧固与线束',
    installStep: 3,
    installStepTitle: '叠装层板',
    summary: '两端攻有 M3 内螺纹通孔的实心六角黄铜支柱，分三种精准高度：8× 25 mm（架高中层板）、4× 10 mm（垫高主控板防焊点短路）、4× 15 mm（架高车尾电池顶板）。',
    classroomAnalogy: '把三层亚克力车架稳稳撑成跃层结构的“十六根黄铜承重柱”。',
    params: [
      { label: '规格配比', value: '8× 25 mm + 4× 15 mm + 4× 10 mm（共 16 根）' },
      { label: '螺纹规格', value: 'M3 双端内螺纹通孔 · 对边宽 5.5 mm' },
    ],
    reusableInCourses: ['所有多层激光切割结构创客套件通用'],
  },
  {
    id: 'hookup-wires',
    name: '红黑多股镀锡铜芯连接线',
    shortTag: '连接线',
    hoverTag: '连接线',
    enTag: 'Red & Black Stranded Hookup Wire',
    category: '紧固与线束',
    installStep: 2,
    installStepTitle: '电机与车轮',
    summary: '柔软耐弯折的红色(+)与黑色(−) PVC 绝缘多股镀锡铜线，裁剪成 15 cm 段焊接在四颗 TT 电机的黄铜焊片上，穿过底盘中央椭圆槽接入驱动板端子。',
    classroomAnalogy: '把强劲电流从驱动板输送到四轮电机的“红黑动力血管”。',
    params: [
      { label: '线规与极性', value: '22–24 AWG 多股软铜线 · 红接内侧焊片 / 黑接外侧焊片' },
      { label: '剥线建议', value: '两端剥皮 5 mm 拧紧镀锡后锁入 L9110S 螺丝端子' },
    ],
    reusableInCourses: ['全系列直流电机与大电流电源接线'],
  },
  {
    id: 'esp32-divider',
    name: '1 kΩ + 2 kΩ 超声波 Echo 电平分压色环电阻组',
    shortTag: '1 kΩ + 2 kΩ',
    hoverTag: '1 kΩ + 2 kΩ 电阻',
    enTag: '1kΩ + 2kΩ Voltage Divider Pair',
    category: '功率驱动',
    boardOnly: 'esp32',
    installStep: 8,
    installStepTitle: '连接导线',
    summary: 'ESP32 专属保护组件：1 kΩ（棕黑红金）串联在 HC-SR04 的 5V Echo 输出脚，2 kΩ（红黑红金）下拉至 GND，分压节点精准输出 3.33V 安全送入 GPIO 35。',
    classroomAnalogy: '把 5V 高压回波信号温柔按低到 3.3V 的“安全降压阶梯”，保护脆弱的 ESP32 引脚不被击穿。',
    params: [
      { label: '分压公式', value: 'Vout = 5.0 V × 2 kΩ / (1 kΩ + 2 kΩ) ≈ 3.33 V' },
      { label: '色环核对', value: '1 kΩ(棕-黑-红-金) · 2 kΩ(红-黑-红-金)' },
    ],
    reusableInCourses: ['所有 ESP32 连接 5V 超声波/红外传感器课'],
  },
  {
    id: 'esp32-npn',
    name: 'TO-92 NPN 三极管 + 1 kΩ 基极电阻套件',
    shortTag: 'NPN + 1 kΩ',
    hoverTag: 'NPN + 1 kΩ',
    enTag: 'PN2222A / S8050 NPN BJT & 1kΩ Base Resistor',
    category: '功率驱动',
    boardOnly: 'esp32',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: 'D 形半圆黑色 TO-92 封装 NPN 三极管（E/B/C 三引脚）配 1 kΩ 基极电阻：让 ESP32 的 3.3V 弱电流引脚轻松开关 5V 供电的有源蜂鸣器。',
    classroomAnalogy: '用小手指轻轻一拨就能放行 5V 大水流的“电子三极管水龙头”，让蜂鸣器声音清脆洪亮。',
    params: [
      { label: '常用型号', value: 'PN2222A / 2N2222 或 S8050 (TO-92 封装)' },
      { label: '低侧开关接法', value: '蜂鸣器+接5V · 蜂鸣器−接C极 · B极串1kΩ接GPIO21 · E极接GND' },
    ],
    reusableInCourses: ['ESP32 驱动蜂鸣器/继电器/风扇进阶课'],
  },
  {
    id: 'dupont-wires-20',
    name: '20× 母对母彩色杜邦排线 (F–F, 15 cm)',
    shortTag: '20× jumper wires (F–F, 15 cm)',
    hoverTag: '杜邦排线 (F–F, 15 cm)',
    enTag: '20× Female-to-Female Dupont Jumper Wires (15cm)',
    category: '紧固与线束',
    installStep: 8,
    installStepTitle: '连接导线',
    summary: '20 根并排 15 cm 标准十色彩虹扁平排线，可按需撕开成单根或 4 根并排线束，两端压接带镀金弹簧孔簧片的黑色 2.54mm 1P 杜邦母头胶壳。',
    classroomAnalogy: '连接大脑扩展板与全车眼睛、脖子、驱动器的“彩色免焊神经束”。',
    params: [
      { label: '规格与长度', value: '母对母 (Female–Female) · 2.54 mm 标准间距 · 长 15 cm' },
      { label: '撕线技巧', value: '超声波 4 针建议保留 4 根连体排线，走线更整齐稳固' },
    ],
    reusableInCourses: ['全部 2.54mm 排针扩展板硬件课通用'],
  },
  {
    id: 'motor-leads',
    assembledOnly: true,
    name: '4× TT 电机并联红黑引线',
    shortTag: '电机并联引线',
    hoverTag: '电机引线 · MOTOR-A / B',
    enTag: 'Parallel Brushed DC Motor Leads',
    category: '整车线束',
    installStep: 4,
    installStepTitle: '电机驱动板',
    summary: '每颗电机两根约 15 cm 软铜线：红色焊靠车身中线内侧焊片，黑色焊靠车轮外侧焊片；从底盘中央椭圆槽穿出后同侧两前两后红并红、黑并黑锁入 L9110S 端子。',
    classroomAnalogy: '让左侧前后两轮、右侧前后两轮像坦克履带一样同进同退的“左右双通道并联动力束”。',
    params: [
      { label: '左侧轮组', value: '左前 + 左后红黑并联 → L9110S MOTOR-A' },
      { label: '右侧轮组', value: '右前 + 右后红黑并联 → L9110S MOTOR-B' },
      { label: '转向纠偏', value: '单侧倒转对调端子红黑；两轮互顶对调反转那颗电机两线' },
    ],
    reusableInCourses: ['四驱差速底盘', '双电机履带巡检车'],
  },
  {
    id: 'wire-power',
    assembledOnly: true,
    name: '7.4 V 主电源 Y 形汇流线束',
    shortTag: '电源汇流线束',
    hoverTag: '7.4V 电源线束 · DC 插头',
    enTag: '7.4V Split Power Harness',
    category: '整车线束',
    installStep: 7,
    installStepTitle: '电源与外设焊接',
    summary: '电池正极经总开关红线与电池负极黑线同时汇入绿色螺丝端子 DC 圆头，并在同一对 + / − 螺丝下并联分出红/黑半截杜邦线直供 L9110S 的 VCC 与 GND。',
    classroomAnalogy: '把高压动力直接分流给电机驱动板、绝不挤占主控 5V 弱电稳压芯片的“双干路配电总线”。',
    params: [
      { label: '正极 (+) 螺丝', value: '共压 2 根红线：开关输出红线 + L9110S VCC 红线' },
      { label: '负极 (−) 螺丝', value: '共压 2 根黑线：电池盒负极黑线 + L9110S GND 黑线' },
      { label: '安全禁忌', value: '严禁从主控板 5V 排针给 L9110S 电机驱动取电' },
    ],
    reusableInCourses: ['全系列双电源隔离电机/舵机创客项目'],
  },
  {
    id: 'wire-led',
    assembledOnly: true,
    name: '车头 10 mm 状态红灯引线 (串 220 Ω)',
    shortTag: 'LED 信号引线',
    hoverTag: 'LED 引线 · GPIO 13 / D13',
    enTag: '10mm Red LED & 220Ω Signal Leads',
    category: '整车线束',
    installStep: 8,
    installStepTitle: '连接导线',
    summary: '由一红一黑两根对半剪开的 7.5 cm 单头母杜邦线焊接而成：阳极经热缩管包覆的 220 Ω 限流电阻接 S 信号针，阴极接同列 G 地针。',
    classroomAnalogy: '直接连向板载指示灯同号引脚的“车头急刹红灯神经线”。',
    params: [
      { label: '红线（阳极 +）', value: '经 220 Ω → GPIO 13 · S (ESP32) / D13 · S (UNO)' },
      { label: '黑线（阴极 −）', value: '直连同列 G 接地排针' },
    ],
    reusableInCourses: ['全系列 LED 状态灯与外设焊接课'],
  },
  {
    id: 'wire-driver',
    assembledOnly: true,
    name: 'L9110S 四路电机控制杜邦跳线',
    shortTag: '电机驱动跳线',
    hoverTag: 'L9110S 控制跳线 · 4 路',
    enTag: 'L9110S 4-Channel PWM/Dir Jumpers',
    category: '整车线束',
    installStep: 8,
    installStepTitle: '连接导线',
    summary: '4 根完整 15 cm 母对母杜邦线（紫 A-IA、蓝 A-IB、绿 B-IA、白 B-IB）：一端水平推入 L9110S 左侧弯排针，另一端垂直向下插合主控扩展板对应 S 信号针。',
    classroomAnalogy: '主控大脑向左右两组车轮下达“油门大小(PWM)”与“正反方向”的四根控制缰绳。',
    params: [
      { label: '左轮 A-IA / A-IB', value: '紫 / 蓝 → ESP32 GPIO 26 / 27 · UNO D11 / D12' },
      { label: '右轮 B-IA / B-IB', value: '绿 / 白 → ESP32 GPIO 33 / 25 · UNO D5 / D6' },
    ],
    reusableInCourses: ['四驱避障漫游车', 'L9110S / L298N 双电机调速实验'],
  },
  {
    id: 'wire-servo',
    assembledOnly: true,
    name: 'SG90 舵机板下穿孔三色扁排线 (25 cm)',
    shortTag: 'SG90 舵机排线',
    hoverTag: '舵机三色排线 · GPIO 23 / A5',
    enTag: 'SG90 3-Wire Ribbon Cable (Under-Deck Routed)',
    category: '整车线束',
    installStep: 8,
    installStepTitle: '连接导线',
    summary: '舵机自带 25 cm 棕(G)/红(V)/橙(S) 三色连体扁排线：从车头下沉式 SG90 右侧出线护套穿下，多余线长整齐折叠收纳在中层板下方底板空腔，再由中层板右侧回线槽向上穿出，以 3P 连体黑杜邦头一次插在后排 G/V/S 三针上！',
    classroomAnalogy: '藏在透明中层板底下“穿针引线”折叠走线的舵机一体三芯排线，既不挡车轮也不缠驱动板。',
    params: [
      { label: '穿线路径', value: '舵机右侧护套 → 板下折叠收纳余线 → 右侧回线槽穿出 → 扩展板后排' },
      { label: '3P 插头极性', value: '棕 → G · 红 → V(5V) · 橙 → S（GPIO 23 / UNO A5）' },
    ],
    reusableInCourses: ['四驱避障漫游车', '多自由度云台结构走线规范'],
  },
  {
    id: 'wire-buzzer',
    assembledOnly: true,
    name: '顶置 5 V 有源蜂鸣器驱动线束',
    shortTag: '蜂鸣器驱动线束',
    hoverTag: '蜂鸣器引线 · GPIO 21 / A0',
    enTag: '5V Active Buzzer & NPN Switch Harness',
    category: '整车线束',
    installStep: 8,
    installStepTitle: '连接导线',
    summary: 'UNO 模式由红(S)/黑(G)两根半截杜邦线直驱；ESP32 模式在热缩管内封装 NPN 三极管与 1 kΩ 基极电阻，红线取 5V V 针、橙线接 S21 控制开关、黑线自发射极回 G21。',
    classroomAnalogy: '让 3.3V 主控也能响亮驱动 5V 蜂鸣喇叭的“三线电子放大开关线束”。',
    params: [
      { label: 'ESP32 三线接法', value: '红 → V(5V) · 橙(基极1kΩ) → S21 · 黑(发射极) → G21' },
      { label: 'UNO 双线接法', value: '红(+) → A0 · S · 黑(−) → A0 · G' },
    ],
    reusableInCourses: ['ESP32 三极管低侧开关驱动课', '智能家电声光报警模块'],
  },
  {
    id: 'wire-sonar',
    assembledOnly: true,
    name: 'HC-SR04 超声波测距四路跳线（含 ESP32 分压）',
    shortTag: '超声波四路跳线',
    hoverTag: '超声波跳线 · Trig & Echo',
    enTag: 'HC-SR04 4-Wire Arching Jumper Harness',
    category: '整车线束',
    installStep: 8,
    installStepTitle: '连接导线',
    summary: '从倒装 HC-SR04 顶部的 4P 垂直排针高弧度跨回扩展板（留足左右摇头活动余量！）：红接 5V V 针、黄接 Trig 信号针、黑接就近 G 针；ESP32 下橙色 Echo 线经热缩 1kΩ+2kΩ 分压管一分为二插入 GPIO 35 的 S 与 G 针。',
    classroomAnalogy: '高高拱起留出转头余量的“声呐四色神经桥”，摇头扫描时柔韧跟随绝不扯脱。',
    params: [
      { label: '供电与触发', value: '红 VCC → V(5V) · 黄 Trig → S(GPIO 32 / D4) · 黑 GND → G' },
      { label: 'Echo 回波保护', value: 'UNO 橙线直连 D3；ESP32 经 1kΩ+2kΩ 分压进 GPIO 35 S & G' },
    ],
    reusableInCourses: ['四驱避障漫游车', '超声波雷达扫描云台'],
  },
];

export const ROVER_BOM = [
  { id: 'rb1', qty: '1×', unoText: '激光切割三层透明亚克力底盘套件 — 底板、中层板与后置顶板', focusPartIds: ['bottom-deck', 'middle-deck', 'top-deck'] },
  { id: 'rb2', qty: '4×', unoText: 'TT 减速直流电机（3–6 V，1:48），配 8 片 T 形亚克力支架、8 套 M3×30 螺栓与螺母', focusPartIds: ['tt-motors', 'motor-brackets', 'm3-fasteners'] },
  { id: 'rb3', qty: '4×', unoText: '65 mm 越野橡胶轮胎车轮（双扁防滑轴孔）', focusPartIds: ['wheels-65'] },
  { id: 'rb4', qty: '1×', unoText: 'L9110S 双路 H 桥电机驱动模块 + 双面固定泡棉胶垫', focusPartIds: ['l9110s-driver', 'foam-pad'] },
  {
    id: 'rb5',
    qty: '1×',
    unoText: 'Arduino UNO R3 主控板 + Sensor Shield V5 扩展板 + USB 编程线',
    esp32Text: 'ESP32 DevKit V1（30 针）+ ESP32 30 针扩展底板 + USB 编程线',
    focusPartIds: ['uno-board', 'uno-shield', 'esp32-devkit', 'esp32-shield'],
  },
  { id: 'rb6', qty: '1×', unoText: 'HC-SR04 超声波测距模块 + 双圆孔黑色 L 形云台支架与螺丝', focusPartIds: ['hc-sr04', 'sensor-bracket'] },
  { id: 'rb7', qty: '1×', unoText: 'SG90 微型舵机（含白色单臂尼龙舵盘与固定螺丝）', focusPartIds: ['sg90-servo', 'servo-horn'] },
  { id: 'rb8', qty: '2×', unoText: '18650 Li-ion 带保护板锂电池 + 带引线的 2 节串联电池盒', focusPartIds: ['batteries-18650', 'battery-holder'] },
  {
    id: 'rb9',
    qty: '1×',
    unoText: '拨动开关、10 mm 红色 LED、220 Ω 限流电阻、5 V 有源蜂鸣器',
    esp32Text: '拨动开关、10 mm 红色 LED、5 V 有源蜂鸣器、NPN 三极管 (PN2222A/S8050)、220 Ω、2×1 kΩ 和 2 kΩ 电阻',
    focusPartIds: ['power-switch', 'red-led-10mm', 'resistor-220', 'active-buzzer', 'esp32-divider', 'esp32-npn'],
  },
  { id: 'rb10', qty: '1×', unoText: '带螺丝端子的 DC 圆形插头，5.5 × 2.1 mm', focusPartIds: ['dc-plug'] },
  { id: 'rb11', qty: '1×', unoText: '20 根母对母杜邦线 (15 cm)；红色和黑色连接线；16 个 M3 母对母铜柱 (8×25mm、4×15mm、4×10mm)，32 颗 M3×6mm 螺丝，泡棉垫', focusPartIds: ['dupont-wires-20', 'hookup-wires', 'm3-standoffs', 'm3-fasteners', 'foam-pad'] },
];

export const ROVER_TOOLS = [
  { name: '电烙铁、焊锡', purpose: '焊接电机引线、开关、LED 限流电阻和蜂鸣器引线' },
  { name: '小螺丝刀', purpose: '十字用于全车 M3 螺丝，一字用于驱动板和 DC 插头端子' },
  { name: '斜口钳 / 剥线钳', purpose: '剪断和剥开红黑连接线与杜邦线' },
  { name: '万用表', purpose: '通电前核查 DC 插头内正外负极性与排查短路' },
  { name: 'Li-ion 充电器', purpose: '用于两节 18650 动力锂电池均衡充电' },
  { name: '电脑、Arduino IDE', purpose: '在第 9 步编译上传自检草图与避障固件' },
];

export const ROVER_SAFETY_NOTE =
  '开始前先用正规的 Li-ion 充电器给 18650 电池充电，并务必使用自带过流保护板的电芯：没有保护板的锂电池短路时可瞬间输出几十安培大电流引发烫伤或起火！所有裸露焊点通电前须用热缩管可靠绝缘。';

export const ROVER_WIRING = [
  {
    id: 'rw-led',
    inspectPartId: 'wire-led',
    moduleName: '车头状态红灯 (10mm LED + 220Ω)',
    wireColorLabel: '红 → S · 黑 → G',
    wireHex: '#D82626',
    unoPin: 'D13 (S / G)',
    esp32Pin: 'GPIO 13 (S / G)',
    whyNote: '从车旁工作台拿起预焊好的 LED 粘在左前角泡棉垫上，红线(串 220Ω)垂直推入 S 针，黑线推入同列 G 针。',
    focusPartIds: ['wire-led', 'red-led-10mm', 'resistor-220'],
  },
  {
    id: 'rw-motor-l',
    inspectPartId: 'wire-driver',
    moduleName: 'L9110S 左侧双电机 (A-IA / A-IB)',
    wireColorLabel: '紫 → A-IA · 蓝 → A-IB',
    wireHex: '#6D3CE0',
    unoPin: 'D11 (PWM) / D12',
    esp32Pin: 'GPIO 26 / GPIO 27',
    whyNote: '先将母头水平推入 L9110S 左侧 A-IA/A-IB 弯针，再弧形跨过板边垂直推入主控 S 针（UNO 选 D11 避开 Timer1 冲突）。',
    focusPartIds: ['wire-driver', 'l9110s-driver'],
  },
  {
    id: 'rw-motor-r',
    inspectPartId: 'wire-driver',
    moduleName: 'L9110S 右侧双电机 (B-IA / B-IB)',
    wireColorLabel: '绿 → B-IA · 白 → B-IB',
    wireHex: '#22A559',
    unoPin: 'D5 (PWM) / D6',
    esp32Pin: 'GPIO 33 / GPIO 25',
    whyNote: '同样按“先水平插驱动板弯针、再垂直插扩展板 S 针”顺序连接；ESP32 避开上电抖动脚防开机疯转。',
    focusPartIds: ['wire-driver', 'l9110s-driver'],
  },
  {
    id: 'rw-servo',
    inspectPartId: 'wire-servo',
    moduleName: 'SG90 头部转向舵机 (板下回穿 3P 插头)',
    wireColorLabel: '棕 → G · 红 → V(5V) · 橙 → S',
    wireHex: '#F27D16',
    unoPin: 'A5 (G / V / S)',
    esp32Pin: 'GPIO 23 (G / V / S)',
    whyNote: '从 SG90 右侧护套下穿、在底板上方折叠收纳余线并从右侧回线槽穿出的三色排线，提起 3P 连体黑插头垂直插合 G·V·S！',
    focusPartIds: ['wire-servo', 'sg90-servo', 'servo-horn'],
  },
  {
    id: 'rw-buzzer',
    inspectPartId: 'wire-buzzer',
    moduleName: '顶置 5V 有源蜂鸣器',
    wireColorLabel: '红 → V · 橙 → S · 黑 → G',
    wireHex: '#F27D16',
    unoPin: 'A0 (红S / 黑G)',
    esp32Pin: 'GPIO 21 (V / S / G 经NPN)',
    whyNote: '将工作台预焊好的蜂鸣器粘到顶板前缘：ESP32 红线接 V(5V)，橙线经热缩管内 1kΩ+NPN 接 S21，黑线接 G21。',
    focusPartIds: ['wire-buzzer', 'active-buzzer', 'esp32-npn'],
  },
  {
    id: 'rw-trig',
    inspectPartId: 'wire-sonar',
    moduleName: 'HC-SR04 超声波供电与触发 (VCC / Trig / GND)',
    wireColorLabel: '红 → V(5V) · 黄 → Trig(S) · 黑 → G',
    wireHex: '#EAB308',
    unoPin: 'D4 (V / S) · D2 (G)',
    esp32Pin: 'GPIO 32 (V / S) · 34 (G)',
    whyNote: '先垂直推入倒装 HC-SR04 顶部排针，再高弧度跨回扩展板（留足摇头余量）：红接 V(5V)、黄接 S、黑接就近 G 针。',
    focusPartIds: ['wire-sonar', 'hc-sr04'],
  },
  {
    id: 'rw-echo',
    inspectPartId: 'esp32-divider',
    moduleName: 'HC-SR04 超声波回波脚 (Echo)',
    wireColorLabel: '橙 → 1kΩ/2kΩ 热缩分压 → S(橙) + G(黑)',
    wireHex: '#F27D16',
    unoPin: 'D3 (橙线 5V 直连)',
    esp32Pin: 'GPIO 35 (S 分压 / G 下拉)',
    whyNote: 'ESP32 核心保护：先在车旁将 1kΩ+2kΩ 封装进热缩分压管，再移至右侧将三端分别垂直推入 Echo、S35 与 G35！',
    focusPartIds: ['wire-sonar', 'esp32-divider', 'hc-sr04'],
  },
];

export const ROVER_FLOWCHART_NODES = [
  { id: 'n1', label: '测量距离', fullTitle: '测量前方距离', cat: '开始', type: 'start', cx: 76, cy: 152, explanation: 'HC-SR04 发出 40 kHz 超声波脉冲并测量回波时间（距离 ≈ 微秒 ÷ 58）。超过 30 ms 无回波时按 400 cm 开阔畅通处理。', unoLines: [42, 44], esp32Lines: [51, 53] },
  { id: 'n2', label: '前方畅通？', fullTitle: '前方是否畅通？', cat: '判断', type: 'ask', cx: 196, cy: 152, explanation: '被挡住的意思是：22 cm（STOP_CM）以内有障碍物。若刚转完弯会等待新方向的稳定读数；否则小车继续向前巡航。', unoLines: [46, 47], esp32Lines: [61, 62] },
  { id: 'n3', label: '继续前进', fullTitle: '保持巡航前进', cat: '动作', type: 'do', cx: 196, cy: 50, explanation: '前方 22 cm 内无障碍且距离在正常变化，熄灭红灯，左右四轮以巡航速度平稳直行。', unoLines: [53, 58], esp32Lines: [68, 72] },
  { id: 'n4', label: '停车\nLED 亮 · 蜂鸣', fullTitle: '急停 · 点亮红灯 · 蜂鸣提示', cat: '动作', type: 'do', cx: 318, cy: 152, explanation: '检测到 22 cm 内有障碍！立即切断左右电机停止前进，点亮 10 mm 红色状态灯并短促鸣笛 80 ms。', unoLines: [61, 64], esp32Lines: [75, 78] },
  { id: 'n5', label: '卡住了？', fullTitle: '是否陷入窄波束盲区卡死？', cat: '判断', type: 'ask', cx: 438, cy: 152, explanation: '超声波波束宽约 15°，桌腿或矮木条可能卡住车轮却没挡住声束：若连续 1.5 秒距离变化不超过 2 cm，即判定卡住。', unoLines: [48, 49], esp32Lines: [63, 64] },
  { id: 'n6', label: '后撤', fullTitle: '直线后撤脱困 (600 ms)', cat: '动作', type: 'do', cx: 438, cy: 254, explanation: '确认车身被盲区障碍卡住，双侧电机同步反转倒车 600 ms 拉开空间，随后进入左右扫描选路。', unoLines: [50, 52], esp32Lines: [65, 67] },
  { id: 'n7', label: '先向右看，\n再向左看', fullTitle: '舵机左右扫描测距', cat: '动作', type: 'do', cx: 562, cy: 152, explanation: 'SG90 舵机先把超声波头转到右侧 20° 测距，再转到左侧 160° 测距，最后回正到 90° 中心位。', unoLines: [66, 69], esp32Lines: [80, 83] },
  { id: 'n8', label: '有转弯空间\n吗？', fullTitle: '左右是否有足够转弯空间？', cat: '判断', type: 'ask', cx: 686, cy: 152, explanation: '检查左右两侧至少有一侧距离大于 18 cm（TIGHT_CM），确保车身有足够半径完成原地旋转。', unoLines: [71, 72], esp32Lines: [85, 86] },
  { id: 'n9', label: '倒车，再看', fullTitle: '死胡同倒车退出并重测', cat: '动作', type: 'do', cx: 686, cy: 254, explanation: '左右两侧距离全都小于 18 cm（驶入了狭窄死胡同）！先直线倒退一段退出角落，再重新左右扫描。', unoLines: [73, 75], esp32Lines: [87, 89] },
  { id: 'n10', label: '刚转过\n弯？', fullTitle: '2.5 秒内是否刚转过弯？', cat: '判断', type: 'ask', cx: 810, cy: 152, explanation: '防止在 90° 墙角出现“先右转、再左转”原地乒乓死循环：检查距上一次转弯是否不足 2.5 秒。', unoLines: [77, 79], esp32Lines: [91, 92] },
  { id: 'n11', label: '再朝同一方\n向', fullTitle: '延续上一次方向继续转弯', cat: '动作', type: 'do', cx: 930, cy: 50, explanation: '2.5 秒内连续遇障，强制沿上一次相同的方向再转一次（累计掉头约 180°），彻底驶离墙角。', unoLines: [79, 80], esp32Lines: [91, 92] },
  { id: 'n12', label: '空间更大的\n一侧', fullTitle: '选择更宽敞的一侧', cat: '动作', type: 'do', cx: 930, cy: 152, explanation: '常规独立障碍物：比较刚才右侧 (20°) 与左侧 (160°) 的测距结果，选择距离更大的一边作为转向方向。', unoLines: [81, 83], esp32Lines: [91, 92] },
  { id: 'n13', label: '转弯', fullTitle: '坦克差速原地转弯', cat: '动作', type: 'do', cx: 1048, cy: 152, explanation: '一侧轮组正转、另一侧轮组反转执行 TURN_MS 毫秒原地旋转（约四分之一圈），随后回到开头继续测距巡航。', unoLines: [85, 89], esp32Lines: [94, 99] },
];

export const ROVER_FLOWCHART_EDGES = [
  { from: 'n1', to: 'n2' },
  { from: 'n2', to: 'n5' },
  { from: 'n5', to: 'n3' },
  { from: 'n5', to: 'n6' },
  { from: 'n6', to: 'n7' },
  { from: 'n2', to: 'n4' },
  { from: 'n4', to: 'n7' },
  { from: 'n7', to: 'n8' },
  { from: 'n8', to: 'n9' },
  { from: 'n8', to: 'n10' },
  { from: 'n10', to: 'n11' },
  { from: 'n10', to: 'n12' },
  { from: 'n11', to: 'n13' },
  { from: 'n12', to: 'n13' },
];

export const ROVER_SKETCHES = [
  {
    id: 'uno-test',
    tabTitle: '1 · 接线自检',
    filename: 'rover_wiring_test.ino',
    board: 'uno',
    summary: '上地跑之前必做！把底盘垫高让四轮悬空，打开 115200 串口按 1→7 顺序核验灯、喇叭、舵机左右转头、左右轮正反转与超声波读数。',
    code: `// [四驱漫游车 · 草图 1] 架空七步硬件接线自检程序 (Arduino UNO)
#include <Servo.h>

const int PIN_ECHO = 3, PIN_TRIG = 4;
const int PIN_B_IA = 5, PIN_B_IB = 6;   // 右侧轮组
const int PIN_A_IA = 11, PIN_A_IB = 12; // 左侧轮组 (避开 Servo 占用的 D9/D10)
const int PIN_LED  = 13, PIN_BUZ  = A0, PIN_SERVO = A5;

Servo head;

void driveSide(int ia, int ib, int pwm) {
  if (pwm >= 0) { analogWrite(ia, pwm); digitalWrite(ib, LOW); }
  else          { analogWrite(ia, 255 + pwm); digitalWrite(ib, HIGH); }
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED, OUTPUT); pinMode(PIN_BUZ, OUTPUT);
  pinMode(PIN_TRIG, OUTPUT); pinMode(PIN_ECHO, INPUT);
  pinMode(PIN_A_IA, OUTPUT); pinMode(PIN_A_IB, OUTPUT);
  pinMode(PIN_B_IA, OUTPUT); pinMode(PIN_B_IB, OUTPUT);
  head.attach(PIN_SERVO);

  Serial.println("1) 点亮红灯 + 蜂鸣一声");
  digitalWrite(PIN_LED, HIGH); digitalWrite(PIN_BUZ, HIGH);
  delay(220); digitalWrite(PIN_BUZ, LOW); digitalWrite(PIN_LED, LOW);

  Serial.println("2) 云台舵机：右看(20°) -> 左看(160°) -> 回中(90°)");
  head.write(20); delay(550); head.write(160); delay(550); head.write(90); delay(450);

  Serial.println("3) 左侧两轮前进"); driveSide(PIN_A_IA, PIN_A_IB, 150); delay(800); driveSide(PIN_A_IA, PIN_A_IB, 0); delay(300);
  Serial.println("4) 左侧两轮后退"); driveSide(PIN_A_IA, PIN_A_IB, -150); delay(800); driveSide(PIN_A_IA, PIN_A_IB, 0); delay(300);
  Serial.println("5) 右侧两轮前进"); driveSide(PIN_B_IA, PIN_B_IB, 150); delay(800); driveSide(PIN_B_IA, PIN_B_IB, 0); delay(300);
  Serial.println("6) 右侧两轮后退"); driveSide(PIN_B_IA, PIN_B_IB, -150); delay(800); driveSide(PIN_B_IA, PIN_B_IB, 0);
  Serial.println("7) 开始每 0.5 秒连续打印超声波测距 (cm):");
}

void loop() {
  digitalWrite(PIN_TRIG, LOW); delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  long us = pulseIn(PIN_ECHO, HIGH, 30000);
  float cm = (us == 0) ? 400.0 : (us / 58.0);
  Serial.print("Distance: "); Serial.print(cm, 1); Serial.println(" cm");
  delay(500);
}`,
  },
  {
    id: 'uno-main',
    tabTitle: '2 · 自动避障主程序',
    filename: 'rover_obstacle_uno.ino',
    board: 'uno',
    summary: '完整 13 节点自主避障算法：含 22cm 遇障急停、左右摇头测距、1.5s 盲区防卡死后撤，以及 2.5s 同向记忆防墙角乒乓死循环。',
    code: `// [四驱漫游车 · 草图 2] 自主摇头扫描避障主程序 (Arduino UNO)
#include <Servo.h>

const int PIN_ECHO = 3, PIN_TRIG = 4;
const int PIN_B_IA = 5, PIN_B_IB = 6;
const int PIN_A_IA = 11, PIN_A_IB = 12;
const int PIN_LED  = 13, PIN_BUZ  = A0, PIN_SERVO = A5;

const int CRUISE = 135, SPIN = 165, TURN_MS = 410;
const float STOP_CM = 22.0, TIGHT_CM = 18.0;

Servo head;
float lastCm = 400.0;
unsigned long lastMoveChangeMs = 0, lastTurnMs = 0;
int lastTurnDir = 1; // 1:右转, -1:左转

float readCm() {
  digitalWrite(PIN_TRIG, LOW); delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  long us = pulseIn(PIN_ECHO, HIGH, 30000);
  return (us == 0) ? 400.0 : (us / 58.0);
}

void drive(int leftPwm, int rightPwm) {
  analogWrite(PIN_A_IA, leftPwm >= 0 ? leftPwm : 255 + leftPwm);
  digitalWrite(PIN_A_IB, leftPwm >= 0 ? LOW : HIGH);
  analogWrite(PIN_B_IA, rightPwm >= 0 ? rightPwm : 255 + rightPwm);
  digitalWrite(PIN_B_IB, rightPwm >= 0 ? LOW : HIGH);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED, OUTPUT); pinMode(PIN_BUZ, OUTPUT);
  pinMode(PIN_TRIG, OUTPUT); pinMode(PIN_ECHO, INPUT);
  head.attach(PIN_SERVO); head.write(90);
  delay(2000); // 上电静置 2 秒方便放稳到地面
  lastMoveChangeMs = millis();
}

void loop() {
  // 1. 测量正前方超声波距离
  float d = readCm();
  if (fabs(d - lastCm) > 2.0) { lastCm = d; lastMoveChangeMs = millis(); }

  // 2. 判断前方是否畅通 (>= 22 cm)
  if (d >= STOP_CM) {
    // 5. 盲区防卡死检查：连续 1.5 秒读数几乎不变则后撤脱困
    if (millis() - lastMoveChangeMs > 1500) {
      drive(-CRUISE, -CRUISE); delay(600); drive(0, 0);
      lastMoveChangeMs = millis();
    } else {
      // 3. 保持正常巡航前进
      digitalWrite(PIN_LED, LOW);
      drive(CRUISE, CRUISE);
      delay(45);
      return;
    }
  }

  // 4. 遇障急停 · 点亮红灯 · 短鸣提示
  drive(0, 0);
  digitalWrite(PIN_LED, HIGH);
  digitalWrite(PIN_BUZ, HIGH); delay(90); digitalWrite(PIN_BUZ, LOW);

  // 7. 云台先向右看 (20°)，再向左看 (160°)，最后回正 (90°)
  head.write(20);  delay(360); float rightCm = readCm();
  head.write(160); delay(420); float leftCm  = readCm();
  head.write(90);  delay(260);

  // 8-9. 若左右都不足 18 cm（死胡同），先直线倒车退出再重新评估
  if (rightCm < TIGHT_CM && leftCm < TIGHT_CM) {
    drive(-CRUISE, -CRUISE); delay(620); drive(0, 0);
    return;
  }

  // 10-12. 2.5 秒内连续转弯则保持同向逃离墙角；否则选更宽敞的一侧
  int dir = 1;
  if (millis() - lastTurnMs < 2500) {
    dir = lastTurnDir;
  } else {
    dir = (rightCm >= leftCm) ? 1 : -1;
  }

  // 13. 坦克差速原地旋转 TURN_MS 毫秒
  drive(dir * SPIN, -dir * SPIN);
  delay(TURN_MS);
  drive(0, 0);
  lastTurnDir = dir; lastTurnMs = millis(); lastMoveChangeMs = millis();
}`,
  },
  {
    id: 'esp32-main',
    tabTitle: 'ESP32 · Wi-Fi 遥控与自动避障固件',
    filename: 'rover_esp32_wifi.ino',
    board: 'esp32',
    summary: '适配 arduino-esp32 3.x：自建 Wi-Fi 热点与 81 端口 WebSocket，内置 700ms 断连急停保护、10Hz 实时距离遥测及同源非阻塞避障状态机。',
    code: `// [四驱漫游车 · ESP32 固件] Wi-Fi WebSocket 遥控 + 自主避障 (arduino-esp32 3.x)
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <ArduinoJson.h>

const int PIN_LED = 13, PIN_BUZ = 21, PIN_SERVO = 23;
const int PIN_A_IA = 26, PIN_A_IB = 27; // 左轮组
const int PIN_B_IA = 33, PIN_B_IB = 25; // 右轮组
const int PIN_TRIG = 32, PIN_ECHO = 35; // Echo 经 1k+2k 分压进只读脚 GPIO 35

WebSocketsServer ws(81);
String runMode = "manual"; // manual | auto | stop
int speedPct = 70;
unsigned long lastCmdMs = 0, lastTeleMs = 0, lastTurnMs = 0, stuckRefMs = 0;
float lastCm = 400.0;
int lastTurnDir = 1;

void servoWrite(int deg) {
  int us = map(constrain(deg, 0, 180), 0, 180, 500, 2400);
  ledcWrite(PIN_SERVO, (us * 16384) / 20000);
}

void drivePct(int l, int r) {
  int lp = map(abs(l), 0, 100, 0, 210), rp = map(abs(r), 0, 100, 0, 210);
  ledcWrite(PIN_A_IA, l >= 0 ? lp : 255 - lp); digitalWrite(PIN_A_IB, l >= 0 ? LOW : HIGH);
  ledcWrite(PIN_B_IA, r >= 0 ? rp : 255 - rp); digitalWrite(PIN_B_IB, r >= 0 ? LOW : HIGH);
}

float readCm() {
  digitalWrite(PIN_TRIG, LOW); delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  long us = pulseIn(PIN_ECHO, HIGH, 28000);
  return (us == 0) ? 400.0 : (us / 58.0);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED, OUTPUT); pinMode(PIN_BUZ, OUTPUT);
  pinMode(PIN_A_IB, OUTPUT); pinMode(PIN_B_IB, OUTPUT);
  pinMode(PIN_TRIG, OUTPUT); pinMode(PIN_ECHO, INPUT);
  ledcAttach(PIN_A_IA, 1000, 8); ledcAttach(PIN_B_IA, 1000, 8);
  ledcAttach(PIN_SERVO, 50, 14); servoWrite(90);

  WiFi.softAP("RoverClass-AP", "drive1234");
  ws.begin();
}

void loop() {
  ws.loop();
  // 1. 实时读取超声波前方距离
  float d = readCm();
  if (fabs(d - lastCm) > 2.0) { lastCm = d; stuckRefMs = millis(); }

  if (runMode == "manual") {
    if (millis() - lastCmdMs > 700) drivePct(0, 0); // 700ms 失联自动急停保护
    return;
  }
  if (runMode == "stop") { drivePct(0, 0); return; }

  // 2. 自动避障模式：前方 >= 22 cm 畅通判断
  if (d >= 22.0) {
    // 5-6. 1.5s 盲区卡死后撤检测
    if (millis() - stuckRefMs > 1500) {
      drivePct(-speedPct, -speedPct); delay(600); drivePct(0, 0);
      stuckRefMs = millis();
    } else {
      // 3. 巡航前进
      digitalWrite(PIN_LED, LOW);
      drivePct(speedPct, speedPct);
      return;
    }
  }

  // 4. 遇障急停 · 红灯 · NPN 三极管驱动蜂鸣器
  drivePct(0, 0);
  digitalWrite(PIN_LED, HIGH);
  digitalWrite(PIN_BUZ, HIGH); delay(80); digitalWrite(PIN_BUZ, LOW);

  // 7. 左右转头扫描
  servoWrite(20);  delay(350); float rCm = readCm();
  servoWrite(160); delay(400); float lCm = readCm();
  servoWrite(90);  delay(250);

  // 8-9. 狭窄死胡同 (<18 cm) 先倒车退出
  if (rCm < 18.0 && lCm < 18.0) {
    drivePct(-speedPct, -speedPct); delay(600); drivePct(0, 0);
    return;
  }

  // 10-12. 防墙角左右往复记忆 + 择宽转向
  int dir = (millis() - lastTurnMs < 2500) ? lastTurnDir : ((rCm >= lCm) ? 1 : -1);

  // 13. 原地差速转弯
  int turnV = (speedPct * 4) / 5;
  drivePct(dir * turnV, -dir * turnV);
  delay(600);
  drivePct(0, 0);
  lastTurnDir = dir; lastTurnMs = millis(); stuckRefMs = millis();
}`,
  },
];

export const ROVER_TROUBLESHOOTING = [
  { symptom: '自检时某一侧两个轮子同时往后倒转？', causeAndFix: '把 L9110S 对应那一路（MOTOR-A 或 MOTOR-B）蓝色螺丝端子里的红线与黑线对调拧紧即可纠正方向。' },
  { symptom: '同一侧的前轮和后轮转向相反、互相较劲？', causeAndFix: '说明其中一颗电机的红线没焊在内侧焊片上，拆开把反转那颗电机的引线从端子里换向重并即可。' },
  { symptom: '电机刚起步瞬间，UNO 或 ESP32 突然断电重启？', causeAndFix: '4 颗电机同时启动的瞬态电流拉低了电池电压：先确认 18650 电量高于 7.2V，也可在扩展板 5V 与 GND 间并联一颗 470–1000µF 电解电容缓冲。' },
  { symptom: '超声波串口打印距离一直恒为 0.0 cm 或 400 cm？', causeAndFix: '核对倒装后的 HC-SR04 正面左起引脚顺序应为 GND · Echo · Trig · VCC；ESP32 模式请检查 1kΩ/2kΩ 分压节点是否接触良好。' },
  { symptom: '车轮在粗糙地毯上原地转弯只嗡嗡响转不动？', causeAndFix: '四驱差速转弯横向摩擦阻力较大，可在代码里把 SPIN 调高到 190（或在第 10 步把速度滑块拉到 85% 以上）。' },
  { symptom: '[ESP32] 在线上 HTTPS 网页里连不上真实小车 ws://192.168.4.1:81/？', causeAndFix: '现代浏览器禁止 HTTPS 页面发起明文 ws:// 局域网连接；在本地电脑用 http://127.0.0.1:5188 打开本页即可直连真车热点！', boardOnly: 'esp32' },
];

export const ROVER_LESSONS = [
  {
    stepNumber: 1,
    hash: '#parts',
    shortTitle: '零件',
    phaseLabel: '准备 · 第 1 步，共 10 步',
    title: '准备零件',
    freePreview: true,
    intro: '造出一台带“左右摇头超声波视觉”的四轮避障漫游车所需的全部 27 类独立散件已按工业摆台标准平铺在切割垫上。悬停右侧清单可在垫上定位对应部件，直接悬停或点击任意 3D 零件可检视物理构造、规格参数与工作原理。',
    cautionNote: ROVER_SAFETY_NOTE,
    teacherScript: [
      { text: '欢迎来到四驱漫游车基准实训课！切割垫上已经按未组装出厂态逐件铺好了全部散件：上方是三块激光切割高透亚克力层板。', focusPartIds: ['bottom-deck', 'middle-deck', 'top-deck'] },
      { text: '左侧与中央是四颗双扁轴减速电机、八片 T 形透明支架、M3 长短螺栓组、越野车轮，以及分离平铺的扩展底板与核心主控板。', focusPartIds: ['tt-motors', 'motor-brackets', 'm3-fasteners', 'wheels-65', 'esp32-shield', 'esp32-devkit', 'uno-board', 'uno-shield'] },
      { text: '右侧与前排则是超声波传感器、双圆孔支架、舵机、空电池盒、两节带白色绝缘圈的 18650 锂电、色环电阻与二十根杜邦排线。点击任意零件看看吧！', focusPartIds: ['hc-sr04', 'sensor-bracket', 'sg90-servo', 'battery-holder', 'batteries-18650', 'dupont-wires-20'] },
    ],
  },
  {
    stepNumber: 2,
    hash: '#motors',
    shortTitle: '电机',
    phaseLabel: '组装 · 第 2 步，共 10 步',
    title: '电机与车轮',
    freePreview: true,
    intro: '每颗 TT 电机都带 1:48 减速齿轮箱。同侧前后两轮始终并联同速旋转，整车依靠左右两侧轮组的速度差与正反转实现坦克式原地转向。',
    neededItems: {
      uno: ['1× 底板', '4× TT 减速电机', '8× T 形亚克力电机支架', '8× M3 × 30 螺栓和螺母', '4× 车轮，65 mm'],
    },
    actions: [
      { id: 'rm2-1', text: '将四颗电机摆在底板四角卡位上（白色扁轴朝外、尾部电机铁壳朝向车身中线）。给每颗电机焊上 15 cm 引线：红线统一焊在靠近车身中心的内侧焊片，黑线焊在靠近车轮的外侧焊片，将 8 根引线在底板中央笔直归拢竖起。', focusPartIds: ['tt-motors', 'hookup-wires', 'bottom-deck'] },
      { id: 'rm2-2', text: '从底板下方将内侧 T 形亚克力支架向上穿出底板窄槽，外侧支架卡入底板边缘缺口；把两颗 M3×30 长螺栓从外向内穿过双支架与电机孔，拧上螺母锁紧。', focusPartIds: ['motor-brackets', 'm3-fasteners', 'tt-motors'] },
      { id: 'rm2-3', text: '对准电机轴上的双平面扁口，将四只 65 mm 橡胶车轮垂直压入轴上。', focusPartIds: ['wheels-65'] },
    ],
    cautionNote: '为什么红线都焊在内侧焊片，第 4 步就能直接红并红？因为同侧前后电机是面对面镜像安装的，内侧焊片恰好极性同向！电机铜焊片很薄，建议用胶带把引线贴在电机壳上防拉扯断裂；8 根线竖在正中是为了下一步直接套入中层板长槽。',
    teacherScript: [
      { text: '第二步安装动力底盘。注意观察底板正中央那束笔直竖起来的八根红黑电机线！', focusPartIds: ['tt-motors', 'hookup-wires', 'bottom-deck'] },
      { text: '用透明 T 形亚克力支架和长螺栓把四颗电机夹紧在底板上，再压上带防滑扁孔的 65 毫米越野橡胶轮。', focusPartIds: ['motor-brackets', 'wheels-65'] },
    ],
  },
  {
    stepNumber: 3,
    hash: '#decks',
    shortTitle: '层板',
    phaseLabel: '组装 · 第 3 步，共 10 步',
    title: '叠装层板',
    freePreview: true,
    intro: '8 根 25 mm 六角黄铜铜柱将中层板架高到底板上方 25 mm，正好跨过 22 mm 高的电机齿轮箱，为上层电路提供平整洁净的安装平台。',
    neededItems: {
      uno: ['1× 中层板', '8× M3 × 25 mm 铜柱', '4× M3 × 10 mm 铜柱（用于控制板）', '4× M3 × 15 mm 铜柱（用于顶板）', '24× M3 × 6 mm 螺丝'],
    },
    actions: [
      { id: 'rm3-1', text: '将左右两侧共 8 根 25 mm 长铜柱拧在底板边缘孔位上（M3×6 螺丝从底板下方穿入拧紧）。', focusPartIds: ['m3-standoffs', 'bottom-deck'] },
      { id: 'rm3-2', text: '在把中层板盖上去之前（趁底部还不挡手），先在中层板中部拧好 4 根 10 mm 控制板短铜柱，并在车尾四角拧好 4 根 15 mm 顶板铜柱。', focusPartIds: ['middle-deck', 'm3-standoffs'] },
      { id: 'rm3-3', text: '将中层板平放落位到 8 根 25 mm 铜柱顶上，让中央竖起的 8 根电机引线顺畅穿出中层板椭圆长槽，拧上顶面 8 颗 M3×6 螺丝。', focusPartIds: ['middle-deck', 'hookup-wires'] },
    ],
    cautionNote: '激光切割亚克力板刚性强但偏脆，螺丝拧到贴合吃力即可，切勿大力死拧以免孔周炸裂。',
    teacherScript: [
      { text: '第三步叠装二楼中层板。先竖起八根 25 毫米黄铜长铜柱，同时提前在中层板上装好控制板和顶板用的短铜柱。', focusPartIds: ['m3-standoffs', 'middle-deck'] },
      { text: '放下中层板时，让刚才竖好的八根红黑电机引线正好从中央椭圆槽里穿上来，整洁又不缠车轮！', focusPartIds: ['middle-deck'] },
    ],
  },
  {
    stepNumber: 4,
    hash: '#driver',
    shortTitle: '驱动板',
    phaseLabel: '组装 · 第 4 步，共 10 步',
    title: '安装电机驱动板',
    freePreview: true,
    intro: '单片机引脚安全输出仅约 20 mA，而单侧两颗 TT 电机行驶就需要数百毫安、堵转超 1 A。L9110S 内部双 H 桥负责安全切换电池大电流并控制正反转。',
    neededItems: {
      uno: ['1× L9110S 双路电机驱动模块', '1× 双面泡棉胶垫'],
    },
    actions: [
      { id: 'rm4-1', text: '用双面泡棉垫将 L9110S 驱动板贴在中层板前部偏左位置（控制板铜柱前方）：6 针控制排针朝向车身左外缘，蓝色螺丝端子朝向车身中线。', focusPartIds: ['l9110s-driver', 'foam-pad'] },
      { id: 'rm4-2', text: '将穿出长槽的电机线贴板理顺：左侧前后两电机的红线拧成一股、黑线拧成一股接入 MOTOR-A 端子；右侧两电机同理并股接入 MOTOR-B 端子。', focusPartIds: ['l9110s-driver', 'hookup-wires'] },
    ],
    cautionNote: '此时无需纠结同一端子里红黑左右顺序——第 9 步架空自检程序会逐侧点名试转，哪侧反了对调那两颗端子螺丝即可。L9110S 单路持续 800mA，切勿按住车轮长时间强行堵转。',
    teacherScript: [
      { text: '第四步贴装红色 L9110S 双 H 桥驱动板，把穿出椭圆槽的左、右两组电机线分别并股拧进蓝色螺丝端子台。', focusPartIds: ['l9110s-driver'] },
    ],
  },
  {
    stepNumber: 5,
    hash: '#controller',
    shortTitle: '控制板',
    phaseLabel: '组装 · 第 5 步，共 10 步',
    title: '安装 Arduino UNO',
    esp32Title: '安装 ESP32',
    freePreview: false,
    intro: 'Arduino UNO（ATmega328P，5V 逻辑）运行你的避障程序。叠插 Sensor Shield V5 后为每个引脚扩展出独立的 G / V / S 排针，解决原板只有 1 个 5V 口不够传感器与舵机共用的痛点。',
    esp32Intro: 'ESP32（双核 240MHz，3.3V 逻辑，自带 Wi-Fi）既能跑自主避障，又能开启无线热点让你在网页里直接遥控真车。30 针扩展底板自带稳压 DC 圆口与全排 G / V / S 插针。',
    neededItems: {
      uno: ['1× Arduino UNO R3', '1× Sensor Shield V5', '4× M3 × 6 mm 螺丝'],
      esp32: ['1× ESP32 DevKit V1（30 针）', '1× ESP32 扩展底板（30 针）', '4× M3 × 6 mm 螺丝'],
    },
    actions: [
      { id: 'rm5-1', text: '将 Arduino UNO 拧在驱动板后方的 4 根 10 mm 铜柱上，使 USB 方口与黑色 DC 电源圆口统一朝向车身左侧。', esp32Text: '把 30 针扩展底板拧到驱动板后面的四个 10 mm 铜柱上（4 颗 M3×6 螺丝压紧四角银环孔），使黑色 DC 插座朝向车身左侧。', focusPartIds: ['uno-board', 'esp32-shield', 'm3-fasteners'] },
      { id: 'rm5-2', text: '对准每一根排针将 Sensor Shield V5 垂直压入 UNO 插座，保留板载 SEL 跳线帽使 V 排针取用 5V。', esp32Text: '把 ESP32 DevKit V1 垂直插进中央两排黑色 15P 插座，让每个引脚名与插座旁丝印严格对齐（错位一格会把电源接到错误引脚）。', focusPartIds: ['uno-shield', 'esp32-devkit'] },
      { id: 'rm5-3', boardOnly: 'esp32', text: '把扩展板 V 引脚电源跳线帽设为 5 V，因为 SG90 舵机、HC-SR04 超声波与有源蜂鸣器均需要 5 V 供电。', focusPartIds: ['esp32-shield'] },
    ],
    cautionNote: 'UNO 信号脚原生 5V，舵机与 HC-SR04 可直连盾板。你可随时点击页面右上角切换【Arduino UNO / ESP32】对比双主控差异。',
    esp32CautionNote: '关键提醒：虽然扩展板 V 供电排针设为了 5V（供舵机、超声波与蜂鸣器），但 ESP32 自身的 GPIO 信号脚是 3.3V 且不耐 5V 高压，因此第 8 步必须在超声波 Echo 线上加分压电阻！',
    teacherScript: [
      { text: '第五步安装行车大脑控制板。拧在四根 10 毫米短铜柱上，再将上层扩展板或核心板精准垂直对位插合。', focusPartIds: ['uno-board', 'uno-shield', 'esp32-shield', 'esp32-devkit'] },
    ],
  },
  {
    stepNumber: 6,
    hash: '#sensor',
    shortTitle: '传感器',
    phaseLabel: '组装 · 第 6 步，共 10 步',
    title: '传感器头',
    freePreview: false,
    intro: 'HC-SR04 发射 40 kHz 超声波测量回波时间：距离(cm) ≈ 回波微秒(µs) ÷ 58，波束张角约 15°。架在 SG90 微型舵机上后，小车转弯前就能先左右张望。',
    neededItems: {
      uno: ['1× SG90 微型舵机、白色单臂舵盘与螺丝', '1× HC-SR04 黑色云台支架与螺丝', '1× HC-SR04 超声波测距传感器'],
    },
    actions: [
      { id: 'rm6-1', text: '把 SG90 舵机摆在车头矩形孔上方（输出花键轴朝上居中），将舵机排线从前孔穿到板下、再从后侧小槽穿回控制板旁，余线藏在板下远离车轴，拧紧舵机双耳螺丝。', focusPartIds: ['sg90-servo', 'middle-deck'] },
      { id: 'rm6-2', text: '确保舵机处于 90° 居中位，将白色单臂舵盘正朝车头前方压入输出轴并锁紧中心小螺丝。', focusPartIds: ['servo-horn'] },
      { id: 'rm6-3', text: '将黑色双圆孔 L 形支架端正拧在舵盘上，竖直面朝正前方。', focusPartIds: ['sensor-bracket'] },
      { id: 'rm6-4', text: '将 HC-SR04 倒置（4 根镀金排针朝上！）卡入支架双圆孔并锁紧，使杜邦线从顶部引出，左右摇头时绝不缠绕舵机底座。', focusPartIds: ['hc-sr04'] },
    ],
    cautionNote: '切勿徒手强拧舵机轴以免崩坏内部塑料齿轮！可先接上第 9 步固件让代码自动归中 90° 再压舵盘。注意倒装后正视车头时，超声波顶部排针从左到右依次为：GND · Echo · Trig · VCC。',
    teacherScript: [
      { text: '第六步在车头装上能 180 度左右张望的超声波云台头。注意把 HC-SR04 排针朝上倒着卡进双孔黑支架，这样摇头时排线永远不会卡住舵机！', focusPartIds: ['sg90-servo', 'servo-horn', 'sensor-bracket', 'hc-sr04'] },
    ],
  },
  {
    stepNumber: 7,
    hash: '#power',
    shortTitle: '电源',
    phaseLabel: '组装 · 第 7 步，共 10 步',
    title: '电源与外设焊接',
    freePreview: false,
    intro: '两节 18650 串联输出 7.4V（满电 8.4V）。总开关控制正极通断，电源线在绿色螺丝端子 DC 插头处一分为二，同时直接供给控制板 DC 座与 L9110S 驱动板（严禁从主控 5V 脚给电机取电！）。',
    neededItems: {
      uno: [
        '1× 顶板 + 4 颗 M3 × 6 mm 螺丝',
        '1× 带引线的 2 × 18650 电池盒，2 节电池',
        '1× 拨动开关',
        '1× 带螺丝端子的 DC 圆形插头（中心 +）',
        '1× 10 mm 红色 LED + 220 Ω 电阻',
        '1× 5 V 有源蜂鸣器',
        '1× 泡棉胶带、热缩管、要剪开的 4 根杜邦线：2 红、2 黑',
      ],
      esp32: [
        '1× 顶板 + 4 颗 M3 × 6 mm 螺丝',
        '1× 带引线的 2 × 18650 电池盒，2 节电池',
        '1× 拨动开关',
        '1× 带螺丝端子的 DC 圆形插头（中心 +）',
        '1× 10 mm 红色 LED + 220 Ω 电阻',
        '1× 5 V 有源蜂鸣器、NPN 三极管 + 1 kΩ 电阻',
        '1× 泡棉胶带、热缩管、要剪开的 5 根杜邦线：2 红、2 黑、1 橙',
      ],
    },
    actions: [
      { id: 'rm7-1', text: '把顶板放到车尾四个 15 mm 铜柱上，用最后 4 颗 M3 × 6 mm 螺丝拧紧。', focusPartIds: ['top-deck', 'm3-standoffs', 'm3-fasteners'] },
      { id: 'rm7-2', text: '在工作台上把电池盒红线在距盒约 2 cm 处剪断：电池盒端焊到拨动开关外侧脚，剪下的 10 cm 红线焊到开关中间公共脚并缩好热缩管。', focusPartIds: ['battery-holder', 'power-switch'] },
      { id: 'rm7-3', text: '把空电池盒粘在顶板中央（黑线从顶板左缘圆孔穿下沿中层板前引），拨动开关侧贴在顶板左边缘（拨杆朝外），红黑线停在控制板左侧 DC 插座旁。', focusPartIds: ['battery-holder', 'power-switch', 'top-deck'] },
      { id: 'rm7-4', text: '剪断一红一黑杜邦线（留 11–12.5 cm 带母头长段），母头分别插上 L9110S 驱动板的 VCC（红）与 GND（黑）针，裸线端沿中层板左缘引到 DC 插座旁。', focusPartIds: ['l9110s-driver', 'dupont-wires-20'] },
      { id: 'rm7-5', text: '把四根裸线头剥出 5 mm：两根红线并压进绿色端子 DC 插头 + 螺丝下，两根黑线并压进 − 螺丝下，将 DC 插头推入控制板左侧 DC 插座（+ 面朝上）。', focusPartIds: ['dc-plug'] },
      { id: 'rm7-6', text: '在车旁工作台面上，把 220 Ω 电阻串联焊在 10 mm 红 LED 长脚(+)上；剪半一红一黑杜邦线，红半段焊电阻另一端、黑半段焊 LED 短脚(−)，缩好热缩管留待第 8 步上车。', focusPartIds: ['red-led-10mm', 'resistor-220'] },
      {
        id: 'rm7-7',
        text: '在车旁工作台面上把有源蜂鸣器两脚压平，另半根红线焊 + 脚、另半根黑线焊 − 脚，留待第 8 步粘上顶板。',
        esp32Text: '在车旁台面上把蜂鸣器两脚压平，红半线焊 + 脚；NPN 三极管集电极焊 − 脚、基极串 1 kΩ 电阻接半根橙色杜邦线、发射极接黑半线，套上黑色热缩管收缩绝缘。',
        focusPartIds: ['active-buzzer', 'esp32-npn'],
      },
      { id: 'rm7-8', text: '检查无任何裸露焊点相碰且开关处于断开位置，按盒内 + 极标记装入两节蓝色 18650 电池；短拨开关，确认控制板与驱动板电源灯均正常亮起。', focusPartIds: ['batteries-18650', 'battery-holder'] },
    ],
    cautionNote: '当双节电池组电压跌破约 7.0V 时请及时取下充电，否则主控板载稳压器将无法维持稳定 5V 输出。',
    teacherScript: [
      { text: '第七步安装三楼顶板和双节 18650 动力电池组。重点看左侧那颗绿色端子 DC 插头：电池电流在这里直接分一路给电机驱动板，大电流绝不经过单片机稳压芯片！', focusPartIds: ['top-deck', 'battery-holder', 'batteries-18650', 'dc-plug'] },
    ],
  },
  {
    stepNumber: 8,
    hash: '#wiring',
    shortTitle: '接线',
    phaseLabel: '组装 · 第 8 步，共 10 步',
    title: '连接导线',
    freePreview: false,
    intro: '将 10mm 红色 LED 粘在控制板左前角、有源蜂鸣器粘在顶板前缘，对照下方引脚表接齐全部信号杜邦线（悬停右侧表格任意一行可在工作台上单独高亮对应线束）。',
    cautionNote: 'UNO 选脚核心：Servo 库独占 Timer1 会关闭 D9/D10 的 PWM，因此电机调速必须接在仍受 Timer0/Timer2 支持的 D5 与 D11 上！',
    esp32CautionNote: 'ESP32 三大硬件要点：① Echo 经 1kΩ+2kΩ 分压降至 3.33V 进纯输入脚 GPIO 35；② 蜂鸣器由 5V 供电经 NPN 三极管由 GPIO 21 控制；③ 电机输出脚全部避开上电抖动 Strapping 引脚。',
    teacherScript: [
      { text: '第八步连接全车七组彩色信号排线。把鼠标移到右边引脚表的每一行上，3D 车身里对应的那根带黑杜邦头的信号线就会高亮显示。', focusPartIds: ['uno-shield', 'esp32-shield', 'hc-sr04', 'dupont-wires-20'] },
    ],
  },
  {
    stepNumber: 9,
    hash: '#code',
    shortTitle: '代码',
    phaseLabel: '编程 · 第 9 步，共 10 步',
    title: '上传代码',
    freePreview: false,
    intro: '先垫高底盘让四轮悬空，上传【接线自检】逐项确认转向与测距；无误后再刷入【自动避障主程序】。点击画面右下角展开 13 节点程序流程图，点任意节点可同步高亮右侧对应 C++ 源码行！',
    actions: [
      { id: 'rm9-1', text: '用盒子把小车底板垫高使四轮悬空，连接 USB 在 Arduino IDE 选择 Arduino UNO，上传草图 1 并打开 115200 串口核对 7 步自检动作。', esp32Text: '在 Arduino IDE 安装 arduino-esp32 3.x、WebSockets 与 ArduinoJson 7 库，垫高小车四轮后编译上传 ESP32 固件。', focusPartIds: ['uno-board', 'esp32-devkit'] },
      { id: 'rm9-2', text: '若有车轮反转按下方排错表调换端子线，随后上传草图 2【自动避障主程序】，拔掉 USB 放到空旷地面拨开电源开关，静候 2 秒自动出发！', esp32Text: '电脑连上小车热点 "RoverClass-AP"（密码 drive1234），可在下一步【设置 → 真实小车】无线接管，也可直接切换自动避障模式。', focusPartIds: ['uno-board', 'esp32-devkit'] },
      { id: 'rm9-3', text: '根据自家地板摩擦系数微调代码中的 TURN_MS 参数，使每次原地转向恰好约 90° 四分之一圈。', focusPartIds: ['wheels-65'] },
    ],
    cautionNote: '算法细节：当车头正对超过 4 米的开阔空间无回波时，pulseIn 超时返回 0，代码会将其映射为 400 cm（视为畅通）；1.5s 距离不变防卡死与 2.5s 同向转向记忆能让小车轻松逃出桌腿盲区和 90° 墙角。',
    teacherScript: [
      { text: '第九步烧录行车代码。点击右下角的十三节点决策流程图，每一个菱形判断都会直接帮你定位到右边真实的 C++ 代码行！', focusPartIds: ['uno-board', 'esp32-devkit'] },
    ],
  },
  {
    stepNumber: 10,
    hash: '#drive',
    shortTitle: '驾驶',
    phaseLabel: '模拟 · 第 10 步，共 10 步',
    title: '开起来',
    freePreview: false,
    intro: '这辆虚拟小车搭载了与第 9 步完全一致的零件与避障状态机！先用 W A S D 手动开两圈，再切到【自动】模式看它遇障亮红灯鸣叫、左右摇头测距并自动择宽转弯；点击左下角小地图铅笔图标还能自由编辑场地障碍物！',
    cautionNote: '快捷键一览：W A S D / 方向键驾驶 · 空格急停 · 数字 1/2/3 切换手动/自动/停止 · L 开关红灯 · B 鸣笛 · C 切换车尾追随视角。',
    teacherScript: [
      { text: '最后一步，欢迎来到 3 乘 3 米激光雷达测试场！点击切换到自动模式，亲眼看着车头红色超声波束扫到纸箱后停车亮灯、左右扭头测距并漂亮地绕开障碍，右下角流程图还会实时跟着跳动！', focusPartIds: ['hc-sr04', 'wheels-65'] },
    ],
  },
];

export const INITIAL_ARENA_OBSTACLES = [
  { id: 'obs-1', kind: 'box', name: '纸箱 A', x: -0.04, z: -0.32, w: 0.28, d: 0.22, h: 0.16, rotDeg: 0, color: '#D8B382' },
  { id: 'obs-2', kind: 'wood', name: '木块 B', x: -0.58, z: -0.68, w: 0.30, d: 0.16, h: 0.14, rotDeg: 32, color: '#DFC092' },
  { id: 'obs-3', kind: 'box', name: '纸箱 C', x: 0.72, z: -0.22, w: 0.28, d: 0.24, h: 0.16, rotDeg: -26, color: '#D8B382' },
  { id: 'obs-4', kind: 'pot', name: '花盆 D', x: 0.68, z: -0.92, r: 0.10, h: 0.17, rotDeg: 0, color: '#D97745' },
  { id: 'obs-5', kind: 'can', name: '铁罐 E', x: 0.42, z: 0.45, r: 0.09, h: 0.16, rotDeg: 0, color: '#7DA9D6' },
  { id: 'obs-6', kind: 'wood', name: '长木条 F', x: -0.92, z: 0.22, w: 0.08, d: 0.56, h: 0.12, rotDeg: -14, color: '#DFC092' },
  { id: 'obs-7', kind: 'box', name: '纸箱 G', x: -0.36, z: 0.78, w: 0.26, d: 0.22, h: 0.15, rotDeg: 18, color: '#D8B382' },
  { id: 'obs-8', kind: 'wood', name: '木块 H', x: 0.18, z: -0.98, w: 0.34, d: 0.14, h: 0.13, rotDeg: 4, color: '#DFC092' },
];
