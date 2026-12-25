# NebulaTab · 星页

一个可以从空白开始搭建的 Chromium 新标签页。首页没有固定的导航栏或品牌区。每个模块都可以移动、缩放、复制、移除或单独改样式。

**当前为 0.1 预览版。** 纯 HTML、CSS 和 JavaScript，无运行时框架、账号系统或服务器依赖。

![极简主页](docs/home.png)

## 先试一下

- 下载源码，解压后打开 `app/index.html`。也可在仓库根目录运行 `npm start`，然后访问 `http://127.0.0.1:3000/`。开发服务器需要 Python 3。
- 点击右下角的滑杆图标，或按 **E** 进入编辑。右击或长按空白处也可进入。
- 在「布局」里选择极简、图标导航、工作台或空白。切换预设会重新创建模块，保存前可以撤销。
- 在「模块」里添加组件。拖动位置，拉右下角改大小，按住 Alt 暂时关闭居中吸附。点选画布中的模块，右侧可调独立参数和层级。
- 点击「完成」保存到本地。「取消」放弃这次布局编辑。编辑时用 Ctrl / ⌘ + Z 撤销，加 Shift 重做。选中模块时按 Delete 移除。
- 在「布局」中可以隐藏设置按钮。隐藏后按 **E** 或右击空白处重新进入。
- 按 **/** 聚焦搜索，输入内容后按 Tab 带入 AI 助手。若不需要 AI，在搜索框模块设置中关闭入口即可。

![模块编辑器](docs/editor.png)

## 安装为新标签页

1. 下载并解压扩展包。在源码仓库中，扩展目录是 `app/`。
2. 打开 `chrome://extensions` 或 `edge://extensions`，启用开发者模式。
3. 选择「加载已解压的扩展程序」，选中**直接包含 manifest.json 的目录**。
4. 新开标签页，若浏览器询问是否保留新标签页更改，请按自己的偏好选择。浏览器受组织管理时，安装可能受到限制。

网页和扩展的存储相互独立。可在「布局」导出 JSON，再在扩展中导入。导出包括文字、站点链接、自定义 Logo 和样式，分享前检查内容。不会导出聊天、密钥、便笺、待办、上传的壁纸文件或授权。导入后会生成新的模块编号，不会自动找回旧便笺。清除浏览器数据或卸载扩展可能丢失本地内容。

## 12 个模块

| 模块 | 可以修改什么 |
| --- | --- |
| 时钟、日期 | 字体、12/24 小时、秒数、年份和农历 |
| 搜索框 | 搜索引擎、跳转方式、提示文字、AI 入口。自定义网址使用 `%s` 作为关键词占位 |
| 快捷方式、独立链接 | 自己的网站、名称、图标和位置。右击快捷方式编辑，也可在编辑面板操作 |
| 文字、自定图标 | 个人签名或本地 Logo，可上传不超过 350 KB 的 PNG、JPEG、WebP |
| 便笺、待办、专注计时 | 各自独立的本地内容，计时长度可自定义 |
| 天气 | 填写城市后使用 [Open-Meteo](https://open-meteo.com/) 的地理编码和天气服务，不请求设备定位 |
| AI 助手 | 作为独立入口或放进搜索框。可打开官方账号页面或配置兼容 API |

![工作台预设](docs/studio.png)

## 动效和本地壁纸

支持图片、GIF、MP4、WebM、纯色及双色渐变，实际解码格式取决于浏览器。选择目录时只展示其中符合扩展名的图片和视频，不执行壁纸项目里的脚本或程序。只将选中的媒体保存在浏览器 IndexedDB 中。较大文件需要足够的本地空间。

粒子支持星光、落樱、细雨、飘雪。鼠标跟随、粒子视差与点击涟漪可独立关闭。可选静态或 15 / 30 / 60 / 120 FPS 目标帧率。页面不可见时会暂停特效和视频。静态模式暂停粒子和视频，GIF 等由浏览器解码的动图可能继续播放。视频有声播放可能需要用户交互。电池模式受浏览器 Battery Status API 支持情况限制。

### 可选的 Wallpaper Engine 桌面同步

仅在 Windows 桌面环境中使用，需已安装 Wallpaper Engine 与 Python 3.10 或更新版本。该功能为实验性，已通过本地文件测试，尚未在真实的 Wallpaper Engine 环境中验证。

1. 启动 Wallpaper Engine。在项目目录运行以下 PowerShell 命令，按实际安装位置修改两个路径。使用自己信任的已安装程序。

```powershell
py tools/wallpaper_sync.py --exe "C:\Program Files (x86)\Steam\steamapps\common\wallpaper_engine\wallpaper64.exe" --library "C:\Program Files (x86)\Steam\steamapps\workshop\content\431960"
```

2. 星页编辑器中打开「壁纸 → 连接桌面同步文件夹」，选择上一步显示的用户目录下的 `NebulaTabSync`。请使用专用的空目录。需要支持文件系统访问权限的桌面 Chromium，某些情况下需重新授权。
3. 保持工具运行。按 Ctrl + C 停止。可选参数 `--monitor 0` 选择显示器，编号从 0 开始。

同步工具每 5 秒调用一次 [Wallpaper Engine 官方 getWallpaper 命令](https://help.wallpaperengine.io/en/functionality/cli.html#get-current-wallpaper)，只读取指定库内的当前作品。它将媒体副本和 `current.json` 写入同步目录，浏览器可见时每 4 秒读取一次。无需网络端口、录屏或管理员权限。只有壁纸切换或文件变更才复制。预留足够的磁盘空间，停止后最新副本仍保留在输出目录。

对于场景或网页项目，工具尝试读取 `project.json` 中可用的视频、图片或预览图。无法复现原生场景、音频脚本和桌面交互。没有兼容文件时保留上一张壁纸。请仅使用有权使用的媒体。

## AI 和隐私

- 账号入口在新标签中打开 ChatGPT、Gemini、DeepSeek、Claude、豆包或 Kimi 的官方页面，由用户在官网登录。问题不会自动发给网站。
- API 对话支持 OpenAI 兼容的 `/chat/completions` 接口，可选服务商预设、Ollama 或自定义地址。模型 ID 需对应服务商已提供的模型。填写 Base URL，例如 `http://localhost:11434/v1`，不要重复添加接口路径。
- 服务地址和模型名称保存在浏览器本地。密钥和消息仅在当前标签页内存中保存。刷新即清除。发送时会把最近的对话上下文发给所选服务商。仅向可信服务发送信息，使用第三方 API 可能产生费用。
- 普通网页受服务商跨域策略限制。扩展仅在实际发送对话时按需申请目标域名的访问权限。建议在本地安装并检查源码后再填入真实密钥。
- 默认壁纸、字体和图标都在本地。使用搜索、跳转到网站、配置城市天气或发送 API 请求时才会访问相应第三方。

## 开发与测试

```sh
npm test
python3 -m unittest discover -s tests
npm install --no-save --package-lock=false --ignore-scripts playwright@1.56.1
npx playwright install chromium
npm run test:browser
```

使用 Node.js 22 或更新版本。最后三行仅用于可选的浏览器自动化测试，已有 Chromium 时可以用环境变量 `CHROME_PATH` 指定可执行文件。浏览器测试模拟模型的流式响应，不产生真实 API 费用。测试覆盖网页交互，不包含安装扩展或登录第三方服务。

- `app/model.js` 定义模块默认值、预设和导入校验。
- `app/widgets.js` 注册模块渲染函数。扩展模块时在 `types` 和 `widgets` 中增加同名项，并在 `main.js` 的 `inspect` 中按需提供专属设置。
- `app/main.js` 负责布局、编辑历史和文件导入导出。
- `app/wall.js` 管理媒体、粒子、节能与同步。配套脚本位于 `tools/`。
- `app/ai.js` 提供官网入口和 API 对话。

## 许可

本项目代码使用 [MIT 许可证](LICENSE)。星环湖畔为本项目生成的 AI 插画。两张山水背景来自 [Ridgepaper](https://github.com/kuyu22/ridgepaper)，授权见 `app/assets/Ridgepaper-LICENSE.txt`。Open Sans Light 使用 Apache 2.0 许可，字体声明与许可证随包提供。各服务名称和标志属于相应权利人，仅用于标识链接目标。
