import XCTest

final class StagingUITests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.undefinedathletics.coaching.staging")
    override func setUpWithError() throws {
        continueAfterFailure = false
        // The exact archive is freshly installed and cold-launched by simctl after the harness build.
        // Attach to the already running app instead of forcing a second cold launch.
        if app.state != .runningForeground { app.activate() }
        XCTAssertTrue(app.wait(for:.runningForeground, timeout:90))
        XCTAssertTrue(e("tab-catalog").waitForExistence(timeout:45))
    }
    private func e(_ id: String) -> XCUIElement { app.descendants(matching:.any).matching(identifier:id).firstMatch }
    private func tapID(_ id: String) {
        let target=e(id); XCTAssertTrue(target.waitForExistence(timeout:30),"Missing "+id)
        if !target.isEnabled { XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"enabled == true"),object:target)],timeout:30),.completed) }
        if !target.isHittable { app.swipeUp() }
        XCTAssertTrue(target.isHittable);target.tap()
    }
    private func label(_ id:String,_ text:String,timeout:TimeInterval = 30) {
        let target=e(id);XCTAssertTrue(target.waitForExistence(timeout:30))
        XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"label == %@",text),object:target)],timeout:timeout),.completed)
    }
    private func labelContains(_ id:String,_ text:String) {
        let target=e(id); XCTAssertTrue(target.waitForExistence(timeout:30))
        XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"label CONTAINS %@",text),object:target)],timeout:30),.completed)
    }
    private func value(_ id:String,_ expected:String) {
        let target=e(id); XCTAssertTrue(target.waitForExistence(timeout:30))
        XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"value ==[c] %@",expected),object:target)],timeout:30),.completed)
    }
    private func english() {
        if e("tab-catalog").label == "Hareketler" { tapID("language-switch") }
        label("tab-catalog","Exercises")
    }
    @discardableResult private func command(_ index:Int,_ example:String,waitForClose:Bool = true) -> Date {
        tapID("voice-open")
        label("voice-example-\(index)",example)
        tapID("voice-example-\(index)")
        value("voice-command-input",example)
        let submitted = Date()
        tapID("voice-run")
        if waitForClose { XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"exists == false"),object:e("voice-run"))],timeout:30),.completed) }
        return submitted
    }
    func testBilingualCommandsAndPersistence() throws {
        english()
        tapID("tab-catalog");label("catalog-count","680 exercises")
        command(1,"Search for Barbell Squat")
        // Search display is normalized; the original exercise name and ID must remain intact.
        value("catalog-search","barbell squat")
        let favorite=e("catalog-favorite-barbell-squat")
        if !favorite.waitForExistence(timeout:8) { app.swipeUp() }
        XCTAssertTrue(favorite.waitForExistence(timeout:25))
        if favorite.label.contains("remove from favorites") { tapID("catalog-favorite-barbell-squat") }
        labelContains("catalog-favorite-barbell-squat","Barbell Squat add to favorites")
        tapID("catalog-favorite-barbell-squat")
        labelContains("catalog-favorite-barbell-squat","remove from favorites")
        command(2,"Open favorites")
        label("catalog-count","1 exercise")
        labelContains("catalog-favorite-barbell-squat","remove from favorites")
        tapID("catalog-all");label("catalog-count","680 exercises")
        let submitted = command(3,"Start 60 seconds",waitForClose:false)
        label("timer-heading","Rest timer")
        let timer=e("timer-status")
        XCTAssertTrue(timer.waitForExistence(timeout:45))
        let status=timer.label
        if status == "Rest complete" {
            // On an overloaded simulator XCTest may block until the changing timer idles.
            // Do not count a premature completion as a pass.
            XCTAssertGreaterThanOrEqual(Date().timeIntervalSince(submitted), 55)
        } else {
            XCTAssertEqual(status,"Timer running")
        }
        label("timer-status","Rest complete",timeout:90)
        label("timer-clock","00:00")
        XCTAssertGreaterThanOrEqual(Date().timeIntervalSince(submitted),55)
        print("PASS timer command reached zero after countdown")
        command(4,"Reset timer");label("timer-clock","01:00");label("timer-status","Rest between sets")
        app.terminate()
        XCTAssertTrue(app.wait(for:.notRunning,timeout:30))
        app.activate()
        XCTAssertTrue(app.wait(for:.runningForeground,timeout:90))
        label("tab-catalog","Exercises")
        tapID("language-switch");label("tab-catalog","Hareketler")
        command(1,"Hareket ara Barbell Squat")
        value("catalog-search","barbell squat")
        labelContains("catalog-favorite-barbell-squat","favorilerden çıkar")
        // Natural English/Turkish phrases are tested by the parser unit suite as well.
        let a=XCTAttachment(screenshot:XCUIScreen.main.screenshot());a.lifetime = .keepAlways;add(a)
        print("PASS bilingual search, exact favorite identity, timer and persistence")
    }
    func testMicrophoneFallback() throws {
        english()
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
        label("catalog-heading","Exercise library")
    }
}
