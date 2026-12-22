import SceneKit
import SwiftUI

private struct Stage: UIViewRepresentable {
  let scene: PicnicScene
  let story: Picnic
  let size: CGSize
  let reduced: Bool
  let color: Int?
  let finish: PaintFinish

  func makeUIView(context: Context) -> SCNView {
    let view = SCNView(frame: .zero)
    view.scene = scene.exhibit.scene
    view.pointOfView = scene.exhibit.camera
    view.antialiasingMode = .multisampling2X
    view.backgroundColor = .clear
    view.isUserInteractionEnabled = false
    return view
  }

  func updateUIView(_ view: SCNView, context: Context) {
    scene.exhibit.paint(color, finish)
    scene.display(story, aspect: size.width / max(1, size.height), reduce: reduced)
    view.setNeedsDisplay()
  }
}

struct PicnicView: View {
  let car: Car
  let garage: () -> Void
  let settings: () -> Void
  @EnvironmentObject private var town: Town
  @Environment(\.accessibilityReduceMotion) private var reduce
  @Environment(\.scenePhase) private var phase
  @State private var scene: PicnicScene?
  @State private var story = Picnic()
  @State private var failed = false
  @State private var rolling: Picnic.Start?
  @State private var introPlayed = false
  @State private var helped = Set<String>()

  private let ink = Color(uiColor: UIColor(rgb: 0x183F54))
  private let leaf = Color(uiColor: UIColor(rgb: 0x157857))
  private var home: Bool { story.chapter == nil }
  private var quiet: Bool { reduce || town.profile.quietMotion }
  private var visualHint: Bool {
    story.reveal || !town.profile.sound || town.profile.spokenHints == false
  }

  var body: some View {
    GeometryReader { bounds in
      let short = bounds.size.height < 470
      let narrow = bounds.size.width < 500
      let size: CGFloat = short ? 54 : (narrow ? 64 : 76)
      ZStack {
        LinearGradient(
          colors: [Color(uiColor: UIColor(rgb: 0x68C9F5)), Color(uiColor: UIColor(rgb: 0xDFF6FC))],
          startPoint: .top, endPoint: .bottom
        ).ignoresSafeArea()
        if let scene {
          VStack(spacing: 0) {
            header(narrow: narrow)
            stage(scene)
            footer(size: size, narrow: narrow)
          }
        } else if failed {
          Button("换一辆车", systemImage: "car.fill", action: garage).buttonStyle(.borderedProminent)
        } else {
          ProgressView().controlSize(.large)
        }
      }
      .foregroundStyle(ink)
    }
    .task(id: car.id) {
      let id = car.id
      let model = await Task.detached(priority: .userInitiated) { try? Exhibit(id: id) }.value
      guard !Task.isCancelled else { return }
      if let model {
        scene = PicnicScene(model)
        if !introPlayed {
          introPlayed = true
          town.narrate(story.prompt)
        }
      } else {
        failed = true
      }
    }
    .task(id: story) {
      guard story.chapter == .fruit, !story.readyForNext else { return }
      let cue: String
      if story.apples > story.ducks {
        cue = "remove"
      } else if story.apples == 0 || (story.distributed && story.apples < story.ducks) {
        cue = "pick"
      } else {
        cue = "deliver"
      }
      guard !helped.contains(cue) else { return }
      do { try await Task.sleep(for: .seconds(6)) } catch { return }
      guard phase == .active else { return }
      helped.insert(cue)
      town.narrate([cue])
    }
    .task(id: rolling) {
      guard let start = rolling, let scene else { return }
      let duration = scene.release(start)
      do { try await Task.sleep(for: .seconds(duration)) } catch { return }
      guard rolling == start else { return }
      rolling = nil
      let clips = story.parked(start)
      town.effect(story.completed ? "finish" : "land")
      if phase == .active { town.narrate(clips) }
      record()
    }
    .onDisappear { town.stop() }
  }

  private func stage(_ scene: PicnicScene) -> some View {
    GeometryReader { box in
      ZStack {
        Stage(
          scene: scene, story: story, size: box.size, reduced: quiet,
          color: town.profile.colors[car.id],
          finish: town.profile.finishes?[car.id] ?? .gloss
        )
        .accessibilityHidden(true)
        if story.chapter == .fruit && !story.readyForNext {
          tableTargets(box.size)
        }
        if story.chapter == .balloons, story.target != nil {
          let unit =
            box.size.height
            / (2
              * PicnicScene.scale(for: .balloons, aspect: box.size.width / max(1, box.size.height)))
          ForEach(story.choices.indices, id: \.self) { i in
            let tint = story.choices[i]
            Button {
              let clips = story.choose(tint)
              town.effect(story.wrong == nil ? "star" + String(story.step - 1) : "duck")
              town.narrate(clips)
              record()
            } label: {
              Color.clear.frame(width: unit * 2.67, height: unit * 3.36).contentShape(Rectangle())
            }
            .accessibilityLabel(tint.chinese + "气球")
            .position(
              x: box.size.width / 2 + Double(i - 1) * 2.81 * unit,
              y: box.size.height / 2 - 0.53 * unit)
          }
        }
      }.clipped()
    }
  }

  // Coordinates match the orthographic playfield, including split-screen windows.
  private func tableTargets(_ size: CGSize) -> some View {
    let unit =
      size.height / (2 * PicnicScene.scale(for: .fruit, aspect: size.width / max(1, size.height)))
    func row(_ y: Double, _ z: Double) -> Double {
      size.height / 2 - ((y - 1.58) * cos(0.46) - z * sin(0.46)) * unit
    }
    return ZStack {
      Button {
        change(1)
      } label: {
        Color.clear.frame(width: 4.5 * unit, height: 1.78 * unit).contentShape(Rectangle())
      }.accessibilityLabel("点小车拿苹果")
        .position(x: size.width / 2, y: row(0.68, -7.88))
        .disabled(story.apples == 5)
      Button {
        share()
      } label: {
        Color.clear.frame(width: 2.53 * Double(story.ducks) * unit, height: 1.5 * unit)
          .contentShape(Rectangle())
      }.accessibilityLabel("点盘子分苹果")
        .position(x: size.width / 2, y: row(0.48, 0.4))
      if story.apples > 0 && (!story.distributed || story.apples > story.ducks) {
        Button {
          change(-1)
        } label: {
          Color.clear.frame(width: 6.6 * unit, height: 1.04 * unit).contentShape(Rectangle())
        }.accessibilityLabel("送回苹果")
          .position(x: size.width / 2, y: row(0.87, 2.77))
      }
    }
  }

  private func header(narrow: Bool) -> some View {
    HStack(spacing: narrow ? 5 : 14) {
      if home {
        round("车库", "car.2.fill") {
          town.stop()
          garage()
        }
      } else {
        round("回小镇", "house.fill") {
          rolling = nil
          town.stop()
          story = Picnic()
        }
      }
      Spacer(minLength: 0)
      HStack(spacing: 6) {
        if let target = story.target, visualHint {
          Circle().fill(Color(uiColor: UIColor(rgb: target.rgb))).frame(width: 22, height: 22)
        }
        Text(caption).font(.system(size: narrow ? 20 : 26, weight: .heavy, design: .rounded))
          .minimumScaleFactor(0.58).lineLimit(1)
      }.padding(.horizontal, narrow ? 8 : 18).frame(minHeight: 44)
        .background(.white.opacity(0.9), in: Capsule())
      Spacer(minLength: 0)
      round("再听一遍", "ear.fill") {
        town.profile.sound = true
        town.narrate(story.prompt, explicit: true)
      }.disabled(rolling != nil)
      if home {
        round("我的小镇", "gearshape.fill") {
          town.stop()
          settings()
        }
      } else {
        round(
          town.profile.sound ? "静音" : "开启声音",
          town.profile.sound ? "speaker.wave.2.fill" : "speaker.slash.fill"
        ) {
          town.stop()
          town.profile.sound.toggle()
          if town.profile.sound { town.narrate(story.prompt, explicit: true) }
        }
      }
    }.padding(.horizontal, narrow ? 8 : 20).padding(.vertical, 5)
  }

  private var caption: String {
    switch story.chapter {
    case nil: return "小鸭的生日野餐"
    case .fruit:
      if story.readyForNext { return ["2 = 2", "2 + 1 = 3", "3 − 1 = 2"][story.step] }
      if story.distributed { return story.apples < story.ducks ? "还有空盘子" : "篮子里还有哦" }
      return ["每只一个", "又来一只", "走了一只"][story.step]
    case .balloons: return story.target?.rawValue.capitalized ?? "气球挂好啦"
    case .hill:
      if story.completed { return "生日快乐！" }
      if let rolling { return rolling.rawValue + "出发" }
      if story.predicting { return story.last == .low ? "还差一点儿" : "哪边滑得远？" }
      if let last = story.last { return last == .high ? "再试试低处" : "再试试高处" }
      return "选个出发点"
    }
  }

  private func footer(size: CGFloat, narrow: Bool) -> some View {
    Group {
      if home {
        HStack(spacing: narrow ? 7 : 16) {
          ForEach(Picnic.Chapter.allCases, id: \.self) { chapter in
            Button {
              story = Picnic(chapter)
              town.narrate(story.prompt)
            } label: {
              VStack(spacing: 4) {
                symbol(chapter).frame(width: size * 0.62, height: size * 0.56)
                Text(chapter.rawValue).font(.headline.bold()).minimumScaleFactor(0.68).lineLimit(1)
              }.frame(maxWidth: .infinity, minHeight: size + 19)
                .background(
                  Color(
                    uiColor: UIColor(
                      rgb: chapter == .fruit ? 0xFFE7A4 : chapter == .balloons ? 0xA3EDDB : 0xFFCFCA
                    )), in: RoundedRectangle(cornerRadius: 23)
                )
                .overlay(
                  RoundedRectangle(cornerRadius: 23).strokeBorder(
                    .white.opacity(0.92), lineWidth: 3))
            }.accessibilityLabel(chapter.rawValue)
          }
        }.frame(maxWidth: 610)
      } else if story.readyForNext {
        HStack(spacing: 18) {
          if let chapter = story.chapter, story.completed {
            round("再玩一次", "arrow.clockwise", size: size) {
              story = Picnic(chapter)
              town.narrate(story.prompt)
            }
          }
          Button {
            town.stop()
            story.next()
            if !home { town.narrate(story.prompt) }
          } label: {
            HStack {
              if story.completed, let next = story.chapter?.next {
                symbol(next).frame(width: 38, height: 38)
                Text(next.rawValue).bold()
              }
              Image(systemName: story.chapter == .hill ? "house.fill" : "arrow.right").font(
                .title.bold())
            }.foregroundStyle(.white).padding(.horizontal, 25).frame(height: size).background(
              leaf, in: Capsule())
          }.accessibilityLabel(story.chapter == .hill ? "回到首页" : "下一幕")
        }
      } else {
        switch story.chapter {
        case .fruit:
          HStack(spacing: narrow ? 9 : 22) {
            round("拿走一个", "minus", size: size) { change(-1) }.disabled(story.apples == 0)
            VStack(spacing: 2) {
              Text("\(story.apples)").font(
                .system(size: size * 0.52, weight: .heavy, design: .rounded))
              HStack(spacing: 3) {
                ForEach(0..<5, id: \.self) { i in
                  Circle().fill(i < story.apples ? Color.red : Color.white.opacity(0.76)).frame(
                    width: 9, height: 9)
                }
              }
            }.accessibilityElement().accessibilityLabel("苹果数量").accessibilityValue(
              String(story.apples))
            round("添一个", "plus", size: size) { change(1) }.disabled(story.apples == 5)
            round("分给小鸭", "checkmark", size: size, color: leaf) {
              share()
            }.foregroundStyle(.white)
          }
        case .balloons:
          HStack(spacing: 16) {
            ForEach(0..<3, id: \.self) { i in
              Image(systemName: i < story.step ? "balloon.fill" : "balloon")
                .font(.largeTitle).foregroundStyle(
                  i < story.step
                    ? Color(uiColor: UIColor(rgb: story.order[i].rgb)) : ink.opacity(0.35))
            }
            round("听颜色", "speaker.wave.2.fill", size: size) {
              if let target = story.target {
                town.profile.sound = true
                town.narrate([target.cue], explicit: true)
              }
            }
          }
        case .hill:
          HStack(spacing: 22) {
            ForEach([Picnic.Start.high, .low], id: \.self) { start in
              Button {
                town.stop()
                rolling = start
              } label: {
                HStack(spacing: 8) {
                  Image(systemName: start == .high ? "mountain.2.fill" : "mountain.2").font(.title2)
                  Text(start.rawValue).font(.title3.bold())
                }.foregroundStyle(.white).frame(maxWidth: 180, minHeight: size)
                  .background(Color(uiColor: UIColor(rgb: start.color)), in: Capsule())
                  .overlay(Capsule().strokeBorder(.white, lineWidth: 3))
              }.accessibilityLabel(start.rawValue + "出发")
                .disabled(!story.startChoices.contains(start) || rolling != nil)
                .opacity(story.startChoices.contains(start) ? 1 : 0.38)
            }
          }
        case nil: EmptyView()
        }
      }
    }
    .buttonStyle(.plain)
    .shadow(color: .black.opacity(0.14), radius: 3, y: 3)
    .padding(.horizontal, narrow ? 10 : 24)
    .padding(.vertical, size < 60 ? 4 : 12)
    .frame(maxWidth: .infinity, minHeight: home ? size + 28 : size + 10)
    .background(Color(uiColor: UIColor(rgb: home ? 0x738799 : 0xA6DB81)).ignoresSafeArea())
  }

  @ViewBuilder private func symbol(_ chapter: Picnic.Chapter) -> some View {
    switch chapter {
    case .fruit:
      Canvas { context, size in
        context.scaleBy(x: size.width / 48, y: size.height / 44)
        for x in [5.0, 17.0] {
          context.fill(
            Path(ellipseIn: CGRect(x: x, y: 12, width: 26, height: 30)), with: .color(.red))
        }
        context.fill(
          Path(ellipseIn: CGRect(x: 11, y: 17, width: 5, height: 8)),
          with: .color(.white.opacity(0.68)))
        context.fill(Path(ellipseIn: CGRect(x: 23, y: 3, width: 17, height: 9)), with: .color(leaf))
      }
    case .balloons:
      Image(systemName: "balloon.2.fill").resizable().scaledToFit().symbolRenderingMode(.palette)
        .foregroundStyle(.pink, .blue)
    case .hill:
      Image(systemName: "birthday.cake.fill").resizable().scaledToFit().symbolRenderingMode(
        .palette
      ).foregroundStyle(.orange, Color(uiColor: UIColor(rgb: 0xB94265)))
    }
  }

  private func share() {
    story.share()
    town.narrate(story.prompt)
    if story.readyForNext { town.effect("star" + String(story.step)) }
    record()
  }

  private func change(_ amount: Int) {
    story.change(amount)
    town.narrate([story.apples == 0 ? "zero" : "n" + String(story.apples)])
  }

  private func record() {
    if story.completed, let chapter = story.chapter {
      town.profile.visited.insert("picnic-" + chapter.rawValue)
    }
  }

  private func round(
    _ name: String, _ icon: String, size: CGFloat = 46, color: Color = .white,
    action: @escaping () -> Void
  ) -> some View {
    Button(action: action) {
      Image(systemName: icon).font(.system(size: size * 0.44, weight: .bold, design: .rounded))
        .frame(width: size, height: size).background(color, in: Circle())
    }.accessibilityLabel(name).buttonStyle(.plain)
  }
}
