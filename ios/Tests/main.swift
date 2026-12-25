import Foundation

let folder = URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
let library = try Library.read(from:folder)
func checkFile(_ filename:String) {
    let url = folder.appendingPathComponent(filename)
    precondition(FileManager.default.fileExists(atPath:url.path),filename)
}
func audio(_ key:String){
    for voice in ["female","male"]{checkFile("\(key)-\(voice).mp3")}
}
func exercise(_ toy:Toy,_ choice:Branch? = nil) {
    var p = PlayState(toy,branch:choice)
    precondition(!p.done && p.line == "intro")
    p.perform(.drive(1))
    p.perform(.unload)
    precondition(!p.done && p.distance == 0 && !p.unloaded)
    switch toy.station {
    case "wash":
        p.perform(.rinse(0))
        precondition(p.clean.isEmpty)
        for i in 0..<6 {p.perform(.wash(i));p.perform(.rinse(i))}
    case "tow":
        p.perform(.hook);p.perform(.drive(1))
    case "ramp":
        p.perform(.launch(0.25));p.perform(.launch(0.25))
        precondition(p.flags.count == 1 && !p.done)
        p.perform(.launch(0.95))
    case "studio":
        p.perform(.capture)
        precondition(!p.done)
        p.perform(.draw(DrawingPoint(x:0.4,y:0.5,ink:1,stamp:false)))
        p.perform(.capture)
    case "light","garage":
        for i in 0..<p.count {p.perform(.place(i))}
    case "bridge","wheels","crossing","picnic":
        for i in 0..<p.count { p.perform(.place(i));p.perform(.place(i)) }
        p.perform(.drive(0.25));precondition(!p.done)
        p.perform(.drive(1))
        if toy.station == "picnic" {
            precondition(!p.done);p.perform(.unload)
            if p.seed {p.perform(.water);precondition(!p.done);p.perform(.plant)}
        }
    default: fatalError(toy.id)
    }
    precondition(p.done && p.line == "success",toy.id)
    let final = p;p.perform(.drive(0));precondition(p == final)
}
var paintCount = 0
for car in library.cars {
    for side in ["front-left","side","top"]{checkFile(car.id+"-"+side+".webp")}
    audio(car.audio);audio(car.typeAudio)
    let (model,_) = try ModelData.load(car.id,from:folder)
    precondition(model.contacts.count == 4)
    if model.parts.contains(where:{$0.paint}) {paintCount += 1}
}
for toy in library.toys {audio("toy-"+toy.id);checkFile(toy.cover+".webp");exercise(toy)}
for book in library.books {
    checkFile(book.cover+".webp")
    for (i,frame) in book.frames.enumerated(){
        checkFile(frame.art+".webp");audio("reader-\(book.id)-\(i)")
    }
    var r = Reading()
    for c in book.choices {
        checkFile(c.result.art+".webp")
        audio("branch-"+book.id+"-"+c.id)
        r.choose(c)
        precondition(!r.ended(book))
        audio(r.narration(book))
        for part in ["intro","progress","success"] {audio("scene-\(book.id)-\(c.id)-\(part)")}
        exercise(library.toys.first{$0.id == c.activity}!,c)
        r.finish(c);precondition(r.ended(book))
        audio(r.narration(book))
        let saved = try JSONDecoder().decode(Reading.self,from:JSONEncoder().encode(r))
        precondition(saved == r)
        r.back();precondition(!r.ended(book) && r.page == 2)
    }
}
print("Passed \(library.cars.count) cars (\(paintCount) paintable), \(library.toys.count) toys, \(library.books.count*2) story paths.")

// A child must fix the distribution, including taking away a leftover apple.
var picnic = Picnic(.fruit)
picnic.change(1)
picnic.share()
precondition(picnic.prompt == ["few"] && !picnic.readyForNext)
picnic.next()
precondition(picnic.step == 0)
picnic.change(1)
picnic.share()
picnic.next()
precondition(picnic.apples == 2 && picnic.ducks == 3)
picnic.change(1)
picnic.share()
picnic.next()
picnic.share()
precondition(picnic.prompt == ["extra"] && !picnic.completed)
picnic.change(-1)
picnic.share()
precondition(picnic.completed)
picnic.next()
precondition(picnic.chapter == .balloons && Set(picnic.order).count == 3)
for step in 0..<3 {
    let correct = picnic.target!
    let other = picnic.choices.first { $0 != correct }!
    let feedback = picnic.choose(other)
    precondition(picnic.step == step && picnic.reveal && feedback.last == correct.cue)
    _ = picnic.choose(correct)
    precondition(picnic.step == step+1)
}
picnic.next()
precondition(picnic.chapter == .hill)
for first in Picnic.Start.allCases {
    var hill = Picnic(.hill)
    _ = hill.parked(first)
    precondition(hill.parked(first).isEmpty && hill.flags.count == 1)
    _ = hill.parked(first == .low ? .high:.low)
    precondition(hill.predicting && !hill.completed)
    precondition(hill.parked(.low) == ["short"] && !hill.completed)
    _ = hill.parked(.high)
    precondition(hill.completed)
    let path = RampPath(first), coordinates = path.positions()
    precondition(abs(coordinates.last! - path.end) < 0.0001)
    precondition(zip(coordinates,coordinates.dropFirst()).allSatisfy { $0 <= $1 })
}
precondition(RampPath(.low).end < RampPath.destination && RampPath(.high).end > RampPath.destination)
let sounds = folder.deletingLastPathComponent().appendingPathComponent("Sounds")
let lines = try JSONDecoder().decode([String:String].self,from:Data(contentsOf:sounds.appendingPathComponent("lines.json")))
for name in lines.keys {
    for prefix in name.hasPrefix("en-") ? [""] : ["serena-","vivian-"] {
        let clip = try Data(contentsOf:sounds.appendingPathComponent(prefix+name+".m4a"))
        precondition(clip.count > 1000 && String(data:clip[4..<8],encoding:.ascii) == "ftyp")
    }
}
let oldProfile = try JSONDecoder().decode(Profile.self, from:Data(#"{"current":"CAR01","favorites":["CAR01"],"male":false,"sound":true,"quietMotion":false,"readings":{},"visited":[],"pictures":{},"colors":{"CAR01":123}}"#.utf8))
precondition(oldProfile.colors["CAR01"] == 123 && oldProfile.favorites.contains("CAR01") && oldProfile.finishes == nil)
print("Passed sharing, English listening, ramp comparisons, offline voices and profile migration.")

// Legacy libraries remain readable. For the new format verify every shared
// placement, index and texture reference, not just the first car in the garage.
if FileManager.default.fileExists(atPath:folder.appendingPathComponent("street.json").path) {
    let (street,bytes) = try StreetData.load(from:folder)
    let keys = Set(street.layout.map { $0.part })
    precondition(keys == Set(street.parts.keys))
    precondition(["home","wash","shop","sails","loop","tree","mud"].allSatisfy(keys.contains))
    precondition(street.layout.filter { $0.role == "rotor" }.count == 1)
    for mesh in street.parts.values {
        let offset = mesh.indices[0]
        let vertices = mesh.vertices[1] / 48
        for index in stride(from:offset,to:offset+mesh.indices[1],by:2) {
            precondition((Int(bytes[index]) + Int(bytes[index + 1]) * 256) < vertices)
        }
    }
    let total = street.layout.reduce(0) { $0 + street.parts[$1.part]!.indices[1] / 6 }
    precondition(total <= 100_000)
    var normals = 0, packed = 0, transforms = 0
    for car in library.cars {
        let (model,_) = try ModelData.load(car.id,from:folder)
        if model.parts.contains(where:{$0.normalMap != nil}) { normals += 1 }
        if model.parts.contains(where:{$0.surfaceMap != nil}) { packed += 1 }
        if model.parts.contains(where:{$0.extraUV != nil}) { transforms += 1 }
        for part in model.parts {
            precondition((0...1).contains(part.roughness ?? -1))
            precondition((0...1).contains(part.metalness ?? -1))
            precondition((part.normalMap == nil) == (part.tangents == nil))
        }
    }
    precondition(normals >= 53 && packed >= 31 && transforms >= 11)
    print("Street: \(keys.count) meshes, \(street.layout.count) placements, \(total) triangles. Vehicle maps: \(normals) normal, \(packed) packed, \(transforms) additional UV.")
}
