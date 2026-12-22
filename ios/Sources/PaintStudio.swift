import SwiftUI

struct PaintStudio: View {
  @EnvironmentObject private var town: Town
  let id: String
  let original: Int
  @State private var hue = 0.0
  @State private var saturation = 0.0
  @State private var brightness = 0.0
  @State private var hex = ""
  @State private var finish = PaintFinish.gloss
  @FocusState private var editing: Bool

  private let palette = [
    0xF44541, 0xFF8427, 0xFFCB15, 0x36C772, 0x2381FF, 0x9558F3, 0xFF69A5, 0xFFFDF4,
  ]
  private var rgb: Int { town.profile.colors[id] ?? original }

  var body: some View {
    VStack(spacing: 6) {
      HStack(spacing: 1) {
        ForEach(palette.indices, id: \.self) { i in
          Button {
            load(palette[i])
            commit(palette[i])
          } label: {
            Circle().fill(Color(uiColor: UIColor(rgb: palette[i])))
              .overlay(Circle().stroke(.primary.opacity(0.12)))
              .overlay {
                if rgb == palette[i] {
                  Image(systemName: "checkmark").bold().foregroundStyle(.white).shadow(radius: 2)
                }
              }
              .frame(maxWidth: 38, maxHeight: 38)
              .frame(maxWidth: .infinity, minHeight: 44)
          }.accessibilityLabel(["红色", "橙色", "黄色", "绿色", "蓝色", "紫色", "粉色", "白色"][i])
        }
      }
      PaintStrip(
        label: "色相", icon: "paintpalette.fill", value: $hue,
        colors: (0...12).map { Color(hue: Double($0) / 12, saturation: 1, brightness: 1) })
      PaintStrip(
        label: "饱和度", icon: "drop.fill", value: $saturation,
        colors: [.white, Color(hue: hue, saturation: 1, brightness: 1)])
      PaintStrip(
        label: "亮度", icon: "sun.max.fill", value: $brightness,
        colors: [.black, Color(hue: hue, saturation: saturation, brightness: 1)])
      Picker("漆面", selection: $finish) {
        ForEach(PaintFinish.allCases, id: \.self) { Text($0.rawValue).tag($0) }
      }.pickerStyle(.segmented).onChange(of: finish) { _, _ in commit(rgb) }
      HStack {
        Circle().fill(Color(uiColor: UIColor(rgb: rgb))).frame(width: 28, height: 28)
        TextField("#RRGGBB", text: $hex).font(.body.monospaced()).focused($editing)
          .textInputAutocapitalization(.characters).autocorrectionDisabled()
          .keyboardType(.asciiCapable).submitLabel(.done).accessibilityLabel("颜色代码")
          .onSubmit { acceptHex() }
          .onChange(of: editing) { _, active in if !active { acceptHex() } }
        Button("原色", systemImage: "arrow.uturn.backward") {
          editing = false
          town.profile.colors[id] = nil
          town.profile.finishes?[id] = nil
          finish = .gloss
          load(original)
        }.frame(minHeight: 44).accessibilityLabel("原车颜色")
      }
    }
    .onAppear {
      finish = town.profile.finishes?[id] ?? .gloss
      load(rgb)
    }
    .onChange(of: [hue, saturation, brightness]) { _, _ in
      var r = CGFloat.zero
      var g = CGFloat.zero
      var b = CGFloat.zero
      UIColor(hue: hue, saturation: saturation, brightness: brightness, alpha: 1)
        .getRed(&r, green: &g, blue: &b, alpha: nil)
      let value =
        Int((r * 255).rounded()) << 16 | Int((g * 255).rounded()) << 8 | Int((b * 255).rounded())
      if value != rgb { commit(value) }
    }
  }

  private func acceptHex() {
    let digits = hex.hasPrefix("#") ? String(hex.dropFirst()) : hex
    if digits.count == 6, digits.allSatisfy(\.isHexDigit), let value = Int(digits, radix: 16),
      value != rgb
    {
      load(value)
      commit(value)
    } else {
      hex = String(format: "#%06X", rgb)
    }
  }

  private func load(_ value: Int) {
    var h = CGFloat.zero
    var s = CGFloat.zero
    var b = CGFloat.zero
    UIColor(rgb: value).getHue(&h, saturation: &s, brightness: &b, alpha: nil)
    if s > 0 { hue = h }
    saturation = s
    brightness = b
    hex = String(format: "#%06X", value)
  }

  private func commit(_ value: Int) {
    if value == original && finish == .gloss && town.profile.colors[id] == nil { return }
    var next = town.profile
    next.colors[id] = value
    if next.finishes == nil { next.finishes = [:] }
    next.finishes?[id] = finish
    town.profile = next
    hex = String(format: "#%06X", value)
  }
}

private struct PaintStrip: View {
  let label: String
  let icon: String
  @Binding var value: Double
  let colors: [Color]
  var body: some View {
    HStack {
      Image(systemName: icon).frame(width: 26).foregroundStyle(.secondary)
      GeometryReader { bounds in
        let travel = max(1, bounds.size.width - 28)
        Capsule().fill(LinearGradient(colors: colors, startPoint: .leading, endPoint: .trailing))
          .frame(height: 24)
          .overlay(alignment: .leading) {
            Circle().strokeBorder(.white, lineWidth: 4).frame(width: 28, height: 28)
              .shadow(color: .black.opacity(0.45), radius: 2).offset(x: value * travel)
          }
          .frame(height: 44).contentShape(Rectangle())
          .gesture(
            DragGesture(minimumDistance: 0).onChanged { v in
              value = min(1, max(0, (v.location.x - 14) / travel))
            })
      }.frame(height: 44)
    }
    .accessibilityElement().accessibilityLabel(label).accessibilityValue(
      value.formatted(.percent.precision(.fractionLength(0)))
    )
    .accessibilityAdjustableAction { direction in
      value = min(1, max(0, value + (direction == .increment ? 0.05 : -0.05)))
    }
  }
}
