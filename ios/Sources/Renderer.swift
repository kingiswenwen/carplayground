import SwiftUI
import SceneKit

final class Exhibit {
    let scene = SCNScene()
    let camera = SCNNode()
    let turntable = SCNNode()
    struct Finish {
        let material: SCNMaterial
        let diffuse, multiply, specular, roughness, metalness: Any?
        let shine, roughnessScale, metalnessScale: CGFloat
        init(_ m: SCNMaterial) {
            material = m
            diffuse = m.diffuse.contents; multiply = m.multiply.contents
            shine = m.shininess; specular = m.specular.contents
            roughness = m.roughness.contents; metalness = m.metalness.contents
            roughnessScale = m.roughness.intensity; metalnessScale = m.metalness.intensity
        }
    }
    private(set) var paints = [Finish]()
    enum Setting { case studio, picnic }
    let street: Miniature?
    private var variants = [(SCNGeometry,SCNMaterial,SCNMaterial)]()
    private(set) var originalColor = 0xFFBF24
    private(set) var modelHeight = 1.0
    let shadows = SCNNode()
    private var height = 1.0
    private var radius = 3.0
    private var lastPaint: (Int?, PaintFinish)?

    init(id:String, setting: Setting = .picnic) throws {
        street = setting == .picnic ? try? Miniature(folder:townFolder) : nil
        let pbr = setting == .studio || street != nil
        let (model,data) = try ModelData.load(id,from:townFolder)
        func slice(_ r:[Int])->Data { data.subdata(in:r[0]..<(r[0]+r[1])) }
        let required = Set(model.parts.compactMap { $0.texture })
        let maps = try model.images.filter { pbr || required.contains($0.key) }.mapValues { range -> UIImage in
            guard let image = UIImage(data:slice(range)) else {throw CocoaError(.fileReadCorruptFile)}
            // Some models embed grayscale or indexed PNGs. Expand these before
            // SceneKit uploads them, as single-channel sRGB is not universal on Metal.
            guard let cg = image.cgImage else {throw CocoaError(.fileReadCorruptFile)}
            if cg.colorSpace?.model == .rgb && cg.bitsPerComponent == 8 {return image}
            let format = UIGraphicsImageRendererFormat()
            format.scale = 1
            format.preferredRange = .standard
            return UIGraphicsImageRenderer(size:image.size,format:format).image { _ in
                image.draw(at:.zero)
            }
        }
        var linear = [String:UIImage]()
        func dataMap(_ key: String) -> UIImage? {
            if let cached = linear[key] {return cached}
            guard let image = maps[key]?.cgImage,
                  let space = CGColorSpace(name: CGColorSpace.linearSRGB),
                  let raw = image.copy(colorSpace: space) else {return maps[key]}
            let texture = UIImage(cgImage: raw)
            linear[key] = texture
            return texture
        }
        height = model.size[1]; modelHeight = height
        radius = hypot(model.size[0],model.size[2])/2
        scene.rootNode.addChildNode(turntable)
        for part in model.parts {
            let bytes = slice(part.vertices)
            let stride = part.floats*4
            func source(_ semantic:SCNGeometrySource.Semantic,_ offset:Int,_ components:Int)->SCNGeometrySource {
                SCNGeometrySource(data:bytes,semantic:semantic,vectorCount:bytes.count/stride,usesFloatComponents:true,
                                  componentsPerVector:components,bytesPerComponent:4,dataOffset:offset*4,dataStride:stride)
            }
            var streams = [source(.vertex,0,3),source(.normal,3,3),source(.texcoord,6,2)]
            if part.floats == 12 { streams.append(source(.color,8,4)) }
            if pbr {
                for range in part.extraUV ?? [] {
                    streams.append(SCNGeometrySource(data:slice(range),semantic:.texcoord,
                        vectorCount:bytes.count/stride,usesFloatComponents:true,componentsPerVector:2,
                        bytesPerComponent:4,dataOffset:0,dataStride:8))
                }
                if let range = part.tangents {
                    let values = slice(range).map { Float(Int8(bitPattern: $0)) / 127 }
                    streams.append(SCNGeometrySource(data:values.withUnsafeBytes { Data($0) },semantic:.tangent,
                        vectorCount:bytes.count/stride,usesFloatComponents:true,componentsPerVector:4,
                        bytesPerComponent:4,dataOffset:0,dataStride:16))
                }
            }
            let indices = slice(part.indices)
            let indexSize = part.wide ? 4 : 2
            let triangles = SCNGeometryElement(data:indices,primitiveType:.triangles,primitiveCount:indices.count/(indexSize*3),bytesPerIndex:indexSize)
            let mesh = SCNGeometry(sources:streams,elements:[triangles])
            let m = SCNMaterial()
            m.isDoubleSided = true
            m.lightingModel = .blinn
            m.transparency = CGFloat(part.opacity)
            m.shininess = CGFloat(part.shine)
            m.specular.contents = UIColor(white:0.12+0.28*part.shine,alpha:1)
            if let key = part.texture {
                m.diffuse.contents = maps[key]
                m.diffuse.wrapS = .repeat; m.diffuse.wrapT = .repeat
                m.diffuse.mipFilter = .linear
                m.multiply.contents = UIColor(rgb:part.color)
            } else {
                m.diffuse.contents = UIColor(rgb:part.color)
            }
            if street != nil, let legacy = m.copy() as? SCNMaterial {
                variants.append((mesh,legacy,m))
                if part.paint { paints.append(Finish(legacy)) }
            }
            if pbr {
                m.lightingModel = .physicallyBased
                let roughness = part.roughness ?? (part.paint ? 0.25 : 1-part.shine)
                let metalness = part.metalness ?? (part.paint ? 0.25 : 0)
                func apply(_ key:String, _ property:SCNMaterialProperty, _ channel:Int?) {
                    property.contents = dataMap(key)
                    property.mappingChannel = channel ?? 0
                    property.wrapS = .repeat; property.wrapT = .repeat
                    property.mipFilter = .linear
                }
                if let key = part.surfaceMap {
                    apply(key,m.roughness,part.surfaceUV)
                    m.roughness.textureComponents = .green
                    m.roughness.intensity = roughness
                    apply(key,m.metalness,part.surfaceUV)
                    m.metalness.textureComponents = .blue
                    m.metalness.intensity = metalness
                } else {
                    m.roughness.contents = roughness
                    m.metalness.contents = metalness
                }
                if let key = part.normalMap {
                    apply(key,m.normal,part.normalUV)
                    m.normal.intensity = part.normalScale ?? 1
                }
                if part.tint == true { m.multiply.contents = UIColor(rgb:0x869FB6) }
                if part.opacity < 0.99 { m.writesToDepthBuffer = false }
            }
            if part.paint { originalColor = part.color; paints.append(Finish(m)) }
            mesh.materials = [m]
            let component = SCNNode(geometry:mesh)
            component.castsShadow = setting == .picnic || part.opacity >= 0.99
            turntable.addChildNode(component)
        }
        let gradient = UIGraphicsImageRenderer(size:CGSize(width:96,height:96)).image { renderer in
            let colors = [UIColor.black.cgColor,UIColor.clear.cgColor] as CFArray
            if let g = CGGradient(colorsSpace:CGColorSpaceCreateDeviceRGB(),colors:colors,locations:nil) {
                let center = CGPoint(x:48,y:48)
                renderer.cgContext.drawRadialGradient(g,startCenter:center,startRadius:0,endCenter:center,endRadius:48,options:[])
            }
        }
        func shade(_ x:Double,_ z:Double,_ width:Double,_ depth:Double,_ opacity:Double){
            let plane = SCNPlane(width:width,height:depth)
            let material = SCNMaterial()
            material.lightingModel = .constant
            material.diffuse.contents = gradient
            material.writesToDepthBuffer = false
            plane.materials = [material]
            let node = SCNNode(geometry:plane)
            node.eulerAngles.x = -.pi/2
            node.position = SCNVector3(Float(x),-0.005,Float(z))
            node.castsShadow = false
            node.opacity = opacity
            shadows.addChildNode(node)
        }
        turntable.addChildNode(shadows)
        shade(0,0,model.size[0]*1.36,model.size[2]*1.65,0.42)
        for contact in model.contacts { shade(contact[0],contact[1],0.78,0.58,0.7) }
        camera.camera = SCNCamera()
        scene.rootNode.addChildNode(camera)
        if setting == .studio {
            camera.camera?.projectionDirection = .horizontal
            camera.camera?.zNear = 0.05
            camera.camera?.zFar = 160
            Studio.install(in:scene)
            return
        }
        camera.camera?.usesOrthographicProjection = true
        for (pos,amount) in [(SCNVector3(4,7,5),720),(SCNVector3(-5,3,-4),420)] {
            let node = SCNNode()
            let light = SCNLight();light.type = .directional; light.intensity = CGFloat(amount)
            node.light = light;node.position = pos
            node.look(at:SCNVector3Zero);scene.rootNode.addChildNode(node)
        }
        let fill = SCNNode(); let ambient = SCNLight()
        ambient.type = .ambient;ambient.intensity = 410;fill.light = ambient
        scene.rootNode.addChildNode(fill)
    }
    func update(aspect:Double,angle:Double,elevation:Double,zoom:Double,color:Int?,finish:PaintFinish){
        SCNTransaction.begin()
        SCNTransaction.disableActions = true
        let frame = StudioFrame(radius:radius,height:height,pitch:elevation,aspect:aspect)
        let center = frame.center
        let d = frame.distance
        camera.camera?.fieldOfView = 360 / Double.pi * atan(tan(frame.verticalFOV/2)*aspect/zoom)
        camera.position = SCNVector3(-d*cos(elevation)*sin(angle),center+d*sin(elevation),d*cos(elevation)*cos(angle))
        // Rebuild the camera basis from the orbit angles. Carrying the former
        // orientation through a pan can otherwise leave roll after a reset.
        camera.orientation = SCNQuaternion(0, 0, 0, 1)
        camera.look(at: SCNVector3(0,center,0), up: SCNVector3(0,1,0), localFront: SCNVector3(0,0,-1))
        scene.fogStartDistance = d+2.6
        scene.fogEndDistance = d+10
        paint(color, finish)
        SCNTransaction.commit()
    }
    func showStreet(_ home: Bool) {
        guard street != nil else { return }
        for (mesh,legacy,physical) in variants { mesh.firstMaterial = home ? physical : legacy }
        scene.lightingEnvironment.contents = home ? Studio.environment : nil
        scene.lightingEnvironment.intensity = home ? 0.77 : 1
    }
    func paint(_ color: Int?, _ finish: PaintFinish) {
        if let lastPaint, lastPaint.0 == color && lastPaint.1 == finish { return }
        lastPaint = (color, finish)
        for saved in paints {
            let material = saved.material
            if let color {
                material.diffuse.contents = UIColor(rgb:color)
                material.multiply.contents = UIColor.white
                if material.lightingModel == .physicallyBased {
                    let values: (Double,Double)
                    switch finish {
                    case .matte: values = (0.85,0)
                    case .gloss: values = (0.17,0.16)
                    case .metallic: values = (0.31,0.62)
                    }
                    material.roughness.contents = values.0; material.roughness.intensity = 1
                    material.metalness.contents = values.1; material.metalness.intensity = 1
                    continue
                }
                switch finish {
                case .matte: material.shininess = 0.08; material.specular.contents = UIColor(white:0.04,alpha:1)
                case .gloss: material.shininess = 0.62; material.specular.contents = UIColor(white:0.62,alpha:1)
                case .metallic:
                    material.shininess = 0.22
                    material.specular.contents = UIColor(white:0.9,alpha:1)
                    material.multiply.contents = UIColor(white:0.72,alpha:1)
                }
            } else {
                material.diffuse.contents = saved.diffuse; material.multiply.contents = saved.multiply
                material.shininess = saved.shine; material.specular.contents = saved.specular
                if material.lightingModel == .physicallyBased {
                    material.roughness.contents = saved.roughness; material.roughness.intensity = saved.roughnessScale
                    material.metalness.contents = saved.metalness; material.metalness.intensity = saved.metalnessScale
                }
            }
        }
    }
}

#if targetEnvironment(simulator)
// A high-density iPad simulator can queue several full-size SceneKit draws
// per gesture. Bound the backing surface, keeping all geometry and lighting.
private final class SimulatorTurntable: SCNView {
    override func didMoveToWindow() {
        super.didMoveToWindow()
        guard window != nil else { return }
        contentScaleFactor = 1
        preferredFramesPerSecond = 30
    }
}
#endif

private struct Viewport:UIViewRepresentable {
    let exhibit:Exhibit
    let aspect,angle,elevation,zoom:Double
    let color:Int?
    let finish:PaintFinish
    func makeUIView(context:Context)->SCNView {
        #if targetEnvironment(simulator)
        let view = SimulatorTurntable(frame:.zero)
        view.antialiasingMode = .none
        #else
        let view = SCNView(frame:.zero)
        view.antialiasingMode = .multisampling4X
        #endif
        view.backgroundColor = .clear
        view.scene = exhibit.scene;view.pointOfView = exhibit.camera
        view.rendersContinuously = false
        view.isUserInteractionEnabled = false
        return view
    }
    func updateUIView(_ view:SCNView,context:Context){
        exhibit.update(aspect:aspect,angle:angle,elevation:elevation,zoom:zoom,color:color,finish:finish)
        view.setNeedsDisplay()
    }
}
struct Turntable:View {
    let exhibit:Exhibit
    let color:Int?
    let finish:PaintFinish
    @State private var angle = -0.71
    @State private var elevation = 0.192
    @State private var zoom = 1.0
    @GestureState private var pan:CGSize = .zero
    @GestureState private var scale:CGFloat = 1
    func pitch(_ delta:CGFloat)->Double { min(1.47,max(0.045,elevation+Double(delta)*0.006)) }
    func magnified(_ factor:CGFloat)->Double {min(2.8,max(0.75,zoom*Double(factor)))}
    var body:some View {
        GeometryReader { box in
            Viewport(exhibit:exhibit,aspect:box.size.width/max(1,box.size.height),angle:angle+pan.width*0.011,
                     elevation:pitch(pan.height),zoom:magnified(scale),color:color,finish:finish)
                .contentShape(Rectangle())
                .gesture(DragGesture().updating($pan){v,s,_ in s = v.translation}.onEnded{v in
                    angle += v.translation.width*0.011;elevation = pitch(v.translation.height)
                })
                .simultaneousGesture(MagnificationGesture().updating($scale){v,s,_ in s = v}.onEnded{zoom = magnified($0)})
                .onTapGesture(count:2){angle = -0.71;elevation = 0.192;zoom = 1}
                .accessibilityElement().accessibilityLabel("立体汽车，拖动旋转，双指缩放，轻点两下复位")
                .accessibilityAdjustableAction{direction in angle += direction == .increment ? 0.4 : -0.4}
        }
    }
}
