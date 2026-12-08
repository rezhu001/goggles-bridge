"""Build the Windows app folder in dist/ and, when Inno Setup is installed, the installer.

Needs the packages in requirements-app.txt plus PyInstaller. Run from any folder.
"""
import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from goggles_bridge import __version__
from goggles_bridge.app.backend import APP_NAME

# the build the bridge is tested with; its gfxcapture repeats frames on a still screen, release 9.0 does not
FFMPEG = 'ffmpeg-2026-11-05-git-0893feba65-essentials_build'
FFMPEG_URL = f'https://github.com/GyanD/codexffmpeg/releases/download/2026-11-05-git-0893feba65/{FFMPEG}.zip'
FFMPEG_SHA256 = '763ca14d6896b4d8aabde8ff90be4f1428f8a21bd43e438a371be6d7ebf891a6'
NOTICES = f'''{APP_NAME} 采用 GNU 通用公共许可证第 3 版（GPL-3.0-only），原文见 LICENSE.txt。
中文版源码 https://github.com/rezhu001/goggles-bridge
上游项目 https://github.com/Ammaar-Alam/goggles-bridge

随附的第三方组件
- FFmpeg（{FFMPEG}）由 Gyan Doshi 构建，采用 GPL v3，原文见 ffmpeg/LICENSE.txt。
  对应源码 https://github.com/FFmpeg/FFmpeg/commit/0893feba65
- PyUSB、pywebview、pythonnet 和 Python 各自沿用原许可证。
'''


def sha256(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1 << 20), b''):
            digest.update(block)
    return digest.hexdigest()


def main():
    dist, cache = ROOT/'dist', ROOT/'packaging'/'cache'
    app = dist/APP_NAME
    archive = cache/f'{FFMPEG}.zip'
    if not archive.is_file():
        cache.mkdir(parents=True, exist_ok=True)
        print(f'Downloading {FFMPEG_URL}', flush=True)
        urllib.request.urlretrieve(FFMPEG_URL, archive)
    if sha256(archive) != FFMPEG_SHA256:
        raise SystemExit(f'{archive} does not match the pinned FFmpeg checksum. Delete it and build again')
    subprocess.run([sys.executable, '-m', 'PyInstaller', '--noconfirm', '--clean', '--windowed', '--name', APP_NAME,
                    '--icon', str(ROOT/'packaging'/'goggles-bridge.ico'),
                    '--add-data', f"{ROOT/'goggles_bridge'/'app'/'ui'};goggles_bridge/app/ui",
                    # PyUSB loads its backends by name at run time
                    '--hidden-import', 'usb.backend.libusb0', '--hidden-import', 'usb.backend.libusb1',
                    '--distpath', str(dist), '--workpath', str(ROOT/'build'), '--specpath', str(ROOT/'build'),
                    str(ROOT/'scripts'/'goggles_bridge_app.py')], check=True, cwd=ROOT)
    (app/'ffmpeg').mkdir(exist_ok=True)
    with zipfile.ZipFile(archive) as bundle:
        for member, target in ((f'{FFMPEG}/bin/ffmpeg.exe', 'ffmpeg.exe'), (f'{FFMPEG}/LICENSE', 'LICENSE.txt')):
            (app/'ffmpeg'/target).write_bytes(bundle.read(member))
    shutil.copyfile(ROOT/'LICENSE', app/'LICENSE.txt')
    shutil.copyfile(ROOT/'README.zh-CN.md', app/'README.zh-CN.md')
    (app/'NOTICES.txt').write_text(NOTICES, encoding='utf-8')
    compiler = shutil.which('iscc') or next((path for path in (
        Path(r'C:\Program Files\Inno Setup 7\ISCC.exe'),
        Path(r'C:\Program Files (x86)\Inno Setup 7\ISCC.exe'),
        Path(r'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'),
    ) if path.is_file()), None)
    if not compiler:
        print(f'Built {app}. Install Inno Setup 7 to build the bilingual installer')
        return
    subprocess.run([compiler, f'/DVersion={__version__}', str(ROOT/'packaging'/'installer.iss')], check=True)
    installer = dist/f'GogglesBridge-{__version__}-Setup.exe'
    print(f'Built {installer}\nSHA-256: {sha256(installer)}')


if __name__ == '__main__':
    main()
