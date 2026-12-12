# Maker Classroom 3D · 智造课堂（3D 互动硬件教学引擎 v5.0）

纯浏览器原生运行（ES Modules + Three.js 程序化几何建模，**零外部 `.glb` 模型阻塞、秒级加载**）的工业级 **3D 互动硬件装配、连续排线与物理闭环仿真课程平台**。支持顶部一键切换 **`Arduino UNO`** 与 **`ESP32`** 双主控架构，学习者无需购买实体散件即可在网页完成零件认知、3D 分步组装、逐针排线、流程图-代码行级联动及通电物理实验。

---

## 一、 已内置三门完整 10 步制 3D 互动课程

| 课程编号 | 课程名称 | 入口页面 | 核心硬件模块与物理仿真亮点 |
| :---: | :--- | :--- | :--- |
| **基准课** | **四驱超声波避障漫游车** | `index.html` | 双主控（UNO+Shield / ESP32+分压+NPN）、SG90 云台穿孔折叠走线、L9110S 差速驱动、13 节点避障流程图、`3×3 m` 自定义障碍物驾驶场 |
| **第 01 课** | **家用智能恒湿加湿器 v5.0** | `humidifier.html` | 双层光学倒角亚克力储水舱、`113 kHz` 压电微孔雾化片、MOSFET 驱动、DHT11 施密特迟滞恒湿（`48%–55% RH`）、双针水位防干烧探头、实时水雾粒子实验室 |
| **第 02 课** | **桌面智能风力发电机（风车储能测功站 v5.0）** | `windmill.html` | `140 mm` 四柱黄铜桁架塔筒、`RF-500` 微风发电机、NACA 扭转三桨叶动态变桨失速保护（`18°↔65°`）、`4× 1N5819` 肖特基全波整流、双 `8.0F` 法拉超级电容、风洞测功实验室 |

### 实机渲染预览

![四驱车全散件摄影棚摆台（NeutralToneMapping）](https://img.assistedprompt.com/2026/12/c8161197542a9e63.png)

![第 01 课：家用智能恒湿加湿器 v5.0 恒湿闭环与水雾实验室](https://img.assistedprompt.com/2026/12/1146a9376271e682.png)

![第 02 课：桌面智能风力发电机 v5.0 桁架塔与超级电容储能全套排线](https://img.assistedprompt.com/2026/12/c6143ceafe9841c3.png)

---

## 二、 核心工程特性（SOP v5.0 标准）

1. **Khronos PBR Neutral 摄影棚管线**：`THREE.NeutralToneMapping` + 四灯柔影（`PCFShadowMap, radius = 5`）+ `#2F5B4F` 松石绿切割垫 + 径向平滑淡出暖纸网格 Shader。
2. **平行输运零 GC 多阶段形变排线引擎 (`PartBuilders.js`)**：预分配 `BufferGeometry` + 平行输运法线标架，还原跨步骤穿孔、板下折叠余线、双端按序沿排针法向推入插针、热缩套管径向收缩与运动部件实时弯曲跟随。
3. **右侧行悬停专属 `14% X-Ray` 透视隔离**：正常播放与旋转全程保持 `100%` 实体 PBR；仅悬停右侧引脚表/物料行时将其余机身降为 `14%` 暖灰剪影，一键看穿板下与板后完整线束路径。
4. **单路 `▸` 无损重播与双向高亮**：支持单独重播任意一路导线插接过程（其余已就位导线保持原位），以及 `3D 导线 ↔ 右侧引脚表` 双向联动与双端脉冲靶标环。
5. **横向正交 SVG 状态机流程图 ↔ C++ 固件源码行级跳转**。

详细质量门禁见仓库内 [`SOP-3D互动硬件课工业级制作标准.md`](./SOP-3D互动硬件课工业级制作标准.md)。

---

## 三、 本地运行与静态部署

本项目为纯静态零构建前端（已内置 `vendor/three.module.js`、`OrbitControls.js`、`RoomEnvironment.js`，离线亦可运行）：

```bash
# 方式 1：使用 Python 启动本地静态服务器
python -m http.server 5188

# 方式 2：使用 Node npx serve
npx serve -l 5188 .
```

浏览器访问：
- 四驱避障漫游车：`http://127.0.0.1:5188/index.html`
- 第 01 课 · 家用智能恒湿加湿器：`http://127.0.0.1:5188/humidifier.html`
- 第 02 课 · 桌面智能风力发电机：`http://127.0.0.1:5188/windmill.html`

> **一键线上部署**：可直接导入 **Vercel** 或 **Cloudflare Pages**（Framework Preset 选 `Other` / 无构建命令，Output Directory 填 `.`）即刻上线。

---

## 四、 目录结构

```text
maker-classroom-3d/
├── index.html                        # 基准课：四驱超声波避障漫游车入口
├── humidifier.html                   # 第 01 课：家用智能恒湿加湿器入口
├── windmill.html                     # 第 02 课：桌面智能风力发电机入口
├── SOP-3D互动硬件课工业级制作标准.md   # SOP v5.0 制作规范与 24 项质检门禁
├── src/
│   ├── app.js                        # 四驱车课程交互控制器
│   ├── humidifierApp.js              # 加湿器课程交互控制器
│   ├── windmillApp.js                # 风力发电机课程交互控制器
│   ├── styles/
│   │   └── classroom.css             # 课堂双栏布局、流程图与终端样式
│   ├── data/
│   │   ├── modulesCatalog.js         # 多课程注册表与顶部跨课切换配置
│   │   ├── roverCourse.js            # 四驱车 10 步双主控 BOM/引脚/代码数据
│   │   ├── humidifierCourse.js       # 加湿器 10 步双主控课程与流程图数据
│   │   └── windmillCourse.js         # 风力发电机 10 步双主控课程与流程图数据
│   └── three/
│       ├── PartBuilders.js           # 通用 PCB/杜邦头建模与平行输运形变排线引擎
│       ├── RoverPartBuilders.js      # 四驱车零件程序化建模库
│       ├── RoverScene.js             # 四驱车 3D 装配、排线与避障驾驶场景
│       ├── HumidifierPartBuilders.js # 加湿器零件程序化建模库
│       ├── HumidifierScene.js        # 加湿器 3D 装配、排线与水雾恒湿实验室场景
│       ├── WindmillPartBuilders.js   # 风力发电机桁架塔/变桨转子/电容建模库
│       └── WindmillScene.js          # 风力发电机 3D 装配、排线与风洞实验室场景
└── vendor/                           # 本地化 Three.js ES Modules 依赖
```
