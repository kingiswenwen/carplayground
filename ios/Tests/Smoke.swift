import XCTest

final class CarTownSmoke: XCTestCase {
  private let app = XCUIApplication()
  private func record(_ name: String) {
    let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    shot.name = name
    shot.lifetime = .keepAlways
    add(shot)
  }

  @MainActor
  private func press(_ name: String) {
    let target = app.buttons[name].firstMatch
    XCTAssertTrue(target.waitForExistence(timeout: 15), name)
    target.tap()
  }

  @MainActor
  private func launch() {
    continueAfterFailure = false
    app.launchArguments = ["-AppleLanguages", "(zh-Hans)", "-AppleLocale", "zh_CN"]
    app.launch()
    XCUIDevice.shared.orientation = .portrait
    XCTAssertTrue(app.buttons["分苹果"].waitForExistence(timeout: 30))
  }

  @MainActor
  func testPicnic() {
    launch()
    record("welcome")
    press("分苹果")
    record("fruit")
    press("点小车拿苹果")
    press("点盘子分苹果")
    XCTAssertTrue(app.staticTexts["还有空盘子"].waitForExistence(timeout: 4))
    record("few")
    press("添一个")
    press("分给小鸭")
    press("下一幕")
    press("添一个")
    press("分给小鸭")
    sleep(1)
    record("add")
    press("下一幕")
    press("分给小鸭")
    XCTAssertTrue(app.staticTexts["篮子里还有哦"].waitForExistence(timeout: 4))
    record("extra")
    press("送回苹果")
    press("分给小鸭")
    sleep(1)
    record("subtract")
    press("下一幕")
    let tints = ["Red": "红色气球", "Blue": "蓝色气球", "Yellow": "黄色气球"]
    for i in 0..<3 {
      let label = app.staticTexts.matching(NSPredicate(format: "label IN %@", Array(tints.keys)))
        .firstMatch
      XCTAssertTrue(label.waitForExistence(timeout: 6))
      guard let correct = tints[label.label] else { return XCTFail("Missing color cue") }
      if i == 0 {
        record("listen")
        press(correct == "红色气球" ? "蓝色气球" : "红色气球")
        record("hint")
      }
      press(correct)
      sleep(1)
    }
    record("decorated")
    press("下一幕")
    sleep(1)
    record("portrait")
    XCUIDevice.shared.orientation = .landscapeLeft
    record("hill")
    press("低处出发")
    XCTAssertTrue(app.staticTexts["再试试高处"].waitForExistence(timeout: 7))
    record("low")
    press("高处出发")
    XCTAssertTrue(app.staticTexts["哪边滑得远？"].waitForExistence(timeout: 8))
    record("compare")
    press("低处出发")
    sleep(3)
    XCTAssertFalse(app.buttons["回到首页"].exists)
    press("高处出发")
    XCTAssertTrue(app.buttons["回到首页"].waitForExistence(timeout: 8))
    record("birthday")
    press("回到首页")
    XCUIDevice.shared.orientation = .portrait
  }

  @MainActor
  func testRampRotation() {
    launch()
    press("送蛋糕")
    sleep(1)
    record("portrait")
    XCUIDevice.shared.orientation = .landscapeLeft
    sleep(1)
    record("hill")
    press("高处出发")
    XCTAssertTrue(app.staticTexts["再试试低处"].waitForExistence(timeout:8))
    press("低处出发")
    XCTAssertTrue(app.staticTexts["哪边滑得远？"].waitForExistence(timeout:8))
    record("compare")
    XCUIDevice.shared.orientation = .portrait
    press("高处出发")
    XCTAssertTrue(app.buttons["回到首页"].waitForExistence(timeout:8))
    record("birthday")
    press("回到首页")
  }

  @MainActor
  func testControls() {
    launch()
    press("我的小镇")
    press("明亮 · Vivian")
    press("试听故事和英语")
    press("轻快 · Serena")
    record("voices")
    press("完成")
    press("送蛋糕")
    press("静音")
    press("高处出发")
    press("回小镇")
    press("找气球")
    press("开启声音")
    press("回小镇")
    press("车库")
    press("保时捷 911 GT3 RS")
    press("开这辆车去玩")
    XCTAssertTrue(app.buttons["找气球"].waitForExistence(timeout: 15))
    record("car2")
    press("车库")
    press("兰博基尼 Revuelto")
    press("开这辆车去玩")
  }

  @MainActor
  func testGarage() {
    launch()
    press("车库")
    press("兰博基尼 Revuelto")
    let model = app.descendants(matching: .any).matching(
      NSPredicate(format: "label BEGINSWITH '立体汽车'")
    ).firstMatch
    XCTAssertTrue(model.waitForExistence(timeout: 30))
    model.swipeLeft()
    press("红色")
    record("palette")
    let hue = app.descendants(matching: .any).matching(NSPredicate(format: "label == '色相'"))
      .firstMatch
    XCTAssertTrue(hue.exists)
    hue.coordinate(withNormalizedOffset: CGVector(dx: 0.56, dy: 0.5)).tap()
    press("金属漆")
    record("paint")
    if !app.buttons["取消收藏"].exists { press("收藏") }
    press("开这辆车去玩")
    XCTAssertTrue(app.buttons["分苹果"].waitForExistence(timeout: 12))
    record("custom")
    app.terminate()
    launch()
    press("车库")
    press("兰博基尼 Revuelto")
    XCTAssertTrue(app.buttons["取消收藏"].waitForExistence(timeout: 12))
    XCTAssertTrue(app.buttons["金属漆"].waitForExistence(timeout: 12))
    XCTAssertTrue(app.buttons["金属漆"].isSelected)
    press("原车颜色")
    press("取消收藏")
    press("开这辆车去玩")
  }
}
