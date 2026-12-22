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
    let audio = TownAudio()
    func narrate(_ clips:[String],explicit:Bool = false) {
        guard profile.sound, explicit || (profile.spokenHints != false && !UIAccessibility.isVoiceOverRunning) else {return}
        audio.say(clips,voice:profile.narrator ?? "serena")
    }
    func effect(_ name:String) {
        if profile.sound { audio.play(name) }
    }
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
        audio.stop()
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

struct Village:View {
    @EnvironmentObject private var town:Town
    @State private var garage = false
    @State private var family = false
    @State private var car:Car?
    let library:Library
    private var active:Car {library.cars.first{$0.id == town.profile.current} ?? library.cars[0]}

    var body:some View {
        PicnicView(car:active,garage:{garage = true},settings:{family = true})
            .id(active.id)
            .fullScreenCover(isPresented:$garage){
                NavigationStack {
                    Garage(library:library,open:{car = $0})
                        .navigationTitle("车库").navigationBarTitleDisplayMode(.inline)
                        .background(Color.paper)
                        .toolbar { ToolbarItem(placement:.cancellationAction) {
                            Button("回小镇",systemImage:"house.fill"){ garage = false }
                        }}
                }
                .fullScreenCover(item:$car) { selected in
                    GarageDetail(car:selected) { garage = false }
                }
            }
            .sheet(isPresented:$family) {
                NavigationStack {
                    Family(library:library).background(Color.paper).navigationTitle("我的小镇")
                        .toolbar { ToolbarItem(placement:.confirmationAction){Button("完成"){family = false}} }
                }.onDisappear {town.stop()}
            }
            .alert("这段声音没有播放",isPresented:$town.soundFailed){Button("知道了",role:.cancel){}}
    }
}

struct Family:View {
    @EnvironmentObject var town:Town
    let library:Library
    var body:some View {
        Form {
            Section("播放") {
                Toggle("声音",isOn:$town.profile.sound).onChange(of:town.profile.sound){_,_ in town.stop()}
                Toggle("自动讲故事",isOn:Binding(get:{town.profile.spokenHints != false},set:{town.profile.spokenHints = $0;town.stop()}))
                Picker("故事声音",selection:Binding(get:{town.profile.narrator ?? "serena"},set:{
                    town.profile.narrator = $0
                    town.narrate(["welcome"],explicit:true)
                })) {
                    Text("轻快 · Serena").tag("serena")
                    Text("明亮 · Vivian").tag("vivian")
                }.pickerStyle(.segmented)
                Button("试听故事和英语",systemImage:"play.circle.fill"){
                    town.narrate(["welcome","en-blue","blue"],explicit:true)
                }.disabled(!town.profile.sound)
                Picker("车名录音",selection:$town.profile.male) {
                    Text("女声").tag(false);Text("男声").tag(true)
                }
                Toggle("减少动态效果",isOn:$town.profile.quietMotion)
            }
            Section("在这台设备上") {
                LabeledContent("喜欢的车",value:"\(town.profile.favorites.count) 辆")
                LabeledContent("完成过的活动",value:"\(town.profile.visited.count) 个")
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
                Text("车型外观为游戏还原。每辆车的模型作者和许可见车库内的资料页。车名录音使用 Kokoro 82M 中文版。野餐故事和英语由 Qwen3-TTS 在本地合成，使用预置音色。收藏和进度保存在本机。").font(.footnote)
            }
        }.scrollContentBackground(.hidden)
    }
}
