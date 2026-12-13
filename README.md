# 迷你文昌校园

曲靖一中文昌校区的 Three.js 步行导览。可以自由走动、切换鸟瞰，也可以从 14 个地标和 6 条路线开始参观。

**开发改 [source/](source/)，直接试玩打开根目录的 [index.html](index.html)。** 根目录的试玩页和 [source.zip](source.zip) 对应上一次静态发布，可能落后于开发分支。已有本地解压目录的同学请先看[首次同步说明](COLLABORATION.md)。

## 本地启动

使用 Node.js 20+ 和支持 WebGL 的浏览器。以下命令从仓库根目录开始。

```sh
cd source
npm ci
npm run dev
```

打开 [文昌校区试玩页](http://127.0.0.1:8123/packages/map-system/maps/wenchang/play.html)。服务首页是上游综合演示。改完代码刷新页面，按 Ctrl+C 停止服务。只浏览源码版可跳过安装。

## 检查与构建

以下命令均在 `source/` 运行。更新 `package-lock.json` 后重新执行 `npm ci`。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 检查场景装配、地标、碰撞与导览点 |
| `npm run build` | 将当前工作区的试玩页面与脚本打包为根目录下的 `dist/index.html`，可离线打开 |
| `npm run check` | 运行文昌静态检查、源码卫生检查、地图与服饰配置检查、回归测试及单页构建 |
| `npm run release` | 从已提交的源码生成 `dist/release/` 静态发布包，包含试玩页、对应源码、许可及 `.nojekyll` |

命令均不推送、不部署。日常 PR 只提交源码、测试和必要文档。分工、分支、合并及发布步骤见[三人协作指南](COLLABORATION.md)。地图入口与手机试玩见 [WENCHANG.md](source/WENCHANG.md)。

基于 [Campus Open Suite](https://github.com/chuqidai-dev/campus-open-suite) 和 [OpenStreetMap](https://www.openstreetmap.org/copyright) 数据。保留上游署名、源码和[非商业共享许可](LICENSE.md)。
