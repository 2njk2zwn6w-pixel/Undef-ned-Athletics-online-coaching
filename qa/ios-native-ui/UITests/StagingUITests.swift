import XCTest

final class StagingUITests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.undefinedathletics.coaching.staging")
    override func setUpWithError() throws { continueAfterFailure = false; app.launch(); XCTAssertTrue(app.wait(for:.runningForeground, timeout:45)) }
    private func e(_ id: String) -> XCUIElement { app.descendants(matching:.any).matching(identifier:id).firstMatch }
    private func tapID(_ id: String) {
        let target=e(id); XCTAssertTrue(target.waitForExistence(timeout:30),"Missing "+id)
        if !target.isHittable { app.swipeUp() }
        XCTAssertTrue(target.isHittable);target.tap()
    }
    private func label(_ id:String,_ text:String) {
        let target=e(id);XCTAssertTrue(target.waitForExistence(timeout:30))
        XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"label == %@",text),object:target)],timeout:30),.completed)
    }
    private func command(_ text:String) {
        tapID("voice-open")
        let example=app.buttons.matching(NSPredicate(format:"label == %@",text)).firstMatch
        XCTAssertTrue(example.waitForExistence(timeout:20))
        if !example.isHittable { app.swipeUp() }
        example.tap()
        tapID("voice-run")
    }
    func testBilingualCommandsAndPersistence() throws {
        tapID("language-switch");label("tab-catalog","Exercises")
        tapID("tab-catalog");label("catalog-count","680 exercises")
        command("Search for Barbell Squat")
        XCTAssertTrue(e("catalog-favorite-barbell-squat").waitForExistence(timeout:30))
        tapID("catalog-clear-search");label("catalog-count","680 exercises")
        command("Start 60 seconds");label("timer-status","Timer running")
        command("Reset timer");label("timer-clock","01:00")
        app.terminate();app.launch();label("tab-catalog","Exercises")
        tapID("language-switch");label("tab-catalog","Hareketler")
        let a=XCTAttachment(screenshot:XCUIScreen.main.screenshot());a.lifetime = .keepAlways;add(a)
        print("PASS bilingual state, typed command dispatch, timer reset and persistence")
    }
}
