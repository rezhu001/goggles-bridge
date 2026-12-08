# Goggles 3 兼容性探测

<a id="goggles-3-probe"></a>

简体中文 · [English](GOGGLES3.en.md) · [返回首页](../../README.md) · [研究索引](README.md)

**在已测固件上，DJI Goggles 3 无法通过本程序出画。** 一台零售版设备回应了心跳和标识查询，但没有模块接受模拟器模式，镜片也未显示测试视频。本页记录 USB 特征、探测结果，以及如何用 [`probe_goggles.py`](../../tools/research/probe_goggles.py)检查其他固件或型号。

<a id="reported-details"></a>

## 已有资料

[Goggles 3 工程机研究](https://github.com/ggurov/dji-goggles3-display-unit)记录了零售机和工程机的 USB 行为。下表区分本项目实测值与外部报告。

| 项目 | Goggles 2（实测） | Goggles 3（外部报告） |
| --- | --- | --- |
| 标识 | `E3T ZV900` | `E3T ZV902`（`product_type` 为 `e3t_zv902`） |
| VID:PID | `2ca3:0020` | `2ca3:0020` |
| 厂商接口 | MI03–MI07，`ff/43/01` | MI03–MI07 为厂商接口，DJI Assistant 使用 MI04 和端点 `04` / `85` |
| 系统地址 | `28/1` | `28/1`（`0x1C01`） |
| 处理器 | E3T | 紫光展锐 AArch64 平台上的 E3T |

零售版 Goggles 3 没有 ADB，相关研究通过 MI04 与主机通信。v01.00.0100 至 v01.00.0900 的发布说明均未提及虚拟飞行或模拟器支持。v01.00.0200 增加的无线串流配合 DJI Fly 使用，从现有资料看，方向是把眼镜画面分享给手机。

<a id="what-the-bridge-needs"></a>

## 串流所需条件

程序依赖以下三项能力。实测的 Goggles 3 仅满足第一项。

- MI04 描述符匹配，接口类为 `ff/43/01`，有两个批量端点，高速模式最大包长为 512 字节。Goggles 3 符合。
- 眼镜接受从 `10/1` 到 `28/0` 的模拟器模式请求 `0b/1a`。Goggles 2 在 **更多 → 大疆虚拟飞行** 界面接受该请求。受测 Goggles 3 没有此菜单，也没有模块接受请求。
- 眼镜解码并显示 V1 `0b/53` 视频。即使跳过模拟器模式直接发送测试画面，受测 Goggles 3 仍未出画。

<a id="results"></a>

## 实测结果

2026 年 11 月 8 日，上游通过 SSH 在 Linux 上探测一台零售版 Goggles 3。设备标识为 `E3T ZV902 AC Feb 20 2025|04:26:31`，固件为 01.00.08.00，菜单中没有虚拟飞行入口。

| 步骤 | 结果 |
| --- | --- |
| 描述符 | `2ca3:0020`，USB 2.10，高速。MI04 为 `ff/43/01`，端点 `0x04/512` 和 `0x85/512` 与已测配置一致 |
| 心跳和标识 | `E3T ZV902 AC Feb 20 2025\|04:26:31` 来自 `28/1`。`28/0` 在 15 秒内响应了全部 29 次心跳。与 Goggles 2 类似，`28/5` 每秒发送一次 `00/81` 通告，载荷含 `ZV902` |
| 向 `28/0` 发送模拟器模式 `0b/1a` | 三次尝试均无应答，画面不变，心跳仍有应答 |
| 重启后扫描路由 | 只有 `28/1` 对标识查询返回 `00`。`28/0`、`28/2`、`28/3`、`28/4`、`28/5` 返回 `e0`，`28/6` 和 `28/7` 无应答。模拟器模式请求在 `28/1`、`28/2` 和 `28/4` 收到 `e0`，`28/0` 无应答 |
| 重启后直接发送视频 | 以 30 fps 在 20 秒内发送 601 幅测试画面，无 USB 错误。只有心跳应答，显示未变化 |
| 开启 **OTG 有线连接**，沿用同一根 USB-A 转 USB-C 线连接电脑 | 配置描述符、`00/81` 通告和路由扫描应答逐字节相同 |

Goggles 2 即使拒绝 `0b` 请求也会返回 `e0` 或 `d6`。在这台 Goggles 3 上，除 `28/1` 之外的模块也会对标识查询返回 `e0`，因此该状态可能表示模块不支持请求。MI04 写入视频时没有报错，但镜片没有显示。按当前记录，Goggles 2 的电脑端路径无法在该固件上输入视频。其他固件尚未验证。

<a id="run-the-probe"></a>

## 运行探测工具

探测工具沿用项目的 USB 传输层，可在 Windows、macOS 或 Linux 上运行。上述结果来自 Linux。在 Linux 上先安装 udev 规则，让普通用户可通过 libusb 占用 MI04。

```bash
sudo cp scripts/linux/60-dji-goggles.rules /etc/udev/rules.d/
sudo udevadm control --reload && sudo udevadm trigger
```

该规则通过 `uaccess` 授权本地桌面会话，也允许 `plugdev` 组成员访问，因而适用于 SSH 会话。若发行版没有 `plugdev` 组，可创建该组或修改规则中的 `GROUP` 值。

关闭 DJI Assistant，打开眼镜电源并接入 USB 数据线。逐步运行下列命令，每步先检查输出再继续。

```bash
# 第一步只读描述符
.venv/bin/python tools/research/probe_goggles.py --descriptors-only
# 第二步检查心跳和身份，保持显示模式不变
.venv/bin/python tools/research/probe_goggles.py
# 第三步再发送模拟器模式请求 0b/1a
.venv/bin/python tools/research/probe_goggles.py --simulator
# 第四步再以 30 fps 发送合成测试画面，持续 20 秒
.venv/bin/python tools/research/probe_goggles.py --simulator --test-video --seconds 20
```

每次运行在 `work/probe/` 下新建一份 JSON Lines 日志，记录描述符、收发字节、解码字段、状态变化及最后一条 `result` 记录。第二步停在 `identified` 状态并持续发送心跳。第三步报告眼镜返回的状态字节，`00` 表示成功，其余值表示拒绝。第四步发送[合成测试帧](evidence/synthetic-frame.h264)，即静态 `testsrc2` 图案。请直接观察镜片。

若模拟器模式无应答，可继续以下检查。为隔离前一次请求的影响，每项检查前都重新启动眼镜。

```bash
# 向 28/0-28/7 请求身份，再向每个回复的模块请求模拟器模式
.venv/bin/python tools/research/probe_goggles.py --scan
# 不请求模拟器模式，直接发送测试画面并观察目镜
.venv/bin/python tools/research/probe_goggles.py --force-video --seconds 20
```

<a id="android-phone-and-otg-wired-connection"></a>

## Android 手机与 OTG 有线连接

Goggles 2 使用移动版虚拟飞行时，USB 角色与连接电脑时相反。眼镜作为主机，手机在 Android Open Accessory（AOA）模式下以 `DJI / com.dji.logiclink` 或 `DJI / com.dji.link` 通信。详见[移动端协议](MOBILE_PROTOCOL.md)。下面的实验检查 Goggles 3 开启 **OTG 有线连接** 后能否采用相同角色。

测试通过无线 adb 执行，眼镜插入手机 USB-C 端口。每次先记录手机的 USB 状态，再请求将手机端口切换到设备角色，最后恢复初始角色。

```bash
# 记录端口 ID 和当前的供电、数据角色
adb shell dumpsys usb
# 请求设备数据角色，让眼镜充当主机
adb shell dumpsys usb set-port-roles PORT_ID source device
# 同时请求切换供电角色，让眼镜给手机供电
adb shell dumpsys usb set-port-roles PORT_ID sink device
# 恢复原有角色
adb shell dumpsys usb set-port-roles PORT_ID source host
```

将 `PORT_ID` 替换为 `dumpsys usb` 输出中 `usb_ports` 一节列出的端口 ID。若角色切换失败，可检查 `adb logcat` 的 USB 相关日志。

2026 年 11 月 8 日，同一台眼镜开启 **OTG 有线连接**，与运行 Android 16 的 OnePlus CPH2653 配对测试。

| 测试 | 结果 |
| --- | --- |
| 接入 | 手机为主机并供电（`dfp`，`source` / `host`）。眼镜枚举为 `2ca3:0020`、`DJI` / `Goggles3-<serial>`，配置为 `rndis,mass_storage,bulk,acm`，与电脑端相同的 8 个接口均出现。没有报告配件 |
| 手机请求 `source` / `device` | 手机 USB 硬件抽象层（HAL）对 `data_role` 记录 `Role switch failed while writing to file`，端口保持 `host` |
| 手机请求 `sink` / `device` | 电源和数据角色写入均失败，端口保持 `source` / `host` |
| 恢复 | 端口再次报告 `source` / `host`，眼镜仍处于已枚举状态 |

手机端口报告两种角色都可切换，据此推测眼镜拒绝或不支持交换。实验未抓取 USB Power Delivery 流量，无法确认原因。在该组合下，开启 **OTG 有线连接** 后，眼镜仍以电脑接口的 USB 设备角色工作，无法充当 AOA 主机，因此不能使用移动版虚拟飞行的传输方式。测试时没有安装 Android 版虚拟飞行应用。

<a id="report-results"></a>

## 如何报告结果

请提供固件、操作系统、执行命令和日志。标识应答可能包含构建日期。探测工具不读取字符串描述符，因此其日志不记录序列号。Android 的 `dumpsys usb` 和 logcat 会在产品名中显示序列号，例如 `Goggles3-SERIAL`。分享前请去除序列号并检查其他个人信息。
