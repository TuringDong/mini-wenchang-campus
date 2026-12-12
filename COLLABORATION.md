# 文昌校园双人协作指南

## 第一次同步

先在仓库根目录执行 `git status --short --branch`。如果以前手动解压过 `source.zip`，请把未跟踪的 `source/` 完整备份到仓库外，确认备份后把旧解压目录移出工作区。已有改动先保存在自己的分支，合并后按文件比对迁移。不要把旧包整份覆盖回来。

等结构调整合入 `main` 后，两个人都从最新主分支开始。下例用正门任务演示。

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

下面是推荐分工，双方可以互换。开工前在聊天或 Issue 里写明任务、分支和要改的文件。例如「我今天改正门，在 `map/wenchang/gate` 改 `gate.js`，不动坐标和路线」。

地图文件都在 [source/packages/map-system/maps/wenchang/](source/packages/map-system/maps/wenchang/)。

| 方向 | 负责内容 | 常改文件 |
| --- | --- | --- |
| A · 场景建模 | 正门、紫光楼入口、活动中心入口、孔子像、田径场设施、博物馆 | `gate.js`、`hall.js`、`activity-center.js`、`statue.js`、`field.js`、`museum-entrance.js` |
| A · 环境 | 道路标线、铺装、台阶、绿化 | `paving.js`、`trees.js` |
| B · 游览交互 | 页面、小地图、角色与镜头、摇杆、导览点和路线 | `play.html`、`walk.js`、`touch-controls.js`、`routes.js` |
| B · 工程维护 | 构建、回归测试、自动检查、整理发布包 | `source/scripts/`、`source/tests/`、仓库根目录的 `.github/workflows/` |
| 共同确认 | 总装、坐标和高程、碰撞、通用墙体与屋顶、材质合批、底图数据 | `wenchang-world.js`、`plan.js`、`collision.js`、`buildings.js`、`surfaces.js`、`scene-data.js` |

- 需要改共同文件时，先约定由一个人改，另一个人审。新增地标时，先约定唯一 ID、位置、碰撞范围和镜头，再分别改模型和导览。地标按钮的 `data-stop` 与路线选项的 `value` 要和 `routes.js` 一致。
- `wenchang-world.js` 保留地图对外接口和装配顺序。建筑轮廓和通用立面分开维护，入口细节放进各自模块。不要手改压缩后的 HTML 或同时重写整份 `scene-data.js`。
- 新建或精修场景前阅读 [建图规则](source/AGENTS.md) 和 [建图流程](source/skills/campus-builder/SKILL.md)。现有文昌地图沿用已有几何数据。扩建前要另行准备底图、规划和分区资料。原始照片、私有配置、密钥、数据库、依赖和临时报告不入库。

## 分支与合并

1. 一个分支只解决一个任务。文昌地图和交互用 `map/wenchang/<区域或功能>`，如 `map/wenchang/tour-ui`。通用工具改动另开 `core/<主题>`，仓库整理用 `chore/<主题>`。不在 `main` 直接开发。
2. 在 `source/` 运行 `npm run check`，打开试玩页验证改动。至少确认地标跳转、鸟瞰返回和受影响的导览路线。触屏改动用 `?touch=1` 初查，真机结果单独说明。
3. 在仓库根目录按文件提交。下面是示例，替换成自己的文件和分支。

```sh
git add -- source/packages/map-system/maps/wenchang/gate.js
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
