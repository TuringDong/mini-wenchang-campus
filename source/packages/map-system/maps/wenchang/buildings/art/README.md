# 艺术楼外景

在文昌试玩页点击「艺术楼」，从田径场一侧看正立面。沿中轴穿过跑道，上七级台阶可进入柱廊，步行范围止于门厅后墙。地标为 `art`，建筑沿用 `far-wing`。

## 操场同机位对照

| 原模型 | 新模型 |
| --- | --- |
| ![原模型](before-field.jpg) | ![退台折窗与架空入口](field.jpg) |
| ![左翼楼名](left.jpg) | ![柱廊与采光带](entry.jpg) |

![屋面和两翼转折](roof.jpg)

[可编辑模型](art.blend) 保留校园世界坐标，父对象下按立面构件分组。时间轴第 1 至 4 帧依次为正面、左翼、斜上方和入口。楼名已经转为网格，无需安装字体。

## 复核与导出

在本目录运行以下命令，已用 Blender 5.3.1 的 Python 模块验证。导出前检查外部依赖、网格、标高和入口台阶。移动墙柱或台阶后同步修改 [碰撞与高程](../../core/art-plan.js)。

```sh
blender --background --factory-startup --disable-autoexec art.blend --python-exit-code 1 --python export.py
```

[mesh.js](mesh.js) 以毫米保存局部坐标和三角面索引。[model.js](model.js) 在网页合并为实体与玻璃两组，支持离线构建。在 source 目录执行 `npm run check`，检查地标、校园道路、入口通行和碰撞。
