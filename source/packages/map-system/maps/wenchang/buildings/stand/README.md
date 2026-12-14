# 田径场主席台

在文昌试玩页点击「主席台」，从跑道旁看正立面。走到任意一侧楼梯，沿外梯上到后方平台，向内转，再从长桌侧面回到前沿。座席区只供观看。

| 原模型 | 现模型 |
| --- | --- |
| ![原看台](before-field.jpg) | ![同机位主席台](field.jpg) |
| ![侧梯与挑檐](side.jpg) | ![蓝色长桌与话筒](desk.jpg) |

[stand.blend](stand.blend) 为可编辑源文件，时间线第 1 至 4 帧对应四个机位。保留根节点 stand 和材质名，在本目录重新导出。

```sh
blender --background --factory-startup --disable-autoexec stand.blend --python-exit-code 1 --python export.py
```

网页从 mesh.js 读取毫米级整数坐标。model.js 绘制方砖缝及电子屏文字，Blender 文件只包含屏体。变更台阶和栏杆时同步修改 [stand-plan.js](../../core/stand-plan.js) 和碰撞测试。
