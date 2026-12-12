# 迷你文昌校园 · 扩展试玩源码

本版开放建设路正门、入口台阶、孔子像、紫光楼、田径场、紫薇花活动中心和爨文化博物馆门楼与前院。可沿四条路线自动步行，也可手动走动、切换全校鸟瞰或直接跳到地标。

以下命令在本文件所在目录运行。从 Git 仓库根目录进入时先执行 `cd source`。需要 Node.js 20+ 和支持 WebGL 的浏览器。

1. 运行 `npm run dev`，用浏览器打开 [文昌校区](http://127.0.0.1:8123/packages/map-system/maps/wenchang/play.html)。本地浏览无需安装构建依赖。
2. 首次打包或锁文件更新后执行 `npm ci`。运行 `npm run check` 检查代码、配置和导览，再生成 `../dist/index.html`。仅重新打包可用 `npm run build`。
3. 在 Git 仓库中，提交源码后可用 `npm run release` 生成 `../dist/release/`。独立源码压缩包不含 Git 历史，解压后仍可开发、检查和构建单页。

新增地图使用 Campus Open Suite 的公开地图包格式、Three.js 和仓库自带的 PlayerController。OSM 用于平面位置和部分建筑轮廓。校园照片用于立面与地标参考。部分道路连接方式、建筑高度和材质为近似值。

上游项目与署名见 https://github.com/chuqidai-dev/campus-open-suite。源代码按照本目录 LICENSE 的非商业、署名和同协议共享条款提供。

## 手机试玩

触屏会自动显示左下角的摇杆。拖动场景转视角，双指捏合缩放，点「跑」切换快跑。

把独立试玩 HTML 放到电脑上。电脑和手机连同一个支持设备互访的 Wi-Fi，在本目录运行 `node serve-phone.mjs "独立试玩文件.html"`，把终端显示的局域网地址在手机浏览器打开。电脑需保持这个进程运行。电脑有多个网卡时，可将其局域网 IPv4 作为第二个参数传入。

