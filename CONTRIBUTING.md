# 参与开发

<a id="contributing"></a>

简体中文 · [English / 上游贡献指南](CONTRIBUTING.en.md) · [返回首页](README.md)

欢迎提交问题、改进中文界面和文档，或补充协议研究与实机数据。提交前请确认目标仓库和分支。下面的提交规范适用于本仓库。向[原作者仓库](https://github.com/Ammaar-Alam/goggles-bridge)贡献时，请遵循[上游贡献要求](https://github.com/Ammaar-Alam/goggles-bridge/blob/main/CONTRIBUTING.md)。

<a id="report-a-problem"></a>

## 报告问题

请提供复现步骤、预期表现和实际结果。涉及串流时请补充眼镜型号、固件、操作系统、显卡与驱动、采集方式、帧率、码率、启动命令和必要的日志片段。分享前删除设备序列号、用户名、个人路径、访问令牌和带签名的下载地址。

上游功能也能复现的问题可提交到[上游问题区](https://github.com/Ammaar-Alam/goggles-bridge/issues)。仅出现在中文版的问题请明确标注分支和提交号。

<a id="name-commits-and-pull-requests"></a>

<a id="commit-format"></a>

## Git 提交信息

标题采用 `type(scope): 简短中文说明`。类型和范围使用小写英文，冒号后留一个半角空格。每条提交聚焦一项改动，用中文说明做了什么。

| 类型 | 用途 |
| --- | --- |
| `feat`、`fix` | 新功能、缺陷修复 |
| `docs`、`test` | 仅修改文档、增加或调整测试 |
| `refactor`、`perf` | 重构、性能改进 |
| `build`、`ci` | 构建打包、持续集成 |
| `chore`、`revert` | 仓库维护、撤销变更 |

按实际模块选择范围，例如 `app`、`cli`、`usb`、`capture`、`encoder`、`packaging`、`research`、`tests`。跨目录的仓库级改动可用 `repo`。初始化和日常维护可用 `chore(repo)`，仅改文档使用 `docs`。

```text
feat(app): 支持简体中文界面并保存语言选择
docs(research): 翻译视频协议和实验记录
test(usb): 覆盖设备断开后的重连流程
```

正文用“变更内容”“原因”或“影响”“验证”分段，按实际情况取舍。涉及硬件、投屏链路、网络、停止或回退行为时，写清变更、原因或影响、测试环境和结果。区分上游记录、本机测试、模拟测试与镜片实测。仅做离线验证时明确写出哪些实机项目待测。

```text
docs(repo): 将默认首页和贡献指南切换为简体中文

变更内容：
- 在默认路径提供中文说明，保留英文入口。
- 补充本仓库的提交格式和验证记录要求。

验证：
- 检查文档链接、章节锚点和命令示例。
- 本次仅修改文档，未进行眼镜实测。
```

有关联问题时在末尾写 `Refs: #编号`。希望合入后自动关闭已解决的问题时写 `Closes: #编号`。长正文可使用 `git commit -F <消息文件>` 保留段落。提交前检查 `git diff --cached` 和 `git diff --cached --check`。

<a id="submit-a-change"></a>

## 提交合并请求

1. 从目标分支建立工作分支。新功能或较大变更建议先讨论方案。每个合并请求集中解决一个问题，便于审阅。
2. 标题沿用提交格式。正文说明问题、原因、改动、验证结果和未覆盖范围。采用压缩合并时，核对最后的提交标题和正文。
3. 修改串流、采集或应用时，请尽量用眼镜验证。若可能影响延迟，按[延迟测量指南](docs/LATENCY.md)报告修改前后的结果。设备暂不可用时注明待测，避免把模拟结果当作实测。
4. 修改文档时检查相对路径、章节锚点和命令示例。修复缺陷时补充回归测试。修改构建流程时记录工具链、源码版本和实际构建结果。

## 验证

在仓库根目录安装依赖并运行离线测试。

```bash
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
```

桌面应用另需 `requirements-app.txt`。可选的浏览器测试和眼镜验收步骤见[中文指南](README.zh-CN.md)，打包与自检见[打包说明](packaging/README.md)。

<a id="contribute-protocol-research"></a>

## 研究资料与许可

提交协议结论时附上可复现步骤、样本哈希、命令或必要的报文字节。明确区分实机观察、静态分析和推测。请勿提交厂商二进制文件、反编译源码、个人录屏、凭据或大型构建产物。

贡献沿用项目的 [GPL-3.0-only 许可](LICENSE)。引用第三方资料时标注来源并保留相应许可。
