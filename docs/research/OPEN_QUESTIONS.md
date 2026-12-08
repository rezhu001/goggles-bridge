# 待验证的问题

<a id="open-questions"></a>

简体中文 · [English](OPEN_QUESTIONS.en.md) · [返回首页](../../README.md) · [研究索引](README.md)

<a id="latency-and-displayed-frame-rate"></a>

## 延迟与实际显示帧率

实机 A/B 对比中，观察者更偏好优化模式，主机封包和发送耗时也有所下降。以下问题还需分阶段计时和接收端分析。后续补充的光学结果见[延迟测量](../LATENCY.md)。

- 采集到的画面有多新？采集等待、编码、传输、接收缓冲和面板显示各占多少延迟？
- 实际模拟器的 GPU 负载会增加多少延迟？合成满载实验中主机延迟约翻倍，提高编码器的 GPU 调度优先级后大部分增量消失。尚缺游戏内或负载下的光学测量。
- 接收端如何缓冲画面？码流没有 B 帧，并声明无重排。三个参考或解码缓冲画面不足以证明显示会延后三帧。
- 接收端是否采用图像时序补充增强信息（SEI）中一帧的解码图像缓冲区（DPB）偏移？离线移除 SEI 后解码像素相同，主观体验没有明显改善，测试中还出现一次原因不明的 USB 中断。目前保留 SEI。
- 面板每秒真正显示多少幅不同画面？源画面、采集、编码和显示帧率可能不同。发送端计数为 100 fps 只能说明发送速率。
- 使用 ScreenCaptureKit 时，镜片相对 Mac 屏幕的延迟如何随负载变化？若辅助程序发送超过 100 fps，或低延迟码流声明 16 帧 DPB，接收端是否会排队？

<a id="quality-and-pacing"></a>

## 画质与帧间隔

编码和采集实验仍有以下疑点。

- 关键帧间隔由 1 秒调整到 3 秒时，轻微亮度脉动也随之变化。码率控制和解码各占多大影响尚不清楚。
- 在 20 Mbps 下，High / p4 提升了离线参考指标，码流未声明帧重排。眼镜显示正常，但该项实验没有测接收延迟。
- 帧内刷新减轻了合成画面在关键帧处的质量下降，同时加大了场景切换时的数据突发。替代方案还要限制传输延迟。
- 源显示器与眼镜的宽高比可能不同。指定版本的 `gfxcapture` 将等比缩放后的内容放在左上角。替换采集路径时需要明确控制缩放和位置。
- D3D11 缩放器实验在创建资源时失败。比较性能前需先查明设备和纹理要求。

<a id="usb-reliability-and-receiver-diagnostics"></a>

## USB 可靠性和接收端诊断

仍待确认的事项包括以下几项。

- 设备偶尔消失、链路从 480 Mbps 回落到 12 Mbps 的原因是什么？
- 模拟器状态 `d6` 和诊断状态 `e0` 分别表示什么？
- 接收端如何安排已解码画面的显示时间？尚未取得接收端固件，公开的固件工具引用了目前无法取得的 ZV900 加密密钥。
- 是否有其他影响延迟的接收端配置请求？已追踪的移动端初始化回调没有提供线索。

<a id="other-platforms-and-mobile-work"></a>

## 其他平台与移动端

报文层可移植。早期测试使用一台 Goggles 2，覆盖 Windows 和 macOS。Linux 也能通过 libusb-1.0 使用 USB 传输层，并运行过 [Goggles 3 探测](GOGGLES3.md)。现有桌面采集和编码路径支持 Windows、macOS。对其他眼镜和固件，应逐步核对描述符、控制交互和实际出画。

目前没有实现 iOS 中继或诊断应用。原版 iPhone 虚拟飞行应用能出画，但自定义应用的配件协议、授权能力、签名和上架资格仍待验证。中继方案需要在串流期间连接手机。开发客户端时可参考 Apple 的 [EASession](https://developer.apple.com/documentation/externalaccessory/easession) 和[协议声明](https://developer.apple.com/documentation/bundleresources/information-property-list/uisupportedexternalaccessoryprotocols)。能否访问眼镜所用通道尚未确认。
