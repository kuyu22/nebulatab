# NebulaTab 星页 · Edge 提交说明

版本 0.3.1，发布前核对稿。提交物为 NebulaTab-0.3.1-edge.zip。商店素材包和源码包供维护者使用。扩展的简体中文和英文元数据都写在 _locales 中，功能界面为简体中文。

## 商店信息

- 建议分类为生产效率。可先以 Hidden 分发给持有链接的测试者，再根据反馈决定是否公开。隐藏列表仍可由持有链接的用户访问。
- 中文和英文详细描述分别取自 zh-CN.txt 和 en.txt。两种语言可共用 logo-300.png 和六张 1280 × 800 截图。中文宣传图用 promo-zh，英文用 promo-en，两个尺寸分别为 440 × 280 和 1400 × 560。
- 推荐搜索词为新标签页、动态壁纸、快捷方式、专注计时、便笺、桌面布局。英文可用 new tab、wallpaper、shortcuts、focus timer、notes、widgets。
- 支持地址为 [项目反馈页](https://github.com/kuyu22/nebulatab/issues)。项目地址为 [GitHub 仓库](https://github.com/kuyu22/nebulatab)。
- 隐私政策需要公开网址。将 PRIVACY.md 随代码发布到公开默认分支后，打开该文件复制链接，使用未登录窗口验证全文与版本。在此之前不要将本地文件路径或尚未发布的网址填入后台。

## 单一用途

用可自定义的新标签页替换 Edge 默认新标签页，让用户在同一画布组织常用站点、搜索入口和日常信息。模板、壁纸、便笺、计时及可选的天气与 AI 卡片均位于新标签页内。扩展不会修改地址栏搜索提供程序、注入其他网页或读取浏览历史。

## 权限说明

- HTTPS 站点（https://*/*）为可选权限。用户可以填入自己的模型服务域名，安装时无法事先列举。只有用户发送 API 对话时才会申请所选 HTTPS 主机的访问权限。扩展不会请求所有站点的永久访问。
- 本机 HTTP（http://localhost/* 和 http://127.0.0.1/*）也是可选权限，用于用户自行启动的本机兼容模型服务。发送时只申请所选主机。浏览器的主机授权可以覆盖多个端口。API 地址和模型名称本地保存，密钥及会话仅存在当前页面内存中。
- 天气通过公开跨域接口查询，无需地理位置或额外站点权限。仅在用户选择单次查询或自动更新后请求 Open-Meteo。撤销联网授权会停止自动更新，移除天气缓存并请求收回已授予的主机权限。
- 扩展包不执行远程代码。所有应用脚本、字体和默认资源随包提供。模型响应按文本显示，天气使用 JSON，桌面工具是单独的可选本机程序。

## 数据披露核对

涉及个人信息访问或传输，应按实际功能披露。逐项核对认证信息（自带 API 密钥）、个人通信或用户提供的内容（问题与对话上下文）、位置（手填城市和城市坐标）、搜索词与用户选择访问的网址，以及仅在本机保存的模块内容和媒体。不会获取 GPS、浏览历史、其他标签页或账户登录状态。按表单对各类数据的定义和最终发布版本如实填写。后台承诺及开发者协议由发布者本人核实。

## Certification testing notes

This extension replaces the new tab page. The UI is in Simplified Chinese. No account is needed for the default page. Open a new tab, press E, choose 布局 (Layout) → 工作台 (Workspace) and click 完成 (Done). Click the duration in the focus card, select 45 minutes and click 应用. Reload to verify persistence. Open 动效 (Effects) and select 静态 to pause animation.

For optional weather, press E → 模块 → 天气, enter a city such as Hangzhou, save with 完成 and click the weather card. 仅查询一次 allows one lookup. 允许自动更新 enables automatic refresh on future displays when the cache is stale. No device geolocation is requested.

AI 助手 opens a panel. Website links open their respective sites. API chat is optional and requires a user-configured compatible service. With a local compatible server, select 模型配置 → Ollama, supply the installed model ID and use the local base URL. No shared credentials are bundled. Site permission is requested on send. Decline it to verify that the request stops. To clear access, press E → 布局 → 撤销联网授权 → 确认撤销. The extension does not change address-bar search settings.

## 发布前检查

- 确认商店账户、发布者名称、市场、可见性和数据披露与实际发布安排一致。
- 检查隐私政策网址和项目支持地址对外可访问，确认图片、字体和链接标识的使用权。
- 在目标环境验证可选的真实天气和模型服务。商店提交包不包含密钥或测试账户。
- 每次更新提高版本号，重新生成并测试 ZIP，确认截图和文案仍准确。

[微软发布说明](https://learn.microsoft.com/zh-cn/microsoft-edge/extensions/publish/publish-extension) · [Edge 加载项开发人员策略](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies)
