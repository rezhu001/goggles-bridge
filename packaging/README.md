# 构建和发布桌面应用

<a id="package-the-desktop-app"></a>

简体中文 · [English](README.en.md) · [返回首页](../README.md)

桌面应用用 pywebview 将串流引擎接入原生窗口。后端位于 `goggles_bridge/app/`，界面使用 HTML、CSS 和 JavaScript，源码位于 `goggles_bridge/app/ui/`。请从仓库根目录执行下列命令。

<a id="build-on-windows"></a>

## 在 Windows 上打包

双语安装向导需要带 `Languages/ChineseSimplified.isl` 的 [Inno Setup 7](https://jrsoftware.org/isdl.php)。缺少该语言文件时安装向导使用英文，应用本身仍可切换中英文。请确保构建脚本能找到 `ISCC.exe`，必要时将其目录加入 `PATH`。安装和验收步骤见[中文快速指南](../README.zh-CN.md)。

在 Windows 原生 Python 环境中安装应用依赖和 PyInstaller，然后执行构建脚本。

```powershell
python -m pip install -r requirements-app.txt pyinstaller==6.22.3
python packaging/build_windows.py
```

应用目录为 `dist/Goggles Bridge/`，安装包为 `dist/GogglesBridge-VERSION-Setup.exe`。若找不到 Inno Setup，只生成应用目录。Windows 中文版使用独立的应用标识、安装路径和设置目录。更新检查指向本仓库的正式发布。

脚本会下载指定版本的 FFmpeg 并校验 SHA-256。该构建在桌面静止时会重复输出画面，FFmpeg 9.0 及更早版本不会。

启动自检时传入 `--self-test`。程序打开隐藏窗口，等界面显示后端状态后退出。退出码为 0 表示窗口初始化成功，眼镜出画仍需单独验证。

```powershell
$p = Start-Process ".\dist\Goggles Bridge\Goggles Bridge.exe" -ArgumentList "--self-test" -Wait -PassThru
$p.ExitCode
```

<a id="build-on-macos"></a>

## 在 macOS 上打包

请在使用 Apple 芯片的 Mac 上安装 Apple 命令行开发工具，再使用 python.org 提供的 Python 安装依赖并构建。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-app.txt pyinstaller==6.22.3
.venv/bin/python packaging/build_macos.py
```

产物为 `dist/Goggles Bridge.app` 和 `dist/GogglesBridge-VERSION.dmg`，目标系统为 macOS 12.3 及以上版本。使用 Homebrew 的 Python 打包时，应用可能只能在构建机所用的系统版本上运行。脚本为 macOS 12.3 编译 ScreenCaptureKit 采集工具和指定版本的 libusb。采集与编码由辅助程序完成，安装包不包含 FFmpeg。

脚本默认使用钥匙串中第一个 Developer ID Application 证书签名。如需指定证书，设置 `GOGGLES_SIGNING_IDENTITY`。没有证书时使用临时签名，每次重新构建后 macOS 可能再次请求录屏权限。需要公证时，将 `GOGGLES_NOTARY_PROFILE` 设为 `notarytool` 的钥匙串配置名。

运行 `"dist/Goggles Bridge.app/Contents/MacOS/Goggles Bridge" --self-test` 检查打包后的应用。

<a id="preview-the-interface"></a>

## 预览和测试界面

在浏览器中打开 `goggles_bridge/app/ui/index.html`，页面使用模拟数据。可在地址后加 `?state=streaming`，或将状态换成 `waiting`、`unplugged`、`nodriver`、`noscreen`、`error`。追加 `&mac` 可查看 Mac 布局，追加 `&lang=en` 可预览英文。`?state=fresh` 展示首次设置向导。自动化交互测试见[中文指南](../README.zh-CN.md)。

<a id="release"></a>

## 发布版本

1. 在 GitHub 打开 **Actions → Release → Run workflow**。
2. 输入三段数字版本号并运行。若版本与源码不同，工作流会创建标题为 `chore(release): 更新版本至 VERSION` 的合并请求。版本提交和合并请求均使用[本仓库的中文提交规范](../CONTRIBUTING.md#commit-format)。
3. 将版本变更合入 `main` 后开始构建。若只需重试已有版本，可直接填写当前版本号。
4. 到 **Releases** 打开草稿，核对产物和 SHA-256，填写标题及“本版变化”，再选择 **Publish release**。

应用内更新只识别正式版本。若希望现有用户收到更新，请在发布前取消勾选 **Set as a pre-release**。

如需由工作流创建合并请求，在 **Settings → Actions → General** 启用 **Allow GitHub Actions to create and approve pull requests**。若 `main` 的规则集允许 GitHub Actions 跳过审查，工作流还会尝试自动合并并启动构建。

当 `goggles_bridge/__init__.py` 中的 `__version__` 改动进入 `main` 时，工作流构建 Windows 安装包和 Mac 磁盘映像，并附到预发布草稿。它使用 `.github/RELEASE_TEMPLATE.md` 填入校验值和上次发布以来合入的请求。正式发布草稿时创建对应的版本标签。仅本地构建 Windows 安装包时，执行上面的 Windows 步骤即可。

自动签名和公证 Mac 应用需要在仓库中配置以下 GitHub Actions 密钥。请勿把密钥写入源码或文档。

- `MACOS_CERTIFICATE` 保存 Developer ID Application 证书及私钥。先导出为 `.p12`，再做 Base64 编码。
- `MACOS_CERTIFICATE_PASSWORD` 保存 `.p12` 文件的密码。
- `NOTARY_KEY` 保存具有 Developer 角色的 App Store Connect API 密钥文件（`.p8`）内容。
- `NOTARY_KEY_ID` 和 `NOTARY_ISSUER_ID` 分别保存密钥 ID 与签发者 ID。
