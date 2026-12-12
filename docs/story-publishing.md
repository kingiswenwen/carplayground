# 给汽车小镇续写一本绘本

先读最新 `origin/dev` 的[学前游戏玩法设计手册](PRESCHOOL_GAME_DESIGN_PLAYBOOK.md)和[汽车小镇项目案例](https://github.com/kingiswenwen/carplayground/blob/dev/docs/PRESCHOOL_PLAYROOM.md)。从生产分支隔离发布时也要读这两份文档。玩法和试玩以手册为准，画风以 `DESIGN.md` 为准。每条分支先填写手册的五问，再做一轮可以直接碰车和道具的原型。确认同一玩具换一种尝试会产生不同的可见结果，才写完整台词和画分镜。现用的场景无法实现这些动作时，保留草稿。

定时任务每次新增一本。故事资料加到 `content/story-books.json` 末尾，画室会从最新版起自动展示完整书架，小镇地图展示最近三本。每个故事选两项已上线玩法，孩子可以打开同一台爱车，在真的完成任务时听到对应的分支结尾。

## 准备故事

1. 从当前的 `origin/dev` 开始，用 `node --import tsx scripts/voice-inputs.ts --next` 得到下一个编号。保留已发布的编号、分支编号和关联活动，旧书与存档会继续可用。故事和素材随应用发布，使用当前的 COS/CDN 部署通道。
2. 先确认拟发布版本实际使用的场景和状态。小镇的直操作玩具在 `src/game/playroom/`，历史棋盘规则在 `src/game/v2/`。新分支在资料里填写已经实现的 `toy` 和对应 `activity`，配对见 `src/domain/story-books.ts`。选两种不同的真实操作，写四幕和两个不同结尾。第二幕让孩子选择想帮谁，第三幕从同一个物件开始动手。只有真实状态变化才推进旁白，例如背包已经离开车厢而且落到花圃旁。旧书的 `milestones` 继续使用既有棋盘的真实编号，保留旧书与旧档案。可参考[第 50 周返工设计](STORY_TOY_DESIGN.md)。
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

执行 `npm run build`、`npm test` 和 `npm run test:release`。用 320×720 触屏模拟在静音和遮住文字时试玩两条路线。先碰最显眼的车或道具；至少试两种做法，检查接触处的反馈、松手和取消、完成后的继续探索。再核对两种音色下的选项、旁白、试错、撤回、刷新、返回和结尾。在窄屏检查插画裁切，图里的车、人物和道具要能在实际场景中辨认。构建会检查故事编号、场景、实际玩法、图像以及原文和录音的摘要。浏览器结果写明是模拟，有儿童观察再写独立上手的结论。

按现有流程提交到 `dev`，用 PR 合并到 `main`。检查通过后，现有部署工作流会发布新版并刷新正式入口。跟踪 GitHub Actions 到完成，再打开正式站的故事画室确认新增绘本和录音可用。

## Codex 定时任务可直接使用的文字

> 在 `kingiswenwen/carplayground` 的最新 `dev` 上给汽车小镇新增一本原创互动绘本。执行仓库 `docs/story-publishing.md`。主题从现有地图中的车辆行动、协作或观察里选，避开书架已有的情节。每本提供两种真的能完成的玩法，沿用小镇画风、地标和全站两种音色。生成完整插画和录音，构建并验证两条路线。测试通过后按仓库约定开 PR、合并并等待生产部署，最后确认正式画室的新书能打开并播放。素材生成、测试或发布遇到明确阻塞时，保留草稿并报告具体原因。
