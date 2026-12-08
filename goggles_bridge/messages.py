"""Chinese recovery hints at the UI/CLI boundary. Engine events and diagnostic logs stay verbatim."""
import re


_HINTS = {
    'No frame was captured within 30 seconds': '30 秒内未采集到画面。请检查显示器或切换采集方式。',
    'Screen capture test failed.': '屏幕采集测试失败，请检查录屏权限和显示器。',
    'This FFmpeg build lacks VideoToolbox': '当前 FFmpeg 不支持 VideoToolbox，请运行 brew upgrade ffmpeg。',
    'This FFmpeg build has no gfxcapture': 'FFmpeg 不支持 Windows 图形捕获。请升级 FFmpeg 或切换到桌面复制。',
    'This FFmpeg build has no ddagrab': 'FFmpeg 不支持桌面复制。请升级 FFmpeg 或切换采集方式。',
    'This FFmpeg build has no NVIDIA': 'FFmpeg 不支持 NVIDIA NVENC 编码，请安装包含该编码器的版本。',
    'This FFmpeg build has no AMD AMF': 'FFmpeg 不支持 AMD AMF 编码，请安装包含该编码器的版本。',
    'Update your NVIDIA driver.': '请更新 NVIDIA 驱动。如果 GTX 10 系列显卡仍无法编码，可尝试 FFmpeg 8.1。',
    'FFmpeg test encode failed. Check the': 'FFmpeg 编码测试失败，请检查显卡驱动、显示器和采集方式。',
    'FFmpeg test encode failed. In System Settings': '请在系统设置中允许终端录制屏幕，并检查显示器编号。',
    'Capture ended.': '采集已结束。请查看日志中的编码器错误。',
    'No video from display': '未收到显示器画面，请确认显示器已开启。',
    'Encoded frames repeatedly exceed': '视频帧多次超出大小限制，请降低码率。',
    'Waiting for powered goggles': '请接入眼镜、开机并开启“大疆虚拟飞行”。',
    'The goggles answered but ignored simulator mode': '请在眼镜中选择“更多 → 大疆虚拟飞行”。',
    'USB link is full-speed': '当前 USB 连接速度过低，请重新插拔或更换接口和数据线。',
    'Unsupported DJI USB DLL': 'DJI USB 驱动版本不受支持。请安装 DJI Assistant 2（消费机系列）提供的 5.0.0.7 驱动。',
    'Cannot load the verified DJI USB DLL': '无法加载 DJI USB 驱动，请重新安装 DJI Assistant 2（消费机系列）。',
    'A different libusb0 DLL': '程序已加载其他版本的 libusb0，请退出后重新打开。',
    'Expected one DJI control interface': '请只连接一台受支持的 DJI 飞行眼镜。',
    'Unsupported goggles': '仅支持 DJI Goggles 2 和 DJI Goggles Integra。',
    'Goggles rejected': '眼镜拒绝了请求，请重新打开“大疆虚拟飞行”。',
    'Control handshake timed out': '连接眼镜超时，请检查数据线和虚拟飞行模式。',
    'Three consecutive heartbeats': '眼镜连续三次未响应，请检查 USB 连接。',
    'Control request received no response': '眼镜未响应控制请求，请检查 USB 连接。',
    'Display index must be': '显示器编号必须是从 0 开始的整数。',
    'Capture ceiling must be': '采集帧率上限必须介于输出帧率和 1000 之间。',
    'macOS capture supports at most': 'macOS 的码率上限为 24 Mbps。',
    'Adaptive quantization needs': '自适应量化需要 Windows 编码器（NVENC 或 AMF）。',
    'Duration must be': '运行时长必须是非负有限数值。',
}


def chinese(message):
    """Add an actionable first line for known failures and keep the original details below it."""
    limit = re.match(r'At (\d+) fps, use at most (\d+) Mbps', message)
    if limit:
        return f'{limit[1]} fps 时，码率不能超过 {limit[2]} Mbps。\n{message}'
    for prefix, hint in _HINTS.items():
        if message.startswith(prefix):
            return f'{hint}\n{message}'
    return message
