# 读取 Goggles 2 诊断信息

<a id="goggles-2-diagnostic-reads"></a>

简体中文 · [English](DEVICE_DIAGNOSTICS.en.md) · [返回首页](../../README.md) · [研究索引](README.md)

下列请求已在固件 01.11.00.00 的 Goggles 2 上通过 USB MI04 测试。读取清单也已在 01.14.00.00 上验证。地址统一按 DUML 设备类型和 ID 表示，封装及校验使用现有的 [V1 序列化器](../../goggles_bridge/control.py)。

<a id="read-the-firmware-manifest"></a>

## 读取固件清单

将命令 `00/4f` 从 `10/1` 发往 `28/5`，确认类型为 2。请求载荷的字段如下。

| 偏移量 | 字节数 | 值 |
| --- | --- | --- |
| 0 | 1 | `01` |
| 1 | 4 | 字节偏移量，小端 |
| 5 | 4 | 请求长度，小端。测试值为 1000 |

成功应答以状态 `00` 开头，随后两个小端 32 位字段依次为已返回字节数和剩余字节数。数据从偏移 9 开始。实测每次最多返回 256 字节。下次请求按实际返回长度推进偏移量。

完整响应是一个 3,200 字节的 `IM*H` 容器，SHA-256 为 `ae68fccc9300febf2588764200b85af5a0ba49102421c67e235f7990df894142`。

容器含 224 字节头部、384 字节签名字段和 2,592 字节载荷。载荷 SHA-256 与容器记录一致，未验证 RSA 签名。明文 XML 标识设备为 `zv900`，固件为 `01.11.0000`。

| 模块 ID | 名称 | 版本 | V1 地址 |
| --- | --- | --- | --- |
| `2803` | `CPLD` | `34.08.30.02` | `28/3` |
| `2805` | `ZV900_E3T` | `10.00.81.54` | `28/1` |

清单中 E3T 映像名为 `zv900_2805_v10.00.81.54_20241224.pro.fw.sig`。读取清单只取得描述信息，不会下载该映像。

在固件 01.14.00.00 上，容器同样为 3,200 字节，分 13 次应答返回，SHA-256 为 `85747ef29795ff4bc8017003d7c3ca57fb810252036a7284b0312d146b7904af`。XML 中的固件号为 `01.14.0000`，发布日期为 2026 年 10 月 19 日。CPLD 仍为 `34.08.30.02`。`ZV900_E3T` 更新到 `10.00.81.97`，映像名为 `zv900_2805_v10.00.81.97_20260811.pro.fw.sig`。

[`firmware.py`](../../tools/research/firmware.py)实现清单读取。[眼镜探测工具](../../tools/research/probe_goggles.py)会在识别设备后调用它，可用 `--no-firmware` 跳过。

<a id="read-the-diagnostic-index"></a>

## 读取诊断索引

日志服务的地址为 `29/2`，在索引中名为 `G-E3T`。从电脑端地址 `10/0` 发起以下请求。

1. 发送命令 `00/ea`，确认类型为 2，载荷为 `0a 01 01`。
2. 读取成功应答。本设备返回路径 `/blackbox/info/export_list.json`。
3. 发送命令 `00/2a`，确认类型为 2，载荷格式如下。

   ```text
   08 80 | 路径及末尾 NUL，补齐至 128 字节 | 09 01 00
   ```

跳过第一步时索引请求返回 `df`。完成准备后返回 `00`，并收到传输开始消息。

外层封装以 `21 12 ad de` 开头，内嵌 V1 包使用命令 `00/2a`。起始载荷依次包含 `01`、32 位文件长度、1 字节文件名长度和文件名。回复起始包时对调地址，沿用序列号，响应标志为 1，确认类型为 0，载荷为 `00 d0 03 a0 0f 01 01`。

数据载荷以 `04` 和 32 位分段编号开头。实测确认参数选择每段 976 字节文件数据。抓取到的每段载荷末尾还有 12 字节，不属于文件内容。最后一段按声明的文件长度裁剪。接收时校验 CRC 和编号连续性，拒绝内容有变化的重传。

此次传输共 79 段，得到 76,392 字节有效 JSON。索引含 281 条日志和 73 条启动记录，模块名为 `flyctrl`、`gls_flyctrl`、`info`、`sdrs` 和 `system`。其中没有 FTP 凭据。

进度和完成确认沿用了抓取到的 Assistant 交互顺序。若要扩展为通用下载工具，仍需验证传输完成和中断恢复的可靠性。

<a id="ftp-and-file-access"></a>

## FTP 与文件访问

DJI Assistant 的 `DJIGlsService.dll` 从 JSON 读取 `ftp_user` 和 `ftp_pwd`，对应函数地址为 `0x1010b390`。该 DLL 的 SHA-256 为 `2dff0ad378e623d9ec5c8f1b6508b3750a0cd40628a9db571301b3904f80a808`。Ghidra 12.1.4 定位到 `ftp_user` 的引用地址为 `0x1010c907`。未取得可用的 FTP 登录信息。

读取 `/blackbox/info/` 返回 `e3`，读取 `/system/bin/dji_glasses` 返回 `d6`。结果仅适用于当时的请求和会话状态，其他读取操作是否可用仍未知。

尚未找到头部姿态查询或左右眼独立显示命令。诊断索引给出日志位置，不含实时传感器数值。

<a id="sources"></a>

## 资料来源

最初的配置请求和导出顺序取自 [Goggles 3 的 USB 抓包](https://github.com/ggurov/dji-goggles3-display-unit/blob/master/goggles_tool/goggles_tool/protocol/templates.py)，本页应答随后在 Goggles 2 上实际观测到。[DUML 解析器](https://github.com/o-gs/dji-firmware-tools/blob/master/comm_dissector/wireshark/dji-dumlv1-general.lua)将 `00/4f` 命名为 Get Cfg File。[IM*H 解析器](https://github.com/o-gs/dji-firmware-tools/blob/master/dji_imah_fwsig.py)定义了容器字段。
