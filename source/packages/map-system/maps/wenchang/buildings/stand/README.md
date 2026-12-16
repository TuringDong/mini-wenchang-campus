# 田径场主席台

在文昌试玩页点击「主席台」，从跑道旁看正立面。走到任意一侧楼梯，沿外梯上到后方平台，向内转，再从长桌侧面回到前沿。座席区只供观看。

## 背街立面

增加内凹红墙、白砖立柱、折线雨檐、红门和格栅。整座主席台向跑道侧移动约 0.75 米，给背后道路留出通行空间。

| 更新前 | 更新后 |
| --- | --- |
| ![原模型](before-rear.jpg) | ![更新后](rear.jpg) |

## 原正面与楼梯存档

| 原模型 | 正面改造后 |
| --- | --- |
| ![原看台](before-field.jpg) | ![同机位主席台](field.jpg) |
| ![侧梯与挑檐](side.jpg) | ![蓝色长桌与话筒](desk.jpg) |

[stand.blend](stand.blend) 为可编辑源文件，时间线第 1 至 4 帧对应四个机位。保留根节点 stand 和材质名，在本目录重新导出。

```sh
blender --background --factory-startup --disable-autoexec stand.blend --python-exit-code 1 --python export.py
```

网页从 mesh.js 读取毫米级整数坐标。tiled-building.js 绘制方砖缝，model.js 绘制电子屏文字，Blender 文件只包含屏体。变更台阶和栏杆时同步修改 [stand-plan.js](../../core/stand-plan.js) 和碰撞测试。
