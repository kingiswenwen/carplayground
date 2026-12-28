import XCTest

@MainActor
final class GameCheck: XCTestCase {
  private let app = XCUIApplication()
  private let pause = "暂停"
  private let bridge = "开到溪边，让船过桥"
  private let parking = "开到双门车库停车"
  private let map = "打开路边小镇地图，去别的地方"

  private func shot(_ name: String) {
    let proof = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    proof.name = name
    proof.lifetime = .keepAlways
    add(proof)
  }

  private func find(_ title: String, timeout: TimeInterval = 60) throws -> XCUIElement {
    let element = app.descendants(matching: .any)
      .matching(NSPredicate(format: "label == %@", title)).firstMatch
    guard element.waitForExistence(timeout: timeout) else {
      shot("missing-" + title)
      XCTFail("没有找到当前场景的控件或结果 " + title)
      throw NSError(domain: "GameCheck", code: 1)
    }
    return element
  }

  // These accessibility targets track the projected scene geometry.
  // Tap the real WKWebView coordinate so the game's hit test is exercised.
  private func tap(_ title: String) throws {
    let target = try find(title)
    // A restored map rebuilds its projected touch targets. If the old element
    // disappeared between discovery and the geometry read, resolve the new
    // frame before sending the single touch. Never repeat an action.
    let rect: CGRect
    if let current = try? target.snapshot() {
      rect = current.frame
    } else {
      rect = try find(title).snapshot().frame
    }
    XCTAssertFalse(rect.isEmpty, title)
    let point = CGPoint(x: rect.midX, y: rect.midY)
    XCTAssertTrue(app.frame.contains(point), title)
    let origin = app.coordinate(withNormalizedOffset: .zero)
    origin.withOffset(CGVector(dx: point.x, dy: point.y)).tap()
  }

  private func launch(drive: Bool = true) throws {
    continueAfterFailure = false
    app.launchArguments = ["-AppleLanguages", "(zh-Hans)", "-AppleLocale", "zh_CN"]
    XCUIDevice.shared.orientation = .portrait
    app.launch()
    XCTAssertTrue(app.wait(for: .runningForeground, timeout: 30))
    _ = try find("出发去小镇", timeout: 90)
    _ = try find("挑一辆车")
    XCTAssertFalse(app.buttons[bridge].exists)
    shot("arrival")
    if !drive { return }
    try tap("出发去小镇")
    _ = try find(bridge, timeout: 90)
    _ = try find(parking)
    _ = try find(map)
    shot("valley-home")
  }

  private func replay(_ control: String) throws {
    _ = try find(control)
    try tap(pause)
    try tap("重新玩")
    _ = try find(control)
  }

  private func expectCount(_ count: Int) throws {
    let number = String(count)
    let text = app.staticTexts.matching(NSPredicate(format: "label == %@", number + " 款可选车型"))
      .firstMatch
    if !text.waitForExistence(timeout: 12) {
      print(app.debugDescription.suffix(10000))
      XCTFail("车型数与预期不符，预期为 " + number)
    }
  }

  func testPictureCluesAndVoicePicker() throws {
    try launch(drive: false)
    try tap("故事绘本和故事接龙")
    _ = try find("小镇绘本架")
    _ = try find("暖暖")
    _ = try find("福叔叔")
    try tap("薇薇")
    shot("books")
    try find("追上那只风筝").tap()
    try find("看图找一找").tap()
    try find("给个提示").tap()
    try tap("红风筝")
    _ = try find("再找一个")
    shot("found-kite")
    try find("下一幕").tap()
    _ = try find("转动路块")
    _ = try find("铺三块桥板")
  }

  func testVehicleCatalogue() throws {
    try launch(drive: false)
    try tap("挑一辆车")
    // The buttons are static controls. Wait for the initial model to finish
    // drawing and ask XCTest to hit the button, not a cached screen coordinate.
    _ = try find("放大车模", timeout: 90)
    _ = try find("换辆车")
    let next = try find("下一辆车")
    XCTAssertTrue(next.isHittable)
    next.tap()
    _ = try find("听车名")
    _ = try find("放大车模")
    shot("turntable")
    let picker = try find("换辆车")
    picker.tap()
    try expectCount(68)
    try find("新收录").tap()
    try expectCount(12)
    let firstNew = try find("选择 庞蒂亚克 Bonneville，有独立立体模型")
    shot("new-cars")
    firstNew.tap()
    _ = try find("听车身类型：双门轿跑车")
    _ = try find("放大车模")
    shot("new-coupe")
    try find("换辆车").tap()
    try expectCount(12)
    try find("清除筛选").tap()
    try expectCount(68)
    shot("catalogue-restored")
    // A horizontal gesture turns the miniature without selecting it or
    // leaving the shelf. An ordinary tap must still open the large model.
    let card = try find("选择 兰博基尼 Revuelto，有独立立体模型")
    let start = card.coordinate(withNormalizedOffset: CGVector(dx: 0.73, dy: 0.38))
    let end = card.coordinate(withNormalizedOffset: CGVector(dx: 0.24, dy: 0.38))
    start.press(forDuration: 0.25, thenDragTo: end)
    try expectCount(68)
    let control = try find("新收录")
    XCTAssertTrue(app.frame.intersects(control.frame))
    shot("gallery-bay")
    card.tap()
    _ = try find("放大车模")
    _ = try find("听车名")
    let color = try find("打开车漆盒")
    color.tap()
    try tap("立体车试蓝色")
    shot("motor-sample")
  }

  func testBridgeAndPassenger() throws {
    try launch()
    let wheel = "转动红轮，开桥或合桥"
    let car = "推车过桥或接小熊回家"
    try tap(bridge)
    try replay(wheel)
    try tap(wheel)
    _ = try find("船过去了，桥可以放下了")
    try tap(wheel)
    sleep(1)
    try tap(car)
    _ = try find("小车通过了开合桥")
    try tap("邀请小熊上车")
    _ = try find("小熊已经上车，可以回家了")
    shot("bear-on-board")
    try tap(car)
    _ = try find("小熊到家了")
    try replay(wheel)
    _ = try find("邀请小熊上车")
    shot("bridge-replayed")
  }

  func testHandWashAndParking() throws {
    try launch()
    try tap(map)
    _ = try find("泡泡洗车房", timeout: 90)
    shot("harbour-map")
    try tap("泡泡洗车房")
    let sponge = "海绵，擦出泡沫"
    let shower = "花洒，冲洗车身"
    try replay(sponge)
    for _ in 0..<4 {
      try tap(sponge)
      sleep(1)
    }
    _ = try find("揉出泡沫了")
    shot("lathered")
    XCUIDevice.shared.orientation = .landscapeLeft
    defer { XCUIDevice.shared.orientation = .portrait }
    try tap("旋转洗车台")
    sleep(1)
    for _ in 0..<4 {
      try tap(shower)
      sleep(1)
    }
    try tap("毛巾擦干")
    _ = try find("小车冲干净，也擦干了")
    shot("clean")
    try tap(pause)
    try tap("回到小镇")
    try tap("出发去小镇")
    try tap(parking)
    try replay("驾驶星星车")
    try tap("驾驶星星车")
    try tap("星星车棚")
    _ = try find("前轮抵到挡轮块了")
    try tap("叶子车棚")
    try tap("驾驶叶子车")
    _ = try find("两辆车都已入库")
    shot("parked")
  }
}
