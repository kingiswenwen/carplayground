import SceneKit
import UIKit

@MainActor
final class PicnicScene {
  let exhibit: Exhibit
  private let village = ToyVillage()
  private let town = SCNNode()
  private let meadow = SCNNode()
  private let stage = SCNNode()
  private let car = SCNNode()
  private var shown: Picnic?
  private var reduced = false
  private var ratio = 0.0

  init(_ exhibit: Exhibit) {
    self.exhibit = exhibit
    let root = exhibit.scene.rootNode
    let w = village
    root.addChildNode(town)
    root.addChildNode(meadow)
    root.addChildNode(stage)
    root.addChildNode(car)
    car.addChildNode(exhibit.turntable)
    if let sun = root.childNodes.compactMap({ $0.light }).first(where: { $0.type == .directional })
    {
      sun.castsShadow = true
      sun.shadowColor = UIColor(red: 0.11, green: 0.17, blue: 0.25, alpha: 0.35)
      sun.shadowMapSize = CGSize(width: 1536, height: 1536)
      sun.shadowSampleCount = 5
      sun.orthographicScale = 19
      sun.maximumShadowDistance = 43
      sun.shadowBias = 0.014
    }
    w.backdrop(exhibit.scene, parent: town, road: exhibit.street == nil)
    if let street = exhibit.street {
      town.addChildNode(street.root)
    } else {
      for i in 0..<4 { town.place(w.roadside(i, pond: false), 0, 0, -Double(i) * 16) }
    }
    for side in [-1.0, 1.0] {
      let duck = town.place(guest(Int(side + 1)), side * 2.4, 0, -3.3)
      duck.resize(0.91)
      duck.eulerAngles.y = Float(-side * 0.5)
      let gift = town.place(balloon(side < 0 ? .red : .blue), side * 2.4, 3.45, -3.6)
      gift.resize(0.64)
    }
    meadow.place(w.block(150, 0.3, 110, w.grass, 0), 0, -0.16, 39.5)
    for i in -5...5 {
      let x = Double(i) * 4.45
      let h = 3.6 + 1.1 * sin(x)
      meadow.place(w.ball(11, h, 7, i.isMultiple(of: 2) ? 0x78CC8F : 0x56BB94), x, -0.55, -14.1)
      if i != 0 {
        let tree = meadow.place(w.tree(abs(i)), x * 1.29, 0, -6.1)
        tree.resize(0.67 + 0.15 * cos(x))
      }
      if i.isMultiple(of: 2) {
        for j in -1...1 {
          meadow.place(
            w.ball(2.8, j == 0 ? 1.55 : 1.0, 1.4, 0xFFFFFF), x + Double(j) * 1.38 + 1.5,
            4.45 + cos(x) + 0.12 * cos(Double(j) * 3), -11)
        }
      }
    }
    for side in [-1.0, 1.0] {
      meadow.place(w.house(side < 0 ? 1 : 0), side * 8.75, 0, -5.3).resize(0.86)
      for i in 0..<15 {
        let x = side * (4.75 + Double(i % 5) * 0.96)
        let z = -2 + Double(i / 5) * 3 + sin(x * 3)
        meadow.place(w.ball(0.55, 0.38, 0.58, 0x61B771), x, 0.1, z)
        meadow.place(w.ball(0.27, 0.29, 0.29, [w.coral, w.cream, w.gold][i % 3]), x, 0.33, z)
      }
    }
  }

  private func guest(_ index: Int) -> SCNNode {
    let w = village
    let duck = w.duck()
    let hat = SCNCone(topRadius: 0.025, bottomRadius: 0.4, height: 0.77)
    hat.firstMaterial?.diffuse.contents = UIColor(rgb: w.roofs[index % 4])
    let cap = duck.place(SCNNode(geometry: hat), -0.13, 2.3, 0.39)
    cap.eulerAngles.z = 0.2
    cap.place(w.ball(0.19, 0.19, 0.19, w.cream), 0, 0.4, 0)
    return duck
  }

  private func balloon(_ tint: Picnic.Tint) -> SCNNode {
    let w = village
    let n = SCNNode()
    n.place(w.ball(1.98, 2.35, 1.96, tint.rgb), 0, 0, 0)
    n.place(w.ball(0.26, 0.25, 0.26, tint.rgb), 0, -1.16, 0)
    n.place(w.ball(0.21, 0.46, 0.16, 0xFFFFFF), -0.39, 0.63, 0.73).eulerAngles.z = -0.44
    n.place(w.block(0.035, 1.55, 0.03, 0x5F5679), 0, -2.0, 0)
    return n
  }

  private func apple() -> SCNNode {
    let w = village
    let n = SCNNode()
    for sign in [-1.0, 1.0] { n.place(w.ball(0.78, 0.9, 0.94, 0xF33029), 0.15 * sign, 0.49, 0) }
    n.place(w.block(0.085, 0.39, 0.08, 0x673929), 0.03, 1, 0).eulerAngles.z = -0.25
    n.place(w.ball(0.46, 0.18, 0.19, 0x39A34B), 0.25, 1.07, 0).eulerAngles.z = 0.43
    n.place(w.ball(0.14, 0.19, 0.09, 0xFFF1D4), -0.24, 0.77, 0.37)
    return n
  }

  private func cake() -> SCNNode {
    let w = village
    let n = SCNNode()
    for (h, r, y, color) in [
      (0.63, 0.84, 0.33, 0xFFA793), (0.19, 0.87, 0.66, w.cream), (0.12, 0.96, 0.06, w.teal),
    ] {
      let layer = SCNCylinder(radius: r, height: h)
      layer.firstMaterial?.diffuse.contents = UIColor(rgb: color)
      n.place(SCNNode(geometry: layer), 0, y, 0)
    }
    for i in 0..<7 {
      let a = Double(i) * 2 * Double.pi / 7
      n.place(w.ball(0.26, 0.31, 0.26, 0xED3836), sin(a) * 0.63, 0.84, cos(a) * 0.63)
    }
    n.place(w.block(0.13, 0.53, 0.13, w.teal), 0, 0.98, 0)
    n.place(w.ball(0.18, 0.31, 0.18, w.gold), 0, 1.39, 0)
    return n
  }

  func display(_ story: Picnic, aspect: Double, reduce: Bool) {
    let home = story.chapter == nil
    let chapter = story.chapter
    let camera = exhibit.camera
    let portraitRamp = chapter == .hill && aspect < 0.84
    let pitch = chapter == .fruit ? 0.46 : (portraitRamp ? 0.65 : 0.21)
    let center = chapter == .fruit ? 1.58 : (chapter == .hill ? 1.75 : 2.2)
    if story == shown && aspect == ratio && reduced == reduce { return }
    SCNTransaction.begin()
    SCNTransaction.disableActions = true
    defer { SCNTransaction.commit() }
    reduced = reduce
    ratio = aspect
    camera.camera?.zNear = 0.1
    camera.camera?.zFar = 115
    camera.camera?.usesOrthographicProjection = !home
    // Rebuild the camera basis on rotation instead of inheriting the last roll angle.
    camera.orientation = SCNQuaternion(0,0,0,1)
    if home {
      let clearance = exhibit.street == nil ? 6.4 : 7.15
      camera.position = SCNVector3(0, 3.1, max(6.9, clearance / aspect))
      camera.camera?.fieldOfView = 49
      camera.look(at: SCNVector3(0, 1.16, 0), up: SCNVector3(0,1,0), localFront: SCNVector3(0,0,-1))
    } else {
      camera.camera?.orthographicScale = Self.scale(for: chapter, aspect: aspect)
      let turn = portraitRamp ? 1.10 : 0
      camera.position = SCNVector3(
        22 * cos(pitch) * sin(turn), center + 22 * sin(pitch), 22 * cos(pitch) * cos(turn))
      camera.look(at: SCNVector3(0, center, 0), up: SCNVector3(0,1,0), localFront: SCNVector3(0,0,-1))
    }
    exhibit.street?.turn(home && !reduce)
    if shown == story { return }
    let old = shown
    shown = story
    if old == nil || (old?.chapter == nil) != home {
      exhibit.showStreet(home)
      if exhibit.street != nil {
        exhibit.scene.fogStartDistance = home ? 16 : 32
        exhibit.scene.fogEndDistance = home ? 75 : 92
        let lamps = exhibit.scene.rootNode.childNodes.filter { $0.light != nil }
        if let key = lamps.first, let light = key.light {
          key.position = home ? SCNVector3(-12,20,8) : SCNVector3(4,7,5)
          key.look(at:SCNVector3Zero)
          light.automaticallyAdjustsShadowProjection = !home
          light.orthographicScale = home ? 12 : 19
          light.zNear = home ? 0.1 : 1
          light.zFar = home ? 55 : 100
          light.shadowColor = UIColor(red:0.11,green:0.17,blue:0.25,alpha:home ? 0.65 : 0.35)
          light.shadowRadius = home ? 5 : 3
          light.intensity = home ? 940 : 720
        }
        for node in lamps.dropFirst() {
          guard let lamp = node.light else {continue}
          if lamp.type == .ambient {lamp.intensity = home ? 210 : 410}
          else {lamp.intensity = home ? 250 : 420}
        }
      }
    }
    town.isHidden = !home
    meadow.isHidden = home
    stage.childNodes.forEach { $0.removeFromParentNode() }
    car.removeAllActions()
    car.isHidden = !home && chapter != .hill
    car.eulerAngles = SCNVector3Zero
    car.position = SCNVector3Zero
    car.resize(1)
    car.childNodes.filter { $0 !== exhibit.turntable }.forEach { $0.removeFromParentNode() }
    switch chapter {
    case nil:
      car.eulerAngles.y = -0.81
      if !reduce {
        let turn = SCNAction.rotateBy(x: 0, y: 0.28, z: 0, duration: 3)
        turn.timingMode = .easeInEaseOut
        car.runAction(.repeatForever(.sequence([turn, turn.reversed()])))
      }
    case .fruit: setTable(story, previous: old)
    case .balloons: decorate(story, previous: old)
    case .hill: setRamp(story)
    }
  }

  static func scale(for chapter: Picnic.Chapter?, aspect: Double) -> Double {
    let wide = chapter == .hill
    if wide && aspect < 0.84 { return max(7.0, 5.95 / max(0.2, aspect)) }
    return max(
      wide ? 3.36 : (chapter == .fruit ? 4.36 : 3.68), (wide ? 7.94 : 4.65) / max(0.2, aspect))
  }

  private func setTable(_ s: Picnic, previous: Picnic?) {
    let w = village
    car.isHidden = false
    car.resize(0.73)
    car.position = SCNVector3(0, 0.02, -7.88)
    car.eulerAngles.y = -0.42
    let lane = stage.place(w.block(24, 0.08, 3.9, 0x798DA1), 0, -0.01, -7.88)
    for i in -5...5 {
      lane.place(w.block(1.16, 0.03, 0.095, w.cream), Double(i) * 2, 0.05, 1.69)
    }
    if !reduced && s.apples != previous?.apples && previous?.chapter == .fruit {
      let pulse = SCNAction.moveBy(x: 0, y: 0.18, z: 0, duration: 0.12)
      car.runAction(.sequence([pulse, pulse.reversed()]))
    }
    let cloth = stage.place(w.block(8, 0.12, 5.8, 0xFFF4D9, 0.06), 0, 0.055, 0.94)
    for i in -5...5 {
      for j in -3...3 where (i + j).isMultiple(of: 2) {
        cloth.place(
          w.block(0.72, 0.012, 0.82, 0xFFB4A2, 0), Double(i) * 0.72, 0.061, Double(j) * 0.82)
      }
    }
    func seat(_ i: Int) -> Double { (Double(i) - Double(s.ducks - 1) / 2) * 2.53 }
    for i in 0..<s.ducks {
      let x = seat(i)
      let duck = stage.place(guest(i), x, 0.14, -1.55)
      let waiting = s.distributed && i >= s.apples
      stage.place(w.ball(2.08, 0.23, 2.08, w.cream), x, 0.21, 0.45)
      stage.place(w.ring(0.93, 0.055, waiting ? w.coral : w.teal), x, 0.284, 0.45)
      if !reduced && (waiting || s.readyForNext || previous?.ducks != s.ducks) {
        let hop = SCNAction.moveBy(x: 0, y: 0.32, z: 0, duration: 0.22)
        duck.runAction(.repeat(.sequence([hop, hop.reversed()]), count: 2))
      }
    }
    let tray = stage.place(w.block(6.65, 0.18, 1.44, 0xDF9449, 0.09), 0, 0.24, 2.77)
    tray.place(w.block(6.65, 0.34, 0.14, 0xB9703A), 0, 0.1, 0.7)
    for side in [-1.0, 1.0] { tray.place(w.block(0.18, 0.37, 1.4, 0xB9703A), side * 3.28, 0.1, 0) }
    for i in 0..<s.apples {
      let x = (Double(i) - Double(s.apples - 1) / 2) * 1.23
      let served = s.distributed && i < s.ducks
      let a = stage.place(apple(), served ? seat(i) : x, 0.34, served ? 0.45 : 2.77)
      if !reduced && served && previous?.distributed != true {
        let end = a.position
        a.position = SCNVector3(x, 0.34, 2.77)
        a.runAction(.sequence([.wait(duration: 0.1 * Double(i)), .move(to: end, duration: 0.33)]))
      } else if !reduced && i == s.apples - 1 && previous?.chapter == .fruit
        && s.apples > (previous?.apples ?? 0)
      {
        let end = a.position
        a.position = SCNVector3(0, 1.1, -7.7)
        a.runAction(
          .sequence([
            .move(to: SCNVector3(x, 3.6, -2), duration: 0.22), .move(to: end, duration: 0.28),
          ]))
      } else if !reduced && !served && (s.distributed || i == s.apples - 1) {
        let bounce = SCNAction.moveBy(x: 0, y: 0.32, z: 0, duration: 0.19)
        a.runAction(.sequence([bounce, bounce.reversed()]))
      }
    }
  }

  private func decorate(_ s: Picnic, previous: Picnic?) {
    let w = village
    for (i, color) in s.order.prefix(s.step).enumerated() {
      let n = stage.place(balloon(color), Double(i - 1) * 1.55, 3.82, -2)
      n.resize(0.67)
      if !reduced, previous?.step != s.step, i == s.step - 1,
        let slot = previous?.choices.firstIndex(of: color)
      {
        let end = n.position
        n.position = SCNVector3(Double(slot - 1) * 2.81, 2.69, 0)
        n.runAction(.move(to: end, duration: 0.42))
      }
    }
    if s.completed {
      for i in -1...1 { stage.place(guest(i + 1), Double(i) * 2.0, 0, 0) }
    } else {
      for (i, color) in s.choices.enumerated() {
        let x = Double(i - 1) * 2.81
        stage.place(w.shadow(1.58, 0.9), x, 0, 0)
        let b = stage.place(balloon(color), x, 2.69, 0)
        if !reduced {
          let bob = SCNAction.moveBy(x: 0, y: 0.13, z: 0, duration: 0.68 + Double(i) * 0.09)
          b.runAction(.repeatForever(.sequence([bob, bob.reversed()])))
          if s.wrong == color {
            let left = SCNAction.rotateBy(x: 0, y: 0, z: 0.13, duration: 0.12)
            b.runAction(.sequence([left, left.reversed()]))
          }
        }
      }
      stage.place(guest(1), 0, 0, 1.3).resize(0.62)
    }
  }

  private func setRamp(_ s: Picnic) {
    let w = village
    // Keep the visible surface and the motion on the exact same curve.
    let wood = UIBezierPath()
    wood.move(to: CGPoint(x: -7, y: -0.4))
    let strip = UIBezierPath()
    for i in -70...0 {
      let x = Double(i) / 10
      let top = CGPoint(x: x, y: RampPath.height(x))
      wood.addLine(to: CGPoint(x: x, y: top.y - 0.16))
      if i == -70 { strip.move(to: top) } else { strip.addLine(to: top) }
    }
    wood.addLine(to: CGPoint(x: 0, y: -0.4))
    wood.close()
    for i in 0...70 {
      let x = -Double(i) / 10
      strip.addLine(to: CGPoint(x: x, y: RampPath.height(x) - 0.24))
    }
    strip.close()
    for (path, depth, color) in [(wood, 2.13, 0xBD8050), (strip, 2.24, 0x45B6BD)] {
      let shape = SCNShape(path: path, extrusionDepth: depth)
      shape.firstMaterial?.diffuse.contents = UIColor(rgb: color)
      stage.addChildNode(SCNNode(geometry: shape))
    }
    stage.place(w.block(8, 0.25, 2.24, 0xF7C377, 0.045), 4, -0.125, 0)
    for i in 1...7 { stage.place(w.block(0.085, 0.035, 0.46, w.cream), Double(i), 0, 0.88) }
    for start in Picnic.Start.allCases {
      let x = start.x
      let pin = stage.place(
        w.ball(0.55, 0.55, 0.55, start.color), x, RampPath.height(x) - 0.14, 1.14)
      pin.castsShadow = false
      if s.flags.contains(start) {
        let end = RampPath(start).end
        stage.place(w.block(0.085, 1.9, 0.085, w.ink), end, 0.92, -0.92)
        stage.place(w.block(0.94, 0.59, 0.12, start.color), end - 0.45, 1.57, -0.91)
        stage.place(w.block(0.12, 0.04, 2.08, start.color), end, 0.022, 0)
      }
    }
    stage.place(guest(0), 6.85, 0, -1.15).resize(0.78)
    for (i, color) in Picnic.Tint.allCases.enumerated() {
      stage.place(balloon(color), 5.62 + Double(i) * 0.84, 2.59 + Double(i % 2) * 0.53, -2.0)
        .resize(0.47)
    }
    car.resize(0.46)
    if s.predicting && !s.completed && s.last == nil {
      car.position = SCNVector3(-2.4, 0.04, 3.18)
    } else {
      positionCar(s.last.map { RampPath($0).end } ?? Picnic.Start.high.x)
    }
    if s.completed {
      stage.place(cake(), 6.74, 0.04, 0.43).resize(0.8)
      for i in 0..<10 {
        let star = stage.place(w.star(), Double(i) * 1.28 - 5.6, 4.25 + sin(Double(i)), 0)
        star.resize(0.19)
        if !reduced { star.runAction(.rotateBy(x: 0, y: 6.28, z: 0, duration: 0.88)) }
      }
    } else if s.predicting {
      car.place(cake(), 0, exhibit.modelHeight + 0.035, 0).resize(0.88)
    }
  }

  private func positionCar(_ x: Double) {
    car.position = SCNVector3(x, RampPath.height(x) + 0.036, 0)
    car.eulerAngles.z = Float(RampPath.angle(x))
  }

  func release(_ start: Picnic.Start) -> Double {
    let path = RampPath(start)
    let points = path.positions()
    positionCar(start.x)
    let duration = Double(points.count - 1) / 60
    let animation = SCNAction.customAction(duration: duration) { node, elapsed in
      let x = points[min(points.count - 1, Int(elapsed * 60))]
      node.position = SCNVector3(x, RampPath.height(x) + 0.036, 0)
      node.eulerAngles.z = Float(RampPath.angle(x))
    }
    car.runAction(.sequence([.wait(duration: 0.46), animation]))
    return duration + 0.56
  }
}
