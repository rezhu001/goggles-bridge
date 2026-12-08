# 参考资料与相关项目

<a id="sources-and-related-work"></a>

简体中文 · [English](RELATED.en.md) · [返回首页](../../README.md) · [研究索引](README.md)

上游于 2026 年 11 月 6 日查阅下列资料。各项目涉及的设备、USB 角色和视频方向有所不同。

| 来源 | 适用范围 |
| --- | --- |
| [大疆虚拟飞行支持说明](https://repair.dji.com/help/content?customId=01700008917&lang=en&paperDocType=ARTICLE&re=US&spaceId=17) | 介绍移动端 Goggles 2 模式和 Android Open Accessory（AOA）传输。官方 Windows 应用不支持眼镜 |
| [Goggles 2 规格](https://www.dji.com/support/product/goggles-2) | 显示与播放参数。飞行器链路的延迟采用另一条视频路径 |
| [Goggles 2 手册](https://dl.djicdn.com/downloads/DJI_Goggles_2/20221117/DJI_Goggles_2_User_Manual_v1.0_en.pdf) | 无线播放和通过 USB-A 转 USB-C 使用 Assistant 的流程 |
| [虚拟飞行下载](https://www.dji.com/downloads/djiapp/dji-virtual-flight) | 停止维护公告及应用下载。实际获取的版本和哈希见[文件记录](ARTIFACTS.md) |
| [Android USB 配件](https://developer.android.com/develop/connectivity/usb/accessory)、[AOA](https://source.android.com/docs/core/interaction/accessories/aoa) | 移动端 USB 角色与配件传输 |
| [Windows 双角色 USB](https://learn.microsoft.com/en-us/windows-hardware/drivers/usbcon/usb-dual-role-driver-stack-architecture) | 能否作为外设取决于 USB 控制器和驱动 |
| [dr00min/o3-usb-decoder](https://github.com/dr00min/o3-usb-decoder)、[协议笔记](https://github.com/dr00min/o3-usb-decoder/blob/main/docs/protocol_notes.md) | Goggles 2 / O3 视频输出研究。该项目关于 MI04 接收的观察促成了本项目的接口实验 |
| [samuelsadok/dji_protocol](https://github.com/samuelsadok/dji_protocol/blob/master/usb_mobile_protocol.md) | N3 和 Mavic Pro 上的 Apple 式角色切换与封装 |
| [voc-poc 视频输入讨论](https://github.com/fpv-wtf/voc-poc/issues/15) | 有人报告树莓派视频输入原型，本项目未复现其型号支持和测量结果 |
| [dji-moonlight-shim](https://github.com/fpv-wtf/dji-moonlight-shim)、[WTFOS](https://github.com/fpv-wtf/wtfos) | 较早的 FPV Goggles V1 / V2 接收端研究 |
| [Goggles 3 工程机研究](https://github.com/ggurov/dji-goggles3-display-unit) | 已取得 root 权限的 Goggles 3 工程机显示实验 |
| [dji-firmware-tools 的 ZV900 测试](https://github.com/o-gs/dji-firmware-tools/blob/master/tests/test_dji_imah_fwsig_rebin1.py) | 固件测试引用了目前无法取得的 `UFIE-9999-99` 密钥 |
| [GogglePlayer](https://goggleplayer.app/) | DLNA 视频输入，厂商报告的延迟高于模拟器目标 |
| [Cosmostreamer](https://cosmostreamer.com/products/djigoggles2/)、[DigiView](https://github.com/fpv-wtf/fpv_viewer_android)、[YStreamer](https://ystreamer.yarosfpv.com/en/docs/) | 视频输出项目及相关传输细节 |
