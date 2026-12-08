# 研究资料与工具索引

<a id="reverse-engineering-data-and-tools"></a>

简体中文 · [English](README.en.md) · [返回首页](../../README.md)

上游已在原厂 DJI Goggles 2 的虚拟飞行模式下，通过电脑端 USB 接口显示 Windows 和 macOS 画面。最初设备标识为 ZV900，报告固件为 01.11.00.00。另一台运行 01.14.00.00 的眼镜显示了测试图案和 Windows 桌面，见[固件 01.14](EXPERIMENTS.md#firmware-0114)。运行 01.12.00.00 的眼镜连续显示了 10 分钟 macOS 桌面，见[固件 01.12](EXPERIMENTS.md#firmware-0112)。镜片中还确认过运动图案和 Uncrashed 游戏画面。

程序在 **MI04 上使用 DUML V1 的 `0b/53` 报文**，沿用移动端的 32 字节视频元数据，每片最多承载 978 字节编码数据。原始移动端 V2 封装在仿真中与原生输出一致，但通过这条电脑端连接发送时未出画。

<a id="protocol-and-analysis"></a>

## 协议与分析

建议先阅读电脑端协议，再按需要查看实验记录、原生实现和复现步骤。

| 文档 | 内容 |
| --- | --- |
| [电脑端协议](../PROTOCOL.md) | USB 接口、握手和 V1 视频包 |
| [移动端协议](MOBILE_PROTOCOL.md) | Android 调用链、V1 / V2 布局、LogicLink 与时间戳 |
| [文件与来源](ARTIFACTS.md) | 下载地址、版本、哈希和分析工具 |
| [原生程序分析](NATIVE_ANALYSIS.md) | ARM 地址、Windows 相对虚拟地址和 USB 驱动函数 |
| [实验记录](EXPERIMENTS.md) | 传输测试、主机耗时和编码质量测量 |
| [Windows 编码质量](WINDOWS_QUALITY.md) | 默认编码配置、质量指标、主机耗时和复现方法 |
| [复现步骤](REPRODUCE.md) | 仿真、Ghidra 脚本、报文样本和基准测试 |
| [立体显示与头部追踪](STEREO.md) | 左右眼独立画面、USB 头部姿态与 SteamVR |
| [Goggles 3 兼容性探测](GOGGLES3.md) | USB 特征、实测结果、分步探测和 Android OTG 角色测试 |
| [待验证问题](OPEN_QUESTIONS.md) | 接收时序、帧间隔、画质和 USB 中断 |
| [参考资料与相关项目](RELATED.md) | 外部来源、适用型号和视频输入或输出方向 |
| [设备诊断读取](DEVICE_DIAGNOSTICS.md) | 固件清单、日志索引和已知限制 |

<a id="evidence-files"></a>

## 原始记录

以下资料保留原始字段名和数值，便于脚本读取和逐字节核对。

- [REA 清单](evidence/rea-inventory.json)包含 3 条记录、180 个归档条目、152 个图节点和 179 条边，附哈希及原始证据标识。6 处本地 APK 路径使用 `${WORK}` 代替，所有记录均保留。
- [APK ZIP 清单](evidence/apk-zip-inventory.json)和 [Windows 归档来源](evidence/windows-archive-provenance.json)记录文件组成与获取方式。
- [电脑端控制交互](evidence/pc-control-session.json)包含请求和应答字节、原日志行号及日志哈希。所有收录报文均通过 V1 CRC 校验。
- [原生仿真样本](../../tests/fixtures)可与[哈希清单](evidence/fixture-manifest.json)核对。
- [实机主机统计](evidence/live-host-telemetry.json)包含 11 月 7 日对比实验的分时统计及连接事件。
- [证据目录](evidence)中的 `quality-*.json` 文件记录逐帧结构相似性（SSIM）、峰值信噪比（PSNR）和编码大小。未收录桌面参考图像。
- 另有 [CRC 基准测试](evidence/crc-benchmark.json)、[USB 写入等价性](evidence/usb-write-equivalence.json)和[移除时序元数据的离线结果](evidence/timing-sei-offline.json)。

[分析工具](../../tools/research)包括 ARM 仿真程序和 Ghidra 脚本。厂商二进制文件需另行取得。仓库不附 APK、可执行文件、固件、厂商反编译代码、个人桌面录像、设备序列号或带签名的下载地址。

分析覆盖虚拟飞行应用、原生库和电脑端 USB 流量。尚未取得眼镜固件或解码器代码，也未测出面板实际显示的独立帧率。光学计时结果见[显示器到镜片的延迟测量](../LATENCY.md)。
