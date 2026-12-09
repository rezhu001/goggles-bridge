# Goggles Bridge 中文版快速指南

<a id="goggles-bridge-简体中文版"></a>

[中文首页](https://github.com/rezhu001/goggles-bridge) · [English](https://github.com/rezhu001/goggles-bridge/blob/main/README.en.md) · [贡献与提交规范](https://github.com/rezhu001/goggles-bridge/blob/main/CONTRIBUTING.md)

通过 USB 把电脑上的一个显示器投到 DJI Goggles 2 或 DJI Goggles Integra（飞行眼镜一体版）。模拟器和控制器继续在电脑上运行，眼镜使用原厂固件。中文版基于 [Goggles Bridge 0.3.2](https://github.com/Ammaar-Alam/goggles-bridge/commit/f15306426c0ba063daec9acf4dfdcf4538f5be69)，面向 Windows 用户。Ubuntu / WSL 可用于开发和离线测试。实际串流请在 Windows 中启动。

桌面应用默认使用简体中文。主界面右上角或向导左上角可以切换 English / 简体中文，应用会保存选择。命令行帮助、常见报错和运行提示也提供中文。参数名称、设备标识、底层日志和第三方工具输出保留原文。

## 在 Windows 上使用

需要 64 位 Windows 10 或 11、支持 NVENC 的 NVIDIA 显卡或支持 AMF 的 AMD 显卡，以及 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/microsoft-edge/webview2/)。安装包内含 Python 和 FFmpeg。

1. 安装 [DJI Assistant 2（消费机系列）](https://www.dji.com/cn/downloads/softwares/dji-assistant-2-consumer-drones-series) 随附的 USB 驱动。已安装并通过检查时可跳过。使用本程序无需登录 DJI 账号或刷写眼镜固件。
2. 从[最新发布页](https://github.com/rezhu001/goggles-bridge/releases/latest)下载并运行 `GogglesBridge-版本号-Setup.exe`，在开始菜单打开 **Goggles Bridge (zh-CN)**。本地构建未签名，请核对文件来源和 SHA-256。
3. 打开眼镜电源，用可传数据的 USB 线直接连接电脑。推荐 USB-A 转 USB-C。在眼镜菜单进入 **更多 → 大疆虚拟飞行**（More → DJI Virtual Flight）。
4. 在设置向导或主界面选择要显示的屏幕。先使用默认参数，点击 **开始串流**。要更改设置，请先停止串流。
5. 查看眼镜内是否显示所选屏幕，移动一个窗口确认画面持续更新。结束时点击 **停止串流**。

Windows 中文版使用独立的安装目录和设置目录，可与原版共存。更新检查只查询 [此 Fork 的正式发布](https://github.com/rezhu001/goggles-bridge/releases)。没有发布新版时可从本仓库自行构建。原作者发布的安装包可能不包含中文界面。

## 首次接入眼镜时如何验收

Windows 中文版已在 DJI Goggles 2 上确认可以连接并显示电脑画面。更换电脑、线缆或眼镜后，可按下表逐项验证。

| 检查 | 预期结果 |
| --- | --- |
| 接线、开机 | 界面显示驱动已安装、眼镜已连接，识别到设备后显示型号和固件信息 |
| 启动串流 | 眼镜中出现选定屏幕的活动画面，主界面显示实时统计 |
| 连续运行 5 分钟 | 观察是否黑屏、花屏、明显卡顿或频繁跳帧，记录帧率和码率 |
| 停止后切换显示器并重新启动 | 眼镜显示另一块屏幕，停止时设置恢复可编辑 |
| 串流中拔下并重新插入数据线 | 应用提示等待重连，必要时重新打开虚拟飞行，确认画面恢复 |

记录眼镜型号、固件、采集方式和现象，有助于复现问题。设置中的帧率是目标值。界面的 USB 发送耗时仅覆盖电脑写入环节，完整显示延迟需要单独测量。

## 常见问题

- **提示未安装驱动**　确认安装的是消费机系列。项目校验 DJI 5.0.0.7 的 64 位 `libusb0_device.dll`。驱动不匹配时请检查官方安装包，保留原有的校验机制。
- **眼镜未连接或 USB 速度过低**　先退出可能占用设备的 Assistant 2，再换数据线和直连的 USB 接口。确认线缆支持数据传输。
- **一直等待虚拟飞行**　在眼镜中退出并重新进入该模式。电脑无需另装虚拟飞行模拟器。
- **采集失败或选错屏幕**　检查显卡驱动和显示器编号。Windows 可在“Windows 图形捕获”和“桌面复制”之间切换。多显卡环境下，两种方式的屏幕编号可能不同。
- **视频帧过大**　停止串流，调低码率再试。可先选择 60 fps 和自动码率。
- **需要排查日志**　点“打开日志目录”或“复制诊断信息”。设置和日志在 `%LOCALAPPDATA%\Goggles Bridge (zh-CN)`。分享前请移除用户名、设备序列号和私人路径。应用中的“反馈问题”打开原作者的 GitHub 页面。

## 开发和测试

默认分支 `main` 已包含中文界面和文档。

```bash
git clone https://github.com/rezhu001/goggles-bridge.git
cd goggles-bridge
```

Ubuntu / WSL 使用 Python 3.10 或更新版本。已创建虚拟环境时可直接使用其中的 Python。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-app.txt
.venv/bin/python -m unittest discover -s tests -v
```

在浏览器中直接打开 `goggles_bridge/app/ui/index.html` 可预览模拟界面。追加 `?state=streaming` 可查看串流状态，追加 `?state=fresh&lang=en` 可查看英文向导。演示数据无法验证实际 USB 传输。

在 Windows 源码目录用 PowerShell 运行桌面应用。源码方式需要另备支持所选采集方式和硬件编码的 FFmpeg。可将 `GOGGLES_FFMPEG` 指向已安装中文版目录下的 `ffmpeg\ffmpeg.exe`。

```powershell
python -m venv .venv-win
.\.venv-win\Scripts\python.exe -m pip install -r requirements-app.txt
.\.venv-win\Scripts\python.exe scripts\goggles_bridge_app.py
```

命令行示例使用第一台显示器。运行时按 Ctrl+C 停止，日志默认写入仓库的 `work/logs`。

```powershell
.\.venv-win\Scripts\python.exe scripts\stream_desktop.py --help
.\.venv-win\Scripts\python.exe scripts\stream_desktop.py --display 0 --fps 100
```

可选的界面测试使用 Playwright 和本机 Edge，覆盖模拟连接状态、语言切换、参数联动与启停。

```powershell
.\.venv-win\Scripts\python.exe -m pip install playwright
.\.venv-win\Scripts\python.exe tests\ui_smoke.py --channel msedge
```

## 构建 Windows 安装包

使用 Windows 原生 Python 和带 `ChineseSimplified.isl` 的 Inno Setup 7。将 `ISCC.exe` 所在目录加入当前终端的 `PATH`，或安装在默认位置。若编译器没有简体中文语言文件，安装向导会使用英语，应用仍支持中文。

```powershell
.\.venv-win\Scripts\python.exe -m pip install pyinstaller==6.22.3
.\.venv-win\Scripts\python.exe packaging\build_windows.py
$p = Start-Process ".\dist\Goggles Bridge\Goggles Bridge.exe" -ArgumentList "--self-test" -Wait -PassThru
$p.ExitCode
```

构建脚本会下载并校验指定的 FFmpeg。应用目录位于 `dist\Goggles Bridge`，找到编译器时还会在 `dist` 生成安装包。自检返回 0 表示真实桌面窗口已加载后端和界面。眼镜显示、稳定性和断线恢复仍需实机验证。

原项目和本仓库遵循 [GPL-3.0-only](https://github.com/rezhu001/goggles-bridge/blob/main/LICENSE)。第三方组件保留各自许可。更多技术说明见[中文研究索引](https://github.com/rezhu001/goggles-bridge/tree/main/docs/research)。
