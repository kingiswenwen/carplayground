import SwiftUI
import AVFoundation

let townFolder = Bundle.main.bundleURL.appendingPathComponent("TownContent",isDirectory:true)

@main
struct CarTown: App {
    @Environment(\.scenePhase) private var phase
    @StateObject private var town = Town()
    var body:some Scene {
        WindowGroup {
            Group {
                if let library = town.library {
                    Village(library:library)
                } else {
                    ContentUnavailableView("没找到小镇素材", systemImage:"shippingbox",
                        description:Text("请解压完整工程，确认 TownContent 文件夹和 Xcode 工程放在一起。"))
                }
            }
            .environmentObject(town)
            .tint(Color.town)
            .onChange(of:phase) { _,new in if new != .active { town.stop() } }
        }
    }
}

@MainActor
final class Town: NSObject, ObservableObject, AVAudioPlayerDelegate {
    let library:Library?
    private let key = "CarTown.profile.1"
    @Published var profile:Profile {
        didSet { if let data = try? JSONEncoder().encode(profile) { UserDefaults.standard.set(data,forKey:key) } }
    }
    @Published private(set) var playing:String?
    @Published var soundFailed = false
    private var player:AVAudioPlayer?
    override init() {
        let library = try? Library.read(from:townFolder)
        self.library = library
        var profile = UserDefaults.standard.data(forKey:"CarTown.profile.1")
            .flatMap {try? JSONDecoder().decode(Profile.self,from:$0)} ?? Profile()
        if let library {profile.normalize(library)}
        self.profile = profile
        super.init()
    }
    func stop() {
        player?.stop(); player = nil; playing = nil
    }
    func speak(_ clip:String, toggle:Bool = false) {
        let cancel = toggle && playing == clip
        stop()
        guard !cancel,profile.sound else{return}
        let url = townFolder.appendingPathComponent(clip+(profile.male ? "-male" : "-female")+".mp3")
        do {
            let next = try AVAudioPlayer(contentsOf:url)
            next.delegate = self
            guard next.play() else {soundFailed = true;return}
            player = next; playing = clip
        } catch { soundFailed = true }
    }
    nonisolated func audioPlayerDidFinishPlaying(_ sender:AVAudioPlayer,successfully flag:Bool) {
        Task { @MainActor in if self.player === sender { self.stop() } }
    }
}

extension Color {
    static let town = Color(uiColor:UIColor { traits in
        traits.userInterfaceStyle == .dark ? UIColor(rgb:0xA7DCB1) : UIColor(rgb:0x326148)
    })
    static let paper = Color(uiColor:UIColor { traits in
        traits.userInterfaceStyle == .dark ? UIColor(rgb:0x14241F) : UIColor(rgb:0xFAF5E9)
    })
    static let panel = Color(uiColor:UIColor { traits in
        traits.userInterfaceStyle == .dark ? UIColor(rgb:0x253A32) : UIColor(rgb:0xFFFEF8)
    })
}
extension UIColor {
    convenience init(rgb:Int) {
        self.init(red:CGFloat((rgb>>16)&255)/255,green:CGFloat((rgb>>8)&255)/255,blue:CGFloat(rgb&255)/255,alpha:1)
    }
}

struct Art:View {
    private static let cache:NSCache<NSString,UIImage> = {
        let c = NSCache<NSString,UIImage>();c.totalCostLimit = 48*1024*1024;return c
    }()
    let name:String
    let fill:Bool
    init(_ name:String,fill:Bool = false){self.name = name;self.fill = fill}
    var body:some View {
        let file = townFolder.appendingPathComponent(name+".webp")
        let image = Self.cache.object(forKey:name as NSString) ?? Self.load(file,name)
        Image(uiImage:image).resizable().aspectRatio(contentMode:fill ? .fill : .fit).accessibilityHidden(true)
    }
    private static func load(_ file:URL,_ key:String)->UIImage {
        guard let image = UIImage(contentsOfFile:file.path) else{return UIImage()}
        cache.setObject(image,forKey:key as NSString,cost:Int(image.size.width*image.size.height*4))
        return image
    }
}

struct Narrate:View {
    @EnvironmentObject private var town:Town
    let clip:String
    var label = "听一听"
    var body:some View {
        if town.profile.sound {
            Button { town.speak(clip,toggle:true) } label:{
                Image(systemName:town.playing == clip ? "stop.fill":"speaker.wave.2.fill")
                    .frame(width:46,height:46).background(.thinMaterial,in:Circle())
                    .contentTransition(.symbolEffect(.replace))
            }.accessibilityLabel(town.playing == clip ? "停止朗读":label)
        }
    }
}

enum Area:String,CaseIterable,Identifiable {
    case play = "游乐场", cars = "车库", books = "绘本", family = "我的小镇"
    var id:String { rawValue }
    var icon:String {
        switch self {
        case .play:return "flag.checkered"
        case .cars:return "car.fill"
        case .books:return "book.fill"
        case .family:return "house.fill"
        }
    }
}

struct Village:View {
    @EnvironmentObject private var town:Town
    @Environment(\.horizontalSizeClass) private var width
    @State private var area = Area.play
    @State private var game:Toy?
    @State private var book:Book?
    @State private var car:Car?
    let library:Library
    private var active:Car {library.cars.first{$0.id == town.profile.current} ?? library.cars[0]}
    var body:some View {
        Group {
            if width == .regular {
                NavigationSplitView {
                    List(Area.allCases,selection:Binding<Area?>(get:{area},set:{if let a = $0 {area = a}})) { item in
                        Label(item.rawValue,systemImage:item.icon).font(.headline).padding(.vertical,10).tag(item)
                    }.navigationTitle("汽车小镇").navigationSplitViewColumnWidth(min:180,ideal:210,max:280)
                } detail:{ page(area) }
                .navigationSplitViewStyle(.balanced)
            } else {
                TabView(selection:$area) {
                    ForEach(Area.allCases){ item in
                        page(item).tabItem {Label(item.rawValue,systemImage:item.icon)}.tag(item)
                    }
                }
            }
        }
        .onChange(of:area) { _,_ in town.stop() }
        .fullScreenCover(item:$game){ toy in Playground(toy:toy,car:active) }
        .fullScreenCover(item:$book){ story in Reader(book:story,library:library,car:active) }
        .fullScreenCover(item:$car){ selected in
            GarageDetail(car:selected) {area = .play}
        }
        .alert("这段声音没有播放",isPresented:$town.soundFailed){Button("知道了",role:.cancel){}}
    }
    private func page(_ item:Area)->some View {
        NavigationStack {
            Group {
                switch item {
                case .play: Shelf(library:library,active:active,choose:{area = .cars},open:{game = $0})
                case .cars: Garage(library:library,open:{car = $0})
                case .books: Books(library:library,open:{book = $0})
                case .family: Family(library:library)
                }
            }
            .background(Color.paper.ignoresSafeArea())
            .navigationTitle(item.rawValue)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement:.topBarTrailing) {
                    Button {
                        town.stop();town.profile.sound.toggle()
                    } label:{
                        Image(systemName:town.profile.sound ? "speaker.wave.2.fill":"speaker.slash.fill")
                            .frame(width:44,height:44)
                    }.accessibilityLabel(town.profile.sound ? "静音":"开启声音")
                }
            }
        }
    }
}

struct Shelf:View {
    @EnvironmentObject var town:Town
    let library:Library
    let active:Car
    let choose:()->Void
    let open:(Toy)->Void
    var body:some View {
        ScrollView {
            VStack(spacing:18) {
                Button(action:choose){
                    HStack {
                        Art(active.id+"-front-left").frame(width:112,height:75)
                        VStack(alignment:.leading){
                            Text(active.name).font(.headline)
                            Text("换一辆车").font(.subheadline).foregroundStyle(.secondary)
                        }
                        Spacer()
                        Image(systemName:"arrow.triangle.2.circlepath").font(.title2)
                    }.padding(.horizontal,15).background(Color.panel,in:RoundedRectangle(cornerRadius:25))
                }
                LazyVGrid(columns:[GridItem(.adaptive(minimum:142,maximum:260),spacing:12)],spacing:14) {
                    ForEach(library.toys) { toy in
                        Button { town.stop();open(toy) } label:{
                            VStack(spacing:0) {
                                Color.clear.aspectRatio(1.58,contentMode:.fit)
                                    .overlay {Art(toy.cover,fill:true)}
                                    .clipped()
                                Text(toy.title).font(.headline).minimumScaleFactor(0.75).lineLimit(1)
                                    .padding(.vertical,12)
                            }
                            .background(Color.panel)
                            .clipShape(RoundedRectangle(cornerRadius:22))
                            .shadow(color:.black.opacity(0.07),radius:5,y:3)
                        }
                    }
                }
            }.padding(14)
        }
    }
}

struct Family:View {
    @EnvironmentObject var town:Town
    let library:Library
    var body:some View {
        Form {
            Section("播放") {
                Toggle("声音",isOn:$town.profile.sound).onChange(of:town.profile.sound){_,_ in town.stop()}
                Picker("全局音色",selection:$town.profile.male) {
                    Text("女声").tag(false);Text("男声").tag(true)
                }.pickerStyle(.segmented)
                    .onChange(of:town.profile.male){ _,_ in town.speak(library.cars.first{$0.id==town.profile.current}?.audio ?? library.cars[0].audio) }
                Toggle("减少动态效果",isOn:$town.profile.quietMotion)
            }
            Section("在这台设备上") {
                LabeledContent("喜欢的车",value:"\(town.profile.favorites.count) 辆")
                LabeledContent("玩过的活动",value:"\(town.profile.visited.count) 个")
                LabeledContent("读到结尾的绘本",value:"\(town.profile.readings.values.filter{$0.page == 3}.count) 本")
            }
            if !town.profile.pictures.isEmpty {
                Section("我的画 · 每辆车保留最近一幅") {
                    ForEach(library.cars){ car in
                        if let strokes = town.profile.pictures[car.id] {
                            Painting(car:car,points:strokes).aspectRatio(1.6,contentMode:.fit)
                            Text(car.name)
                        }
                    }
                }
            }
            Section("关于") {
                Text("汽车小镇 · \(library.release)").font(.footnote)
                Text("车型外观为游戏还原。每辆车的模型作者和许可见车库内的资料页。录音使用 Kokoro 82M 中文版。收藏和进度保存在本机。").font(.footnote)
            }
        }.scrollContentBackground(.hidden)
    }
}
