import Foundation

struct Car: Decodable, Identifiable {
    struct Wheel: Decodable { let x,y,r: Double }
    let id,name,brand,model,audio,typeAudio,body,fact,reference: String
    let author,url,license,licenseUrl,modifications: String
    let wheels: [Wheel]
    func matches(_ query: String) -> Bool {
        let key = query.trimmingCharacters(in: .whitespacesAndNewlines)
        return key.isEmpty || [name, brand, model, body, id].contains { $0.localizedCaseInsensitiveContains(key) }
    }
}
struct Toy: Decodable, Identifiable, Equatable {
    let id,station,title,invitation,cover: String
}
struct Frame: Decodable { let title,text,art: String }
struct Branch: Decodable, Identifiable {
    struct Lines: Decodable { let intro,progress,success: String }
    let id,label,activity,ending,playLabel: String
    let result: Frame
    let play: Lines
    let toy: String?
}
struct Book: Decodable, Identifiable {
    let id,title,cover,invitation: String
    let frames: [Frame]
    let choices: [Branch]
}
struct Library: Decodable {
    let release: String
    let cars: [Car]
    let books: [Book]
    let toys: [Toy]
    static func read(from directory: URL) throws -> Library {
        let data = try Data(contentsOf: directory.appendingPathComponent("library.json"))
        let library = try JSONDecoder().decode(Self.self, from: data)
        let ids = Set(library.toys.map(\.id))
        guard !library.cars.isEmpty, library.cars.allSatisfy({$0.wheels.count == 2}),
              library.books.allSatisfy({book in
                book.frames.count == 4 && book.choices.count == 2 &&
                book.choices.allSatisfy { ids.contains($0.activity) }
              }) else { throw CocoaError(.fileReadCorruptFile) }
        return library
    }
}

struct Reading: Codable, Equatable {
    var page = 0
    var choice: String?
    var completed: String?
    func branch(_ book: Book) -> Branch? { book.choices.first { $0.id == choice } }
    func ended(_ book: Book) -> Bool { page == 3 && branch(book) != nil && choice == completed }
    func frame(_ book: Book) -> Frame {
        if page == 2, let branch = branch(book) { return branch.result }
        return book.frames[page]
    }
    func narration(_ book: Book) -> String {
        if ended(book), let choice { return "scene-\(book.id)-\(choice)-ending" }
        let part = page == 2 ? branch(book)?.id ?? "2" : String(page)
        return "reader-\(book.id)-\(part)"
    }
    mutating func choose(_ branch: Branch) { choice = branch.id; completed = nil; page = 2 }
    mutating func finish(_ branch: Branch) {
        guard page == 2, choice == branch.id else { return }
        completed = branch.id
        page = 3
    }
    mutating func back() {
        page = max(0,page-1)
        if page < 3 { completed = nil }
        if page < 2 { choice = nil }
    }
}
struct DrawingPoint: Codable, Equatable {
    let x,y: Double
    let ink: Int
    let stamp: Bool
}
enum PaintFinish: String, Codable, CaseIterable {
    case gloss = "亮面", matte = "哑光", metallic = "金属漆"
}

struct Profile: Codable {
    var finishes: [String: PaintFinish]?
    var spokenHints: Bool?
    var narrator: String?
    var current = "CAR01"
    var favorites = Set<String>()
    var male = false
    var sound = true
    var quietMotion = false
    var readings = [String:Reading]()
    var visited = Set<String>()
    var pictures = [String:[DrawingPoint]]()
    var colors = [String:Int]()
    mutating func normalize(_ library: Library) {
        if !library.cars.contains(where: { $0.id == current }) { current = library.cars[0].id }
        for book in library.books {
            if let r = readings[book.id],
               !(0...3).contains(r.page) || (r.page == 2 && r.branch(book) == nil) {
                readings[book.id] = Reading()
            }
        }
    }
}

struct ModelData: Decodable {
    struct Part: Decodable {
        let vertices,indices: [Int]
        let floats,color: Int
        let wide,paint: Bool
        let texture: String?
        let opacity,shine: Double
        // v1 offline libraries have only diffuse texture and gloss.
        let roughness,metalness,normalScale: Double?
        let normalMap,surfaceMap: String?
        let normalUV,surfaceUV: Int?
        let tint: Bool?
        let extraUV: [[Int]]?
        let tangents: [Int]?
    }
    let parts:[Part], images:[String:[Int]], size:[Double], contacts:[[Double]]
    static func load(_ id:String, from directory:URL) throws -> (ModelData,Data) {
        let header = try Data(contentsOf:directory.appendingPathComponent(id+".json"))
        let model = try JSONDecoder().decode(ModelData.self,from:header)
        let blob = try Data(contentsOf:directory.appendingPathComponent(id+".bin"), options:.mappedIfSafe)
        func valid(_ range:[Int])->Bool {
            range.count == 2 && range[0] >= 0 && range[1] > 0 && range[0] <= blob.count-range[1]
        }
        guard model.size.count == 3, !model.parts.isEmpty,
              model.contacts.allSatisfy({$0.count == 2}),model.images.values.allSatisfy(valid),
              model.parts.allSatisfy({p in
                  guard [8,12].contains(p.floats), valid(p.vertices), valid(p.indices),
                        p.vertices[1] % (4*p.floats) == 0, p.indices[1] % (p.wide ? 12:6) == 0
                  else { return false }
                  let n = p.vertices[1] / (4*p.floats)
                  let uv = p.extraUV ?? []
                  return uv.count <= 2 && uv.allSatisfy { valid($0) && $0[1] == n*8 }
                    && [p.normalUV,p.surfaceUV].compactMap { $0 }.allSatisfy { (0...uv.count).contains($0) }
                    && [p.texture,p.normalMap,p.surfaceMap].compactMap { $0 }.allSatisfy { model.images[$0] != nil }
                    && (p.tangents.map { valid($0) && $0[1] == n*4 } ?? (p.normalMap == nil))
              }) else {throw CocoaError(.fileReadCorruptFile)}
        return (model,blob)
    }
}

/// Optional in early offline libraries. Ill-formed scenery falls back to the
/// procedural village without affecting the selected vehicle or story.
struct StreetData: Decodable {
    struct Part: Decodable {
        let vertices, indices: [Int]
        let roughness, metalness: Double
        let textured: Bool
    }
    struct Placement: Decodable {
        let part, role: String
        let position, rotation, scale: [Float]
    }
    let parts: [String:Part]
    let layout: [Placement]
    let atlas: [Int]
    let sha256: String

    static func load(from folder: URL) throws -> (StreetData,Data) {
        let header = try Data(contentsOf:folder.appendingPathComponent("street.json"))
        let street = try JSONDecoder().decode(StreetData.self,from:header)
        let data = try Data(contentsOf:folder.appendingPathComponent("street.bin"),options:.mappedIfSafe)
        func valid(_ r: [Int]) -> Bool {
            r.count == 2 && r[0] >= 0 && r[1] > 0 && r[0] <= data.count-r[1]
        }
        guard valid(street.atlas), street.sha256.count == 64,
              street.layout.contains(where: { $0.role == "rotor" }),
              street.layout.allSatisfy({ p in
                p.position.count == 3 && p.rotation.count == 4 && p.scale.count == 3
                  && street.parts[p.part] != nil
              }), street.parts.values.allSatisfy({ p in
                valid(p.vertices) && valid(p.indices) && p.vertices[1] % 48 == 0 && p.indices[1] % 6 == 0
              }) else { throw CocoaError(.fileReadCorruptFile) }
        return (street,data)
    }
}
