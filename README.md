# 缘起 · 十二因缘

用线条与交互，形象地呈现佛教的缘起法。

第一图以十二因缘为线索：一条环线串起从「无明」到「老死」的十二支，可以顺着看苦如何聚起（流转），也可以看因缘如何止息（还灭）。

- **线上页面**：<https://fodaoru.github.io/yuanqi/>
- **源码仓库**：<https://github.com/fodaoru/yuanqi>

> GitHub 的仓库地址展示的是源码与这份 README；渲染后的静态页面在 `fodaoru.github.io/yuanqi/`。

![缘起 · 十二因缘页面预览](./docs/preview.jpg)

## 这一版有什么

- **十二支环形示意图**：SVG 绘制连线，节点用原生按钮实现；无明、行、识、名色、六入、触、受、爱、取、有、生、老死，顺时针排列。
- **流转 / 还灭**：切换「流转门」与「还灭门」，中间的经文随观法切换，圆环会随之改变节点的明灭与线条的行进方式。
- **自动演示与手动查看**：默认自动逐支推进（约 3.2 秒一支）；点任意节点、上一支、下一支都可停下细看。走完一轮后停下，可点「重观」。
- **响应式与减少动态效果**：适配 320px 起的手机、平板和桌面；系统开启 `prefers-reduced-motion` 时不自动播放，页面仍可手动操作。

## 技术栈

- **React 19 + TypeScript + Vite**：单页纯静态站点，不需要后端。
- **Motion**（`motion/react`）：负责连线描绘、内容切换等动画。
- **原生 CSS**：CSS 变量 + 容器查询单位（`cqw`）让整轮图案随容器等比缩放；没有引入 UI 组件库或 Tailwind。

## 本地开发

需要 Node.js 22.12 及以上（仓库提供 `.nvmrc`，为 24）。

```bash
npm install
npm run dev      # http://localhost:5173/
npm run lint     # oxlint
npm run build    # tsc -b && vite build，产物在 dist/
npm run preview  # 预览构建产物：http://localhost:4173/yuanqi/
```

## 部署

推送到 `main` 即触发 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)：

1. `npm ci` → `npm run lint` → `npm run build`
2. 上传 `dist/` 为 Pages artifact
3. 用 GitHub 官方的 `deploy-pages` 发布到 GitHub Pages

仓库的 **Settings → Pages → Build and deployment → Source** 设为 **GitHub Actions**。也可以在 Actions 页面手动 `workflow_dispatch`。

站点路径是项目站点 `/<仓库名>/`，所以 [`vite.config.ts`](./vite.config.ts) 在 `build` 时使用 `base: '/yuanqi/'`；若以后改仓库名或换自定义域名，修改这里即可。

## 目录

```text
src/
├── App.tsx                    页面外壳：页头、页脚、作品挂载
├── App.css
├── index.css                  纸色、墨色等全局设计变量与基础样式
└── works/
    └── twelveLinks/
        ├── TwelveLinks.tsx    第一图：状态、圆环、释义面板
        ├── TwelveLinks.css
        └── links.ts           十二支文案、观法文案、缘起句
```

把每个新的视觉表达做成 `src/works/<名称>/` 下独立的组件与样式，外层页面壳保持不动；等多件作品出现后，再在 `App.tsx` 引入路由或画廊。技术可以按作品各自选择（例如水墨用 Canvas 2D / PixiJS，写实 3D 用 Three.js + glTF，彼此不绑定）。

## 内容说明

十二支依通行次第排列：无明、行、识、名色、六入、触、受、爱、取、有、生、老死。

图中「老死」到「无明」之间用虚线标出，只表示**生死相续**，并不表示「老死」是「无明」的直接之因；十二缘起无始，从无明说起也不是主张有一个「第一因」。流转与还灭两段以「纯大苦聚集」「纯大苦聚灭」作结。释义为入门性的简要概述，若要作为正式的法义内容发布，建议再请善知识审校措辞。
