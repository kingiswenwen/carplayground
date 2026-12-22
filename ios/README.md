# 汽车小镇 · iPhone 和 iPad

这是一份 SwiftUI、SceneKit 和 AVFoundation 原生应用工程。App 从本地读取车模、图片和录音，离线可用。支持 iOS 17、iPadOS 17 及以上系统。建议使用与设备系统版本匹配的最新版 Xcode。首次在真机安装需要联网，让 Xcode 下载平台支持和办理签名。

## 用 Mac 给自己安装

1. 在 Mac 上解压完整的 CarTown 压缩包。保留 CarTown.xcodeproj、Sources、Assets.xcassets、Sounds 和 TownContent 的相对位置。双击 **CarTown.xcodeproj**。
2. 在 Xcode 的 Settings → Accounts 或 Apple Accounts 登录自己的 Apple 账户。只在苹果界面登录。个人试用可以用免费的 Personal Team，无需先购买开发者会员。
3. 用线接上已解锁的 iPad 或 iPhone。在设备上选择信任此电脑。第一次配对时，按 Xcode 提示在设备的「设置 → 隐私与安全性 → 开发者模式」开启开发者模式，重启后确认。
4. 在 Xcode 左边点最上面的蓝色 CarTown 工程，在 TARGETS 里选 **CarTown**，打开 **Signing & Capabilities**，保持 Automatically manage signing 勾选，在 Team 选择自己的团队。Bundle Identifier 会附加开发团队编号。如果 Xcode 提示名称已被注册，将其改为属于自己的唯一标识，例如 com.yourname.cartown2026，并在以后更新时保持一致。
5. 顶部选 **CarTown**，设备选刚连接的 iPad 或 iPhone，按 **⌘R**。安装完成后，可以拔线从主屏幕打开「汽车小镇」。另一台设备再选一次目标、按 ⌘R 即可。若设备提示未受信任的开发者，按设备提示在「设置 → 通用 → VPN 与设备管理」中信任自己的开发者身份。

如只想先在 Mac 上看看，顶部选择安装好的 iPhone 或 iPad 模拟器，按 ⌘R 即可，不需要真机签名。Xcode 提示缺少系统平台时，在 Xcode Settings → Components 下载 iOS 支持。

免费 Personal Team 的描述文件通常 7 天到期。到期后用相同的 Apple 账户和 Bundle Identifier 在原设备上再按 ⌘R。不要先卸载。Apple 的最新限制见 https://developer.apple.com/support/compare-memberships/ 。

## 小鸭的生日野餐

首页的三个入口都可以单独打开。按故事顺序，从「分苹果」开始，完成后按箭头去下一幕。旧绘本、画作、收藏和活动记录仍保存在本机。点左上角的小车进入车库，点齿轮调整声音和动态效果。

- **分苹果**。点小车拿苹果，点盘子分给小鸭，点篮子里的苹果可退回一个。也可以用加减和对勾。先给两只小鸭每只分一个，再试试多来一只、走掉一只各要怎么分。分少会空盘，多的留在篮子里。可以问问孩子「你怎么知道够了？」
- **找气球**。听英语选红、蓝、黄三种气球。选错时能听到刚选的颜色和目标词，看到一个小色点。选对会听到单词和生活里的例子。气球位置会变。孩子可以在房间里找一件同色的玩具，再说一次颜色。
- **送蛋糕**。选同一条坡上的两个高度，观察同一辆车从静止出发后在哪里停下。先后顺序自选。看两面旗，说说从哪里滑下来更远，再选一个出发点送蛋糕。模型假设坡上无阻力、平地减速度相同，蛋糕只作道具。可和孩子用同一辆玩具车、同一块斜板和同一张地垫再试一次。

活动无倒计时，允许反复试。完成记录只表示参与过，不能用来判断孩子掌握了知识。尚未开展儿童试玩。

- **车库**。选车后单指转动、双指缩放、双击复位。用色块、色相、饱和度、亮度或六位十六进制色号调色，切换亮面、哑光或金属漆。点「原色」恢复出厂材质。每辆车单独记住涂装，也会带进游戏。车身与车窗共用纹理的 7 款车保留原厂涂装。点信息按钮查看车型介绍和署名。
- **声音**。在「我的小镇」切换 Serena 或 Vivian，试听故事和英语。点耳朵重听当前提示，扬声器可静音。关闭「自动讲故事」仍可点按听录音。车名录音单独设置。
- **语音素材**。[台词清单](Sounds/lines.json)对应两套普通话录音和共用的英语录音。使用 [Qwen3-TTS CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice) 的 [MLX 4-bit 版本](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-4bit/tree/08c72cad5e2fd0f41730c8bd1f28149585e46361) 在 Mac 本地合成，英语为 Ryan 音色。App 只包含合成好的音频，播放时无需网络、麦克风或模型。新录音与旧版素材分目录存放。
- 本机存档与网站独立，不进行云端同步。素材或代码更新后，用原签名和标识覆盖安装。

- 模型来源和 CC BY 4.0 署名可在每辆车的资料页查看。原始上传者的授权链未全部核实，本包面向个人设备验证。公开分发前应另行完成素材权利、隐私和儿童应用审核。

## 从 Git 仓库开发

已经解压完整工程的用户跳过此节。Git 仓库不重复保存生成的模型数据。仓库开发者用 .nvmrc 对应版本的 Node，在仓库根目录执行以下命令。

```sh
npm ci
npx tsx ios/prepare.mts
ios/check.sh
open ios/CarTown.xcodeproj
```

生成脚本读取同一提交内的车型、绘本、玩法登记和录音，重新生成 ios/TownContent 和旧版图标。当前目标使用独立的 Assets.xcassets/TownIcon.appiconset 和 Sounds 目录，不受素材重建影响。场景数据以当前静态姿态导出，用本地二进制数据保存顶点、法线、纹理坐标、颜色和三角形索引。每辆车独立加载。Apple 渲染器使用原车漫反射贴图和简化的光照材质。程序不会在运行时加载网页、下载脚本或访问用户的照片。

ios/check.sh 在 Linux 检查所有 Swift 文件的语法、编译内容与玩法测试并检查项目清单，在 macOS 另做模拟器编译。Xcode 的 Product → Test 在当前模拟器运行界面测试。测试使用独立模拟器以免改动个人收藏和绘本进度。
