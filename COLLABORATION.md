# 文昌校园三人协作指南

## 第一次同步

先在仓库根目录执行 `git status --short --branch`。如果以前手动解压过 `source.zip`，请把未跟踪的 `source/` 完整备份到仓库外，确认备份后把旧解压目录移出工作区。已有改动先保存在自己的分支，合并后按文件比对迁移。不要把旧包整份覆盖回来。

三人都从包含目录调整的最新 `main` 开始。下例用正门任务演示。

```sh
git switch main
git pull --ff-only origin main
git switch -c map/wenchang/gate
cd source
npm ci
npm run dev
```

打开 [文昌试玩页](http://127.0.0.1:8123/packages/map-system/maps/wenchang/play.html)。后面切换分支时，只有依赖锁文件发生变化才需要重新运行 `npm ci`。

## 先认领任务，再动手

开工前在 Issue 或群里写明任务、分支和文件，例如「A 在 `map/wenchang/gate` 改 `buildings/gate.js` 的门牌，不动坐标和路线」。以下路径相对 [文昌地图](source/packages/map-system/maps/wenchang/)。

| 负责人 | 目录与入口 | 单独验证（在 source/ 下） |
| --- | --- | --- |
| A · 建筑与道路（@Antepluvial） | `buildings/` 的楼体、校门和地标，`terrain/` 的铺装、田径场与球场 | `node --test tests/buildings.test.mjs` |
| B · 环境与室内（@taoyuchen74） | `environment/` 的植被、动物、广场与亭子，`interiors/` 的房间和材质 | `node --test tests/environment.test.mjs tests/interiors.test.mjs` |
| C · 交互与系统（@TuringDong） | `gameplay/` 的路线、镜头与输入，`ui/` 的标注、小地图与样式，`play.html` 与 `walk.js` | `node --test tests/gameplay.test.mjs` |
| 共同审查 | `core/` 的坐标、碰撞、高程、合批和共享工具，地图总装、规划、构建及 CI | `npm run check`，含 `tests/integration.test.mjs` |

各自维护对应测试。公共文件由一人主改、一人复查。旧分支先合入新版主分支，再按文件名定位新路径，避免在根目录重新创建旧模块。

### 一起新增地标

1. 先写清建筑 ID、导览点 ID、室内 ID、入口坐标系与朝向、碰撞范围和镜头参数。需要新增轮廓或高程时，先合入小范围的 `core/layout.js` 或 `core/plan.js` 修改。不要整份重写 `core/scene-data.js`。
2. A 在 `buildings/` 增加模型，通过本目录 `index.js` 装配并登记碰撞。B 在 `interiors/visit.js` 的 `rooms` 注册房间，`stop` 指向约定的导览点。景观从 `environment/index.js` 装配。
3. C 在 `gameplay/routes.js` 配置导览点与路线，在 `play.html` 对齐 `data-stop`、路线选项的 `value` 和 `data-room`。室内按钮与房间注册顺序保持一致。需要同时生效的注册和按钮改动放在同一个集成 PR，模型可先单独合入。
4. 保留 `wenchang-plan.js`、`wenchang-world.js`、`walk.js` 的入口路径。总装按铺装、建筑、田径场、地标、景观及树木、合批、动物的顺序执行。调整道路或路线也要检查树木避让和落点通行。
5. [.github/CODEOWNERS](.github/CODEOWNERS) 合入主分支后，GitHub 会在非草稿 PR 中按文件请求负责人审查。若作者本人是唯一负责人，手动选择另一位成员复查。公共模块只需至少一位其他成员审查。

- 新建或精修场景前阅读 [建图规则](source/AGENTS.md) 和 [建图流程](source/skills/campus-builder/SKILL.md)。现有文昌地图沿用已有几何数据。扩建前要另行准备底图、规划和分区资料。原始照片、私有配置、密钥、数据库、依赖和临时报告不入库。

## 分支与合并

1. 一个分支只解决一个任务。文昌地图和交互用 `map/wenchang/<区域或功能>`，如 `map/wenchang/tour-ui`。通用工具改动另开 `core/<主题>`，仓库整理用 `chore/<主题>`。不在 `main` 直接开发。
2. 在 `source/` 运行 `npm run check`，打开试玩页验证改动。至少确认地标跳转、鸟瞰返回和受影响的导览路线。触屏改动用 `?touch=1` 初查，真机结果单独说明。
3. 在仓库根目录按文件提交。下面是示例，替换成自己的文件和分支。

```sh
git add -- source/packages/map-system/maps/wenchang/buildings/gate.js
git diff --cached --stat
git commit -m "fix(wenchang): adjust gate sign placement"
git push -u origin map/wenchang/gate
```

4. 在 GitHub 向 `main` 提 Pull Request，说明改了什么、怎么验证、还有哪些没测。画面变化附同角度前后截图。另一个人审查，等 Wenchang 检查通过再合并。这是团队约定，仓库设置没有自动强制执行。
5. 开发中主分支有更新，先提交自己的修改，再在任务分支运行 `git fetch origin` 和 `git merge origin/main`。共同文件有冲突时对照两边意图处理，重新检查后推送。合并后回到第一步更新 `main`。

## 发布一次试玩版

由当次约定的发布人操作。根目录保留上一版静态站点，日常开发和 CI 都不会改动线上页面。

1. 从最新 `main` 创建 `chore/release-<日期>`。进入 `source/`，依次运行 `npm ci`、`npm run check`、`npm run release`。记录终端打印的源码提交号。命令会拒绝未提交的源码改动。
2. 单独使用仓库根目录下的 `dist/release/`。核对 `index.html`、`source.zip`、`LICENSE.md`、`.nojekyll` 四个文件，检查页脚下载链接。源码包只含对应提交的 `source/` 内容。不要直接上传整个开发目录或把日常预览页当作发布包。
3. 若站点从仓库根目录发布，由发布人用这四个文件同步更新根目录快照，单开发布 PR，注明源码提交号。若站点使用独立静态目录，获准后仅发布这四个文件。确认托管方式再操作，避免两个渠道出现不同版本。
4. 另一人复查后再发布。若需回退，恢复上一版完整的四个文件，避免页面与源码版本不一致。
