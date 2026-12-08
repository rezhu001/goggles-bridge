# 分析文件与来源

<a id="artifacts-and-provenance"></a>

简体中文 · [English](ARTIFACTS.en.md) · [返回首页](../../README.md) · [研究索引](README.md)

上游于 2026 年 11 月 6 日取得并检查以下文件。DJI 下载接口返回的 CDN 地址会过期。

<a id="android-virtual-flight"></a>

## Android 版大疆虚拟飞行

[Android 下载接口](https://service-adhoc.dji.com/download/app/android/cefd8003-3668-4613-81e8-623bbf5f9839)列在 [DJI 移动端产品页数据](https://www.dji.com/mobile/downloads/products/dji-virtual-flight)的 `dji-virtual-flight` 条目中。当时返回的 APK 信息如下。

| 字段 | 观测值 |
| --- | --- |
| 目录版本 | 1.4.0 |
| 文件名 | `1664350982812-DJI_VIRTUAL_FLIGHT_SHIPPING_142.apk` |
| 清单包名 | `com.dji.virtual_flight` |
| 清单 `versionName` / `versionCode` | `1.0` / `1` |
| 字节数 | 1,991,573,787 |
| SHA-256 | `e6181ea1f5e1dab39f67713c647d1c175de614019b90252a082fd8f2bd122fc2` |
| 对象的 `Last-Modified` | 2022-09-28 07:44:02 UTC |

REA 记录了 180 个 ZIP 中央目录条目、152 个图节点和 179 条边，未报告冲突。未验证 APK 签名块。

JDK 的 `jarsigner` 验证了 JAR 签名，同时报告自签名证书、1,024 位 RSA/SHA1、缺少时间戳和 `JarFile` / `JarInputStream` 结果不一致。这次检查无法确认可信签名者身份，也未验证完整的 APK 签名块。证书主体为 `CN=Android Debug, O=Android, C=US`，SHA-256 为 `ED76702CC1C2C111BA8C5EB4CBAB4C3ADCD5023784548041232A349385E73202`。

APK 包含以下 ARM32 库。

| ARM32 库 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `libunrealbridge.so` | 54,928 | `4657276ff632719ed65f643c276e6804b9fd67c9f8605d139086cd00d648b145` |
| `libdjisdk_datalink.so` | 1,116,256 | `62fc4cdae1f9085eed390c1a62a708d74ed6bac494c300490d3077755d229501` |
| `libdjisdk_jni.so` | 6,698,764 | `1fb6d165a1aac28ec93a21ffb6ce9fe2d2f459630110b9d0bfb031a51cd95a06` |
| `libUE4.so` | 143,645,900 | `c75d099fa9b7a4962909171808857a51c4ef88a02f21e9ae40c1e05924c66df7` |
| `libc++_shared.so` | 见 ZIP 清单 | `66336f9675f720201d2c314f3d559da20b909fcc3eb8677d3ccbabd135e7f9b9` |

静态分析期间没有安装或启动 APK。JADX 处理的子集只含清单、资源和 DEX 文件，不能作为签名 APK 安装。一个无关的 Google 文件 `zzf.java` 反编译失败，本研究使用的配件代码均成功反编译。

<a id="windows-virtual-flight"></a>

## Windows 版大疆虚拟飞行

[Windows 下载接口](https://service-adhoc.dji.com/download/app/pc/3cf0bf93-8700-4b6d-af16-dbdabe3abd4f)列出的版本为 1.4.0，发布于 2022 年 8 月 29 日。分析使用提取出的文件，未运行安装程序或模拟器。

安装包共 3,239,001,413 字节，采用 Advanced Installer 自解压格式。尾部 `ADVINSTSFX` 索引了 48 个嵌入条目。`FILES.7z` 从字节偏移 5,507,584 开始，长度为 3,082,720,056 字节，前 512 字节与 `0xff` 异或编码。研究人员通过核对过的 HTTP 范围请求取回内嵌归档，解码后计算哈希。外层安装包只下载了一部分，没有完整文件哈希。

下表列出提取文件的大小和校验值。

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 解码后的 `FILES.7z` | 3,082,720,056 | `56533e27ac57b99a53de30cf75d124d0b6f3709c39433287fc6e2292464677f4` |
| `DFSM-Win64-Shipping.exe` | 81,050,112 | `7a9a7bc2c05a8b2eabd1b83d8b688655b76848355e3f1ff46d28d80572126722` |
| `libusb0_dji.dll` | 83,824 | `23e6ca9418a102976485110cfb11c20aa3c69d0701cd993b782ca97012b01831` |
| `libusb0.dll` | 87,280 | `c24b231889c6c4856eafb9c90b99ae01cbbbe897498be161624d3bd36266a921` |
| `libusb-1.0.dll` | 108,032 | `9a6d52cf0f9cf6df8986c426f452b6655aa3575c181d7167daf9d9552a827cd4` |

详见[归档来源](evidence/windows-archive-provenance.json)和[选定二进制文件记录](evidence/windows-selected-binaries.json)。可执行文件中包含传输 SDK 代码，这一发现不足以证明官方 Windows 版虚拟飞行支持眼镜。

<a id="dji-assistant-driver"></a>

## DJI Assistant 驱动

驱动来自 [DJI Assistant 2（消费机系列）](https://www.dji.com/downloads/softwares/dji-assistant-2-consumer-drones-series) 2.1.42。安装程序的 SHA-256 为 `95766b985f38658b3aa8ed7c0b79bada38b9c9571111e55a2f1225349a8c5d33`。

上游实验用 PnPUtil 安装了解压得到的 `Drivers_Win10/BULK_DRIVER/bulk_amd64/DEVICE_BULK.inf`，版本为 5.0.0.7，日期为 2024 年 3 月 27 日。当时没有运行 Assistant 安装程序或应用。目录文件和 SYS 文件的签名均验证为 Microsoft Windows Hardware Compatibility Publisher。Windows 会按机器分配发布后的 INF 名称，其他机器不能直接沿用该名称作为安装标识。

运行时后端要求 x64 `libusb0_device.dll` 的 SHA-256 为 `d2c16bd7c7fb2344408259fd083c8fdbeda3b096b8c9d07e48848e99fc2c3743`。另一个用于静态分析的 Assistant 文件 `DJIService.exe` 的 SHA-256 为 `d1087c83b13c9f56685ac65466e276c30be4f87651c51c0eb4ebaa3dce2b4383`。

<a id="tools-used"></a>

## 工具版本

分析使用 REA 6.7.0、Ghidra 12.1.4、JDK 26.0.2、JADX 1.5.6、Unicorn 2.1.4、Capstone 5.0.6、PyUSB 1.3.1、py7zr 1.1.4、innoextract 1.9 和 Python 3.12.13。JADX 发布版 ZIP 的 SHA-256 为 `545ea2be9c242511bc145755cf4bda2485ade42966e096f8b4d3da2a230e8974`。

GPU 采集使用从 FFmpeg 所列发行方获取的 Gyan `ffmpeg-2026-11-05-git-0893feba65-essentials_build`。该次实验归档的 SHA-256 为 `9d2c2ca426699e4e0f180341f001d1e4ed95ae3231b160853f24891c15706ccd`，可执行文件的 SHA-256 为 `a4156224c87b6f2decb59af159360237b4d82b48080bd2b2381c0fb7cd4332d4`。测试硬件为 RTX 5060 Laptop GPU，NVIDIA 驱动版本 610.74。较早的测试使用 imageio-ffmpeg 0.6.0 提供的 FFmpeg 7.1。当前安装包构建所校验的归档以[构建脚本](../../packaging/build_windows.py)为准。
