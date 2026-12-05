# 给汽车小镇续写一本绘本

定时任务每次新增一本。故事资料加到 `content/story-books.json` 末尾，画室会从最新版起自动展示完整书架，小镇地图展示最近三本。每个故事选两项已上线玩法，孩子可以打开同一台爱车，在真的完成任务时听到对应的分支结尾。

## 准备故事

1. 从当前的 `origin/dev` 开始，用 `node --import tsx scripts/voice-inputs.ts --next` 得到下一个编号。保留已发布的编号、分支编号和关联活动，旧书与存档会继续可用。故事和素材随应用发布，使用当前的 COS/CDN 部署通道。
2. 读 `DESIGN.md`、`src/game/v2/town-missions.ts`、`src/game/v2/representative.ts`，从已有玩法挑两个规则不同的分支。写四幕和两个不同结尾。第二幕给孩子一个选择，第三幕引出棋盘。行动改变真实棋盘时才推下一段旁白，例如实际卸下一件货物。开场旁白只交代眼前的故事目标，具体一步由当前棋盘生成，二者要读起来顺。结尾说清孩子达成了什么。可以跟 `ST06` 的结构添加一条记录，其中 `milestones` 是进入中段旁白的条件，满足任意一条即可。地点和里程碑须使用该玩法第一张棋盘的真实编号。
3. 以 `public/media/town/town.webp`、`public/media/town/studio.webp` 和最近绘本封面作为图像生成参照。画室沿用鹅黄墙、淡紫屋顶、青白遮阳棚，修车工坊沿用珊瑚屋顶，青绿洗车屋、公园木桥和宽灰路面也继续使用。汽车有真实车窗和轮胎，用圆润的哑光玩具材质，画面保持左上方柔和光线、可辨认的地标和柔和接触阴影。夜景保留蓝灰暮色与暖窗。成品留出裁切空间，图里使用物体和动作讲故事，文字写在故事资料中。
4. 生成 WebP 并放到 `src/assets/story-books/`。每幕引用可以复用同一张图。若使用两列三行、由左至右阅读的正方形分镜，使用以下命令裁切。命令末尾按图上顺序提供六个资源名称。

```sh
node scripts/crop-story-panels.mjs /tmp/story-sheet.png st07-cover st07-start st07-choice st07-route st07-friend st07-end
```

## 使用同一套声音

绘本、分支选项、棋盘旁白和结尾都需要女声 `zf_001` 和男声 `zm_009`。全站按家长设置中的音色播放。录音脚本从固定版本读取两个模型声音并核对文件摘要，自动填入新录音及摘要。重复执行会跳过文案和文件均已匹配的录音。

首次在环境中运行时，使用 Python 3.12，准备 Node 项目依赖、FFmpeg、eSpeak NG 和 Python 依赖。模型如已缓存，可传入 `--model-dir`。

```sh
npm ci
python3.12 -m venv /tmp/carplayground-story-voice
/tmp/carplayground-story-voice/bin/pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu
/tmp/carplayground-story-voice/bin/pip install 'kokoro==0.9.4' 'misaki[zh]==0.9.4' soundfile
/tmp/carplayground-story-voice/bin/python scripts/narrate-story.py ST07
```

## 校验并上线

执行 `npm run build`、`npm test` 和 `npm run test:release`。在不展开“自己试别的办法”的情况下，用真实浏览器跟随首屏行动走完新增两条分支。核对两种音色下的选项、旁白、试错、撤回、刷新、返回和结尾。在窄屏检查插画裁切和滚动。构建会检查故事编号、场景、实际玩法、图像以及原文和录音的摘要。

按现有流程提交到 `dev`，用 PR 合并到 `main`。检查通过后，现有部署工作流会发布新版并刷新正式入口。跟踪 GitHub Actions 到完成，再打开正式站的故事画室确认新增绘本和录音可用。

## Codex 定时任务可直接使用的文字

> 在 `kingiswenwen/carplayground` 的最新 `dev` 上给汽车小镇新增一本原创互动绘本。执行仓库 `docs/story-publishing.md`。主题从现有地图中的车辆行动、协作或观察里选，避开书架已有的情节。每本提供两种真的能完成的玩法，沿用小镇画风、地标和全站两种音色。生成完整插画和录音，构建并验证两条路线。测试通过后按仓库约定开 PR、合并并等待生产部署，最后确认正式画室的新书能打开并播放。素材生成、测试或发布遇到明确阻塞时，保留草稿并报告具体原因。
