# 操场北侧老楼

按[定位记录](../../specs/north-house_breakdown.md)沿用地图标识 residence，模型目录为 north-house。试玩页选择「田径场」，转向北弯道，白色宿舍西端前方为新增灰楼。只建室外。

| 视角 | 补建前 | 补建后 |
| --- | --- | --- |
| 从日新楼方向看向北弯道 | ![操场](old-north.jpg) | ![操场](new-north.jpg) |
| 宿舍与跑道之间 | ![空地](old-over.jpg) | ![老楼](new-over.jpg) |

[正面近景](new-front.jpg) · [侧面近景](new-side.jpg) · [Blender 源文件](north-house.blend)

在本目录运行以下命令重新导出。保留建筑父对象、材质名和四个校对机位。

```sh
blender --background --factory-startup --disable-autoexec north-house.blend --python-exit-code 1 --python export.py
```

网页通过 core/layout.js 的 northHouseSite 同步网格和轮廓。修改占地时同步核对楼前道路、宿舍间距与建筑碰撞。
