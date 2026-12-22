import Foundation

/// A story has no timeout, score, or automatic pass. The next part depends on what the child did.
struct Picnic: Equatable {
  enum Chapter: String, CaseIterable {
    case fruit = "分苹果"
    case balloons = "找气球"
    case hill = "送蛋糕"
    var next: Chapter? {
      switch self {
      case .fruit: return .balloons
      case .balloons: return .hill
      case .hill: return nil
      }
    }
  }
  enum Tint: String, CaseIterable {
    case red, blue, yellow
    var rgb: Int {
      switch self {
      case .red: return 0xFF393D
      case .blue: return 0x207DFF
      case .yellow: return 0xFFD11E
      }
    }
    var chinese: String {
      switch self {
      case .red: return "红色"
      case .blue: return "蓝色"
      case .yellow: return "黄色"
      }
    }
    var cue: String { "en-" + rawValue }
    var spokenName: String { "en-name" + rawValue.capitalized }
  }
  enum Start: String, CaseIterable {
    case low = "低处"
    case high = "高处"
    var x: Double { self == .low ? -2.8 : -5.6 }
    var color: Int { self == .low ? 0x2875D5 : 0xED6344 }
  }

  var chapter: Chapter?
  var step = 0
  var apples = 0
  var distributed = false
  var completed = false
  var order: [Tint] = []
  var choices: [Tint] = []
  var reveal = false
  var flags = Set<Start>()
  var last: Start?
  var wrong: Tint?
  var ducks: Int { step == 1 ? 3 : 2 }
  var target: Tint? { chapter == .balloons && !completed ? order[step] : nil }
  var predicting: Bool { flags.count == 2 }
  var startChoices: [Start] { Start.allCases.filter { predicting || !flags.contains($0) } }
  var prompt: [String] {
    switch chapter {
    case nil: return ["welcome"]
    case .fruit:
      if completed { return ["shared"] }
      if distributed {
        if apples != ducks { return [apples < ducks ? "few" : "extra"] }
        return [step == 0 ? "two" : "three"]
      }
      return [["apples"], ["more"], ["less"]][step]
    case .balloons:
      guard let target else { return ["party"] }
      if let wrong { return [wrong.spokenName, "retry", target.cue] }
      return step == 0 ? ["balloons", target.cue] : [target.cue]
    case .hill:
      if completed { return ["far", "birthday"] }
      if predicting { return last == .low ? ["short"] : ["predict"] }
      if let last { return [last == .high ? "tryLow" : "tryHigh"] }
      return ["ramp"]
    }
  }

  init(_ chapter: Chapter? = nil) {
    self.chapter = chapter
    if chapter == .balloons {
      order = Tint.allCases.shuffled()
      choices = Tint.allCases.shuffled()
    }
  }

  mutating func change(_ delta: Int) {
    guard chapter == .fruit, !completed, !readyForNext else { return }
    distributed = false
    apples = min(5, max(0, apples + delta))
  }

  var readyForNext: Bool { completed || (chapter == .fruit && distributed && apples == ducks) }

  mutating func share() {
    guard chapter == .fruit, !readyForNext else { return }
    distributed = true
    completed = step == 2 && apples == ducks
  }

  mutating func next() {
    guard readyForNext else { return }
    if completed {
      self = Picnic(chapter?.next)
      return
    }
    step += 1
    distributed = false
  }

  mutating func choose(_ color: Tint) -> [String] {
    guard let target else { return [] }
    if color != target {
      wrong = color
      reveal = true
      return prompt
    }
    wrong = nil
    reveal = false
    step += 1
    completed = step == order.count
    choices = Array(choices.dropFirst()) + Array(choices.prefix(1))
    return [color.spokenName, color.rawValue] + prompt
  }

  mutating func parked(_ origin: Picnic.Start) -> [String] {
    guard chapter == .hill, !completed, startChoices.contains(origin) else { return [] }
    let delivery = predicting
    flags.insert(origin)
    last = origin
    if !delivery && predicting { last = nil }
    if delivery {
      completed = RampPath(origin).end >= RampPath.destination
      if !completed { return ["short"] }
    }
    return prompt
  }
}

/// Same car, same track. Height becomes kinetic energy on the slope. The flat surface
/// then slows the car at constant deceleration. Both samples use the same parameters.
struct RampPath {
  static let destination = 4.8
  static let g = 9.8
  static let deceleration = 4.9
  static let grade = 0.085
  static func height(_ x: Double) -> Double { grade * pow(min(0, x), 2) }
  static func angle(_ x: Double) -> Double { atan(2 * grade * min(0, x)) }

  let origin: Picnic.Start
  var speed: Double { sqrt(2 * Self.g * Self.height(origin.x)) }
  var end: Double { speed * speed / (2 * Self.deceleration) }
  init(_ origin: Picnic.Start) { self.origin = origin }

  // Integrate along the curved ramp with small steps, independent of display refresh.
  func positions() -> [Double] {
    let dt = 1.0 / 60
    var x = origin.x
    var v = 0.0
    var result = [x]
    while x < 0 && result.count < 600 {
      let pitch = Self.angle(x)
      v -= Self.g * sin(pitch) * dt
      x = min(0, x + v * cos(pitch) * dt)
      result.append(x)
    }
    for frame in 1...Int(ceil(speed / Self.deceleration / dt)) {
      let t = min(speed / Self.deceleration, Double(frame) * dt)
      result.append(speed * t - 0.5 * Self.deceleration * t * t)
    }
    return result
  }
}
