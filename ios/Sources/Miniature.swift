import SceneKit
import UIKit

final class Miniature {
  let root = SCNNode()
  private let rotor = SCNNode()

  init(folder: URL) throws {
    let (data, blob) = try StreetData.load(from: folder)
    func slice(_ range: [Int]) -> Data { blob.subdata(in: range[0]..<(range[0] + range[1])) }
    guard let texture = UIImage(data: slice(data.atlas)) else {
      throw CocoaError(.fileReadCorruptFile)
    }
    let geometries = data.parts.mapValues { part -> SCNGeometry in
      let bytes = slice(part.vertices)
      func stream(_ semantic: SCNGeometrySource.Semantic, _ offset: Int, _ size: Int)
        -> SCNGeometrySource
      {
        SCNGeometrySource(
          data: bytes, semantic: semantic, vectorCount: bytes.count / 48,
          usesFloatComponents: true, componentsPerVector: size, bytesPerComponent: 4,
          dataOffset: offset * 4, dataStride: 48)
      }
      var sources = [stream(.vertex, 0, 3), stream(.normal, 3, 3), stream(.color, 6, 4)]
      let mat = SCNMaterial()
      mat.lightingModel = .physicallyBased
      mat.roughness.contents = part.roughness
      mat.metalness.contents = part.metalness
      if part.textured {
        sources.append(stream(.texcoord, 10, 2))
        mat.diffuse.contents = texture
        mat.diffuse.mipFilter = .linear
        mat.diffuse.maxAnisotropy = 4
      } else {
        mat.diffuse.contents = UIColor.white
      }
      let element = SCNGeometryElement(
        data: slice(part.indices), primitiveType: .triangles,
        primitiveCount: part.indices[1] / 6, bytesPerIndex: 2)
      let geometry = SCNGeometry(sources: sources, elements: [element])
      geometry.materials = [mat]
      return geometry
    }
    for item in data.layout {
      let node = SCNNode(geometry: geometries[item.part])
      let p = item.position
      let q = item.rotation
      let s = item.scale
      node.name = item.part
      node.position = SCNVector3(p[0], p[1], p[2])
      node.orientation = SCNQuaternion(q[0], q[1], q[2], q[3])
      node.scale = SCNVector3(s[0], s[1], s[2])
      node.castsShadow = false
      root.addChildNode(node)
      if item.role == "rotor" {
        rotor.geometry = node.geometry
        node.geometry = nil
        node.addChildNode(rotor)
      }
    }
    // Centre the foreground stretch of road on the original car anchor.
    root.position = SCNVector3(0, -0.024, -5.91)
  }

  func turn(_ enabled: Bool) {
    if enabled && !rotor.hasActions {
      rotor.runAction(.repeatForever(.rotateBy(x: 0, y: 0, z: -2 * .pi, duration: 22)))
    } else if !enabled {
      rotor.removeAllActions()
      rotor.eulerAngles = SCNVector3Zero
    }
  }
}
