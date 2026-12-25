import SceneKit
import UIKit

extension SCNNode {
  @discardableResult
  func place(_ child: SCNNode, _ x: Double, _ y: Double, _ z: Double) -> SCNNode {
    child.position = SCNVector3(x, y, z)
    addChildNode(child)
    return child
  }

  func resize(_ factor: Double) {
    scale = SCNVector3(factor, factor, factor)
  }
}

/// Shared palette and low-poly toy scenery. Each roadside block is recycled behind the camera.
final class ToyVillage {
  private var palette = [Int: SCNMaterial]()
  let grass = 0x9BDB72
  let cream = 0xFFFAE2
  let coral = 0xFF614F
  let teal = 0x209F9F
  let gold = 0xFFBC24
  let ink = 0x244060
  let sky = 0x76D4F5
  let roofs = [0xFB6551, 0x379DAD, 0xF09D37, 0x8075CC]

  private func piece(_ shape: SCNGeometry, _ color: Int) -> SCNNode {
    if palette[color] == nil {
      let m = SCNMaterial()
      m.diffuse.contents = UIColor(rgb: color)
      m.lightingModel = .blinn
      m.specular.contents = UIColor(white: 0.14, alpha: 1)
      m.shininess = 0.25
      palette[color] = m
    }
    shape.firstMaterial = palette[color]
    return SCNNode(geometry: shape)
  }

  func block(_ w: Double, _ h: Double, _ d: Double, _ color: Int, _ round: Double = 0.06) -> SCNNode
  {
    let box = SCNBox(
      width: w, height: h, length: d, chamferRadius: min(round, min(w, min(h, d)) / 2))
    box.chamferSegmentCount = 2
    return piece(box, color)
  }

  func ball(_ w: Double, _ h: Double, _ d: Double, _ color: Int) -> SCNNode {
    let sphere = SCNSphere(radius: 0.5)
    sphere.segmentCount = 16
    let node = piece(sphere, color)
    node.scale = SCNVector3(w, h, d)
    return node
  }

  func ring(_ radius: Double, _ tube: Double, _ color: Int) -> SCNNode {
    let hoop = SCNTorus(ringRadius: radius, pipeRadius: tube)
    hoop.pipeSegmentCount = 10
    hoop.ringSegmentCount = 56
    return piece(hoop, color)
  }

  func shadow(_ w: Double, _ d: Double) -> SCNNode {
    ball(w, 0.04, d, 0x75BB66)
  }

  func house(_ index: Int) -> SCNNode {
    let color = roofs[index % roofs.count]
    let wall = [0xFFE4AB, 0xFFF5D6, 0xFFCDC0, 0xFFE7B8][index % 4]
    let n = SCNNode()
    n.place(shadow(7.6, 6.2), 0, 0, 0)
    n.place(block(5.5, 3.5, 4, wall, 0.18), 0, 1.75, 0)
    n.place(block(5.9, 0.38, 4.35, cream), 0, 0.18, 0)
    for sign in [-1.0, 1.0] {
      n.place(block(3.9, 0.45, 4.75, color, 0.18), sign * 1.57, 4.08, 0).eulerAngles.z = Float(
        -sign * 0.55)
      n.place(block(1.34, 1.6, 0.24, cream, 0.12), sign * 1.74, 1.91, 2.02)
      for j in [-1.0, 1.0] {
        n.place(block(0.47, 1.16, 0.18, 0x468CA3), 1.74 * sign + 0.29 * j, 1.95, 2.14)
      }
      n.place(block(1.53, 0.17, 0.46, color), 1.74 * sign, 1.14, 2.15)
    }
    n.place(block(2.5, 2.5, 3.96, wall), 0, 3.18, 0).eulerAngles.z = .pi / 4
    n.place(block(1.25, 2.32, 0.25, teal, 0.12), 0, 1.18, 2.04)
    n.place(ball(0.18, 0.18, 0.18, gold), 0.4, 1.17, 2.21)
    n.place(block(0.73, 1.65, 0.76, color), -1.62, 4.58, -0.6)
    n.place(block(0.96, 0.24, 0.96, cream), -1.62, 5.43, -0.6)
    for i in -4...4 {
      n.place(
        block(0.64, 0.24, 1.1, i.isMultiple(of: 2) ? color : cream), Double(i) * 0.61, 3.1, 2.42
      ).eulerAngles.x = 0.35
    }
    return n
  }

  func tree(_ i: Int) -> SCNNode {
    let n = SCNNode()
    let color = [0x42B976, 0x73C854, 0x369975, 0xA3CF45][i % 4]
    n.place(shadow(2.8, 2), 0, 0, 0)
    n.place(block(0.44, 2.5, 0.44, 0xA05A37, 0.2), 0, 1.25, 0)
    n.place(ball(2.6, 3.5, 2.6, color), 0, 3.05, 0)
    n.place(ball(1.94, 2.0, 1.98, color), 0.75, 2.54, 0.43)
    if i.isMultiple(of: 2) {
      for k in 0..<4 {
        let a = Double(k) * 1.57
        n.place(
          ball(0.39, 0.4, 0.39, coral), 1.23 * sin(a), 3.2 + sin(2.3 * a) * 0.5, 1.23 * cos(a))
      }
    }
    return n
  }

  func roadside(_ i: Int, pond: Bool) -> SCNNode {
    let n = SCNNode()
    for side in [-1.0, 1.0] {
      let k = side < 0 ? i : i + 1
      if pond && side > 0 {
        n.place(ball(10.2, 0.14, 17, 0x59CEDF), 11, -0.021, 0)
        for j in 0..<3 {
          n.place(ball(1.22, 0.08, 0.8, teal), 8 + Double(j), 0.074, Double(j) * 2 - 2)
          n.place(ball(0.54, 0.37, 0.52, 0xFF94AB), 8 + Double(j), 0.23, Double(j) * 2 - 2)
        }
      } else {
        let house = n.place(house(k), side * (10 + Double(k % 2)), 0, 0)
        house.eulerAngles.y = Float(-side * 0.94)
        house.resize(0.9 + Double(k % 3) * 0.1)
      }
      n.place(tree(k), side * 8, 0, -5.8).resize(0.8 + Double(k % 3) * 0.14)
      n.place(tree(k + 1), side * 14, 0, 5.6).resize(1.35)
      for j in -1...1 {
        n.place(block(0.25, 1.05, 0.25, cream, 0.1), side * 5.96, 0.51, Double(j) * 1.75 + 4)
      }
      n.place(block(0.16, 0.26, 4.1, cream), side * 5.96, 0.7, 4)
      for j in 0..<4 {
        let z = Double(j) * 0.66 - 3.3
        n.place(ball(0.81, 0.5, 0.9, 0x54B66A), side * 5.95, 0.2, z)
        n.place(ball(0.37, 0.37, 0.36, [cream, coral, gold, cream][j]), side * 5.68, 0.5, z)
      }
      n.place(block(0.35, 0.06, 8, cream, 0), side * 5.14, 0, 4)
      n.place(block(0.35, 0.06, 8, pond ? teal : coral, 0), side * 5.14, 0, -4)
      for j in -2...1 {
        n.place(block(0.1, 0.024, 2.25, cream, 0), side * 1.67, 0.008, Double(j) * 4 + 2)
      }
    }
    return n
  }

  func backdrop(_ scene: SCNScene, parent root:SCNNode, road: Bool) {
    scene.background.contents = UIGraphicsImageRenderer(size: CGSize(width: 16, height: 512)).image
    { r in
      let colors =
        [
          UIColor(rgb: 0x49BFF7).cgColor, UIColor(rgb: 0xBCF1FF).cgColor,
          UIColor(rgb: 0xFFF7D8).cgColor,
        ] as CFArray
      if let g = CGGradient(
        colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: nil)
      {
        r.cgContext.drawLinearGradient(
          g, start: .zero, end: CGPoint(x: 0, y: 345), options: .drawsAfterEndLocation)
      }
    }
    scene.fogColor = UIColor(rgb: 0xD0F5F1)
    scene.fogStartDistance = 32
    scene.fogEndDistance = 92
    root.place(block(180, 0.35, 180, grass, 0), 0, road ? -0.18 : -0.35, -51)
    if road { root.place(block(10.3, 0.12, 120, 0x667D92, 0), 0, -0.055, -36) }
    let far = SCNNode()
    for i in -6...6 {
      let x = Double(i) * 9
      far.place(
        ball(24, Double(8 + abs(i * 11) % 12), 19, i.isMultiple(of: 2) ? 0x75CC81 : 0x48B497), x,
        -1, -56 + Double(abs(i)) * 3)
      if i.isMultiple(of: 2) {
        let y = 9 + Double(abs(i * 7) % 6)
        for j in -1...1 {
          far.place(
            ball(6.3, j == 0 ? 4.4 : 2.75, 4, 0xFFFFFF), x + Double(j) * 3.5 + 5,
            y + (j == 0 ? 0.7 : 0), -39)
        }
      }
    }
    for (j, c) in [coral, 0xFF9941, gold, 0x3ADC99, 0x4AB4FC, 0xA58AEB].enumerated() {
      far.place(ring(12.2 - Double(j) * 0.70, 0.48, c), 0, 0, -42).eulerAngles.x = .pi / 2
    }
    root.addChildNode(far)
  }

  func duck() -> SCNNode {
    let n = SCNNode()
    n.place(ball(1.38, 1.13, 1.6, gold), 0, 0.73, 0)
    n.place(ball(1.23, 1.22, 1.22, 0xFFDA42), 0, 1.46, 0.44)
    for s in [-1.0, 1.0] {
      n.place(ball(0.17, 0.21, 0.15, ink), 0.295 * s, 1.56, 0.94)
      n.place(ball(0.065, 0.065, 0.065, cream), 0.295 * s + 0.018, 1.61, 1.007)
      n.place(ball(0.45, 0.66, 0.99, 0xFFE354), 0.57 * s, 0.8, -0.13)
      n.place(ball(0.46, 0.17, 0.68, 0xF37C29), 0.32 * s, 0.12, 0.2)
    }
    n.place(ball(0.65, 0.23, 0.58, 0xFF7627), 0, 1.29, 1.055)
    n.place(ball(0.42, 0.37, 0.58, gold), 0, 0.97, -0.74)
    return n
  }

  func star() -> SCNNode {
    let path = UIBezierPath()
    for i in 0..<10 {
      let r = i.isMultiple(of: 2) ? 1.02 : 0.53
      let a = Double(i) * Double.pi / 5
      let p = CGPoint(x: r * sin(a), y: r * cos(a))
      if i == 0 { path.move(to: p) } else { path.addLine(to: p) }
    }
    path.close()
    let star = SCNShape(path: path, extrusionDepth: 0.35)
    star.chamferRadius = 0.075
    return piece(star, 0xFFCF13)
  }

}
