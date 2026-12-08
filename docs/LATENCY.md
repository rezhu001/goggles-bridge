# 测量显示器到眼镜的画面延迟

<a id="measure-video-delay"></a>

简体中文 · [English](LATENCY.en.md) · [返回首页](../README.md)

用同一台高速相机同时拍到显示器和一侧镜片。找到同一次画面变化，两个位置发生变化的时间差就是眼镜相对显示器增加的延迟。下文数据来自上游实验。

<a id="measured-delay"></a>

## 已测结果

**Windows 的附加延迟中位数为 12.1 ms**，共统计 20 次黑白切换。实验使用原生 D3D11 采集、固件 01.11.00.00 的 DJI Goggles 2、RTX 5060 Laptop GPU 和 240 Hz 显示器，没有额外的 GPU 负载。输出为 1920 × 1080，编码目标 100 fps，码率上限 20 Mbps，NVENC 使用 High 档次和 `p4` 预设。

两个显示区域各取一小块，按亮度越过各自黑白中点（50%）的时刻计算。

| 切换次数 | 中位数 | 均值 | 第 95 百分位 | 范围 |
| ---: | ---: | ---: | ---: | --- |
| 20 | 12.1 ms | 10.3 ms | 16.0 ms | 2.1-16.5 ms |

Windows 桌面命令行程序使用 Windows 图形捕获。该路径的结果见[早期桌面测量](research/EXPERIMENTS.md#monitor-to-lens-delay)。

将 30 fps 导出视频中显示器闪烁的时刻与源端日志对齐，得到每秒实际拍摄时间对应 240.03 个保存帧。

**macOS 的附加延迟中位数为 10.3 ms**，共统计 19 次由黑变白的切换。实验使用 ScreenCaptureKit、固件 01.12.00.00 的 DJI Goggles 2 和配有 120 Hz 内屏的 M2 Pro MacBook Pro。输出为 1920 × 1080，目标 100 fps，码率上限 20 Mbps。

| 切换次数 | 中位数 | 均值 | 第 95 百分位 | 范围 |
| ---: | ---: | ---: | ---: | --- |
| 19 | 10.3 ms | 10.1 ms | 17.3 ms | 3.9-20.3 ms |

下图中，笔记本屏幕在第 584 与 585 帧之间越过 50% 亮度，镜片在第 587.4 帧越过，时间差为 **10.3 ms**。

![连续七帧中，笔记本上的方块在第 585 帧变亮，镜片在第 587 至 588 帧之间变白。](images/latency-mac-transition.png)

MacBook 屏幕从白渐变到黑约需 25 ms，镜片只需约一个相机帧。

![连续九帧中，笔记本上的方块从第 3200 帧渐暗至第 3206 帧，镜片在第 3202 帧变暗。](images/latency-mac-fade.png)

由白变黑的测量会受到这段渐变影响，所以 macOS 结果只统计由黑变白。240 fps 慢动作录像约有 13% 的帧缺失，分析时逐帧读取保存的时间戳。图案平均每 650 ms 切换一次，与设定的 0.65 秒一致。

<a id="count-matching-transitions"></a>

## 对齐同一次变化并数帧

相机以 240 fps 采集时，每经过一帧约为 4.17 ms。把显示器发生变化的那一帧记作零点，数到镜片出现相同变化时经过了多少个帧间隔。

```text
delay_ms = (goggles_frame - monitor_frame) * 1000 / capture_fps
```

下图中，笔记本在第 1103 帧完全变白，镜片在第 1105 帧部分变白，到第 1106 帧完全变白。相差三个帧间隔，即 **12.5 ms**。

![连续七帧中，屏幕和镜片分别在第 1103 和 1106 帧完全变白。](images/latency-full-transition.png)

<a id="choose-one-brightness-criterion"></a>

### 统一亮度判据

两个画面应采用同一种判据，例如完全变亮，或达到黑白两端之间的指定比例。自动测量时，在每个方块内部选取一小块，分别估计当地的黑白电平。相机移动时需要跟踪取样区域。

按变化完成时刻和按中点计算可能得到不同结果。下图中，笔记本在第 601 帧看起来已完全变白，镜片在第 602 帧变白。按完成时刻计算相差一帧，即 **4.17 ms**。

![五帧画面中，笔记本方块在第 600 帧微亮，第 601 帧全白，镜片在第 602 帧变白。](images/latency-short-transition.png)

两处亮度越过 50% 的估计时刻分别为第 599.60 和 601.50 帧，得到 **7.9 ms**。基准测试对每次变化统一采用中点判据。小数帧号由相邻两次亮度采样线性插值得到。

分析时，显示器采用固定的 30 × 30 像素区域，镜片跟踪 16 × 16 像素区域，各自计算灰度均值。取显示器变化前、后各 12 至 40 帧范围内的中位数作为局部黑白电平。越过阈值后须连续三帧保持在新的一侧。

<a id="record-a-test"></a>

## 录制测试视频

仓库附带的测试图案依赖 FFmpeg 中的 FFplay。macOS 请使用虚拟环境里的 Python。

1. 从仓库根目录启动串流。

   ```powershell
   python scripts/stream_desktop.py
   ```

2. 另开终端启动测试图案。

   ```powershell
   python scripts/latency_pattern.py
   ```

   如果系统找不到 FFplay，请追加 `--ffplay "FFPLAY_PATH"`，将 `FFPLAY_PATH` 替换为可执行文件的完整路径。

3. 将测试图案移到正在采集的显示器。确认显示器和镜片中的方块都在变化。
4. 将相机设为 **240 fps 慢动作**。
5. 尽量让两个方块在取景画面中处于相同高度，减小滚动快门带来的时间差。
6. 固定相机和眼镜，锁定焦点与曝光，确保两处亮部均未过曝。
7. 保持串流设置和电脑负载不变，录制 20 至 30 秒。
8. 传输原始录像。聊天应用可能转码，例如 [Discord 会压缩手机上传的视频](https://support.discord.com/hc/en-us/articles/9665451164951-Video-Upload-Quality-Settings-on-Mobile-FAQ)。

附带图案每 0.65 秒切换一次。图示的原生采集测试使用日志记录的 0.65 至 1.35 秒间隔。手工数帧时可忽略小计数器。按 **Esc** 关闭图案，按 **Ctrl+C** 停止串流。

<a id="verify-the-timing"></a>

## 核对时间基准

换算毫秒前，先检查文件保存的帧率。

```powershell
ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate,r_frame_rate,nb_frames,duration -of default=noprint_wrappers=1 "RECORDING_PATH"
```

将 `RECORDING_PATH` 换成录像路径。慢动作导出文件可能标注为 30 fps，但每秒拍摄时间仍保存 240 帧。请用已知的图案切换周期或源端日志核对映射关系。变速片段应单独处理。

播放速度恒定时，可通过播放时间戳计算延迟。

```text
delay_ms = (goggles_playback_seconds - monitor_playback_seconds) * playback_speed * 1000
```

以原速的 1/8 播放时，`playback_speed` 取 `0.125`。以原速的 10% 播放时取 `0.1`。

使用可逐帧前进的播放器。在 Windows 上，下面的 FFplay 命令会叠加帧号。

```powershell
ffplay -noframedrop -vf "drawtext=fontfile='C\:/Windows/Fonts/consola.ttf':text='%{n}':x=20:y=20:fontsize=40:fontcolor=white:box=1:boxcolor=black" "RECORDING_PATH"
```

按 **P** 暂停，按 **S** 前进一帧。若 Windows 安装在其他目录，请调整字体路径。

<a id="report-the-measurement"></a>

## 记录和解读结果

建议采集至少 20 次清晰变化，覆盖黑转白和白转黑。保存每对帧号，报告中位数、均值、范围和样本量。同时列出硬件、采集方式、串流命令、相机设置及播放速度修正。

分享数值时附上裁剪后的连续画面。若剔除了某些切换，请记录原因，例如镜片被遮挡或屏幕渐变过慢。

在 240 fps 下，相邻采样相隔 4.17 ms。曝光、滚动快门、亮度截断和取样区域都会影响过阈时刻。插值只能估计两帧之间的中点，无法保证亚毫秒级物理精度。本测试包含显示扫描和像素响应，衡量的是两个显示端之间的时间差。
