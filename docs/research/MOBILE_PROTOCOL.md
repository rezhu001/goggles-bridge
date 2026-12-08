# 移动端协议与原生发送流程

<a id="mobile-protocol-and-native-send-chain"></a>

简体中文 · [English](MOBILE_PROTOCOL.en.md) · [返回首页](../../README.md) · [研究索引](README.md)

Android 应用发送 V2 视频包。Windows 桥接程序沿用视频元数据，并将外层报文[适配为 V1](../PROTOCOL.md)。

本页 ARM 地址为[文件哈希记录](ARTIFACTS.md)中 `libUE4.so` 的原始 ELF 虚拟地址（VA）。保存的 Ghidra 工程会加上映像基址 `0x10000`。文件偏移量需另行换算。

<a id="entry-points-and-routing"></a>

## 入口与路由

从应用注册到 USB 写入的调用顺序如下。

1. `GameActivity.InitSDKManager_Java` 注册 `WM170` 和 `LinkDevice`，应用类型为 `AppType.MIMO`。配件标识包括 `DJI / com.dji.logiclink` 和 `DJI / com.dji.link`。
2. `DJIUsbAccessoryReceiver` 调用 `UsbManager.openAccessory`，文件描述符传给 `JNIUsbAccessory.native_OnUsbConnected(fd, model)`。
3. `UDeviceManager::InitAllDeviceRef`（`049f3548`）通常选择 unrealbridge 服务类型 4。`libunrealbridge.so` 的 `GetAsyncIO`（`00008e88`）将其映射为核心服务类型 5。`libdjisdk_datalink.so` 中的 `ServicePortFactory::GetServicePort`（`00074788`）为类型 5 构造 `AoaServicePort`。
4. RM510 条件分支选择 TCP 服务类型 2 和 `127.0.0.1:40007`。该地址指向遥控器，无法据此推断眼镜提供 RNDIS 视频服务。
5. `DeviceBaseGlass::SendLiveVideoStream`（`049f0094`）检查连接状态是否为 1 和视频命令对象是否存在，再调用 `V2SimCommandSet::SendVideo`（`049f0128`）。
6. `CommandSession::SendV2Packet`（`049e3924`）序列化 V2，可选用 LogicLink 封装。Unrealbridge 的 `ServiceportAsyncIO::Write`（`000077f6`）转发字节。Datalink 的 `AoaServicePort::Impl::SendData`（`0006b8d4`）将数据入队，下文的视频元数据已在更早的环节加入。

下表列出设备构造函数设定的初值。目的类型和索引均用十六进制表示。

| 构造函数 | ELF 虚拟地址 | 视频目的类型 / ID / 索引 | 初始 LogicLink 标志 |
| --- | --- | --- | --- |
| ZV900 | `049f1d2c` | `1c / 1 / 0900` | true |
| Pigeon | `049f0adc` | `0e / 1 / 0701` | false |

构造完成后，回调仍可更改共享会话的 LogicLink 设置。Pigeon 配置仅做过静态分析，尚未实机验证。

<a id="duml-v1"></a>

## DUML V1

位于 `049f5c74` 的 V1 序列化器长 480 字节，多字节字段按小端序写入。

| 偏移量 | 字节数 | 字段 |
| --- | ---: | --- |
| 0 | 1 | `55` |
| 1 | 2 | 低 10 位为总长度，高位为版本号 1 |
| 3 | 1 | 字节 0 至 2 的 CRC8 |
| 4 | 1 | 发送方类型占第 0 至 4 位，ID 占第 5 至 7 位 |
| 5 | 1 | 接收方类型占第 0 至 4 位，ID 占第 5 至 7 位 |
| 6 | 2 | 序列号 |
| 8 | 1 | 第 7 位为响应标志，第 5 至 6 位为 ACK。本组报文其余位为零 |
| 9 | 1 | 命令集 |
| 10 | 1 | 命令 ID |
| 11 | 可变 | 载荷 |
| 包尾前 2 字节 | 2 | 前面全部字节的 CRC16 |

报文最长 1,023 字节，含 13 字节开销。原生仿真样本覆盖心跳、标识和模拟器模式请求，以及一个响应。电脑端发送方为类型 10、ID 1，移动端为类型 2、ID 0。在记录的实验中，电脑接口使用移动端返回地址时没有收到匹配应答。

<a id="duml-v2"></a>

## DUML V2

位于 `049f6448` 的 V2 序列化器长 664 字节，写出的布局如下。

| 偏移量 | 字节数 | 字段 |
| --- | ---: | --- |
| 0 | 3 | `55 18 08` |
| 3 | 2 | 含校验和的总长度 |
| 5 | 2 | `(ack & 7) << 5` |
| 7 | 4 | 序列号 |
| 11 | 4 | 发送方 `(type << 16) \| (id << 8)` |
| 15 | 2 | 发送方索引 |
| 17 | 4 | 接收方 `(type << 16) \| (id << 8)` |
| 21 | 2 | 接收方索引 |
| 23 | 1 | 字节 0 至 22 的 CRC8 |
| 24 | 1 | 命令集 |
| 25 | 2 | 命令 ID，本实现的源值占 1 字节 |
| 27 | 可变 | 载荷 |
| 包尾前 2 字节 | 2 | 前面全部字节的 CRC16 |

V2 增加 29 字节开销。CRC8 初值为 `0x77`，反射多项式为 `0x8c`。CRC16 初值为 `0x3692`，反射多项式为 `0x8408`，末尾不再异或。生成的查找表与二进制文件中 `04026093` 和 `04026194` 处的数据一致。CRC16 初值指针通过 `088a123c` 解析至 `088e71e0`。

原生 V1 和 V2 分别保存序列号。V1 的 16 位计数器位于 `0892a7ac`，通过全局偏移表（GOT）条目 `088a1158` 引用。V2 的 32 位计数器位于 `0892a7b0`，通过 GOT 条目 `088a115c` 引用。除 ACK 为 2 的情况外，V2 使用该计数器分配序列号。详见[序列号存储记录](evidence/sequence-storage.json)。Windows 适配版将控制和视频都封装为 V1，二者共用分配器，并跳过待应答的控制序列号。

<a id="logiclink"></a>

## LogicLink

LogicLink 可添加 8 字节前缀。小端结构 `<HHI>` 依次包含魔数 `0xcc55`、通道号和内部报文长度。视频通道为 `0x574a`，命令通道为 `0x5749`。封装后的视频以 `55 cc 4a 57` 开头。前缀没有校验和，通道号与 USB 端点编号相互独立。

<a id="video-metadata"></a>

## 视频元数据

`SendVideo`（`049f0128`，长 1,276 字节）将编码器输出缓冲区切成最多 65,404 字节的分片，每片添加以下 32 字节前缀。

| 偏移量 | 字节数 | 字段 |
| --- | ---: | --- |
| 0 | 1 | 零 |
| 1 | 1 | 整个缓冲区是否需要分片 |
| 2 | 1 | 是否为末片 |
| 3 | 1 | 零 |
| 4 | 4 | 全局分片计数器，每片递增 |
| 8 | 8 | 截断后做符号扩展的时间戳 |
| 16 | 4 | 元数据长度，固定为 32 |
| 20 | 4 | 本片编码数据字节数 |
| 24 | 1 | 是否为首片 |
| 25 | 7 | 补零 |

V2 视频使用命令 `0b/53`，ACK 为 3。发送方为类型 2、ID 0、索引 `0101`。ZV900 目的端为类型 28、ID 1、索引 `0900`。内部视频包最长 65,465 字节，加上 LogicLink 后为 65,473 字节。电脑端 V1 保留相同元数据，将每片编码数据上限降至 978 字节。

每片通过 `std::__ndk1::chrono::system_clock::now` 取时间戳。运行库中 Thumb 虚拟地址 `0003ffa8` 处调用 `clock_gettime(0)`，结果以微秒计。发送函数除以 1000，取低 32 位，再符号扩展到 64 位。将时间固定为 `1794000000123` ms 时得到 `7b 94 bb b2 ff ff ff ff`。静态分析和原生仿真均确认了这种截断方式。

<a id="encoder-and-startup"></a>

## 编码与启动

`AndroidCoder::CopySurfaceDataToH264`（`049b28b4`）调用 NDK MediaCodec，使用 `video/avc`、颜色格式 `0x15`、10,485,760 bit/s、60 fps 和 3 秒 I 帧间隔。渲染回调 `UDjiDFSMGameInstance::OnBackBufferReady_RenderThread`（`04f64a9c`）对 ZV900 传入 1920 × 1080，对 Pigeon 传入 1440 × 810。`OnFinishCompress`（`04f663a0`）转发编码输出。保存的编解码器配置字节会加到关键帧前。注意区分同名的另一函数 `FDjiMultiForH264::OnFinishCompress`。

`DeviceBaseGlass::SetSimMode`（`049f0810`）构造 `01 01 00 00`，由 `SimCommandSet::SetSimMode`（`049f08b0`）作为 V1 `0b/1a` 发出。`InitDevice` 为 `0b/51` 和 `0b/52` 注册本地观察者。已追踪的回调更新本地遥控器状态并记录通知。`SetEnableGlass` 是本地布尔量。上述流程中没有发现其他接收端初始化命令。
