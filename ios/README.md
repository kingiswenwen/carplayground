# 汽车小镇 · iPhone 和 iPad

这是一份 SwiftUI 与 WKWebView 应用工程。App 从本地读取车模、图片和录音，离线可用。支持 iOS 17、iPadOS 17 及以上系统。建议使用与设备系统版本匹配的最新版 Xcode。首次在真机安装需要联网，让 Xcode 下载平台支持和办理签名。

## 用 Mac 给自己安装

1. 在 Mac 上解压完整的 CarTown 压缩包。保留 CarTown.xcodeproj、Sources、Assets.xcassets 和 Site 的相对位置。双击 **CarTown.xcodeproj**。
2. 在 Xcode 的 Settings → Accounts 或 Apple Accounts 登录自己的 Apple 账户。只在苹果界面登录。个人试用可以用免费的 Personal Team，无需先购买开发者会员。
3. 用线接上已解锁的 iPad 或 iPhone。在设备上选择信任此电脑。第一次配对时，按 Xcode 提示在设备的「设置 → 隐私与安全性 → 开发者模式」开启开发者模式，重启后确认。
4. 在 Xcode 左边点最上面的蓝色 CarTown 工程，在 TARGETS 里选 **CarTown**，打开 **Signing & Capabilities**，保持 Automatically manage signing 勾选，在 Team 选择自己的团队。Bundle Identifier 会附加开发团队编号。如果 Xcode 提示名称已被注册，将其改为属于自己的唯一标识，例如 com.yourname.cartown2026，并在以后更新时保持一致。
5. 顶部选 **CarTown**，设备选刚连接的 iPad 或 iPhone，按 **⌘R**。安装完成后，可以拔线从主屏幕打开「汽车小镇」。另一台设备再选一次目标、按 ⌘R 即可。若设备提示未受信任的开发者，按设备提示在「设置 → 通用 → VPN 与设备管理」中信任自己的开发者身份。

如只想先在 Mac 上看看，顶部选择安装好的 iPhone 或 iPad 模拟器，按 ⌘R 即可，不需要真机签名。Xcode 提示缺少系统平台时，在 Xcode Settings → Components 下载 iOS 支持。

免费 Personal Team 的描述文件通常 7 天到期。到期后用相同的 Apple 账户和 Bundle Identifier 在原设备上再按 ⌘R。不要先卸载。Apple 的最新限制见 https://developer.apple.com/support/compare-memberships/ 。

## 使用

- 首页进入选车台，可连续浏览 200 款车型，点卡片上的喇叭听车名，点爱心收藏。收藏和最近使用的车优先展示。
- 首次打开声音默认关闭。点首页或暂停菜单的扬声器开启声音。选择暖暖、薇薇或福叔叔会开启声音并试听。静音时点朗读会提示先开声。车名也可在家长设置中固定使用原有男声或女声。
- 应用与网站共用玩法和素材，存档保存在应用本地。更新素材需重新打包安装。
- 模型来源和 CC BY 4.0 署名可在每辆车的资料页查看。原始上传者的授权链未全部核实，本包面向个人设备验证。公开分发前应另行完成素材权利、隐私和儿童应用审核。

## 从 Git 仓库开发

已经解压完整工程的用户跳过此节。Git 仓库不重复保存生成的模型数据。仓库开发者用 .nvmrc 对应版本的 Node，在仓库根目录执行以下命令。

```sh
npm ci
npx tsx ios/prepare.mts
ios/check.sh
open ios/CarTown.xcodeproj
```

准备脚本将同一版本的网页、车型、绘本和录音构建到 `ios/Site`。应用通过本机回环地址提供离线资源。不要同时运行多个使用相同端口的模拟器副本。

`ios/check.sh` 核对资源与模型校验值，在 macOS 上还会编译模拟器版本。`ios/simulators.sh` 使用临时模拟器进行界面测试。
