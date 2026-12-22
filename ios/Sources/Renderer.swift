import SwiftUI
import SceneKit

final class Exhibit {
    let scene = SCNScene()
    let camera = SCNNode()
    let turntable = SCNNode()
    private(set) var paints = [(SCNMaterial,Any?,Any?,CGFloat,Any?)]()
    private(set) var originalColor = 0xFFBF24
    private(set) var modelHeight = 1.0
    let shadows = SCNNode()
    private var height = 1.0
    private var radius = 3.0

    init(id:String) throws {
        let (model,data) = try ModelData.load(id,from:townFolder)
        func slice(_ r:[Int])->Data { data.subdata(in:r[0]..<(r[0]+r[1])) }
        let maps = try model.images.mapValues { range -> UIImage in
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
            if part.paint { originalColor = part.color; paints.append((m,m.diffuse.contents,m.multiply.contents,m.shininess,m.specular.contents)) }
            mesh.materials = [m]
            turntable.addChildNode(SCNNode(geometry:mesh))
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
            node.opacity = opacity
            shadows.addChildNode(node)
        }
        turntable.addChildNode(shadows)
        shade(0,0,model.size[0]*1.36,model.size[2]*1.65,0.42)
        for contact in model.contacts { shade(contact[0],contact[1],0.78,0.58,0.7) }
        camera.camera = SCNCamera()
        camera.camera?.usesOrthographicProjection = true
        scene.rootNode.addChildNode(camera)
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
        let center = Float(height/2)
        camera.position = SCNVector3(0,center+Float(10*sin(elevation)),Float(10*cos(elevation)))
        camera.look(at:SCNVector3(0,center,0))
        camera.camera?.orthographicScale = max(radius/max(aspect,0.1),height*cos(elevation)/2+radius*sin(elevation))*1.08/zoom
        turntable.eulerAngles.y = Float(angle)
        paint(color, finish)
        SCNTransaction.commit()
    }
    func paint(_ color: Int?, _ finish: PaintFinish) {
        for (material,base,multiply,shine,specular) in paints {
            if let color {
                material.diffuse.contents = UIColor(rgb:color)
                material.multiply.contents = UIColor.white
                switch finish {
                case .matte: material.shininess = 0.08; material.specular.contents = UIColor(white:0.04,alpha:1)
                case .gloss: material.shininess = 0.62; material.specular.contents = UIColor(white:0.62,alpha:1)
                case .metallic:
                    material.shininess = 0.22
                    material.specular.contents = UIColor(white:0.9,alpha:1)
                    material.multiply.contents = UIColor(white:0.72,alpha:1)
                }
            } else {
                material.diffuse.contents = base; material.multiply.contents = multiply
                material.shininess = shine; material.specular.contents = specular
            }
        }
    }
}

private struct Viewport:UIViewRepresentable {
    let exhibit:Exhibit
    let aspect,angle,elevation,zoom:Double
    let color:Int?
    let finish:PaintFinish
    func makeUIView(context:Context)->SCNView {
        let view = SCNView(frame:.zero)
        view.backgroundColor = .clear
        view.antialiasingMode = .multisampling2X
        view.scene = exhibit.scene;view.pointOfView = exhibit.camera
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
    @State private var elevation = 0.31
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
                .onTapGesture(count:2){angle = -0.71;elevation = 0.31;zoom = 1}
                .accessibilityElement().accessibilityLabel("立体汽车，拖动旋转，双指缩放，轻点两下复位")
                .accessibilityAdjustableAction{direction in angle += direction == .increment ? 0.4 : -0.4}
        }
    }
}
