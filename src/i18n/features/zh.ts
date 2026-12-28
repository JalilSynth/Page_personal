/**
 * Inmuebles dinámicos, Inkeleon y Lever en chino simplificado (zh). Traducción asistida (2026-12-27); pendiente de lectura nativa.
 * Los otros cinco idiomas viven en src/i18n/{inmuebles,inkeleon,lever}.ts.
 */
import type { FeatureTexts } from './index';

export const zh: FeatureTexts = {
  "inmuebles": {
    "meta": {
      "title": "Inmuebles dinámicos：由 DXF 平面图生成 3D 漫游",
      "description": "我把 AutoCAD 平面图（DXF）变成可以在浏览器中行走的 3D 漫游，模型用 Blender 制作，查看器用 Three.js 开发。面向建筑师、室内设计师和房地产从业者。",
      "ogAlt": "演示公寓客餐厅的渲染图，附有文字“Inmuebles dinámicos”"
    },
    "page": {
      "eyebrow": "服务 · 3D 漫游",
      "title": "Inmuebles dinámicos",
      "lead": "我把 AutoCAD 平面图（DXF）变成可以在浏览器中行走的 3D 漫游，电脑和手机都能用，无需安装任何东西。",
      "openDemo": "打开演示漫游",
      "contact": "说说你的项目",
      "posterAlt": "演示公寓客餐厅的渲染图：矮柜上的电视、茶几、沙发，以及窗边的木质餐桌。",
      "posterCaption": "演示公寓的客餐厅，根据平面图在 Blender 中渲染。",
      "demoNewTab": "演示将全屏打开，需下载约 3 MB。"
    },
    "what": {
      "title": "这是什么",
      "body": [
        "为仍停留在图纸上的房产制作的虚拟漫游。Blender 根据平面图建立几何模型：墙体、洞口和尺寸都来自图纸，没有任何编造。",
        "成果是一个网页：打开它的人可以走过各个房间、开关灯、开门，并在白天与夜晚之间切换。只需一个链接即可分享。"
      ]
    },
    "who": {
      "title": "适合谁",
      "items": [
        {
          "t": "建筑师",
          "d": "在动工之前展示项目：客户按真实比例走过各个空间，而不必对着平面图想象。"
        },
        {
          "t": "室内设计师",
          "d": "逐个房间展示家具与照明方案，白天和夜晚的效果都能看到。"
        },
        {
          "t": "房地产从业者",
          "d": "让买家通过一个链接就能走进预售或异地的公寓。"
        }
      ]
    },
    "how": {
      "title": "流程",
      "steps": [
        {
          "t": "DXF 平面图",
          "d": "单层 AutoCAD 平面图，DXF 格式（由 DWG 转换成的 DXF 也可以），包含墙体、门、窗和房间名称。"
        },
        {
          "t": "Blender 模型",
          "d": "有厚度的墙体、门窗洞口、各房间的地面、可以打开的门、家具和烘焙光照。"
        },
        {
          "t": "浏览器中的漫游",
          "d": "用 Three.js 开发的查看器：在电脑上用键盘和鼠标行走，在手机上用手指操作。"
        }
      ]
    },
    "demo": {
      "title": "演示包含的内容",
      "intro": "一套真实的 75 m² 两居室公寓，取自公开数据集，不属于任何客户。",
      "items": [
        "每个房间都配有家具。",
        "白天和夜晚模式。",
        "在侧边菜单中逐个房间控制灯光：开、关、亮度和“前往此处”。",
        "按 E 键操作电灯开关、灯具、电视屏幕和门（门关着时无法通过）。",
        "Shift 键循环切换速度：x1、x2、x4（也可按数字键 1、2 和 3）。",
        "手机上：用摇杆行走，用另一根手指拖动来环顾，操作按钮用于灯、门和电视，另有速度和白天/夜晚按钮。",
        "俯视模型视图。"
      ]
    },
    "limits": {
      "title": "第 1 版的限制",
      "items": [
        "仅支持单层平面图，暂不支持多层住宅。",
        "输入格式为 DXF。DWG 需要先转换为 DXF（可用 AutoCAD 或 ODA 的免费转换器）。",
        "画成两条独立平行线的墙体目前还无法识别；按轴线或闭合轮廓绘制的墙体可以识别。",
        "家具由程序自动摆放：部分是带纹理的模型，另一些（床、沙发、马桶）则是简单的几何体。",
        "目前没有平面图上传或在线支付功能：每个项目都通过联系表单沟通。"
      ]
    },
    "credits": {
      "title": "平面图与家具的来源",
      "planLabel": "平面图",
      "plan": "公寓 faf4f871，取自 Archilyse AG 的“Swiss Dwellings”数据集（Zenodo，DOI 10.5281/zenodo.7070952），采用 CC BY 4.0 许可。有修改：转换为 3D 模型（在洞口处裁切墙体、平移坐标）并布置了家具。",
      "furnitureLabel": "家具",
      "furniture": "Poly Haven 的模型，采用 CC0 许可（公有领域）：餐椅、木桌、茶几、边桌、盆栽和吊顶灯。地面和其余家具为本原型专门生成。"
    },
    "cta": {
      "title": "有想走进去看看的平面图吗？",
      "body": "告诉我你想展示哪处房产、平面图是什么格式。我会告诉你它是否适用于第 1 版，以及还需要什么。",
      "button": "给我写信"
    },
    "card": {
      "badge": "新 · 有演示",
      "body": "把 DXF 平面图变成可以在浏览器中行走的 3D 漫游。",
      "try": "试用演示",
      "more": "查看服务"
    },
    "schema": {
      "serviceType": "由平面图制作 3D 虚拟漫游",
      "audience": [
        "建筑师",
        "室内设计师",
        "房地产从业者"
      ]
    },
    "viewer": {
      "title": "虚拟漫游",
      "metaTitle": "Inmuebles dinámicos 演示：3D 漫游",
      "metaDescription": "由平面图生成的 75 m² 公寓 3D 漫游：家具、白天与夜晚、逐个房间的灯光、门、电视，以及带花园的室外空间。可用键盘或手指操作。",
      "back": "返回",
      "backLabel": "返回 Inmuebles dinámicos",
      "menu": "菜单",
      "walk": "行走",
      "walkDesktop": "行走",
      "clickIntro": "双击地面走到该处，双击灯、屏幕或门可进行操作。拖动可环顾四周。",
      "model": "俯视模型视图",
      "exterior": "室外",
      "outside": "在室外行走（从院门开始）",
      "orbitHouse": "环绕房屋",
      "views_": {
        "Fachada": "正立面",
        "Vista aérea": "鸟瞰图"
      },
      "speed": "速度",
      "speedKey": "Shift",
      "lighting": "照明",
      "day": "白天",
      "night": "夜晚",
      "allOn": "全部打开",
      "allOff": "全部关闭",
      "rooms": "房间",
      "goHere": "前往此处",
      "intensity": "亮度",
      "ceiling": "顶灯",
      "pendant": "吊灯",
      "tableLamp": "台灯 {n}",
      "helpDesktop": [
        "双击地面：走到该处。双击灯、台灯、屏幕或门：进行操作。",
        "拖动鼠标：环顾四周。可以操作的物体在光标下会发光。",
        "也可以用键盘：W A S D 或方向键行走，面对物体时按 E。",
        "速度：Shift 循环切换 x1 → x2 → x4（或按数字键 1、2、3）。",
        "在模型视图中：拖动旋转，滚轮缩放。",
        "室外：绕着房屋行走，从前门进入。在“环绕房屋”中，拖动可旋转。"
      ],
      "helpTouch": [
        "摇杆（左下角）：行走。",
        "在其他任意位置拖动：环顾。两根手指可以同时操作。",
        "当面前有灯、台灯、屏幕或门时，点按操作按钮。",
        "在模型视图中：拖动旋转，双指捏合缩放。",
        "室外：绕着房屋行走，从前门进入。在“环绕房屋”中，拖动可旋转。"
      ],
      "act": {
        "lightOn": "开灯 · {room}",
        "lightOff": "关灯 · {room}",
        "lampOn": "打开{lamp} · {room}",
        "lampOff": "关闭{lamp} · {room}",
        "doorOpen": "开门",
        "doorClose": "关门",
        "tvOn": "打开屏幕",
        "tvOff": "关闭屏幕"
      },
      "action": "操作",
      "control": "控制方式",
      "controlTap": "双击",
      "controlStick": "摇杆",
      "tapIntro": "双击地面走到该处，双击灯、屏幕或门可进行操作。拖动可环顾四周。",
      "stickIntro": "用左下角的摇杆行走；在其他任意位置拖动可环顾四周。",
      "helpTap": [
        "双击地面：走到该处。",
        "双击灯、台灯、屏幕或门：打开或关闭。",
        "单指拖动：环顾四周。",
        "右上角的“双击”按钮可切换为摇杆。",
        "室外：绕着房屋行走，从前门进入。在“环绕房屋”中，拖动可旋转。"
      ],
      "joystick": "行走摇杆",
      "loading": "正在加载漫游…",
      "loadingBytes": "{a} / {b} MB",
      "errorTitle": "无法打开漫游",
      "errorWebgl": "你的浏览器或设备未启用 WebGL，而 3D 画面需要靠它绘制。请换一个浏览器，或在设置中启用它。",
      "errorNet": "模型文件未能下载。请检查网络连接后重试。",
      "errorGeneric": "准备场景时出现问题。",
      "retry": "重试",
      "noscript": "此漫游在你的浏览器中用 JavaScript 和 WebGL 绘制。请启用它们，以便在公寓中行走。",
      "credit": "平面图：Swiss Dwellings（Archilyse AG），CC BY 4.0，有修改 · 家具与天空：Poly Haven，CC0",
      "rooms_": {
        "Sala comedor": "客餐厅",
        "Recámara": "卧室",
        "Cocina": "厨房",
        "Baño": "卫生间"
      }
    }
  },
  "inkeleon": {
    "videoTitle": "视频介绍",
    "videoPlay": "观看视频",
    "videoFrame": "YouTube 上的 Inkeleon 视频",
    "videoNote": "视频托管在 YouTube 上，点击后才会加载。",
    "metaTitle": "Inkeleon：面向团队的文档编辑器",
    "metaDescription": "在浏览器中试用 Inkeleon：两个人在同一份文档中写作，谁的文字都不会丢失。支持 LaTeX 公式、批注和版本历史。",
    "eyebrow": "项目 · 在此试用",
    "lead": "面向小型团队的文档编辑器。如果两个人同时修改同一段文字，谁写的内容都不会丢失：编辑器会发出提示，并可以把两处修改合并。",
    "both": "让两人同时写",
    "reset": "重新开始",
    "tab": "全屏打开",
    "hint": "Ana 和 Ben 打开了同一份文档。你可以在两个面板中输入，也可以用按钮触发冲突。",
    "running": "Ana 和 Ben 正在输入…",
    "conflict": "Ana 先保存，Ben 收到了提示。在 Ben 的面板中点击“Combine both”，即可看到两处修改合在一起。",
    "solve": "其中一个面板有待处理的提示。请在那里处理，或重新开始。",
    "failed": "未能在这份文档中触发冲突。请点击“重新开始”再试一次。",
    "restarted": "好了，演示已恢复到初始状态。",
    "noStore": "此浏览器不允许演示保存数据。请退出无痕模式后再试。",
    "panel": "面板用户：",
    "frame": "Inkeleon，当前用户：",
    "people": "选择面板",
    "lineAna": " Ana 添加了这句话。",
    "lineBen": "Ben 同时添加了这一句。",
    "noscript": "此演示需要 JavaScript。",
    "insideTitle": "这里运行的是什么",
    "inside": [
      "编辑器就是代码仓库中的那一个，未作改动，界面为英文。",
      "原来的服务器使用 Python、FastAPI 以及 SQLite 或 Postgres 数据库。为了这个页面，我用 TypeScript 重写了它的规则，在你的浏览器中运行。",
      "你写的内容只留在这台设备上，不会发送到任何服务器。Ana、Ben 和 Chloe 都是虚构人物。"
    ],
    "tryTitle": "还可以试试",
    "tries": [
      "Insert → Equation：插入一个 LaTeX 公式。",
      "Review：为选中的文字添加批注。对方几秒后就能看到。",
      "File → Version history：回到较早的版本。",
      "File → Import file：打开 .docx、.md 或 .txt 文件。",
      "Ana 面板中的 Share：让 Ben 只能阅读。"
    ],
    "code": "查看代码",
    "projects": "全部项目",
    "badge": "新 · 有演示",
    "cardBody": "团队文档编辑器，绝不会悄悄覆盖别人的文字。在这里，你可以并排以 Ana 和 Ben 的身份使用它。",
    "cardTry": "试用 Inkeleon",
    "ogAlt": "Inkeleon 界面：两个人在同一份文档中，并显示合并双方修改的提示"
  },
  "lever": {
    "eyebrow": "探索 · Lever",
    "title": "应该控制哪些变量？",
    "lead": "Lever 在估计效应之前，先决定把哪些列用作控制变量。在这个合成世界里亲自试一试：优惠券对消费的真实效应是 0.50。",
    "legend": "控制变量",
    "nodes": {
      "C": "以往购买",
      "T": "优惠券",
      "Y": "消费",
      "M": "后续访问",
      "K": "留下评价"
    },
    "roles": {
      "C": "混杂因子：同时影响优惠券和消费",
      "M": "中介变量：部分效应经由它传递",
      "K": "对撞因子：同时受优惠券和消费影响"
    },
    "est": "估计效应",
    "truth": "真实值",
    "err": "误差",
    "verdict": {
      "ok": "正确：只控制混杂因子，就能还原真实效应。",
      "none": "有偏：不加任何控制时，混杂因子会夸大效应。",
      "mediator": "有偏：控制中介变量会抹去经由它传递的那部分效应。",
      "collider": "有偏：控制对撞因子会在优惠券与消费之间打开一条虚假路径。"
    },
    "dag": "因果图：以往购买影响优惠券和消费；优惠券影响后续访问、消费和评价；后续访问影响消费；消费影响评价。",
    "note": "示意性模拟：20,000 名合成客户和一个线性回归。这些不是 LeverBench 的结果。",
    "bench": "在 LeverBench 上的测量结果（14 个场景 × 8,000 名客户）：Lever 的规划器对效应的估计误差为 0.099，而对所有列都作调整时误差为 0.862。",
    "repo": "查看代码仓库"
  }
};
