import Foundation

// Actions come from both tapping and dragging. Narration changes only when
// the corresponding action has actually changed the scene.
struct PlayState: Equatable {
    enum Action: Equatable {
        case wash(Int), rinse(Int), place(Int), drive(Double), hook, launch(Double)
        case unload, plant, water, draw(DrawingPoint), capture, surface
    }
    let toy: Toy
    let seed: Bool
    var marks = Set<Int>()
    var clean = Set<Int>()
    var distance = 0.0
    var flags = [Double]()
    var sand = false
    var flower = false
    var watered = false
    var unloaded = false
    var strokes = [DrawingPoint]()
    var done = false
    init(_ toy:Toy, branch:Branch? = nil) {
        self.toy = toy
        seed = branch?.toy == "backpack"
        sand = toy.id == "P01"
    }
    var count:Int {
        switch toy.station {
        case "wash": return 6
        case "bridge": return toy.id == "T03" ? 1 : 3
        case "garage": return ["M02","L03"].contains(toy.id) ? 3 : 2
        case "picnic": return ["H01","L01","S03"].contains(toy.id) ? 2 : 1
        case "wheels": return 2
        case "crossing","light": return 3
        default: return 1
        }
    }
    var progress:Bool {
        switch toy.station {
        case "ramp": return !flags.isEmpty
        case "studio": return !strokes.isEmpty
        case "picnic": return seed ? unloaded : marks.count == count
        case "wheels": return toy.id == "T01" ? !marks.isEmpty : marks.count == count
        case "bridge","crossing": return marks.count == count
        default: return !marks.isEmpty
        }
    }
    var line:String { done ? "success" : progress ? "progress" : "intro" }
    var canDrive:Bool {
        switch toy.station {
        case "bridge","crossing","wheels","picnic","tow": return marks.count == count
        default: return false
        }
    }
    mutating func perform(_ action:Action) {
        guard !done else {return}
        let station = toy.station
        switch action {
        case .wash(let i):
            if station == "wash" && (0..<count).contains(i) {marks.insert(i)}
        case .rinse(let i):
            if station == "wash" && marks.contains(i) { clean.insert(i); done = clean.count == count }
        case .place(let i):
            guard ["bridge","crossing","garage","picnic","wheels","light"].contains(station),
                  (0..<count).contains(i) else {return}
            if toy.id == "S03",i == 1,!marks.contains(0) {return}
            marks.insert(i)
            if station == "garage" || station == "light" {done = marks.count == count}
        case .hook:
            if station == "tow" {marks.insert(0)}
        case .drive(let amount):
            guard canDrive,!unloaded else {return}
            distance = min(1,max(0,amount))
            done = distance >= 1 && station != "picnic"
        case .unload:
            guard station == "picnic",distance == 1 else{return}
            unloaded = true; done = !seed
        case .plant,.water:
            guard seed,unloaded else{return}
            if action == .plant {flower = true} else {watered = true}
            done = flower && watered
        case .launch(let pull):
            guard station == "ramp" else {return}
            let landing = (0.32 + min(1,max(0,pull))*0.68) * (sand ? 0.76 : 1)
            distance = landing
            if let first = flags.first, abs(first-landing) < 0.045 {return}
            flags.append(landing)
            done = flags.count == 2
        case .surface:
            if station == "ramp" {sand.toggle()}
        case .draw(let point):
            guard station == "studio", (0...1).contains(point.x),(0...1).contains(point.y) else{return}
            if strokes.count >= 600 {strokes = strokes.enumerated().compactMap{$0.offset.isMultiple(of:2) ? $0.element : nil}}
            strokes.append(point)
        case .capture:
            if station == "studio" && !strokes.isEmpty {done = true}
        }
    }
}
