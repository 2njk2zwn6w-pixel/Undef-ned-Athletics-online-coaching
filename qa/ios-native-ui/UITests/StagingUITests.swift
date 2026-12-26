import XCTest

final class StagingUITests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.undefinedathletics.coaching.staging")
    override func setUpWithError() throws { continueAfterFailure = false; app.launch(); XCTAssertTrue(app.wait(for:.runningForeground, timeout:45)) }
    private func e(_ id: String) -> XCUIElement { app.descendants(matching:.any).matching(identifier:id).firstMatch }
    private func tapID(_ id: String) {
        let target=e(id); XCTAssertTrue(target.waitForExistence(timeout:30),"Missing "+id)
        if !target.isEnabled { XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"enabled == true"),object:target)],timeout:30),.completed) }
        if !target.isHittable { app.swipeUp() }
        XCTAssertTrue(target.isHittable);target.tap()
    }
    private func label(_ id:String,_ text:String) {
        let target=e(id);XCTAssertTrue(target.waitForExistence(timeout:30))
        XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"label == %@",text),object:target)],timeout:30),.completed)
    }
    private func command(_ text:String) {
        tapID("voice-open")
        let map=["Open exercises":0,"Search for Barbell Squat":1,"Open favorites":2,"Start 60 seconds":3,"Reset timer":4,"Hareketleri aç":0,"Hareket ara Barbell Squat":1,"Favorilerimi aç":2]
        let example=e("voice-example-\(map[text] ?? -1)")
        XCTAssertTrue(example.waitForExistence(timeout:20))
        if !example.isHittable { app.swipeUp() }
        example.tap()
        tapID("voice-run")
    }
    func testMicrophoneFallback() throws {
        if e("tab-catalog").label == "Hareketler" { tapID("language-switch") }
        label("tab-catalog","Exercises")
        tapID("voice-open")
        tapID("voice-listen")
        let springboard=XCUIApplication(bundleIdentifier:"com.apple.springboard")
        let deny=springboard.buttons["Don’t Allow"]
        if deny.waitForExistence(timeout:5) { deny.tap() }
        let denyAscii=springboard.buttons["Don't Allow"]
        if denyAscii.exists { denyAscii.tap() }
        let fallback=app.staticTexts.containing(NSPredicate(format:"label CONTAINS %@", "Speech recognition is unavailable or permission was denied.")).firstMatch
        XCTAssertTrue(fallback.waitForExistence(timeout:30),"Simulator microphone denial or unavailable recognition must retain manual fallback")
        XCTAssertTrue(e("voice-command-input").exists)
        print("PASS microphone unavailable/denied fallback (no speech sample)")
        tapID("voice-example-0")
        tapID("voice-run")
        tapID("language-switch")
    }
    func testBilingualCommandsAndPersistence() throws {
        if e("tab-catalog").label == "Hareketler" { tapID("language-switch") };label("tab-catalog","Exercises")
        tapID("tab-catalog");label("catalog-count","680 exercises")
        command("Search for Barbell Squat")
        let search=e("catalog-search")
        XCTAssertTrue(search.waitForExistence(timeout:30))
        XCTAssertEqual(search.value as? String,"Barbell Squat")
        let favorite=e("catalog-favorite-barbell-squat")
        if !favorite.waitForExistence(timeout:8) { app.swipeUp() }
        XCTAssertTrue(favorite.waitForExistence(timeout:25),"Search result must expose its favorite action")
        tapID("catalog-favorite-barbell-squat")
        command("Open favorites")
        XCTAssertTrue(favorite.waitForExistence(timeout:25))
        tapID("catalog-all");label("catalog-count","680 exercises")
        command("Start 60 seconds");label("timer-status","Timer running")
        command("Reset timer");label("timer-clock","01:00")
        app.terminate();app.launch();label("tab-catalog","Exercises")
        tapID("language-switch");label("tab-catalog","Hareketler")
        command("Hareket ara Barbell Squat")
        XCTAssertEqual(e("catalog-search").value as? String,"Barbell Squat")
        let a=XCTAttachment(screenshot:XCUIScreen.main.screenshot());a.lifetime = .keepAlways;add(a)
        print("PASS bilingual state, typed command dispatch, timer reset and persistence")
    }
}

