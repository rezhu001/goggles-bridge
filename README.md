<p align="center">
  <img src="goggles_bridge/app/ui/icon.svg" width="88" alt="Goggles Bridge 图标">
</p>

# Goggles Bridge 简体中文版

简体中文 · [English](README.en.md)

通过 USB 把电脑桌面显示在 DJI 飞行眼镜里。模拟器和控制器在电脑上运行，眼镜使用原厂固件。桌面应用默认使用简体中文，可随时切换英文并保存选择。

[快速上手与实机验收](README.zh-CN.md) · [下载 Windows 中文版](https://github.com/rezhu001/goggles-bridge/releases/latest) · [构建安装包](packaging/README.md) · [研究文档](docs/research/README.md) · [参与开发](CONTRIBUTING.md)

![中文版的显示器、帧率、码率与串流设置](docs/images/app-window-zh-CN.png)

*上图为应用的演示模式，版本号、设备状态和性能数据均为模拟值。*

<a id="supported-goggles"></a>
<a id="requirements"></a>

## 先确认设备和系统

Windows 中文版已在 DJI Goggles 2 上实机确认可以连接并显示电脑画面。连接后程序会自动识别型号。下表列出[上游项目](https://github.com/Ammaar-Alam/goggles-bridge)有出画记录的组合。不同版本的实测范围见[实验记录](docs/research/EXPERIMENTS.md)。

| 飞行眼镜 | 设备标识 | 已有出画记录的固件 |
| --- | --- | --- |
| DJI Goggles 2 | `E3T ZV900` | 01.11.00.00、01.12.00.00、01.14.00.00 |
| DJI Goggles Integra（飞行眼镜一体版） | `E3T ZV901` | 01.09.00.00 |

- **Windows** 支持 64 位 Windows 10 / 11。需要支持 NVENC 的 NVIDIA 显卡或支持 AMF 的 AMD 显卡、Microsoft Edge WebView2 运行时和 DJI USB 驱动。
- **macOS** 桌面应用面向 Apple 芯片和 macOS 12.3 及以上版本。旧系统可按下文从命令行运行。
- **Ubuntu / WSL** 可用于开发、预览和离线测试。在 Windows 电脑上请从 Windows 启动串流。

其他型号的探测记录见 [Goggles 3 兼容性研究](docs/research/GOGGLES3.md)。请以表中已验证的型号安排使用。

<a id="use-the-desktop-app"></a>

## 从安装到出画

在[最新发布页](https://github.com/rezhu001/goggles-bridge/releases/latest)下载 `GogglesBridge-版本号-Setup.exe`，按发布说明核对 SHA-256。已安装中文版的用户也可以在应用底部检查更新。其他平台可按[打包指南](packaging/README.md)自行构建，或直接[从源码运行](#from-source)。[原作者发布的版本](https://github.com/Ammaar-Alam/goggles-bridge/releases)可能只提供英文界面。

### Windows

1. 安装 [DJI Assistant 2（消费机系列）](https://www.dji.com/cn/downloads/softwares/dji-assistant-2-consumer-drones-series) 附带的 USB 驱动。程序核对的是 5.0.0.7 版驱动包中的 64 位 DLL，详见 [USB 接口与会话](docs/PROTOCOL.md#usb-and-session)。
2. 运行中文版安装程序。安装包内含 Python 和 FFmpeg。本地未签名的构建可能触发 Windows 提示，请核对来源和 SHA-256。若缺少 [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)，请先安装运行时。
3. 在开始菜单打开 **Goggles Bridge (zh-CN)**。中文版有独立的安装和设置目录，应用内更新仅查询本仓库的正式发布。可在窗口底部检查更新，发现新版本后点击“更新至”按钮。

### macOS

打开 `GogglesBridge-VERSION.dmg`，将应用拖入“应用程序”。按向导授予屏幕录制权限，必要时重新打开应用。若系统询问是否允许连接配件，选择“允许”。

使用 USB-A 转 USB-C 数据线。只有 USB-C 接口的 Mac 需要搭配 USB-C 转 USB-A 转接头。直接使用双 USB-C 线时，眼镜可能占用 USB 主机角色，导致 Mac 无法识别。

### 连接眼镜

1. 开启眼镜电源，用支持数据传输的 USB 线连接电脑。
2. 在眼镜中进入 **更多 → 大疆虚拟飞行**（More → DJI Virtual Flight）。
3. 在应用中选择显示器，保留默认参数，点击 **开始串流**。在所选屏幕移动窗口，确认眼镜内的画面持续更新。
4. 要切换屏幕或修改参数，先点 **停止串流**。Windows 上也可以给模拟器配置[独立虚拟显示器](docs/VIRTUAL-DISPLAY.md)。

主界面右上角和向导左上角均可切换语言。遇到黑屏、连接中断或驱动提示时，请查看[排查步骤与验收清单](README.zh-CN.md)。界面显示“演示模式”时使用模拟数据。

[查看上游演示视频](https://github.com/user-attachments/assets/273c06b9-3275-4446-9f38-1e03a633cfc1)

<a id="from-source"></a>

## 从源码运行

需要 Python 3.10 或更新版本。请在仓库根目录执行后续命令。只使用命令行时可将 `requirements-app.txt` 换成 `requirements.txt`。

```bash
git clone https://github.com/rezhu001/goggles-bridge.git
cd goggles-bridge
```

Windows 源码运行需要另备 FFmpeg。NVIDIA 路径使用 `gfxcapture` 和 `h264_nvenc`，AMD 路径使用 `ddagrab` 和 `h264_amf`。已安装中文版时也可把环境变量 `GOGGLES_FFMPEG` 指向安装目录下的 `ffmpeg\ffmpeg.exe`。

```powershell
winget install Gyan.FFmpeg
python -m venv .venv-win
.\.venv-win\Scripts\python.exe -m pip install -r requirements-app.txt
.\.venv-win\Scripts\python.exe scripts\goggles_bridge_app.py
```

macOS 需要 Apple 命令行开发工具和 [Homebrew](https://brew.sh) 提供的 libusb。旧于 12.3 的系统还需要 FFmpeg，请使用下面的命令行入口。首次运行会编译采集工具。若终端无法采集，请在“系统设置 → 隐私与安全性”中允许终端录制屏幕。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-app.txt
.venv/bin/python scripts/goggles_bridge_app.py
```

<a id="start-streaming"></a>
<a id="start-streaming-from-the-command-line"></a>

## 命令行串流

先在眼镜中开启虚拟飞行。以下示例选择第一台显示器，目标为 90 fps。按 **Ctrl+C** 停止，日志默认保存在 `work/logs/`。

```powershell
.\.venv-win\Scripts\python.exe scripts\stream_desktop.py --display 0 --fps 90
```

```bash
.venv/bin/python scripts/stream_desktop.py --display 0 --fps 90
```

macOS 脚本会询问是否安装缺失依赖。Windows 自动查找驱动和 FFmpeg，也可通过 `--dll` 和 `--ffmpeg` 指定完整路径。全部参数见 `python scripts/stream_desktop.py --help`。

| 参数 | 含义与可选值 |
| --- | --- |
| `--fps` | 目标编码帧率，可选 60、75、90、100 |
| `--bitrate-mbps` | 码率可选 8、10、12、16、20、24。Windows 另有 30、32、40，受帧率限制 |
| `--display` | 显示器编号，从 0 开始。图形界面从 1 开始编号 |
| `--hide-cursor` | 隐藏鼠标指针 |
| `--capture` | Windows 可选 `gfxcapture` 或 `ddagrab`。macOS 可选 `screencapturekit` 或 `avfoundation` |
| `--encoder` | Windows 可选 `nvenc` 或 `amf`。仅检测到 AMD 驱动时默认使用 AMF 和桌面复制，其余情况默认使用 NVENC 和图形捕获 |
| `--keyframe-seconds` | 完整关键帧间隔，可选 1 或 3 秒 |

## 画质、帧率与延迟

默认输出为 1920 × 1080，目标 100 fps。Windows 在 60、75、90 / 100 fps 下的自动码率分别为 24、30、32 Mbps，macOS 默认 20 Mbps。相同码率下，降低帧率可增加每帧可用的数据量，也会拉长帧间隔。眼镜面板实际显示的独立帧数仍需测量。

Windows 默认使用渐进刷新来减轻周期性模糊，并每 3 秒发送一个完整关键帧。启动时关键帧更密集，方便眼镜开始解码。FFmpeg 9.0 及更早版本在桌面静止时可能只采集少量帧，画面运动后帧率会回升。详见 [Windows 编码质量与复现方法](docs/research/WINDOWS_QUALITY.md)。

上游 Windows 测试使用过 FFmpeg `2026-11-05-git-0893feba65`、NVIDIA 驱动 610.74，以及配备 AMD 驱动 32.0.21045.16010 的 Radeon RX 6700 XT。Mac 测试使用 M2 Pro MacBook Pro、macOS 27.0、Swift 6.4.2 和 Homebrew FFmpeg 8.1.1。

上游在 1080p、目标 100 fps 下测得显示器到镜片的附加延迟中位数，Windows 约 12 ms，macOS 约 10 ms。采集方法、显示器和测量口径会影响结果，详见[延迟测量指南](docs/LATENCY.md)。

若 NVENC 提示驱动过旧，请先更新显卡驱动。部分 GTX 1060 / 1080 用户使用 [FFmpeg 8.1](https://github.com/GyanD/codexffmpeg/releases/tag/8.1) 的 `ffmpeg-8.1-full_build.zip` 后恢复编码。解压后将 `GOGGLES_FFMPEG` 指向 `bin\ffmpeg.exe` 并重启应用，或在命令行使用 `--ffmpeg`。上游旧版 0.3.0 需要退出后替换安装目录内的 `ffmpeg\ffmpeg.exe`。

<a id="run-tests"></a>
<a id="contributing"></a>

## 开发与文档

在安装依赖的 Python 环境中运行 `python -m unittest discover -s tests -v`。浏览器可直接打开 `goggles_bridge/app/ui/index.html` 查看模拟界面。实机测试请单独记录型号、固件和画面表现。

- [中文快速指南与实机验收](README.zh-CN.md) · [打包和发布](packaging/README.md) · [贡献与提交规范](CONTRIBUTING.md)
- [PC 视频协议](docs/PROTOCOL.md) · [实验记录](docs/research/EXPERIMENTS.md) · [研究资料与工具索引](docs/research/README.md)

<a id="license"></a>

## 许可

Copyright (C) 2026 Goggles Bridge contributors。原始代码、文档及本仓库修改采用 [GNU 通用公共许可证第 3 版](LICENSE)（`GPL-3.0-only`）。第三方材料保留各自许可。
