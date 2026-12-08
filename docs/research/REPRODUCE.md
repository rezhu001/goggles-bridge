# 复现研究结果

<a id="reproduce-the-evidence"></a>

简体中文 · [English](REPRODUCE.en.md) · [返回首页](../../README.md) · [研究索引](README.md)

从仓库根目录执行命令，生成文件放在 Git 忽略的 `work/` 目录。厂商二进制文件需要另行取得，请先核对[文件哈希](ARTIFACTS.md)。

<a id="run-packet-and-parser-tests"></a>

## 运行报文与解析器测试

安装 `requirements.txt` 中的依赖后，可在没有眼镜和 GPU 的情况下运行测试。

```powershell
python -m unittest discover -s tests -v
```

测试覆盖原生序列化样本、分片和计数器回绕、CRC 校验、控制应答匹配、描述符筛选、AVI 帧边界、引擎资源释放，以及 2 KiB 与 16 KiB 写入时的字节一致性。

[控制会话样本](evidence/pc-control-session.json)保存了部分实机请求和应答字节。[USB 样本](../../tests/fixtures)包含完整配置描述符和两种实测链路速率的特征，已去除设备序列号及集线器路径。

<a id="packetize-a-synthetic-video-frame"></a>

## 对合成视频帧封包

[合成 H.264 帧](evidence/synthetic-frame.h264)包含一幅由 `testsrc2` 生成的图像及序列和图像参数集（SPS/PPS），已移除访问单元分隔符（AUD）。[电脑端报文文件](evidence/synthetic-frame-v1.bin)保存该帧对应的确定性 V1 报文。[帧清单](evidence/synthetic-frame.json)记录来源和哈希。

使用以下命令生成报文文件。

```powershell
python tools/research/packetize_pc_frame.py --frame docs/research/evidence/synthetic-frame.h264 --output work/research/example-v1.bin
```

此命令只生成本地文件。实际串流还需要识别设备、维护心跳、与控制请求共用序列号，并连续发送完整帧。

<a id="run-native-arm-emulation"></a>

## 运行 ARM 原生代码仿真

从指定的 Android APK 提取 ARM32 版 `libUE4.so` 到 `work/native/`。安装研究依赖后运行各仿真程序。

```powershell
python -m pip install -r tools/research/requirements.txt
python tools/research/emulate_v1.py --binary work/native/libUE4.so --output work/research/v1-oracle.json
python tools/research/emulate_serializer.py --binary work/native/libUE4.so --output work/research/serializer-oracle.json
python tools/research/emulate_video.py --binary work/native/libUE4.so --output work/research/video-oracle.json
python tools/research/emulate_video_wire.py --binary work/native/libUE4.so --output work/research/video-wire-oracle.json
```

每个命令都会检查二进制文件哈希，且拒绝覆盖已有输出。将 `cases` 和 `binary_sha256` 字段与仓库中对应的测试样本比较。完整链路仿真还会在程序内部将原生输出与 `VideoPacketizer` 对照。原生代码在 Unicorn 中执行，内存和时钟调用被拦截，无需 Android 进程或硬件 I/O。

<a id="export-the-rea-inventory"></a>

## 导出 REA 清单

使用兼容 REA 6.7.0 的客户端和服务端打开原始 APK，运行 `inspect_artifact` 和 `inventory_artifact`，再导出证据包。[已发布的清单](evidence/rea-inventory.json)保留全部三条记录，六个本地路径字段使用 `${WORK}`，源记录 ID 保存在 `original_evidence_id` 中。

工具说明见 [REA](https://github.com/morluto/rea)、[JADX 1.5.6](https://github.com/skylot/jadx/releases/tag/v1.5.6)、[Ghidra](https://github.com/NationalSecurityAgency/ghidra) 和 [Unicorn](https://github.com/unicorn-engine/unicorn)。

<a id="analyze-selected-functions-in-ghidra"></a>

## 在 Ghidra 中分析指定函数

[Java 脚本](../../tools/research/ghidra)在[目标列表](../../tools/research/targets)指定的范围创建并反编译函数。`FocusedNative` 会替换范围内已有的函数定义，请新建分析项目。

安装兼容的 JDK，创建项目和输出目录。将 `GHIDRA_DIR` 替换为 Ghidra 安装目录后执行以下命令。

```powershell
$ghidraPath = 'GHIDRA_DIR'
& "$ghidraPath\support\analyzeHeadless.bat" work/research/ghidra g2-arm `
  -import work/native/libUE4.so -noanalysis `
  -scriptPath tools/research/ghidra `
  -postScript FocusedNative.java work/research/arm-protocol.txt tools/research/targets/ue4-targets.tsv `
  -max-cpu 2
```

其他目标文件还覆盖构造函数、CRC、编码器配置、会话初始化和游戏回调。ARM 行依次给出原始 ELF 虚拟地址、十进制长度、ARM/Thumb 标志和符号。脚本会加上导入时的映像基址。`FocusedPe.java` 接受相对虚拟地址、十进制长度和标签，再加上可移植可执行文件（PE）的映像基址。PE 展开记录中的片段长度可能只覆盖函数的一部分。

对 USB DLL，先运行常规分析，再运行 `InspectTransport.java`，导出匹配以下表达式的名称。

```text
usb_(bulk_write|bulk_setup_async|submit_async|reap_async|reap_async_nocancel|cancel_async|free_async)$
```

根据[原生程序分析](NATIVE_ANALYSIS.md)中的被调函数地址追踪分配、等待和取消逻辑。对于通过尾调用转发的导出函数，使用推断出的签名前，应与实际被调函数核对。

<a id="benchmark-frame-release"></a>

## 测量完整帧交付时间

将 `FFMPEG_PATH` 换成 `ffmpeg.exe` 的路径后执行下面的命令。

```powershell
python tools/research/benchmark_framing.py --ffmpeg "FFMPEG_PATH" --out-dir work/research/framing-run-1
```

测试用真实 NVENC 编码器处理按节奏输入的灰色画面和运动 testsrc2 图案，不打开 USB。原始载荷分流器在 AVI 包尚未收全时，就将到达的编码字节送入 Annex-B 解析器，使两种读取器的输入时序一致。比较帧交付时间前先核对帧哈希。复现原测量时使用指定构建，记录 GPU 和驱动版本，避免同时运行其他性能测试。

<a id="compare-streams-on-hardware"></a>

## 在实机上比较串流

使用[命令行程序](../../README.md#start-streaming)做实机测试。最初的 Goggles 2 测试会核对指定 DLL、MI04 描述符、高速 USB、ZV900 标识和模拟器模式应答。每次只运行一个客户端。已测试的命令和封装方式见[传输实验](EXPERIMENTS.md)。

每轮只改一项设置，使用可重复的运动画面。完整日志保留在本地，公开片段前去掉设备序列号和本地路径。用 240 fps 同时拍摄参考屏幕与一侧镜片，可在采样误差范围内测量附加显示延迟。从控制器输入到画面发光的延迟还包括控制器轮询、游戏模拟和渲染。仅凭主机排队和发送耗时无法推算这两项指标。

测试图案、拍摄设置和逐帧计时方法见[延迟测量指南](../LATENCY.md)。
