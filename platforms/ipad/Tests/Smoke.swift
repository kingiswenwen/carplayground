import XCTest

@MainActor
final class GameCheck: XCTestCase {
    let app = XCUIApplication()

    private func shot(_ name: String) {
        let proof = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        proof.name = name
        proof.lifetime = .keepAlways
        add(proof)
    }

    private func tap(_ title: String, timeout: TimeInterval = 10) throws {
        let element = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", title)).firstMatch
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 8))
        guard element.waitForExistence(timeout: timeout) else {
            shot("missing-" + title)
            print("Available", app.debugDescription.prefix(4400))
            XCTFail("Missing " + title)
            throw NSError(domain: "No accessible control", code: 1)
        }
        let rect = element.frame
        print("valley",title,rect)
        let origin = app.coordinate(withNormalizedOffset: .zero)
        origin.withOffset(CGVector(dx: rect.midX, dy: rect.midY)).tap()
    }

    func testSharedGame() throws {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(zh-Hans)", "-AppleLocale", "zh_CN"]
        XCUIDevice.shared.orientation = .portrait
        app.launch()
        sleep(5)
        shot("home")
        try tap("开到溪边，让船过桥")
        sleep(4)
        try tap("暂停")
        try tap("重新玩")
        sleep(3)
        shot("creek")
        try tap("转动红轮，开桥或合桥")
        usleep(830000)
        shot("letting-boat-pass")
        sleep(3)
        try tap("转动红轮，开桥或合桥")
        usleep(950000)
        try tap("推车过桥或接小熊回家")
        sleep(4)
        shot("arrived")
        try tap("邀请小熊上车")
        sleep(1)
        shot("bear-on-board")
        try tap("推车过桥或接小熊回家")
        sleep(4)
        shot("back")
        try tap("暂停")
        try tap("小镇地图")
        sleep(4)
        shot("map")
        try tap("泡泡洗车房")
        sleep(3)
        try tap("暂停")
        try tap("重新玩")
        sleep(2)
        shot("wash")
        try tap("海绵，擦出泡沫")
        sleep(1)
        shot("foam")
        for _ in 0..<3 { try tap("海绵，擦出泡沫"); sleep(1) }
        shot("lathered")
        XCUIDevice.shared.orientation = .landscapeLeft
        sleep(2)
        try tap("旋转洗车台")
        sleep(1)
        shot("angled")
        try tap("花洒，冲洗车身")
        sleep(1)
        shot("rinsed")
        for _ in 0..<3 { try tap("花洒，冲洗车身"); sleep(1) }
        shot("clean")
        XCTAssertTrue(app.staticTexts["海绵擦过的十二处都冲干净了"].waitForExistence(timeout: 4))

        try tap("暂停")
        try tap("回到小镇")
        sleep(4)
        shot("wide")
        try tap("开到双门车库停车")
        sleep(3)
        try tap("暂停")
        try tap("重新玩")
        sleep(3)
        shot("parking")
        try tap("驾驶星星车")
        try tap("星星车棚")
        sleep(4)
        try tap("叶子车棚")
        try tap("驾驶叶子车")
        sleep(5)
        shot("parked")
        XCTAssertTrue(app.buttons["暂停"].exists)
        XCUIDevice.shared.orientation = .portrait
    }
}
