# 食堂外景

从田径场看主席台后方的高厅，或在试玩页选择「食堂」查看玻璃入口。以下依次为操场、弧顶端面与球场上空的网页画面。

| 更新前 | 更新后 |
| --- | --- |
| ![原模型](before-pair.jpg) | ![更新后](pair.jpg) |
| ![原模型](before-hall.jpg) | ![更新后](hall.jpg) |
| ![原模型](before-roof.jpg) | ![更新后](roof.jpg) |

[canteen.blend](canteen.blend) 为可编辑模型。高厅屋面横跨约 40 米，最高约 26 米。曲率、设备尺寸与遮挡处窗格均由照片估算。详见[外景拆解](../../specs/blue-hall_breakdown.md)。

在本目录执行

```sh
blender --background --factory-startup --disable-autoexec canteen.blend --python-exit-code 1 --python export.py
```

导出的 mesh.js 由 model.js 按主体与玻璃合批。调整入口时核对 core/layout.js 中玻璃外沿的碰撞和 gameplay/routes.js 中食堂的观察点，在 source 运行 npm run check。
