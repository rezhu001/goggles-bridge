"""通过 USB 将 Windows 或 macOS 桌面串流到 DJI Goggles 2 或 DJI Goggles Integra。请先在眼镜中开启“大疆虚拟飞行”。"""
import argparse
from dataclasses import fields
from datetime import datetime
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import threading
import uuid

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from goggles_bridge import mac_capture
from goggles_bridge.messages import chinese
from goggles_bridge.engine import CHOICES, HEIGHT, WIDTH, BridgeEngine, BridgeSettings, check_encoder, find_program
from goggles_bridge.usb_transport import DEFAULT_DLL, find_dll

MAC = sys.platform == 'darwin'
MAC_CAPTURE = 'screencapturekit' if MAC and mac_capture.supported() else 'avfoundation'
FFMPEG_INSTALL = 'brew install ffmpeg' if MAC else 'winget install Gyan.FFmpeg'
SETUP_HINTS = {
    'dll': '未找到 DJI USB 驱动。请安装 DJI Assistant 2（消费机系列），或用 --dll 指定驱动路径。',
    'ffmpeg': f'未找到 FFmpeg。请运行 "{FFMPEG_INSTALL}"，或用 --ffmpeg 指定路径。',
}


def ask(question):
    try:
        return input(f'{question} [y/N] ').strip().lower() in ('y', 'yes')
    except EOFError:
        return False


def install_mac_dependencies(parser, args):
    """Offer to install the developer tools, FFmpeg, and libusb when the chosen capture needs them."""
    if args.capture == 'screencapturekit' and subprocess.run(['xcode-select', '-p'], capture_output=True).returncode:
        if not ask('编译屏幕采集工具需要 Apple 命令行开发工具。现在安装吗？'):
            parser.error('请运行 "xcode-select --install" 后重试。')
        subprocess.run(['xcode-select', '--install'])
        parser.error('请在命令行开发工具安装完成后重试。')
    import usb.backend.libusb1
    missing = [name for name, absent in (('ffmpeg', args.capture == 'avfoundation' and args.ffmpeg is None),
                                         ('libusb', usb.backend.libusb1.get_backend() is None)) if absent]
    if not missing:
        return
    names, command = '、'.join(missing), f'brew install {" ".join(missing)}'
    brew = shutil.which('brew') or next((p for p in ('/opt/homebrew/bin/brew', '/usr/local/bin/brew')
                                         if Path(p).is_file()), None)
    if brew is None:
        parser.error(f'缺少 {names}。请从 https://brew.sh 安装 Homebrew，再运行 "{command}"。')
    if not ask(f'缺少 {names}。是否运行 "{command}" 安装？'):
        parser.error(f'请运行 "{command}" 后重试。')
    if subprocess.run([brew, 'install', *missing]).returncode != 0:
        parser.error(f'"{command}" 执行失败。')
    if args.ffmpeg is None:
        found = shutil.which('ffmpeg') or shutil.which('ffmpeg', path=str(Path(brew).parent))
        args.ffmpeg = Path(found) if found else None


def main():
    parser = argparse.ArgumentParser(description=__doc__, add_help=False)
    parser.add_argument('-h', '--help', action='help', help='显示帮助并退出')
    # destinations match BridgeSettings fields
    parser.add_argument('--dll', type=Path,
                        help='Windows 的 DJI x64 libusb0_device.dll 路径，默认读取 DJI_USB_DLL 或已安装的驱动')
    parser.add_argument('--ffmpeg', type=Path, default=os.environ.get('GOGGLES_FFMPEG') or find_program('ffmpeg'),
                        help='FFmpeg 可执行文件路径，默认从 GOGGLES_FFMPEG 或 PATH 查找')
    parser.add_argument('--python-deps', type=Path, help='PyUSB 1.3.1 所在目录（可选）')
    parser.add_argument('--fps', type=int, choices=CHOICES['fps'], default=BridgeSettings.fps,
                        help='目标编码帧率，默认 %(default)s fps')
    parser.add_argument('--bitrate-mbps', type=int, choices=CHOICES['bitrate_mbps'],
                        help='视频码率（Mbps）。Windows 在 60、75、90 / 100 fps 下分别默认使用 24、30、32。macOS 默认使用 20')
    parser.add_argument('--aq', dest='adaptive_quant', action='store_true',
                        help='启用自适应量化（仅 Windows）')
    parser.add_argument('--capture', choices=('screencapturekit', 'avfoundation') if MAC else ('gfxcapture', 'ddagrab'),
                        default=MAC_CAPTURE if MAC else BridgeSettings.capture,
                        help='Windows 可选图形捕获（GPU 缩放）或桌面复制（CPU 缩放）。AMF 默认使用桌面复制。'
                             'macOS 12.3 及以上可用 ScreenCaptureKit，也可通过 FFmpeg 使用 AVFoundation')
    parser.add_argument('--capture-fps', type=int, default=BridgeSettings.capture_fps,
                        help='采集帧率上限，Windows 图形捕获默认 1000，其他方式默认 240')
    parser.add_argument('--display', dest='display_index', metavar='DISPLAY', type=int,
                        default=BridgeSettings.display_index,
                        help='显示器编号，从 0 开始')
    parser.add_argument('--hide-cursor', dest='show_cursor', action='store_false', help='隐藏鼠标指针')
    parser.add_argument('--encoder', choices=CHOICES['encoder'], default=BridgeSettings.encoder,
                        help='Windows 硬件编码器，支持 NVIDIA NVENC 或 AMD AMF，默认自动检测')
    parser.add_argument('--preset', choices=CHOICES['preset'], default=BridgeSettings.preset,
                        help='Windows 编码器预设，默认 %(default)s')
    parser.add_argument('--h264-profile', choices=CHOICES['h264_profile'], default=BridgeSettings.h264_profile,
                        help='H.264 编码档次，默认 %(default)s')
    parser.add_argument('--keyframe-seconds', type=int, choices=CHOICES['keyframe_seconds'],
                        default=BridgeSettings.keyframe_seconds, help='关键帧间隔，默认 %(default)s 秒')
    parser.add_argument('--low-latency', action=argparse.BooleanOptionalAction, default=BridgeSettings.low_latency,
                        help='编码完成后立即发送并移除 H.264 填充数据，默认开启')
    parser.add_argument('--usb-write-size', type=int, choices=CHOICES['usb_write_size'],
                        default=BridgeSettings.usb_write_size, help='USB 单次写入字节数上限，默认 %(default)s')
    parser.add_argument('--seconds', type=float, default=0, help='运行秒数，含重连时间。0 表示持续运行，直到手动停止')
    parser.add_argument('--no-reconnect', action='store_true', help='USB 断开或心跳丢失时退出')
    parser.add_argument('--stop-file', type=Path, help='检测到指定文件时停止')
    parser.add_argument('--log', type=Path, help='新建 JSON Lines 日志的路径，默认在 work/logs 中自动命名')
    args = parser.parse_args()
    if args.stop_file and args.stop_file.exists():
        parser.error('--stop-file 指定的文件已存在，请更换路径或移除旧的停止标记。')
    if args.python_deps:
        sys.path.insert(0, str(args.python_deps.resolve()))
    try:
        import usb
    except ImportError:
        usb = None
    if getattr(usb, '__version__', None) != '1.3.1':
        parser.error('需要 PyUSB 1.3.1，请运行 "python -m pip install -r requirements.txt"。')
    if MAC:
        install_mac_dependencies(parser, args)
    if args.capture == 'screencapturekit':
        if not mac_capture.helper_path().is_file():
            print('正在编译屏幕采集工具…', flush=True)
        try:
            mac_capture.build()
        except RuntimeError as exc:
            parser.error(str(exc))
    dll = find_dll(args.dll)
    if not MAC and not dll.is_file():
        parser.error(SETUP_HINTS['dll'] if dll == DEFAULT_DLL else f'找不到 --dll 指定的文件 {dll}')
    if args.capture != 'screencapturekit' and (args.ffmpeg is None or not args.ffmpeg.is_file()):
        parser.error(SETUP_HINTS['ffmpeg'] if args.ffmpeg is None else f'找不到 --ffmpeg 指定的文件 {args.ffmpeg}')
    stop = threading.Event()
    log_path = args.log or ROOT / 'work' / 'logs' / f'{datetime.now():%Y%m%d-%H%M%S}-{uuid.uuid4().hex[:6]}.jsonl'

    def report(row):
        event = row['event']
        if event == 'waiting':
            print(f"正在等待连接或重连。{chinese(row['message'])}", flush=True)
        elif event == 'streaming':
            print(f'正在串流 {WIDTH}×{HEIGHT}，目标 {settings.fps} fps，{settings.bitrate_mbps} Mbps。'
                  '按 Ctrl+C 停止。', flush=True)
        elif event == 'stats':
            print(f"已发送 {row['fps']:.1f} fps | 排队 p95 {row['queue_ms_p95']:.1f} ms | 发送 p95 {row['send_ms_p95']:.1f} ms"
                  f" | 最大帧 {row['frame_bytes_max']/1000:.0f} KB", flush=True)
        elif event == 'oversize_frame':
            print(f"已跳过 {row['bytes']/1000:.0f} KB 的视频帧，超过 {row['limit']/1000:.0f} KB 上限。"
                  '若频繁出现，请调低 --bitrate-mbps。', flush=True)
        elif event == 'ready':
            print(f"已识别 {row['model']} ({row['identity']})", flush=True)
        elif event == 'encoder_restart':
            print('视频帧过大，正在重新启动编码。', flush=True)
        elif event in ('connected', 'stopped'):
            print('已连接' if event == 'connected' else '已停止', flush=True)

    try:
        settings = BridgeSettings(**{field.name: getattr(args, field.name) for field in fields(BridgeSettings)})
        print('正在检查屏幕采集功能…', flush=True)
        problem = check_encoder(settings)
        if problem:
            print(chinese(problem), file=sys.stderr)
            return 1
        engine = BridgeEngine(settings, log_path, on_event=report, stop_event=stop,
            stop_file=args.stop_file, duration=args.seconds, reconnect=not args.no_reconnect)
        previous_handler = signal.signal(signal.SIGINT, lambda *_: stop.set())
        print(f'日志保存在 {log_path}\n请开启眼镜，并选择“更多 → 大疆虚拟飞行”（DJI Virtual Flight）。', flush=True)
        try:
            engine.run()
        finally:
            signal.signal(signal.SIGINT, previous_handler)
    except (Exception, KeyboardInterrupt) as exc:
        print(f'串流已停止。{chinese(str(exc))}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
