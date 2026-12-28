# 星页 NebulaTab 隐私政策

适用于 Microsoft Edge 扩展 0.3.0 和 0.3.1，更新于 2026 年 12 月 28 日。下方附英文版本。

星页替换新标签页。默认主页可离线使用，无需注册星页账号。扩展没有广告、分析脚本、遥测或开发者运营的数据中转服务器。开发者不接收或出售你的主页内容。星页不读取浏览历史、其他标签页内容或浏览器账户，也不更改地址栏搜索引擎。

## 本机保存的内容

- 你的 Edge 浏览器配置文件中的 localStorage 保存布局、快捷方式和网址、模块文字、自选图标、便笺、待办、专注计时状态、外观和动效设置，以及你选择的天气城市、查询结果、自动更新选择、AI 服务地址和模型名称。请勿把密钥写进地址或模型名称。
- 本地上传的壁纸和字体存入 IndexedDB。主动连接桌面同步文件夹时，星页保存目录句柄并读取其中的当前壁纸清单和对应媒体。另行运行的桌面工具在本机写入同步文件夹。星页不会把这些文件上传到网络。
- 从布局菜单导出的 JSON 可能包含城市名、网址、模块文字、搜索模板和自定义图标。分享前请检查文件。导出不含便笺、待办、聊天、密钥、字体文件、壁纸文件和访问授权。

## 你选择使用联网功能时

- 搜索与跳转。提交搜索时，关键词由浏览器交给搜索框中选定的引擎或自定义搜索网址。输入网址、点击快捷方式或打开 AI 官网时，浏览器访问对应站点。打开 AI 官网不会自动带上草稿。点击复制才会把文字写入系统剪贴板。
- 天气。保存城市本身不会首次授权。点击天气卡片确认后，星页把城市名发送到 geocoding-api.open-meteo.com，再把该城市的经纬度发送到 api.open-meteo.com 获取天气。星页不请求设备定位。单次查询不启用自动更新。选择自动更新后，显示对应模块时会检查缓存，超过 30 分钟可再次查询。缓存过期后可能保留在本机，直至被覆盖或清除。
- AI 对话。发送时，扩展直接向所选接口提交问题、最近最多 20 条上下文消息、模型名称及你提供的 API 密钥。扩展按需申请该主机的访问权限，浏览器的授权可能覆盖该主机的其他端口和路径。远端仅支持 HTTPS，本机还支持 localhost 或 127.0.0.1 的 HTTP 接口。只使用可信的服务和本地进程。密钥、草稿和聊天文本仅保留在当前页面内存，关闭助手面板仍会保留，刷新或关闭标签页后清除。
- 对外请求可能让对应服务看到你的 IP 地址、浏览器信息和请求时间。它们可能记录请求，具体处理和保存期限取决于所选搜索引擎、网站、Open-Meteo 或 AI 提供方的政策。使用前请查看其隐私说明，避免提交敏感内容。第三方可能收费。

## 查看、停止和删除

在主页或编辑器中查看和修改内容。在 AI 面板使用「新对话」或「清除密钥」清理当前服务的会话或密钥。按 E 打开「布局 → 隐私与联网 → 撤销联网授权」可停止天气自动更新，清除天气缓存，终止 AI 请求，清空打开的星页中的会话与密钥，并请求移除已授予的站点权限。此操作保留布局、城市和模型设置。以后重新发送或授权才会再次使用这些服务。

本地数据没有统一的自动删除期限。更换布局或移除模块可能仍留下旧数据。要彻底清理，请关闭星页标签，清除相应扩展的本地存储或卸载星页。请先备份需要的内容。导出文件、剪贴板和同步目录副本需自行清除。撤销不能删除第三方已收到的数据，相关请求请直接联系服务提供方。

有问题请通过 [NebulaTab 项目反馈页](https://github.com/kuyu22/nebulatab/issues) 联系维护者 kuyu22。反馈公开可见，请勿附上密钥、个人资料或私密内容。

# NebulaTab Privacy Policy

For Microsoft Edge extension versions 0.3.0 and 0.3.1, updated December 28, 2026.

NebulaTab replaces the new tab page. The default page works offline without a NebulaTab account. The extension has no ads, analytics, telemetry or developer-operated relay. The developer does not receive or sell your page content. NebulaTab does not read your browsing history, other tabs or browser account, or change the address bar search engine.

## What stays on your device

- Local storage in your Edge profile holds your layout, links, text, icons, notes, tasks, focus timer state, preferences, weather city, cached results, automatic refresh choices, AI endpoint and model settings. Never put a secret in the endpoint or model name.
- IndexedDB holds imported wallpapers and fonts. If you connect a local sync directory, NebulaTab stores its handle and reads the current wallpaper manifest and referenced media. A separate optional desktop helper writes local copies. The extension does not upload those files.
- Exported JSON may include cities, URLs, module text, search templates and custom icons. Check the file before sharing. Notes, tasks, conversations, API keys, font and wallpaper files and access grants are excluded.

## Optional connections

- Search submissions go to the engine selected in the page or your custom search URL. Direct addresses, shortcuts and AI website links navigate to the chosen site. Website links do not send your draft. Copying a prompt places it on the system clipboard.
- Weather requires a choice on the weather card. NebulaTab sends the city to geocoding-api.open-meteo.com and the returned city coordinates to api.open-meteo.com. It does not use device location. A single lookup does not enable automatic updates. If enabled, the module can refresh cached results older than 30 minutes when displayed. Expired data can remain locally until overwritten or cleared.
- When you send an API message, your chosen endpoint receives the question, up to 20 previous messages, the model name and any key you provide. Site access is requested for that host and may cover other ports and paths on it. Remote endpoints require HTTPS. HTTP is also allowed for localhost and 127.0.0.1. Use only trusted endpoints. Keys, drafts and messages stay in page memory until you clear them, reload or close the tab. Closing the assistant panel alone does not erase them.
- Providers may see your IP address, browser details and request time. They may log requests under their own privacy and retention policies. Review the policies of your search provider, visited sites, Open-Meteo and AI service. Avoid sending sensitive information. Third-party charges may apply.

## Your controls

View and edit your data on the page and in the editor. In the assistant, use 新对话 for a new conversation or 清除密钥 to clear the selected key. Press E and choose 布局 → 隐私与联网 → 撤销联网授权 to disable automatic weather updates, clear weather caches, stop AI requests, clear open sessions and keys, and request removal of granted host access. Your layout, city and model settings remain. Future use requires another send or permission choice.

Local settings have no fixed expiry. Replacing a layout or deleting a module can leave data behind. Back up what you need, close open tabs and clear the extension’s local storage or uninstall it to remove local data. Clear clipboard contents, exports and sync folder copies separately. Revocation cannot recall data already sent. Contact each provider about deletion requests.

Contact kuyu22 through [NebulaTab issues](https://github.com/kuyu22/nebulatab/issues). Reports are public. Never include keys, personal details or private content.
