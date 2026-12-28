# dsh-esc-enter 0.2.0

DSH 0.4.0-rc.1 Web owns double Escape, Stop and queue/steer. This compatibility bundle yields when the fixed shortcut service is present. It adds no terminal shortcuts. On older Web docks the legacy buttons require a running session and Escape requires a focused conversation. No document capture.

新版 Web 已原生接管双击 Esc、停止、排队和打断。检测到固定快捷键服务时，插件不注册按钮和按键。旧版仅在运行中的会话内响应，输入法、重复按键、弹窗和修饰键会跳过。旧版缺少会话容器标识时仅保留按钮。Desktop 仅限加载相同 Web 插件的环境，未实机验证。TUI、Headless 无浏览器交互。

## Install / 升级

Download the tgz and matching checksum from [Releases](https://github.com/Liangebra/dsh-esc-enter/releases). 在同一目录执行，已有安装可先移除再添加。重启宿主并刷新页面。

```sh
sha256sum -c dsh-esc-enter-0.2.0.tgz.sha256
dsh plugin --profile web add "$PWD/dsh-esc-enter-0.2.0.tgz"
# GitHub alternative / 原入口
# dsh plugin --profile web add github:Liangebra/dsh-esc-enter
```

## Rollback / 回退

```sh
dsh plugin --profile web remove dsh-esc-enter
# Older hosts only / 仅旧宿主
dsh plugin --profile web add github:Liangebra/dsh-esc-enter#459beecf15a07c2472c69514a4db6f08ce306ba9
```

Run `npm test` for simulated lifecycle and keyboard tests. No live desktop test. MIT.
