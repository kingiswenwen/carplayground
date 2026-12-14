# 在 Mac 上接手汽车小镇

同一仓库包含网站和原生 App。Mac 只需要克隆一次，不需要从另一台电脑复制缓存、证书或账号。网站入口是 `src/`，iPhone 和 iPad 的共用工程是 [ios/CarTown.xcodeproj](../../ios/CarTown.xcodeproj)。

## 第一次运行

在 Mac 安装与设备系统匹配的完整 Xcode，至少支持 iOS 17。打开 Xcode 完成首次设置并安装 iOS 平台和模拟器。单独安装 Command Line Tools 不够。首次下载需联网，建议在 Xcode 之外给仓库、解压和构建预留 5 GB 空间。

在终端运行以下命令，也可以交给 Mac 上的 Codex 执行。

```sh
git clone --depth 1 https://github.com/kingiswenwen/carplayground.git
cd carplayground
./Open-CarTown.command
```

已经在本机克隆过的项目可以直接在 Finder 双击仓库根目录的 **Open-CarTown.command**。如已有修改，先用 `git status -sb` 查看，保留修改，避免在同一目录重新克隆。脚本只准备素材、检查工程和打开 Xcode，不切分支、不提交、不签名。

1. **先看模拟器**。在 Xcode 顶部确认方案是 CarTown，选 iPhone 或 iPad 模拟器，按 ⌘R。模拟器无需开发者账号。
2. **再安装到设备**。接线并在设备上确认信任，按系统提示开启开发者模式。Xcode 的 Settings → Apple Accounts 登录自己的账号。选择工程 → TARGETS → CarTown → Signing & Capabilities，保持自动签名，Team 选择自己的团队。顶部换成真机，再按 ⌘R。
3. **保留数据**。更新时沿用相同的 Team 和 Bundle Identifier，直接覆盖安装。免费 Personal Team 的签名通常 7 天到期，重新运行即可。卸载会丢失本机收藏、绘本进度和画作。详情见 [真机安装与使用](../../ios/README.md)。

如果只想安装，不打算改代码，直接下载 [包含全部素材的 CarTown-Xcode.zip](https://github.com/kingiswenwen/carplayground/releases/download/ios-v1.0.1/CarTown-Xcode.zip)。完整解压后双击 CarTown.xcodeproj。GitHub 自动生成的 Source code 压缩包不含已转换的素材。

## 给 Mac 上的 Codex

> 请接手 kingiswenwen/carplayground 的 iOS 原生应用。先读 README.md、docs/ios/MAC.md 和 ios/README.md。若尚未克隆，克隆默认分支。在仓库根目录运行 ./Open-CarTown.command。用 Xcode 的 CarTown 方案在已安装的 iPad 或 iPhone 模拟器里启动，验证车库旋转、收藏、洗车和绘本，再协助我把 App 安装到连接的设备。需要登录、信任或选择签名团队时让我本人在苹果界面操作。保留已有修改和真机数据，不部署网站。

## 依赖和更新

- **直接使用**。SwiftUI、SceneKit 和 AVFoundation 随 Xcode 提供。Swift 编译模式为 5，目标为 iOS 和 iPadOS 17 及以上。无需 CocoaPods、第三方 Swift 包、腾讯云配置或 GitHub 私有凭据。
- **自动准备**。输入与本版一致时，启动脚本从 GitHub Releases 获取工程包并验证固定的 SHA-256。只提取 `ios/TownContent/` 和图标，保留本地 Swift 文件和签名设置。脚本会替换这两处自动生成的内容，请勿将手工作品放在其中。缓存位于 `~/Library/Caches/CarTown/`，设置了 XDG_CACHE_HOME 时使用对应目录。若网络中断，可以将完整工程包放在 Mac 的 Downloads 目录后重试。
- **从源码重建**。修改了素材或转换器，或无法下载匹配的工程包时，脚本改用本仓库的源文件生成。安装 [.nvmrc](../../.nvmrc) 指定的 Node.js 和随附 npm。用 nvm 的用户在根目录执行 `nvm install` 和 `nvm use`。脚本通过 `npm ci` 按 [package-lock.json](../../package-lock.json) 重装依赖，使用本平台的 sharp，再运行 `ios/prepare.mts`。不复制 Windows 的 node_modules。只修改 Swift 界面时无需重新生成素材。
- **命令**。只检查不打开窗口用 `./Open-CarTown.command --check`。强制从源码生成并检查用 `./Open-CarTown.command --source --check`。已准备好素材时用 `ios/check.sh`。在独立模拟器上用 Xcode 的 Product → Test 验证界面，避免修改个人设备的收藏。
- **开发**。先读 [DEVELOPMENT.md](../../DEVELOPMENT.md)、[DESIGN.md](../../DESIGN.md) 和 [玩法手册](../PRESCHOOL_GAME_DESIGN_PLAYBOOK.md)。提交改动使用 dev，默认分支 main 用于已合并版本。仅本地安装不需要提交、推送或触发网站发布。App 与网站分别存储数据，网站上新不会自动同步进已安装的离线 App。

[查看 iPhone 模拟器截图](iPhone.jpg) · [查看 iPad 模拟器截图](iPad.jpg) · [自动化验证记录](https://github.com/kingiswenwen/carplayground/actions/runs/49279168813)
