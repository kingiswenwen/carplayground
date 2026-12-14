import SwiftUI

struct Garage:View {
    @EnvironmentObject var town:Town
    let library:Library
    let open:(Car)->Void
    @State private var query = ""
    @State private var favorites = false
    private var filtered:[Car] {
        library.cars.filter{ $0.matches(query) && (!favorites || town.profile.favorites.contains($0.id)) }
    }
    var body:some View {
        ScrollView {
            Picker("车辆",selection:$favorites) {
                Text("全部 \(library.cars.count)").tag(false)
                Text("喜欢的车 \(town.profile.favorites.count)").tag(true)
            }.pickerStyle(.segmented).padding(.horizontal)
            if filtered.isEmpty {
                ContentUnavailableView(favorites && query.isEmpty ? "点车旁的爱心，收藏喜欢的小车" : "没有找到这辆车",systemImage:favorites ? "heart":"magnifyingglass")
            }
            LazyVGrid(columns:[GridItem(.adaptive(minimum:144,maximum:260),spacing:12)],spacing:12) {
                ForEach(filtered) { car in
                    Button {
                        town.profile.current = car.id;town.speak(car.audio);open(car)
                    } label:{
                        VStack(spacing:6) {
                            Art(car.id+"-front-left").frame(maxWidth:.infinity).aspectRatio(1.65,contentMode:.fit)
                            Text(car.name).font(.subheadline.bold()).lineLimit(2).frame(minHeight:42)
                        }.padding(8).background(Color.panel,in:RoundedRectangle(cornerRadius:21))
                        .overlay(alignment:.topTrailing) {
                            if town.profile.favorites.contains(car.id) {
                                Image(systemName:"heart.fill").foregroundStyle(.red).padding(9)
                            }
                        }
                    }
                }
            }.padding(12)
        }.searchable(text:$query,prompt:"车名、品牌或车型")
    }
}

struct GarageDetail:View {
    @EnvironmentObject var town:Town
    @Environment(\.dismiss) var dismiss
    let car:Car
    let drive:()->Void
    @State private var exhibit:Exhibit?
    @State private var failed = false
    @State private var credits = false
    @State private var view = "front-left"
    private let colors = [0xB52233,0xF07824,0xF9BF36,0x24825C,0x245BBC,0x8154A2,0xEBE6D8]
    var body:some View {
        NavigationStack {
            GeometryReader { box in
                let wide = box.size.width > box.size.height && box.size.width > 570
                if wide {
                    HStack(spacing:10) {
                        model
                        ScrollView {details}.frame(width:min(350,box.size.width*0.40))
                    }.padding(12)
                } else {
                    ScrollView {
                        model.frame(height:min(500,max(230,box.size.height*0.47)))
                        details
                    }.padding(.horizontal,12)
                }
            }
            .background(Color.paper.ignoresSafeArea())
            .navigationTitle(car.name).navigationBarTitleDisplayMode(.inline)
            .toolbar{
                ToolbarItem(placement:.cancellationAction){Button("关闭"){dismiss()}}
                ToolbarItem(placement:.primaryAction){
                    let liked = town.profile.favorites.contains(car.id)
                    Button {
                        if liked {town.profile.favorites.remove(car.id)} else {town.profile.favorites.insert(car.id)}
                    } label: {Image(systemName:liked ? "heart.fill":"heart").foregroundStyle(.red).frame(width:44,height:44)}
                        .accessibilityLabel(liked ? "取消收藏":"收藏")
                }
            }
        }
        .task(id:car.id){
            let key = car.id
            let result = await Task.detached(priority:.userInitiated){try? Exhibit(id:key)}.value
            guard !Task.isCancelled else {return}
            exhibit = result; failed = result == nil
        }
        .onDisappear{town.stop()}
    }
    private var model:some View {
        ZStack {
            LinearGradient(colors:[Color.panel,Color.town.opacity(0.13)],startPoint:.top,endPoint:.bottom)
            if let exhibit {Turntable(exhibit:exhibit,color:town.profile.colors[car.id])}
            else {
                Art(car.id+"-"+view)
                if failed {
                    VStack {
                        Spacer()
                        Picker("看车角度",selection:$view) {
                            Text("车头").tag("front-left");Text("侧面").tag("side");Text("车顶").tag("top")
                        }.pickerStyle(.segmented)
                    }.padding()
                } else {ProgressView().frame(maxHeight:.infinity,alignment:.bottom).padding()}
            }
        }.clipShape(RoundedRectangle(cornerRadius:26))
    }
    private var details:some View {
        VStack(spacing:16) {
            HStack {
                Narrate(clip:car.audio,label:"听车名")
                Button(car.body){town.speak(car.typeAudio,toggle:true)}.buttonStyle(.bordered).controlSize(.large)
                Spacer()
                Button{credits.toggle()} label:{Image(systemName:"info.circle").font(.title2).frame(width:44,height:44)}.accessibilityLabel("车型资料和模型来源")
            }
            if let exhibit,!exhibit.paints.isEmpty {
                LazyVGrid(columns:[GridItem(.adaptive(minimum:44),spacing:4)],spacing:4){
                    Button {town.profile.colors[car.id] = nil} label:{Image(systemName:"arrow.uturn.backward").frame(width:44,height:44)}.accessibilityLabel("原车颜色")
                    ForEach(colors.indices,id:\.self) { i in
                        Button { town.profile.colors[car.id] = colors[i] } label:{
                            Circle().fill(Color(uiColor:UIColor(rgb:colors[i]))).frame(width:35,height:35)
                            .overlay{if town.profile.colors[car.id] == colors[i] {Image(systemName:"checkmark").bold().foregroundStyle(.white).shadow(radius:1)}}
                            .frame(width:44,height:44)
                        }.accessibilityLabel(["红色","橙色","黄色","绿色","蓝色","紫色","白色"][i])
                    }
                }
            }
            Button {dismiss();drive()} label:{
                Label("开这辆车去玩",systemImage:"flag.checkered").font(.headline).frame(maxWidth:.infinity,minHeight:38)
            }.buttonStyle(.borderedProminent).controlSize(.large).tint(Color(uiColor:UIColor(rgb:0x346448)))
            Text(car.fact).frame(maxWidth:.infinity,alignment:.leading)
            if credits {
                VStack(alignment:.leading,spacing:8) {
                    Text("模型 · "+car.author+" · "+car.license).bold()
                    Text(car.url);Text(car.licenseUrl);Text(car.modifications)
                    Text("App 版本已整理几何、材质和初始姿态，保留车型比例。")
                    Text("车型资料 · "+car.reference)
                }.font(.footnote).textSelection(.enabled)
            }
        }.padding(.vertical,14)
    }
}
