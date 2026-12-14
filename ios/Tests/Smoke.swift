import XCTest

final class CarTownSmoke: XCTestCase {
    private let app = XCUIApplication()
    private func record(_ name:String){
        let shot = XCTAttachment(screenshot:XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    @MainActor
    func testTown() throws {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages","(zh-Hans)","-AppleLocale","zh_CN"]
        app.launch()
        XCUIDevice.shared.orientation = .portrait
        func press(_ name:String) {
            let match = app.descendants(matching:.any).matching(NSPredicate(format:"label == %@",name)).firstMatch
            XCTAssertTrue(match.waitForExistence(timeout:14),name)
            match.tap()
        }
        XCTAssertTrue(app.buttons["泡泡洗车房"].waitForExistence(timeout:30))
        record("town")
        press("泡泡洗车房")
        press("拿海绵擦泥巴")
        record("wash")
        press("拿花洒冲泡泡")
        press("完成")
        XCUIDevice.shared.orientation = .landscapeLeft
        press("车库")
        record("cars")
        press("兰博基尼 Revuelto")
        let model = app.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH '立体汽车'")).firstMatch
        XCTAssertTrue(model.waitForExistence(timeout:30))
        sleep(2)
        record("model")
        model.swipeLeft()
        press("收藏")
        press("关闭")
        press("绘本")
        press("追上那只风筝")
        press("下一幕")
        press("跟着红飘带")
        record("story")
        press("把断开的路接好")
        press("转动路块")
        press("推车出发")
        press("继续故事")
        XCTAssertTrue(app.buttons["回书架"].waitForExistence(timeout:12))
        record("ending")
    }
}
