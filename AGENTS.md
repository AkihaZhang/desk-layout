# 桌面布局规划维护指南

这是一个自用的 3D 布局编辑器，使用中文界面。保留单文件离线运行能力。[在线编辑](https://akihazhang.github.io/desk-layout/)和[观赏入口](https://akihazhang.github.io/desk-layout/?mode=view)使用同一份构建。应用和导出以「桌面布局规划」命名，机箱型号只用于机箱。重构时同时检查全屋、书桌和下载后重新打开的副本。

## 源码地图

| 路径                                                                             | 职责                                                                       |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `src/index.html`                                                                 | 页面骨架、工具栏、帮助、保存状态的 JSON 脚本和打包标记                     |
| `src/main.js`                                                                    | 启动装配、共享状态、撤销重做、面板刷新、桌面命令及文件保存                 |
| `src/model/state.js`                                                             | 设备参考尺寸、A/B/C 桌面布局、边界、净空、侧孔检查                         |
| `src/model/space.js`                                                             | 房间、家具款式、坐标转换、支撑关系、门扇与碰撞检查、预设布局               |
| `src/model/mount.js`                                                             | 墙板、墙插、门窗避让与墙面坐标                                             |
| `src/model/accessories.json`、`src/model/placement.js`                           | 配件型号、毫米尺寸、检索关键词与近看方向，新增和复制时的桌面与墙面选位     |
| `src/model/measurements.js`                                                      | 单位、尺寸边界、参数更新、复位、相邻设备调整                               |
| `src/model/layers.js`                                                            | 图层树、物件命中、可见度、透明度与相关线缆                                 |
| `src/model/daylight.js`                                                          | 本地时段计算、自动和手动照明优先级、旧快照迁移                             |
| `src/scene/stage.js`                                                             | 共享 WebGLRenderer、书桌相机、拾取、拖动、标尺、导出与唯一渲染循环         |
| `src/scene/home-scene.js`                                                        | 全屋组装、复用桌面几何、相机、墙体剖切、灯光与导出                         |
| `src/scene/parts.js`                                                             | 基础几何、纹理、材质、同材质网格合并、资源清理                             |
| `src/scene/room.js`、`shell.js`、`pieces.js`                                     | 书桌和琴、房间结构、可替换家具                                             |
| `src/scene/devices.js`、`slim.js`、`ax3000t.js`、`outlet.js`、`xi-model.js`      | 电脑设备、PS5 Slim、AP、五孔面板与抽屉摆件                                 |
| `src/scene/gear.js`、`src/assets/accessories/`                                   | 内嵌 GLB 和缩略图、Meshopt 解码、坐标变换、共享材质与网格模板              |
| `src/scene/product-view.js`、`src/ui/product-card.js`、`src/styles/products.css` | 数码卡片、近看窗口、正交相机、模型切换和窄屏样式                           |
| `tools/blender/`、`scripts/models.mjs`                                           | Blender 源模型生成、标定、材质、合照、缩略图和网页网格压缩                 |
| `src/scene/wires.js`、`house-wires.js`                                           | 设备接头、路径、预留长度和跨房间走线                                       |
| `src/scene/motion.js`、`home-labels.js`                                          | 室内漫游、运动画质预算和二维标注                                           |
| `src/ui/house-ui.js`、`house-panels.js`、`desk-panels.js`                        | 房间事件和命令、全屋及书桌属性面板                                         |
| `src/ui/size-ui.js`、`layer-ui.js`、`sky-ui.js`                                  | 实时尺寸、图层交互、时段与开关灯                                           |
| `src/ui/feature-find.js`、`hints.js`、`icons.js`                                 | 搜索索引、键盘导航、悬停说明和按需图标                                     |
| `src/ui/snapshots.js`、`trial.js`                                                | 快照导入导出和离线开孔试穿纸样                                             |
| `src/ui/view-modes.js`、`src/styles/view-modes.css`                              | 观赏状态、编辑保护、灯光工具位置、全屏和窄屏适配                           |
| `src/styles/index.css`                                                           | 样式入口。按功能分文件，主题色在 `theme.css`，小屏横向布局在 `compact.css` |
| `scripts/`、`tests/`、`.github/workflows/pages.yml`                              | 构建、开发服务器、回归测试与 GitHub Pages 发布                             |

## 坐标与状态

- 场景长度以厘米存储。书桌内置设备用 mm，家具和全屋添置的配件用 cm，数码近看窗口以 mm 显示。转换只在输入输出边界进行。过线孔直径和净径同样以 mm 录入，建模前转换。GLB 根节点缩放 0.01，导出单位为米。
- 全屋原点在原书桌墙与入口墙交界的地面角。+X 沿桌墙向右，+Y 向上，+Z 朝房间内部。north、south、west、east 分别对应原书桌墙、对墙、入口墙和阳台侧。
- 房间物件的 `x,z` 是底面中心，`y` 是底面高。朝向 `a` 用度，绕 +Y 旋转。使用 `localToRoom` 和 `roomToLocal` 转换坐标。书桌局部原点在左后角的地面，`x∈[0,w]`，`z∈[0,d]`，`rot` 按 90° 计步。
- `variants` 是名称、宽、深、高、类别。Three.js 设备的 `size()` 返回宽、高、深。UI 用 `metrics()` 的 `w,d,h` 命名字段，避免高深颠倒。支撑物的局部偏移为 `ox,oz`。通过 `follow()` 传播支撑关系。
- `get()` 返回当前状态。房间为 `r`，全局桌面参数为 `g`，`plans` 存放三套桌面方案，`s` 引用当前方案，`h` 和 `ui` 保存两种工作区的视图。恢复快照会替换对象引用，回调执行时重新获取状态。
- 墙板与双联面板共享墙面原点和法线。墙板后表面为局部 Z=0，木板前表面与插座安装边的后表面均在 Z=t。移动桌子或更改桌高要保持墙坐标。双联墙插的电源端点与木板厚度联动。

## 改动步骤

### 家具、设备和接线

1. 为款式选择稳定 ID。家具在 `space.js` 注册 `variants`、类别、替换项和支撑关系，设备在 `state.js` 注册标签、参考尺寸、默认摆位和外廓。新建用户物件使用独立的 `newN` ID。修改旧状态时兼容缺省字段。
2. 在对应场景模块构建以底面中心为锚点的网格。复用材质和纹理，通过 `pack()` 合并同材质静态网格。为可单独隐藏的部件建立自己的组和 `userData.layer`，不要把不同图层合成一个网格。
3. 将父子关系和图层条目登记到 `layers.js`。检查点选、逐件显隐、透明、恢复、导出。隐藏物件仍然占用布局空间，「移出房间」才取消占地。测试新增物件和副本能否独立隐藏。
4. 通过 `resizeObject()` 修改尺寸。拖动应只保存一个撤销点，预览使用当前手势起点，松手再提交。检查承托面、悬挂位置、屏幕底座、机箱托板、孔位、碰撞提示和各端口。接头使用与几何相同的局部坐标、旋转和缩放。
5. 给物件加模型名称、搜索词、可访问按钮名称和必要的提示。在 `tests/layout.test.mjs` 加尺寸、贴合和兼容性用例。关键外形在 `tests/geometry.mjs` 检查实际 GLB。

### 重建或新增 Blender 配件

1. 先改 `src/model/accessories.json`。保留已有键，它用于物件款式、快照和 `?product=controller` 等直达链接。`mm` 是宽、深、高，`view` 是 Three.js 近看方向，`wall` 表示贴墙，`angle` 指相对支撑面的默认角度。说明估算部分并在 README 链接实物资料。内置标签和关键词进入全屋搜索。
2. 在 `tools/blender/` 以 `build(root)` 生成一个物件。局部坐标用毫米，+X 向右，+Y 向后，+Z 向上。复用 `geometry.py`，零件保留可编辑的父子层级。把模块登记到 `build.py` 的 `MODULES`，给合照和缩略图分配位置与视角。`fit()` 按应用修改器后的顶点标定底面中心与实际外廓。导出 GLB 时转成米和 Y 向上，坐标顺序变成 X、Z、−Y。
3. `npm ci` 后，使用 Blender 4.5 LTS 执行 `npm run models`。必要时通过环境变量 `BLENDER` 指定可执行文件。加 `-- --render` 生成 Cycles 合照。脚本把可编辑工程、无压缩 GLB 和渲染图写入 `.cache/accessories/`。这些文件会被重建覆盖。只提交源脚本和经过检查的 `src/assets/accessories/*.glb`、`*.webp`，合照有变化时更新 `docs/accessories.jpg`。
4. `scripts/models.mjs` 调用锁定版本的 gltfpack，只在单件内部简化、合批和压缩。新增款式须在 `gear.js` 和 `product-card.js` 登记对应 GLB 和 WebP 的静态导入。esbuild 将二者内嵌到 HTML，避免启动时请求外部资源。旧快照里已保存的物件尺寸优先于新默认值。
5. `gear.js` 启动时解码一次，展开量化顶点，应用节点矩阵，再校正为厘米。模板持有网格与材质。实例只改自己的变换与图层，保留 `userData.borrow`，否则重建房间时会重复释放共享资源。房间导出的标准 GLB 无需 Meshopt 解码器。保留每件独立的透明度，不能直接修改共享材质。
6. 添置和复制统一经 `placeItem()`。先按桌子局部坐标找空位，再用房间坐标检测碰撞。墙挂件由 `onWall()` 贴面，避开门窗、木板和已有墙插。手动尺寸和放置后修改共用 `itemLimits()`。尺寸精度与坐标吸附分开处理，避免 2.9 cm 的厚度或 13.373 cm 的底座被取整。
7. `product-view.js` 临时接管原画布，使用同一个渲染器和帧调度。弹窗期间暂停房间快捷键与拾取，退出后归还画布并重算尺寸。目录预览可翻页、添加，已摆放实例按当前尺寸只读预览。`?mode=view` 优先于 `?product=`。不要将近看状态写入快照或房间导出。
8. 在 `tests/products.mjs` 写入独立核对的厘米外廓。`tests/products.test.mjs` 检查真实解码后的尺寸、原点、外部依赖、三角形、绘制次数和字节预算。再跑添置、近看与场景导出测试。检查预览的正背面、接地、遮挡、窄屏和关闭后镜头恢复。若扩大预算，在同一硬件、分辨率和画质下重测编辑及观赏帧率。

### 灯光、交互和性能

- 通过 `resolveLight()` 或 `setLight()` 处理时钟。手动 `lampMode` 高于 `dayMode`。切换工作区与恢复快照时同步机内时间、材质、灯具发光、场景光源和界面主题。用 `new Date()` 读取浏览器时间，避免服务器时区。
- 修改相机或模型后调用 `invalidate()`，不要增加常驻第二个动画循环。尺寸变化同时更新画布、相机投影和二维标注。避免共面网格闪烁。重建时清理旧几何，并保留带 `borrow` 标记的共享资源。
- 修改前调用 `remember()`。几何改变时重建必要物体，移动时优先同步变换。更新面板时保留滚动位置、输入焦点和正在拖动的滑块。
- JSON 导入要保留校验和长度限制。旧版 HTML 只读取 `#saved` 的 JSON，禁止运行导入内容。不要把用户的视频、原始图片、浏览器存储、实测记录或本机导出物提交到公开仓库。

### 全屏、观赏和快照兼容

- 浏览器全屏与只读浏览相互独立。按钮调用根元素的 Fullscreen API，状态读取实际全屏元素并监听 `fullscreenchange`。适配 WebKit 和拒绝全屏的浏览器。进入、退出、旋转和改变窗口宽度后，按 `#view` 的实际像素尺寸更新绘图缓冲和相机。勿用 CSS 拉伸画布。
- `?mode=view` 只决定首次打开的模式。用 `get().viewing` 检查当前状态，避免把观赏或全屏写入快照。新编辑控件放在 `editorAreas` 已覆盖的容器里，其他入口需一并设为 `inert` 并收起。仅允许浏览动作进入 `allowed`。不要把整个面板列入允许范围。
- 新快捷键、拾取、拖动、延迟回调和浮层要检查只读状态。进入时结束尺寸和拖动手势，停用点选隐藏。保留透视视角转头、键盘漫游和正交相机轨道控制。共用 `#skyTools`，避免监听器重复注册。单测之外还要对比两种工作区导出的物件数据。
- 快照按页面路径和已内嵌快照的标识区分。只有新键不存在才读旧键，空数组代表用户主动删空。保持旧版文件格式兼容，禁止批量扫描或清理同一来源下的其他本地存储。旧版路径和标识只用于迁移与回归测试。

## 本地与部署

推荐 Node.js 24。首次执行 `npm ci`，`npm run dev` 监听源文件，`npm run preview` 提供已构建的页面。服务器只监听回环地址，默认 4173。源码修改后执行下列检查。

```sh
npm run format
npm run check
npx playwright install chromium
npm run test:browser
npm run test:view
npm run test:snapshots
npm run test:scene
npm run test:accessories
npm run test:inspection
npm run test:perf
WITH_GEAR=1 npm run test:perf
WITH_GEAR=1 WITH_VIEWER=1 npm run test:perf
```

- `npm run check` 包含格式、模型单元测试和生产构建。构建将样式、代码和依赖声明写入 `dist/index.html`。保留模板中的两个打包标记及 `#saved`。构建产物不进 Git。
- 使用 `ROOM_URL` 覆盖测试地址，`ROOM_RESULTS` 指定截图和导出目录。macOS 默认优先使用 Chrome，其他环境可安装 Playwright Chromium。可用 `npx playwright install webkit` 和 `ROOM_BROWSER=webkit npm run test:view` 检查另一种浏览器引擎。软件渲染和硬件帧率应分开报告。性能测试可选环境变量 `MIN_FPS`。
- 推送 `main` 触发 Pages，PR 只构建检查。首次部署将仓库的 Pages Source 设成 GitHub Actions。检查 Actions 中的 build 和 deploy，再确认线上 HTML 的内容与本地构建一致。对线上地址重新执行浏览器、观赏、快照迁移、几何、配件与近看测试。遇到缓存延迟，核对已部署提交和响应内容。
- 可手动复测四套房间预设、三套桌面布局、门口走动、左右抽屉、透明图层、灯光优先级、窄屏布局和快照跨版本恢复。入口链接、操作说明或存储格式变化时同步 README 与页面帮助。
