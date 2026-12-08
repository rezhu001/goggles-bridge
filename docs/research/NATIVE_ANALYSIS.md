# 原生程序分析与函数地址

<a id="native-analysis-map"></a>

简体中文 · [English](NATIVE_ANALYSIS.en.md) · [返回首页](../../README.md) · [研究索引](README.md)

分析使用 Ghidra 12.1.4 和 JDK 26.0.2。二进制文件哈希与获取过程见[文件与来源](ARTIFACTS.md)。

<a id="android-arm32"></a>

## Android ARM32

表中为指定版本 `libUE4.so` 的**原始 ELF 虚拟地址（VA）**。保存的 Ghidra 工程在此基础上加了映像基址 `0x10000`。使用其他工程时请核对导入基址。

| ELF 虚拟地址 | 函数或用途 |
| --- | --- |
| `049f3548` | `UDeviceManager::InitAllDeviceRef` 选择传输方式和服务 |
| `049efa28` | `DeviceBaseGlass::InitDevice` 注册本地接收观察者 |
| `049f1d2c` | ZV900 构造函数，设置控制和视频目的地址 |
| `049f0adc` | Pigeon 构造函数，使用独立配置 |
| `049f0810` | 设备层 `SetSimMode`，构造 4 字节请求 |
| `049f08b0` | 命令集层 `SetSimMode`，使用 V1 `0b/1a` |
| `049f52ac` | `GetSimMode`，使用 V1 `0b/1b`，载荷为 `00` |
| `049feb48` | 还原出的心跳定时器回调，构造 6 字节请求 |
| `049fdc0c` | 模拟器模式确认回调 |
| `049fec98` | 设备标识回调 |
| `049f0094` | 发送视频前检查连接状态 |
| `049f0128` | 原生视频分片，函数长度 1,276 字节 |
| `049e3924` | V2 会话序列化及可选 LogicLink 封装，648 字节 |
| `049f5c74` | V1 序列化器，480 字节 |
| `049f6448` | V2 序列化器，664 字节 |
| `049f4120` / `049f4158` | CRC8 / CRC16 辅助函数 |
| `049b28b4` | Android MediaCodec 编码器配置 |
| `04f64a9c` | 游戏后备缓冲区回调，为 ZV900 选择 1920 × 1080 |
| `04f663a0` | 向眼镜发送画面的压缩回调 |

[目标列表](../../tools/research/targets)保留符号名、大小和 ARM/Thumb 状态。`FocusedNative.java` 会先移除指定范围内重叠的定义，再反汇编和反编译。请在新建的分析工程中复现。

发送路径还涉及下列函数。

| 库 | ELF 虚拟地址 | 用途 |
| --- | --- | --- |
| `libunrealbridge.so` | `00008e88` | `GetAsyncIO` 服务映射 |
| `libunrealbridge.so` | `000077f6` | `ServiceportAsyncIO::Write` |
| `libdjisdk_datalink.so` | `00074788` | `ServicePortFactory::GetServicePort` |
| `libdjisdk_datalink.so` | `0006b8d4` | `AoaServicePort::Impl::SendData` |
| `libc++_shared.so` | Thumb `0003ffa8` | 确认时钟单位，将 `clock_gettime(0)` 换算为微秒 |

<a id="native-emulation"></a>

## 原生仿真

仿真器执行选定的 ARM 函数，拦截分配、内存复制与清零、时钟和有符号除法调用。执行到预期范围外的地址即判失败。程序保留模拟引用以避免触发无关的 C++ 析构函数。仿真期间不运行 Android、JNI、动态加载器，也不发起网络或 USB 调用。

各仿真程序均限制指令数和执行时间。

| 仿真程序 | 核对内容 | 每个用例的上限 |
| --- | --- | --- |
| `emulate_serializer.py` | 不同路由、标志和载荷下的 V2 字节 | 300 万条指令 / 5 秒 |
| `emulate_v1.py` | V1 请求和响应的序列化字节 | 300 万条指令 / 5 秒 |
| `emulate_video.py` | 1、65,404、65,405 和 130,809 字节输入的分片与计数回绕 | 100 万条指令 / 5 秒 |
| `emulate_video_wire.py` | 截至拦截 AsyncIO 的完整发送流程，覆盖 200 和 130,809 字节输入的原始与封装形式 | 2,000 万条指令 / 20 秒 |

完整链路仿真在写入结果前逐字节核对 Python 实现。每个程序都检查输入二进制文件的哈希。对应输出见[原生仿真样本](../../tests/fixtures)。

<a id="windows-simulator"></a>

## Windows 模拟器

`DFSM-Win64-Shipping.exe` 的映像基址是 `0x140000000`。下表给出**相对虚拟地址（RVA）**，使用时须加上基址。PE 展开记录可能只描述函数片段。

| RVA | 观察结果 |
| --- | --- |
| `03004dd0` | 导出函数 `GetAsyncIO` 将服务 1 映射到核心服务 2 / `Win32UsbServicePort`，将服务 7 映射到核心服务 3 |
| `00b04150` | 初始化时为眼镜和通用设备请求服务 1 |
| `00783690` | USB 配置使用 PID `0020`、接口 4、IN85、OUT04 |
| `035341e0` | 枚举 USB、占用接口、建立异步端点，并检查固定 USB 位置 |
| `03533f10` | 将待发数据复制到 2,048 字节任务中排队，此处不加 LogicLink 前缀 |
| `035355c0` | 异步提交与回收写任务，超时 150 ms，重试次数有限 |
| `030065e0` | 转发 `ServiceportAsyncIO::Write` |
| `00aff100` | ZV900 目的地址和初始 LogicLink 标志 |
| `00b07d80` | 发送 V1 `0b/1a` 请求，载荷为 `01010000` |

数据区 RVA `043a0a50` 的固定比较字符串为 `USB0000.0014.0000.005.000.000.000.000.000`。该检查可能限制这一版本接受的电脑连接位置。RVA `00b083f0` 是定时器工作函数。在 `00afd000..00b10000` 范围内搜索常量，未找到移动端视频分片上限。可执行文件其余部分没有做这项搜索。

<a id="dji-usb-dll-and-assistant"></a>

## DJI USB 动态库与 Assistant

程序使用 Assistant 提供的 x64 `libusb0_device.dll`，加载前会核验哈希。模拟器附带的 USB 动态库版本不同。

DJI 在 `usb_device` 的 512 字节 `filename` 后增加了 512 字节 `location` 数组。在 64 位指针和紧密排列的字段布局下，设备描述符起始偏移为 1,048，结构总长 1,092 字节。原版 PyUSB 的 libusb0 结构与此不兼容。后端使用适配后的应用二进制接口（ABI），相关函数如下。

| x64 DLL 虚拟地址 | 观察结果 |
| --- | --- |
| `1800047a8` | 导出 `usb_bulk_write`，调用同步辅助函数 |
| `1800046cc` | 创建上下文、提交、等待并释放。超过 65,536 字节的请求会分块 |
| `1800049b0` | 初始化异步批量传输，包含 80 字节上下文和 Windows 事件 |
| `180004410` | 重置事件并通过重叠 I/O 的 `DeviceIoControl` 异步提交 |
| `180004524` | 等待并回收结果 |
| `180004674` | 关闭事件并释放上下文 |
| `1800056d0` | 取消端点操作，当前桥接程序未调用 |

每次写入 2 KiB 和 16 KiB 都能正常出画。API 写入大小与 USB 端点的 512 字节最大包长相互独立。复用异步上下文有望减少重复分配，实施前需验证取消行为和缓冲区生命周期。

在 Assistant 的另一个进程 `DJIService.exe` 中，虚拟地址 `00754870`（`DJIUSBDeviceIO::writeData`）使用 2,048 字节任务，虚拟地址 `00752ff0` 异步提交并回收任务。最初的分段实验据此选择任务大小。
