import SceneKit
import UIKit

/// Camera geometry shared with the web exhibit. An enclosing cylinder keeps
/// the chosen zoom constant over a full orbit, including tall off-roaders.
struct StudioFrame {
  let distance, center, verticalFOV: Double

  init(radius: Double, height: Double, pitch: Double, aspect: Double) {
    let c = cos(pitch)
    let s = sin(pitch)
    let h = height / 2
    let focal = tan(Double.pi / 10) / max(1, aspect)
    let v = focal * 0.93
    let top = radius * abs(c - s / v) + h * (s + c / v)
    let bottom = radius * (c + s / v) + h * abs(s - c / v)
    let shift = 0.57 * min(0.75 * h, max(0, (bottom - top) * v / (2 * c)))
    distance = max(
      radius * hypot(c, 1 / (v * max(aspect, 0.1))) + (h + shift) * s,
      bottom + shift * (s - c / v), top + shift * (s + c / v))
    center = h - shift
    verticalFOV = 2 * atan(focal)
  }
}

enum Studio {
  // Small, original equirectangular lighting rig. It is never shown as a
  // backdrop. Long strips and darker gaps give the paint a readable contour.
  static let environment: UIImage = {
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    return UIGraphicsImageRenderer(size: CGSize(width: 1024, height: 512), format: format).image {
      r in
      let ctx = r.cgContext
      let colors =
        [0x9DABBC, 0x45505F, 0x232630, 0x807769, 0xD5CBB1]
        .map { UIColor(rgb: $0).cgColor } as CFArray
      if let gradient = CGGradient(
        colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors,
        locations: [0, 0.38, 0.5, 0.58, 1])
      {
        ctx.drawLinearGradient(gradient, start: .zero, end: CGPoint(x: 0, y: 512), options: [])
      }
      ctx.setFillColor(UIColor.white.cgColor)
      for (x, y, w, h) in [
        (20, 124, 375, 19), (98, 54, 268, 46), (560, 75, 357, 62),
        (589, 162, 273, 15), (257, 174, 46, 62), (453, 133, 49, 106), (936, 184, 43, 58),
      ] {
        ctx.fill(CGRect(x: x, y: y, width: w, height: h))
      }
    }
  }()

  static func install(in scene: SCNScene) {
    let backdrop = UIColor(rgb: 0xFAF5E9)
    scene.background.contents = backdrop
    scene.fogColor = backdrop
    scene.lightingEnvironment.contents = environment
    scene.lightingEnvironment.intensity = 0.83
    let root = scene.rootNode
    func light(
      _ type: SCNLight.LightType, _ color: Int, _ power: CGFloat,
      _ pos: SCNVector3
    ) -> SCNLight {
      let node = SCNNode()
      let lamp = SCNLight()
      lamp.type = type
      lamp.color = UIColor(rgb: color)
      lamp.intensity = power
      node.light = lamp
      node.position = pos
      node.look(at: SCNVector3Zero)
      root.addChildNode(node)
      return lamp
    }
    let sun = light(.directional, 0xFFF6EB, 1_005, SCNVector3(-2.5, 6, 4))
    sun.castsShadow = true
    sun.shadowMapSize = CGSize(width: 1024, height: 1024)
    sun.shadowSampleCount = 8
    sun.shadowRadius = 9
    sun.shadowColor = UIColor(white: 0.08, alpha: 0.78)
    sun.automaticallyAdjustsShadowProjection = false
    sun.orthographicScale = 4.2
    sun.zNear = 0.1
    sun.zFar = 22
    sun.shadowBias = 0.035
    _ = light(.directional, 0xDDFAFF, 285, SCNVector3(5, 2, -4))
    _ = light(.ambient, 0xFFFFFF, 65, SCNVector3(0, 3, 1))
    func place(_ geometry: SCNGeometry, color: Int, at y: Float) -> SCNNode {
      let m = SCNMaterial()
      m.lightingModel = .physicallyBased
      m.diffuse.contents = UIColor(rgb: color)
      m.roughness.contents = 0.8
      geometry.materials = [m]
      let node = SCNNode(geometry: geometry)
      node.position.y = y
      node.castsShadow = false
      root.addChildNode(node)
      return node
    }
    let floor = SCNPlane(width: 200, height: 200)
    place(floor, color: 0xB0C5B7, at: -0.169).eulerAngles.x = -.pi / 2
    let path = UIBezierPath(ovalIn: CGRect(x: -3.03, y: -3.03, width: 6.06, height: 6.06))
    path.flatness = 0.003
    let base = SCNShape(path: path, extrusionDepth: 0.16)
    base.chamferRadius = 0.033
    let plinth = place(base, color: 0xE1D6C8, at: -0.089)
    plinth.eulerAngles.x = -.pi / 2
    plinth.castsShadow = true
    let line = SCNTorus(ringRadius: 2.91, pipeRadius: 0.009)
    line.ringSegmentCount = 144
    line.pipeSegmentCount = 6
    _ = place(line, color: 0xB29B76, at: -0.013)
  }
}
