# 日新楼外景 · V04

在文昌校区试玩页点击「日新楼」可到达跑道侧。「日新楼教室」仍进入已有的独立教室场景。建筑 ID 为 `track-wing`，导览点和教室 ID 为 `rixin`。

## 网页实景对照

| 机位 | 原模型 | 本次接入 |
| --- | --- | --- |
| 田径场 | ![原长翼](before-track.jpg) | ![长翼与短翼](track.jpg) |
| 南门 | ![原南门侧](before-south.jpg) | ![首层通道](south.jpg) |

从操场面向长翼，图中从左到右为东至西。二至五层每层十间教室，依次为四间、东梯井、四间、西梯井、两间。西端接 L 形短翼。长翼栏板折线外挑，短翼栏板平直。

| 西梯井外侧 | 从短翼看向西梯井 |
| --- | --- |
| ![透过玻璃可见双跑楼梯](glass.jpg) | ![连廊直达西梯井](link.jpg) |
| 短翼北端第三座楼梯 | 架空厅内上四级到一楼 |
| ![北端楼梯](north.jpg) | ![一楼入口](steps.jpg) |

三座楼梯均建至五楼，设半层平台和扶手。现有网页角色在室外地面及首层活动，可以穿过架空厅、沿东西向上四级到一楼门前。楼层间楼梯用于外景展示，未增加楼层切换或逐层寻路。入口台阶按现场描述取四级，每级 13.5 厘米。开间、层高、楼梯尺寸和未拍立面仍为估算。

## 编辑与导出

[rixin.blend](rixin.blend) 保留校园坐标。Blender 时间轴第 1 至 8 帧为校对机位，入口看第 3 和第 7 帧。编辑时保留楼体父对象、子网格名称和材质命名。导出器针对本资产的三角面、四边面和按端盖、侧面顺序构造的圆管。新增任意多边形时先三角化。

在本目录执行以下命令，使用 Blender 5.3.1 验证。

```sh
blender --background --factory-startup --disable-autoexec rixin.blend --python-exit-code 1 --python export.py
```

[export.py](export.py) 先执行 [verify.py](verify.py)，检查网格、外部依赖、14 个定位点、各层教室分组、三座双跑楼梯、连廊和入口通行净空，再写出 [mesh.js](mesh.js)。仅校验时将命令末尾的文件名改为 `verify.py`。

[model.js](model.js) 在浏览器中解码网格，按实体、普通窗和透光梯井玻璃合批。轮廓见 [layout.js](../../core/layout.js)，角色碰撞与高程见 [rixin-plan.js](../../core/rixin-plan.js)。修改建筑尺寸时同步检查两者，在 source 目录运行 `npm run check`。
