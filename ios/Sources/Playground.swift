import SwiftUI

private let inks = [Color(red:0.88,green:0.29,blue:0.22),Color.teal,Color.orange,Color.indigo]
private let symbols = ["star.fill","leaf.fill","sun.max.fill","heart.fill"]

struct Painting:View {
    let car:Car
    let points:[DrawingPoint]
    var body:some View {
        GeometryReader { box in
            let w = box.size.width,h = box.size.height
            ZStack {
                Color(uiColor:UIColor(rgb:0xfff6dc))
                Art(car.id+"-side").frame(width:w*0.72).position(x:w/2,y:h/2)
                Canvas { ctx,size in
                    for p in points where inks.indices.contains(p.ink) {
                        let point = CGPoint(x:p.x*size.width,y:p.y*size.height)
                        if p.stamp {
                            var symbol = ctx.resolve(Image(systemName:symbols[p.ink]))
                            symbol.shading = .color(inks[p.ink])
                            let r = min(w,h)*0.08
                            ctx.draw(symbol,in:CGRect(x:point.x-r,y:point.y-r,width:r*2,height:r*2))
                        } else {
                            let d = min(w,h)*0.03
                            for dy in [-d,d] {
                                ctx.fill(Path(roundedRect:CGRect(x:point.x-d/2,y:point.y+dy,width:d,height:d*0.6),cornerRadius:2),with:.color(inks[p.ink]))
                            }
                        }
                    }
                }
            }
        }.clipped().clipShape(RoundedRectangle(cornerRadius:22))
    }
}

struct Playground:View {
    @EnvironmentObject var town:Town
    @Environment(\.dismiss) var dismiss
    @Environment(\.accessibilityReduceMotion) var reduce
    let toy:Toy
    let car:Car
    let book:Book?
    let branch:Branch?
    let finish:()->Void
    @State private var play:PlayState
    @State private var undo = [PlayState]()
    @State private var pick:Int?
    @State private var ink = 0
    @State private var tool = 0
    @State private var drag:CGPoint?
    @State private var pulling = 0.0
    @State private var moving = false
    @State private var leave = false
    @State private var saved = false

    init(toy:Toy,car:Car,book:Book? = nil,branch:Branch? = nil,finish:@escaping ()->Void = {}) {
        self.toy = toy;self.car = car;self.book = book;self.branch = branch;self.finish = finish
        _play = State(initialValue:PlayState(toy,branch:branch))
    }
    private var clip:String {
        if let book,let branch {return "scene-\(book.id)-\(branch.id)-\(play.line)"}
        return "toy-"+toy.id
    }
    private var prompt:String {
        if let branch {
            return play.done ? branch.play.success : play.progress ? branch.play.progress : branch.play.intro
        }
        if play.done {return toy.station == "studio" ? "画好啦！":"做到了！还想再玩一次吗？"}
        if play.seed && play.unloaded {return "种下种子，给它浇水。"}
        if play.canDrive {
            if toy.station == "picnic" && play.distance == 1 {return "点点小车，让乘客和行李下来吧。"}
            return toy.station == "tow" ? "往左拉拖车。":"推推小车，或点它出发。"
        }
        if toy.station == "ramp" && play.progress {return "换一块路面，或换个力气拉一拉。"}
        return toy.invitation
    }
    private var animation:Animation? {
        reduce || town.profile.quietMotion || moving ? nil : .spring(duration:0.34,bounce:0.14)
    }
    private func remember(){
        undo.append(play)
        if undo.count > 36 {undo.removeFirst()}
    }
    private func act(_ action:PlayState.Action,checkpoint:Bool = true){
        let before = play
        var next = before
        next.perform(action)
        guard next != before else {return}
        if checkpoint && !moving {remember()}
        withAnimation(animation){play = next}
        if next.done {
            town.profile.visited.insert(toy.id)
            if toy.station == "studio" {town.profile.pictures[car.id] = next.strokes;saved = true}
        }
        if branch != nil && before.line != next.line {
            town.speak("scene-"+(book?.id ?? "")+"-"+(branch?.id ?? "")+"-"+next.line)
        }
    }
    private func reset(){
        play = PlayState(toy,branch:branch);undo = [];pick = nil;drag = nil
        tool = 0;pulling = 0;moving = false;saved = false
        town.speak(clip)
    }
    private func close() {
        if !play.strokes.isEmpty && !saved {leave = true} else {dismiss()}
    }
    var body:some View {
        VStack(spacing:6) {
            HStack {
                Button(action:close){Image(systemName:"xmark").frame(width:46,height:46)}.accessibilityLabel("离开")
                Text(toy.title).font(.headline).lineLimit(1).minimumScaleFactor(0.72)
                Spacer()
                Button {
                    guard let previous = undo.popLast() else{return}
                    town.stop();pick = nil;play = previous;saved = false;drag = nil;pulling = 0
                    if branch != nil {town.speak(clip)}
                } label:{Image(systemName:"arrow.uturn.backward").frame(width:44,height:44)}
                    .disabled(undo.isEmpty || moving).accessibilityLabel("撤回")
                Narrate(clip:clip,label:"听玩法")
            }.padding(.horizontal,10)
            GeometryReader { box in
                let w = box.size.width,h = box.size.height
                ZStack {
                    if toy.station == "light" {
                        LinearGradient(colors:[Color.indigo,Color.black],startPoint:.top,endPoint:.bottom)
                    } else if toy.station != "studio" {
                        backdrop(w,h)
                    }
                    scene(w,h)
                }
                .frame(width:w,height:h).clipped().coordinateSpace(name:"mat")
                .clipShape(RoundedRectangle(cornerRadius:26))
            }.padding(.horizontal,10)
            if play.done {
                HStack(spacing:12) {
                    Button(action:reset){Label("再玩",systemImage:"arrow.clockwise")}.buttonStyle(.bordered)
                    Button { town.stop();finish();dismiss() } label:{
                        Label(branch == nil ? "完成":"继续故事",systemImage:"checkmark.circle.fill")
                    }.buttonStyle(.borderedProminent)
                }.controlSize(.large).transition(.opacity)
            } else {
                Text(prompt).font(.headline).multilineTextAlignment(.center).lineLimit(2)
                    .minimumScaleFactor(0.72).padding(.horizontal,14).frame(minHeight:46)
            }
        }
        .background(Color.paper.ignoresSafeArea())
        .interactiveDismissDisabled()
        .onAppear {town.speak(clip)}
        .onDisappear {town.stop()}
        .confirmationDialog("这幅画还没保存",isPresented:$leave,titleVisibility:.visible) {
            Button("保存后离开"){town.profile.pictures[car.id] = play.strokes;dismiss()}
            Button("放弃这幅画",role:.destructive){dismiss()}
            Button("继续画",role:.cancel){}
        }
    }

    private func backdrop(_ w:CGFloat,_ h:CGFloat)->some View {
        let isWash = toy.station == "wash"
        let horizon = h*(isWash ? 0.37:0.32)
        let place = isWash ? "wash" : toy.station == "garage" ? "parking" : toy.station == "wheels" ? "workshop":"park"
        let floor = Color(uiColor:UIColor(rgb:isWash ? 0x9CD9D4:0xC6DCAC))
        return ZStack(alignment:.top) {
            LinearGradient(colors:[floor,floor,Color.paper],startPoint:.top,endPoint:.bottom)
            Art(place,fill:true).frame(width:w,height:horizon).clipped()
                .mask(LinearGradient(stops:[.init(color:.white,location:0.72),.init(color:.clear,location:1)],startPoint:.top,endPoint:.bottom))
            if isWash {
                Canvas { ctx,size in
                    var tiles = Path()
                    for i in -5...5 {
                        let delta = CGFloat(i)*w/7
                        tiles.move(to:CGPoint(x:w/2+delta,y:horizon))
                        tiles.addLine(to:CGPoint(x:w/2+delta*2,y:h))
                    }
                    for n in 0...6 {
                        let y = horizon+(h-horizon)*pow(CGFloat(n)/6,1.4)
                        tiles.move(to:CGPoint(x:0,y:y));tiles.addLine(to:CGPoint(x:w,y:y))
                    }
                    ctx.stroke(tiles,with:.color(.white.opacity(0.45)),lineWidth:2)
                }
            }
        }.allowsHitTesting(false)
    }

    @ViewBuilder private func scene(_ w:CGFloat,_ h:CGFloat)->some View {
        switch toy.station {
        case "wash":wash(w,h)
        case "studio":studio(w,h)
        case "garage":garage(w,h)
        case "light":lights(w,h)
        case "ramp":ramp(w,h)
        case "wheels":wheels(w,h)
        default:road(w,h)
        }
    }
    private func tile(_ name:String,_ label:String,_ size:CGFloat = 58,_ action:@escaping ()->Void)->some View {
        Button(action:action){
            Art("icon-"+name).padding(4).frame(width:size,height:size).background(Color.panel,in:RoundedRectangle(cornerRadius:size*0.32))
                .shadow(color:.black.opacity(0.15),radius:3,y:3)
        }.accessibilityLabel(label)
    }
    private func wash(_ w:CGFloat,_ h:CGFloat)->some View {
        let size = min(w*0.98,h*1.52)
        let y = h*0.49
        let bottom = car.wheels.map{$0.y*0.45+$0.r}.max() ?? 0.36
        let ground = y+size*(bottom-0.225)
        func point(_ i:Int)->CGPoint{
            CGPoint(x:w*0.5+CGFloat(i%3-1)*size*0.215,y:y+(i<3 ? -1:1)*size*0.075)
        }
        func scrub(_ p:CGPoint,_ water:Bool) {
            for i in 0..<6 where hypot(p.x-point(i).x,p.y-point(i).y) < max(30,size*0.113) {
                act(water ? .rinse(i):.wash(i))
            }
        }
        return ZStack {
            Ellipse().fill(.black.opacity(0.21)).frame(width:size*0.88,height:size*0.055)
                .blur(radius:5).position(x:w/2,y:ground)
            Art(car.id+"-side").frame(width:size).position(x:w/2,y:y)
            ForEach(0..<6,id:\.self){i in
                if !play.clean.contains(i) {
                    Button {
                        act(play.marks.contains(i) ? .rinse(i):.wash(i))
                    } label:{
                        ZStack {
                            if play.marks.contains(i){Art("icon-bubbles")}
                            else {
                                ForEach(0..<5,id:\.self){j in
                                    Circle().fill(Color.brown).scaleEffect(0.6).offset(x:cos(Double(j)*1.26)*size*0.036,y:sin(Double(j)*1.26)*size*0.036)
                                }
                            }
                        }.frame(width:max(44,size*0.15),height:max(44,size*0.15)).contentShape(Circle())
                    }.accessibilityLabel(play.marks.contains(i) ? "冲掉泡泡":"擦掉泥巴").position(point(i))
                }
            }
            if play.done {Art("icon-sparkle").frame(width:min(98,w*0.23)).position(x:w*0.70,y:y-size*0.11).transition(.scale.combined(with:.opacity))}
            HStack(spacing:30) {
                ForEach(0..<2,id:\.self){i in
                    tile(i == 0 ? "sponge":"shower",i == 0 ? "拿海绵擦泥巴":"拿花洒冲泡泡",min(110,max(50,min(w*0.21,h*0.19)))){
                        tool = i
                        let changes = (0..<6).filter {i == 0 ? !play.marks.contains($0) : play.marks.contains($0) && !play.clean.contains($0)}
                        guard !changes.isEmpty else {return}
                        remember()
                        for j in changes {act(i == 0 ? .wash(j):.rinse(j),checkpoint:false)}
                    }
                    .simultaneousGesture(DragGesture(minimumDistance:6,coordinateSpace:.named("mat")).onChanged{ v in
                        if !moving {remember();moving = true}
                        tool = i;drag = v.location;scrub(v.location,i == 1)
                    }.onEnded{_ in drag = nil;moving = false})
                }
            }.padding(10).background(.thinMaterial,in:RoundedRectangle(cornerRadius:26))
                .position(x:w/2,y:h*0.84)
            if let drag {Art(tool == 0 ? "icon-sponge":"icon-shower").frame(width:72).position(drag).allowsHitTesting(false)}
        }
        .contentShape(Rectangle())
        .simultaneousGesture(DragGesture(minimumDistance:8,coordinateSpace:.named("mat")).onChanged{v in
            if v.startLocation.y < h*0.69 {scrub(v.location,tool == 1)}
        })
    }

    private func studio(_ w:CGFloat,_ h:CGFloat)->some View {
        let height = h-max(56,min(86,h*0.22))
        let stamp = toy.id != "A02"
        func draw(_ p:CGPoint) {
            act(.draw(DrawingPoint(x:p.x/w,y:p.y/height,ink:ink,stamp:stamp)))
        }
        return VStack(spacing:0) {
            Painting(car:car,points:play.strokes).frame(width:w,height:height)
                .overlay {
                    if !stamp {
                        Art(car.id+"-top").frame(width:min(95,w*0.25))
                            .position(x:(play.strokes.last?.x ?? 0.2)*w,y:(play.strokes.last?.y ?? 0.7)*height)
                    }
                }.contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance:0).onChanged{v in
                    guard !play.done else{return}
                    if !moving {remember();moving = true}
                    if !stamp {draw(v.location)}
                }.onEnded{v in if stamp {draw(v.location)}; moving = false})
                .accessibilityElement().accessibilityLabel("画纸").accessibilityAddTraits(.isButton)
                .accessibilityAction{draw(CGPoint(x:w*CGFloat.random(in:0.2...0.8),y:height*0.5))}
            HStack(spacing:8){
                ForEach(0..<4,id:\.self){i in
                    Button {ink = i} label:{
                        Image(systemName:symbols[i]).font(.title2).foregroundStyle(inks[i]).frame(width:44,height:44)
                            .background(Color.panel,in:Circle()).overlay(Circle().stroke(inks[i],lineWidth:ink == i ? 3:0))
                    }.accessibilityLabel(["红星","绿叶","太阳","爱心"][i])
                }
                tile("camera","保存画作",48){act(.capture)}.disabled(play.strokes.isEmpty)
            }.frame(maxHeight:.infinity)
        }
    }
    private func garage(_ w:CGFloat,_ h:CGFloat)->some View {
        let count = play.count
        let size = min(w*0.39,h/CGFloat(count)*1.45)
        func cy(_ i:Int)->CGFloat {(CGFloat(i)+0.5)*h/CGFloat(count)}
        func slot(_ i:Int)->Int {(i+1)%count}
        return ZStack {
            ForEach(0..<count,id:\.self){i in
                Button {
                    if toy.id == "M02" || pick == i {act(.place(i));pick = nil}
                    else {pick = i}
                } label:{
                    VStack(spacing:1){
                        Image(systemName:symbols[i]).font(.title).foregroundStyle(inks[i])
                        if !play.marks.contains(i) {Art("icon-garage").frame(height:min(h*0.12,64))}
                    }.frame(width:size,height:min(150,h/CGFloat(count)*0.88))
                        .background(Color.panel,in:RoundedRectangle(cornerRadius:20))
                        .overlay(RoundedRectangle(cornerRadius:20).stroke(inks[i],lineWidth:pick == i ? 5:1))
                }.accessibilityLabel("车棚 \(i+1)").position(x:w*0.76,y:cy(slot(i)))
            }
            ForEach(0..<count,id:\.self){i in
                let parked = play.marks.contains(i)
                Button {
                    if pick == i {act(.place(i));pick = nil} else {pick = i}
                } label:{
                    VStack(spacing:0){
                        Image(systemName:symbols[i]).foregroundStyle(inks[i]).font(.title2).padding(4).background(.white,in:Circle())
                        Art(car.id+"-side").frame(width:size*(toy.id == "M03" && i == 1 ? 0.68:1),height:min(h*0.19,size*0.45))
                    }
                }.disabled(parked).accessibilityLabel("小车 \(i+1)")
                    .position((pick == i ? drag:nil) ?? CGPoint(x:w*(parked ? 0.76:0.24),y:cy(parked ? slot(i):i)))
                    .simultaneousGesture(DragGesture(coordinateSpace:.named("mat")).onChanged{v in
                        if !parked {pick = i;drag = v.location}
                    }.onEnded{v in
                        drag = nil
                        if v.location.x>w*0.49 && abs(v.location.y-cy(slot(i))) < h/CGFloat(count)*0.5 {act(.place(i));pick = nil}
                    })
            }
        }
    }
    private func lights(_ w:CGFloat,_ h:CGFloat)->some View {
        let beam = drag ?? CGPoint(x:w*0.24,y:h*0.73)
        func target(_ i:Int)->CGPoint {CGPoint(x:w*(0.2+Double(i)*0.3),y:h*(i == 1 ? 0.24:0.49))}
        return ZStack {
            Circle().fill(.yellow.opacity(0.45)).frame(width:min(w,h)*0.44).blur(radius:12).position(beam)
            ForEach(0..<3,id:\.self){i in
                let found = play.marks.contains(i)
                Button{drag = target(i);act(.place(i))} label:{
                    Art("icon-"+(found ? ["bear","friend","dinosaur"][i]:"sparkle")).frame(width:found ? min(94,w*0.27):56)
                }.accessibilityLabel("照亮朋友 \(i+1)").position(target(i))
            }
            Art(car.id+"-side").frame(width:min(w*0.45,h*0.77)).position(x:w*0.38,y:h*0.79)
            Image(systemName:"arrow.turn.up.right").font(.largeTitle.bold()).foregroundStyle(.yellow)
                .shadow(color:.black,radius:3,x:(w/2-beam.x)*0.12,y:6).position(x:w*0.8,y:h*0.78)
        }.contentShape(Rectangle()).simultaneousGesture(DragGesture(minimumDistance:4,coordinateSpace:.named("mat")).onChanged{v in
            drag = v.location
            for i in 0..<3 where hypot(v.location.x-target(i).x,v.location.y-target(i).y)<min(w,h)*0.2 {act(.place(i))}
        })
    }
    private func ramp(_ w:CGFloat,_ h:CGFloat)->some View {
        let x = w*(0.27 + 0.55*play.distance - pulling*0.15)
        return ZStack {
            Capsule().fill(play.sand ? Color.orange:Color.brown)
                .frame(width:w*0.94,height:22).position(x:w/2,y:h*0.68)
            Capsule().fill(Color(uiColor:UIColor(rgb:0xe5bd81))).frame(width:w*0.38,height:18)
                .rotationEffect(.degrees(-12)).position(x:w*0.25,y:h*0.63)
            ForEach(play.flags.indices,id:\.self){ i in
                Image(systemName:"flag.fill").font(.largeTitle).foregroundStyle(inks[i])
                    .position(x:w*(0.27+play.flags[i]*0.55),y:h*0.3)
            }
            Button {
                act(.launch(play.flags.isEmpty ? 0.33:0.94))
            } label:{
                Art(car.id+"-side").frame(width:min(w*0.35,h*0.62)).frame(minHeight:48)
            }.accessibilityLabel("弹射小车")
                .rotationEffect(.degrees(play.distance == 0 ? -12:0))
                .position(x:x,y:h*(play.distance == 0 ? 0.48:0.55))
                .simultaneousGesture(DragGesture(minimumDistance:5).onChanged{ v in
                    guard !play.done else{return}
                    if !moving {remember();moving = true}
                    pulling = min(1,abs(v.translation.width)/(w*0.24));play.distance = 0
                }.onEnded{ _ in
                    let force = pulling
                    withAnimation(reduce || town.profile.quietMotion ? nil:.easeOut(duration:0.42)){
                        pulling = 0;act(.launch(force))
                    }
                    moving = false
                })
            Button {act(.surface)} label:{
                Label(play.sand ? "换木板":"换沙地",systemImage:"arrow.left.arrow.right")
                    .padding(12).background(Color.panel,in:Capsule())
            }.position(x:w/2,y:h*0.86)
        }
    }

    private func wheels(_ w:CGFloat,_ h:CGFloat)->some View {
        let size = min(w*0.86,h*1.42)
        let center = CGPoint(x:w*(0.46+play.distance*0.09),y:h*(toy.id == "T04" && play.done ? 0.28:0.39))
        func spot(_ i:Int)->CGPoint {
            let wheel = car.wheels[i]
            return CGPoint(x:center.x+(wheel.x-0.5)*size,y:center.y+(wheel.y-0.5)*size*0.45)
        }
        return ZStack {
            if toy.id == "T04" {
                RoundedRectangle(cornerRadius:8).fill(.brown).frame(width:w*0.36,height:h*0.1)
                    .position(x:w*0.86,y:h*0.57)
            }
            Button {act(.drive(1))} label:{Art(car.id+"-side").frame(width:size)}
                .position(center).accessibilityLabel("试跑小车")
                .simultaneousGesture(DragGesture().onEnded{v in if v.translation.width>16 {act(.drive(1))}})
            ForEach(0..<2,id:\.self){i in
                let fitted = play.marks.contains(i)
                let d = max(44,car.wheels[i].r*2*size*(toy.id == "T04" ? 1.26:1))
                Circle().fill(Color.panel).overlay(Circle().strokeBorder(Color.town,style:StrokeStyle(lineWidth:3,dash:[5,4])))
                    .frame(width:d,height:d).position(spot(i)).allowsHitTesting(false)
                Button {act(.place(i))} label:{
                    Art("icon-wheel").frame(width:d,height:d).rotationEffect(.degrees(play.distance*360))
                }.accessibilityLabel("装上轮胎 \(i+1)").disabled(fitted)
                    .position(fitted ? spot(i):((pick == i ? drag:nil) ?? CGPoint(x:w*(i == 0 ? 0.3:0.7),y:h*0.8)))
                    .simultaneousGesture(DragGesture(coordinateSpace:.named("mat")).onChanged{v in pick = i;drag = v.location}.onEnded{v in
                        drag = nil;pick = nil
                        let slots = [0,1].filter{!play.marks.contains($0)}
                        if let j = slots.first(where:{hypot(v.location.x-spot($0).x,v.location.y-spot($0).y)<d}) {act(.place(j))}
                    })
            }
        }
    }

    private func cargo(_ i:Int)->String {
        if play.seed {return "🎒"}
        switch toy.id {
        case "S03":return i == 0 ? "📃":"☂️"
        case "H01":return i == 0 ? "🍎":"🧺"
        case "L01":return i == 0 ? "🐻":"💧"
        case "C02":return "🎂"
        case "C03":return "🧸"
        default:return "🐇"
        }
    }
    private func road(_ w:CGFloat,_ h:CGFloat)->some View {
        let towing = toy.station == "tow"
        let center = CGPoint(x:w*(towing ? 0.48-play.distance*0.31:0.19+0.62*play.distance),y:h*0.47)
        let size = min(w*0.36,h*0.68)
        return ZStack {
            Capsule().fill(Color(uiColor:UIColor(rgb:0x747671))).frame(height:h*0.20).position(x:w/2,y:h*0.56)
            if toy.station == "bridge" {bridge(w,h)}
            if toy.station == "crossing" {crossing(w,h)}
            if towing {
                let buddy = CGPoint(x:w*(0.81-max(0,play.distance-0.18)*0.28),y:h*0.47)
                Ellipse().fill(.brown).frame(width:w*0.29,height:h*0.15).position(x:w*0.83,y:h*0.56)
                if play.canDrive {
                    Path { p in
                        p.move(to:center);p.addQuadCurve(to:buddy,control:CGPoint(x:(center.x+buddy.x)/2,y:h*(play.distance<0.18 ? 0.72:0.5)))
                    }.stroke(Color.yellow,lineWidth:5)
                }
                Button {act(.hook)} label:{Art(car.id+"-side").frame(width:size*0.84)}.position(buddy).accessibilityLabel("帮小车挂钩")
                if !play.canDrive {
                    tile("tool","连接拖钩"){act(.hook)}.position(drag ?? CGPoint(x:w*0.53,y:h*0.8))
                        .simultaneousGesture(DragGesture(coordinateSpace:.named("mat")).onChanged{v in drag = v.location}.onEnded{v in
                            drag = nil
                            if hypot(v.location.x-buddy.x,v.location.y-buddy.y)<size {act(.hook)}
                        })
                }
            }
            if toy.station == "picnic" {picnic(w,h,center)}
            if toy.id == "T02" {
                Text("🧱🧱🧱").font(.title3).position(x:center.x,y:center.y-size*0.21)
            }
            Button {
                if play.distance == 1 {act(.unload)} else {act(.drive(1))}
            } label:{
                Art(car.id+"-side").frame(width:size).frame(minHeight:48).scaleEffect(x:towing ? -1:1,y:1)
            }.accessibilityLabel(play.distance == 1 ? "放下行李和乘客":"推车出发")
                .position(center)
                .simultaneousGesture(DragGesture(minimumDistance:5,coordinateSpace:.named("mat")).onChanged{v in
                    guard play.canDrive,!play.done else{return}
                    if !moving {remember();moving = true}
                    let x = v.location.x/w
                    let fraction = towing ? (0.48-x)/0.31:(x-0.19)/0.62
                    act(.drive(fraction>0.88 ? 1:fraction))
                }.onEnded{_ in moving = false})
            if play.canDrive && !play.done && !play.unloaded {
                tile("arrow",play.distance == 1 ? "卸车":"开车",50){
                    if play.distance == 1 {act(.unload)} else {act(.drive(1))}
                }.rotationEffect(.degrees(towing ? 180:play.distance == 1 ? 90:0)).position(x:w*0.5,y:h*0.82)
            }
        }
    }
    @ViewBuilder private func bridge(_ w:CGFloat,_ h:CGFloat)->some View {
        let turn = toy.id == "T03"
        Rectangle().fill(.cyan.opacity(0.75)).frame(width:w*0.37,height:h*0.67).position(x:w/2,y:h*0.35)
        Text(["T03","H02"].contains(toy.id) ? "🪁":toy.id == "T02" ? "🎁":"🐻").font(.largeTitle).position(x:w*0.81,y:h*0.22)
        if turn {
            Button {act(.place(0))} label:{
                Capsule().fill(Color.brown).frame(width:w*0.41,height:max(48,h*0.16))
                    .overlay(Image(systemName:"arrow.right").font(.title).foregroundStyle(.white))
            }.rotationEffect(.degrees(play.canDrive ? 0:90)).position(x:w/2,y:h*0.55).accessibilityLabel("转动路块")
        } else {
            ForEach(0..<3,id:\.self){i in
                let placed = play.marks.contains(i)
                let slot = CGPoint(x:w*(0.37+Double(i)*0.13),y:h*0.55)
                RoundedRectangle(cornerRadius:6).stroke(.white.opacity(0.9),lineWidth:3)
                    .frame(width:w*0.12,height:max(46,h*0.2)).position(slot)
                Button {act(.place(i))} label:{
                    RoundedRectangle(cornerRadius:8).fill(placed ? Color.brown:inks[i])
                        .frame(width:placed ? w*0.13:max(50,w*0.19),height:max(48,h*0.19))
                        .overlay(Image(systemName:symbols[i]).font(.title2).foregroundStyle(.white))
                }.accessibilityLabel("铺第\(i+1)块木板").disabled(placed)
                    .position(placed ? slot:((pick == i ? drag:nil) ?? CGPoint(x:w*(0.24+Double(i)*0.26),y:h*0.83)))
                    .simultaneousGesture(DragGesture(coordinateSpace:.named("mat")).onChanged{v in pick = i;drag = v.location}.onEnded{v in
                        pick = nil;drag = nil
                        if abs(v.location.y-slot.y)<max(50,h*0.23) && abs(v.location.x-w/2)<w*0.32 {act(.place(i))}
                    })
            }
        }
    }
    @ViewBuilder private func crossing(_ w:CGFloat,_ h:CGFloat)->some View {
        ForEach(0..<5,id:\.self){i in
            Rectangle().fill(.white).frame(width:w*0.24,height:h*0.024).position(x:w/2,y:h*(0.48+Double(i)*0.04))
        }
        ForEach(0..<3,id:\.self){i in
            let safe = play.marks.contains(i)
            Button {act(.place(i))} label:{
                Text(toy.id == "M04" ? "🚩":"🐥").font(.largeTitle).frame(width:50,height:50)
            }.disabled(safe).accessibilityLabel("通过斑马线 \(i+1)")
                .position(x:w*(0.33+Double(i)*0.17),y:h*(safe ? 0.18:0.76))
                .simultaneousGesture(DragGesture().onEnded{v in if v.translation.height < -12 {act(.place(i))}})
        }
    }
    @ViewBuilder private func picnic(_ w:CGFloat,_ h:CGFloat,_ center:CGPoint)->some View {
        let end = play.seed ? "🪴":toy.id == "E02" ? "🎭":toy.id == "S03" ? "🏠":"🐻"
        Text(play.flower && play.watered ? "🌱":end).font(.system(size:min(65,h*0.2))).position(x:w*0.82,y:h*0.21)
        if play.seed && play.unloaded && !play.done {
            HStack(spacing:30){
                tile("leaf","种下种子"){act(.plant)}.opacity(play.flower ? 0.45:1)
                tile("water","浇水"){act(.water)}.opacity(play.watered ? 0.45:1)
            }.position(x:w/2,y:h*0.82)
        }
        ForEach(0..<play.count,id:\.self){i in
            let loaded = play.marks.contains(i)
            let x = center.x + (CGFloat(i)-CGFloat(play.count-1)*0.5)*42
            let y = center.y-min(h*0.22,w*0.10)
            let parked = CGPoint(x:play.unloaded ? w*0.63+CGFloat(i)*34:x,y:play.unloaded ? h*0.23:y)
            Button {act(.place(i))} label:{
                Text(cargo(i)).font(.system(size:loaded ? 34:44)).frame(width:54,height:54)
            }.disabled(loaded).accessibilityLabel("装上车 "+cargo(i))
                .position(loaded ? parked:((pick == i ? drag:nil) ?? CGPoint(x:w*(play.count == 1 ? 0.5:0.32+CGFloat(i)*0.36),y:h*0.82)))
                .simultaneousGesture(DragGesture(coordinateSpace:.named("mat")).onChanged{v in pick = i;drag = v.location}.onEnded{v in
                    pick = nil;drag = nil
                    if hypot(v.location.x-center.x,v.location.y-center.y)<max(w*0.26,76) {act(.place(i))}
                })
        }
    }
}
