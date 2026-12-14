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
