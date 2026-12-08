# 在 Windows 中使用虚拟显示器

<a id="virtual-display-on-windows"></a>

简体中文 · [English](VIRTUAL-DISPLAY.en.md) · [返回首页](../README.md)

虚拟显示器可以单独显示模拟器，实体屏幕可继续使用其他应用。

1. 按[官方说明](https://github.com/VirtualDrivers/Virtual-Display-Driver/wiki)安装 [Virtual Display Driver（VDD）](https://github.com/VirtualDrivers/Virtual-Display-Driver/releases)。
2. 在 VDD 中检查显示模式。如果没有 **1920 × 1080、100 Hz**，请添加该模式。
3. 在 Windows 的“设置 → 系统 → 显示”中，将桌面扩展到虚拟显示器。为它选择上述分辨率，并在高级显示设置中选择刷新率。
4. 在 Goggles Bridge 的“显示器”一栏选中虚拟屏幕，选择 **100 fps** 并开始串流。选中模拟器窗口，用 **Win + Shift + 左 / 右方向键** 将它移到虚拟屏幕。

程序沿用正常的屏幕采集流程，发送 1920 × 1080 的画面。停止串流或关闭 Goggles Bridge 后，虚拟显示器仍保持连接。暂时不用时，可在 VDD 或 Windows 显示设置中禁用。驱动和可选显示模式由 VDD 管理。
