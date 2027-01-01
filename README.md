# 桌面布局规划

**[在线编辑布局](https://akihazhang.github.io/desk-layout/)**　·　**[直接观赏](https://akihazhang.github.io/desk-layout/?mode=view)**　·　**[近看六款配件](https://akihazhang.github.io/desk-layout/?product=controller)**　·　[维护指南](AGENTS.md)　·　[部署记录](https://github.com/AkihaZhang/desk-layout/actions)

用自己的房间试摆一台电脑。可以在全屋里移动桌椅和电钢琴，也可以进入书桌近景，看看机箱放在哪里、接线怎么走、抽屉拉开会不会挡住东西。页面直接在浏览器运行，支持保存一份带当前布局的离线 HTML。

[![桌面布局规划的全屋视角与物件面板](docs/preview.jpg)](https://akihazhang.github.io/desk-layout/)

## 全屏和观赏

顶部的两个按钮可以单独使用，也可以一起用。

- **全屏**保留当前工具和镜头。点「退出全屏」或按 `Esc` 退出，画布和界面会跟着窗口重排。浏览器无法提供系统全屏时，页面会提示并改用页内铺满。
- **观赏模式**收起编辑工具。拖动物品只会转动视角，尺寸、位置、显隐、增删和编辑快捷键都暂停。可以切换全屋与书桌、漫游、缩放、选预设视角或调节灯光。点「返回编辑」即可继续摆放。
- 收藏[观赏入口](https://akihazhang.github.io/desk-layout/?mode=view)可以每次直接浏览。页面不会自行申请全屏。观赏模式用于防止误操作，访问者可以自行返回编辑。改动只影响自己的本地副本。

## 第一次使用

1. 在「全屋」切换视频摆位、工学椅、钢琴换墙或琴桌互换。选中物品后拖动，或在「外形尺寸」拖动宽、深、高滑块。墙柜初始锁定，点锁形按钮即可解锁。
2. 进入「书桌」比较 A 桌下右侧、B 桌面右端、C 桌下左侧。用「走线」检查主机 DP、PS5 HDMI、显示器耳机口到音箱的连接，预览桌后、侧绕及右立板穿线方案。
3. 用搜索框或 `Ctrl / ⌘ + K` 搜索「木板」「PS5」「机箱尺寸」「路由器背面」或「中抽屉」。按 `H` 可隐藏或显示选中物品。「显隐」可调整单个物件、部件或线缆的透明度，新增物件也会列出。
4. 拖动空白处旋转视角，用滚轮或双指缩放。在「门口」等室内视角拖动转头，用 `W A S D` 走动，`Q / E` 升降，按住 `Shift` 加速。画质菜单能查看移动帧率，停下后恢复细节。
5. 点灯泡开关灯。昼夜按钮可预览白天、黄昏、夜间，或跟随本地时间。自动模式从 06:00 起为白天，18:00 起为黄昏，19:00 起为夜间。夜间自动开灯并切换暗色界面。手动开关灯后，点昼夜菜单中的「恢复夜间自动开灯」即可重新联动。
6. 点「存快照」保留一个版本。「读取 / 恢复」支持恢复、重命名、导入或导出快照。顶部「保存」支持独立 HTML、当前视角 PNG、全屋或书桌 GLB。

## 尺寸与模型

| 对象     | 默认值与约定                                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------------------- |
| 全屋     | 约 2950 × 2300 × 2650 mm，含门、窗、窗帘、柜体和灯具。房间和门窗尺寸可校正                                     |
| 书桌     | 1500 × 500 × 765 mm，抽屉高 150 mm，桌面至吊柜底 500 mm。按桌板厚 18 mm 估算，抽屉下净高 597 mm                |
| 电钢琴   | 1300 × 344 × 756 mm，琴桌理线缝暂设 60 mm                                                                      |
| 显示器   | P2710R2，27 英寸，外框宽 614.3 mm，屏体深 57.2 mm，底座 205 × 205 mm。屏幕为程序绘制的 Windows 10 浅蓝桌面示意 |
| 墙固木板 | 暂定 1476 × 240 × 18 mm，两片五孔面板贴装在木板表面。移开书桌后保留原墙坐标                                    |
| 机箱     | 金河田墨屿白色，宽 220、深 370、高 408 mm，可调托板和朝向                                                      |
| 游戏机   | PS5 Slim 数字版竖放为默认值，裸机宽 80、深 216、高 358 mm，可试换光驱版。支架单独建模                          |
| 无线设备 | 小米 AX3000T，可随支撑面一起移动。设备端口和布线为布局示意                                                     |

家具和全屋添置的配件输入用厘米，书桌内置设备输入用毫米，界面各字段会标明单位。机箱、屏幕和音箱等设备共用三套桌面方案的尺寸参数。具体设备的标称规格可查阅 [PlayStation 机身说明](https://blog.playstation.com/2023/10/10/new-look-for-ps5-console-this-holiday-season/)、[USB 接口说明](https://www.playstation.com/en-us/support/hardware/ps5-usb-ports-guide/) 和 [小米路由器规格](https://www.mi.com/global/product/xiaomi-router-ax3000t/specs/)。

房间和未实测的安装细节按现场画面估算。碰撞检查使用简化包围盒，线长包含估计余量。开孔前请在实物上复核板材、滑轨、插头、线径和走线空间。腕托、屏幕支架及机箱内部元件等细节以实物为准。

## 六款数码配件

[![六件配件的 Blender 合照，点击可进入三维预览](docs/accessories.jpg)](https://akihazhang.github.io/desk-layout/?product=controller)

1. 在「全屋 → 添置 → 数码」点卡片右上角的「近看模型」，拖动旋转，滚轮或双指缩放。放大后用右键或双指平移，双击复位。用左右箭头切换配件，按 `Esc` 回到房间。也可以按 `⌘ / Ctrl + K` 搜型号。
2. 点卡片或预览窗口里的「添加」按参考尺寸摆放。想先改大小，可以点「按尺寸添置」，用**厘米**填宽、深、高。桌上配件会尝试两种朝向，桌面放不下时会提示并暂放地面。插排会先在书桌后方找一段空墙，可以改挂到其他墙面。
3. 选中物件，在「外形尺寸」拖滑块、直接输数值或点「恢复默认」。点「近看模型」查看改动后的比例。每件和它的副本都能独立移动、调尺寸、隐藏或调透明度。隐藏只改变显示，「移出房间」才会释放占地。

下表按**宽 × 深 × 高**列出网页默认外廓，单位为毫米。点物件名可以旋转查看，点型号可以核对参考资料。

| 配件                                                                            | 参考型号                                                                                                              | 外廓（mm）            | 造型与取值                                                     |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------- |
| [无线手柄](https://akihazhang.github.io/desk-layout/?product=controller)        | [索尼 DualSense CFI-ZCT1W](https://www.playstation.com/en-gb/accessories/dualsense-wireless-controller/buy-now/)      | 160 × 106 × 66        | 平放，包含握把、摇杆、触控板、肩键和充电触点                   |
| [手柄双充座](https://akihazhang.github.io/desk-layout/?product=chargeDock)      | [索尼 CFI-ZDS1](https://www.playstation.com/en-gb/accessories/dualsense-charging-station/)                            | 52 × 159 × 62         | 前后两组充电槽和触点，放上桌时优先横向摆放                     |
| [天窗 CD 机](https://akihazhang.github.io/desk-layout/?product=cdPlayer)        | [飞傲 DM13 BT](https://www.fiio.com/dm13_parameters)                                                                  | 137.5 × 144.7 × 28.7  | 透明上盖、光盘、前屏、按键和背部接口                           |
| [三合一充电站](https://akihazhang.github.io/desk-layout/?product=chargeStation) | [贝尔金 WIZ017](https://www.belkin.com/au/p/3-in-1-wireless-charger-with-official-magsafe-charging-15w/P-WIZ017.html) | 172 × 133.73 × 143.64 | 深、高采用产品参数。宽度按照片估算两端充电盘的总跨度           |
| [壁挂四位插排](https://akihazhang.github.io/desk-layout/?product=wallStrip)     | [公牛 GN-B2040](https://best.pconline.com.cn/youhui/15420799.html)                                                    | 255 × 29 × 54         | 按第三方资料估算横挂外壳，不含外接线缆。可单独摆放，保留原墙插 |
| [双层收纳架](https://akihazhang.github.io/desk-layout/?product=deskRack)        | [山崎 Tosca 7816](https://www.yamajitsu.co.jp/products/242637)                                                        | 330 × 120 × 190       | 两层木纹搁板、弯折金属框和防滑脚                               |

六件模型用 Blender 根据公开规格和产品照片重建，曲面、内部结构和接口位置均有简化。用于试摆和估算占地，预留接头、走线和安装空间时请以手头实物为准。原有房间和设备仍由 Three.js 参数化生成。

## 本机开发

使用 Node.js 22 或更高版本，自动部署使用 Node.js 24。页面采用原生 JavaScript 模块、Three.js、Lucide 和 CSS，由 esbuild 打包。浏览器需要支持 WebGL 2。

```sh
npm ci
npm run dev
```

打开 [本机页面](http://127.0.0.1:4173/)。开发服务器监听 `src/`，修改后刷新浏览器。端口可通过环境变量 `PORT` 调整。

```sh
npm run check
npm run preview
```

`npm run check` 依次检查格式、运行单元测试并构建。只需要构建时运行 `npm run build`。将 `dist/index.html` 单独复制到其他位置即可离线打开。

### 修改 Blender 模型

日常开发和部署直接使用仓库里的 GLB 与缩略图。要改外形，安装 Blender 4.5 LTS，修改 [建模脚本](tools/blender)，在项目根目录运行下列命令。若 `blender` 不在 PATH 中，先把环境变量 `BLENDER` 设为可执行文件的完整路径。

```sh
npm run models -- --render
npm run check
```

`.cache/accessories/` 中的 `accessories.blend` 保留可编辑零件、灯光和相机，同目录有六个通用 GLB 与合照 `studio.png`。只需更新模型和卡片时可省略 `-- --render`。脚本会覆盖生成文件，手工编辑的工程请另存。网页使用 `src/assets/accessories/` 里的压缩版，详见[维护指南](AGENTS.md)。

## 浏览器与三维验证

```sh
npx playwright install chromium
npm run test:browser
npm run test:view
npm run test:snapshots
npm run test:scene
npm run test:accessories
npm run test:inspection
WITH_GEAR=1 npm run test:perf
WITH_GEAR=1 WITH_VIEWER=1 npm run test:perf
```

交互测试检查预设、灯光、快照、尺寸和移动端布局。`test:view` 进出真实全屏，对比观赏前后导出的物体数据，并检查横竖屏及窄屏布局。`test:snapshots` 验证旧网址的快照迁移和 JSON 兼容。安装 Playwright WebKit 后可用 `ROOM_BROWSER=webkit npm run test:view` 复测。场景测试下载网页导出的 GLB，逐层应用变换并核对墙板、插座与主机外壳。`test:accessories` 检查手动输入、摆放、缩放和独立显隐，`test:inspection` 检查六件预览、直达链接、桌面与手机布局、复制和离线重开。性能测试统计室内走动加转向时 WebGL 实际绘制的帧数。`WITH_GEAR=1` 一次加入六件，`WITH_VIEWER=1` 切换到观赏模式。60 FPS 是目标，结果受设备、浏览器和显示器影响。macOS 默认优先使用已安装的 Chrome。测试产物只写入 `test-results/`。

## 发布与数据

`main` 分支每次推送触发 [GitHub Actions](.github/workflows/pages.yml) 检查和部署，Pages 只接收 `dist/`。项目无后端。快照默认只在当前浏览器本地保存。在同一浏览器、同一用户配置中打开新版 Pages，会首次尝试读取旧网址的布局快照，保留原数据。跨设备或从旧离线文件迁移时，在「读取 / 恢复」中导入旧 JSON 或保存过的交互 HTML。公开源码和发布包不包含拍摄视频、个人快照或本机路径。
