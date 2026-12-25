# 汽车小镇 · iPhone 和 iPad

这是一份 SwiftUI、SceneKit 和 AVFoundation 原生应用工程。App 从本地读取车模、图片和录音，离线可用。支持 iOS 17、iPadOS 17 及以上系统。建议使用与设备系统版本匹配的最新版 Xcode。首次在真机安装需要联网，让 Xcode 下载平台支持和办理签名。

## 用 Mac 给自己安装

1. 在 Mac 上解压完整的 CarTown 压缩包。保留 CarTown.xcodeproj、Sources、Assets.xcassets 和 TownContent 的相对位置。双击 **CarTown.xcodeproj**。
2. 在 Xcode 的 Settings → Accounts 或 Apple Accounts 登录自己的 Apple 账户。只在苹果界面登录。个人试用可以用免费的 Personal Team，无需先购买开发者会员。
3. 用线接上已解锁的 iPad 或 iPhone。在设备上选择信任此电脑。第一次配对时，按 Xcode 提示在设备的「设置 → 隐私与安全性 → 开发者模式」开启开发者模式，重启后确认。
4. 在 Xcode 左边点最上面的蓝色 CarTown 工程，在 TARGETS 里选 **CarTown**，打开 **Signing & Capabilities**，保持 Automatically manage signing 勾选，在 Team 选择自己的团队。Bundle Identifier 会附加开发团队编号。如果 Xcode 提示名称已被注册，将其改为属于自己的唯一标识，例如 com.yourname.cartown2026，并在以后更新时保持一致。
5. 顶部选 **CarTown**，设备选刚连接的 iPad 或 iPhone，按 **⌘R**。安装完成后，可以拔线从主屏幕打开「汽车小镇」。另一台设备再选一次目标、按 ⌘R 即可。若设备提示未受信任的开发者，按设备提示在「设置 → 通用 → VPN 与设备管理」中信任自己的开发者身份。

如只想先在 Mac 上看看，顶部选择安装好的 iPhone 或 iPad 模拟器，按 ⌘R 即可，不需要真机签名。Xcode 提示缺少系统平台时，在 Xcode Settings → Components 下载 iOS 支持。

免费 Personal Team 的描述文件通常 7 天到期。到期后用相同的 Apple 账户和 Bundle Identifier 在原设备上再按 ⌘R。不要先卸载。Apple 的最新限制见 https://developer.apple.com/support/compare-memberships/ 。

## 使用

- 轻点车库中的车，听车名。拖动立体车旋转，双指缩放，轻点两下复位。点车型标签听车身类型。爱心收藏，开这辆车去玩。车漆预览只改变展厅。共享车漆与车窗纹理的 7 辆车保持原色。
- 在「我的小镇」切换统一的女声或男声。点扬声器可静音。收藏、录音偏好、绘本进度和活动记录留在当前设备。每辆车保留一幅最近的画。
- 本版复用小镇素材，在 Swift 中独立实现车辆展示、活动和绘本分支。游戏交互与网站有差异。浏览器存档、网站家长备份和云端同步没有接入。网站上新后，需要重新打包并覆盖安装才能带入新内容。
- 模型来源和 CC BY 4.0 署名可在每辆车的资料页查看。原始上传者的授权链未全部核实，本包面向个人设备验证。公开分发前应另行完成素材权利、隐私和儿童应用审核。

## 从 Git 仓库开发

已经解压完整工程的用户跳过此节。Git 仓库不重复保存生成的模型数据。仓库开发者用 .nvmrc 对应版本的 Node，在仓库根目录执行以下命令。

```sh
npm ci
npx tsx ios/prepare.mts
ios/check.sh
open ios/CarTown.xcodeproj
```

生成脚本读取同一提交内的车型、绘本、玩法登记和录音，重新生成 ios/TownContent 及 App 图标。场景数据以当前静态姿态导出，用本地二进制数据保存顶点、法线、纹理坐标、颜色和三角形索引。每辆车独立加载。Apple 渲染器使用原车漫反射贴图和简化的光照材质。程序不会在运行时加载网页、下载脚本或访问用户的照片。

ios/check.sh 在 Linux 检查所有 Swift 文件的语法、编译内容与玩法测试并检查项目清单，在 macOS 另做模拟器编译。Xcode 的 Product → Test 在当前模拟器运行界面测试。测试使用独立模拟器以免改动个人收藏和绘本进度。
