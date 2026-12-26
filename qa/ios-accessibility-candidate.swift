import XCTest

final class StagingUITests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.undefinedathletics.coaching.staging")
    override func setUpWithError() throws {
        continueAfterFailure = false
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 45))
    }
    private func element(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }
    private func exists(_ id: String, timeout: TimeInterval = 30) {
        XCTAssertTrue(element(id).waitForExistence(timeout: timeout), "Missing identifier: " + id)
    }
    private func tapID(_ id: String) {
        let e = element(id)
        XCTAssertTrue(e.waitForExistence(timeout: 30), "Missing identifier: " + id)
        if !e.isHittable { app.swipeUp() }
        XCTAssertTrue(e.isHittable, "Element not hittable: " + id)
        e.tap()
    }
    private func label(_ id: String, _ value: String, timeout: TimeInterval = 30, partial: Bool = false) {
        let e = element(id)
        XCTAssertTrue(e.waitForExistence(timeout: timeout))
        let predicate = NSPredicate(format: partial ? "label CONTAINS %@" : "label == %@", value)
        let result = XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: predicate, object: e)], timeout: timeout)
        XCTAssertEqual(result, .completed, "Missing label on " + id + ": " + value)
        print("PASS", id, value)
    }
    private func text(_ value: String) {
        let n = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", value)).firstMatch
        XCTAssertTrue(n.waitForExistence(timeout: 45), "Missing visible text: " + value)
    }
    private func evidence(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    func testCatalogSearchClearAndFavorites() throws {
        tapID("tab-catalog")
        label("catalog-count", "680 hareket")
        let search = app.textFields["catalog-search"]
        XCTAssertTrue(search.waitForExistence(timeout: 30))
        search.tap()
        search.typeText("Barbell Squat")
        search.typeText("\n")
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(keyboard.waitForNonExistence(timeout: 10), "Search IME action should dismiss keyboard")
        exists("catalog-clear-search")
        tapID("catalog-favorite-barbell-squat")
        label("catalog-favorite-barbell-squat", "Barbell Squat favorilerden çıkar")
        tapID("catalog-clear-search")
        label("catalog-count", "680 hareket")
        tapID("catalog-favorites")
        label("catalog-count", "1 hareket")
        text("Barbell Squat")
        evidence("catalog-favorites")
        app.terminate()
        app.launch()
        tapID("tab-catalog")
        tapID("catalog-favorites")
        label("catalog-count", "1 hareket")
        text("Barbell Squat")
        tapID("catalog-favorite-barbell-squat")
        label("catalog-count", "0 hareket")
        evidence("catalog-favorite-removed")
    }

    func testTimerAndNotificationDenied() throws {
        tapID("tab-timer")
        exists("timer-heading")
        tapID("timer-preset-30")
        label("timer-clock", "00:30")
        tapID("timer-start")
        label("timer-clock", "00:00", timeout: 45)
        label("timer-status", "Dinlenme tamamlandı")
        tapID("timer-reset")
        label("timer-clock", "00:30")
        evidence("timer-reset")
        tapID("timer-alert-toggle")
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let deny = springboard.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", "Don’t Allow", "Don't Allow")).firstMatch
        XCTAssertTrue(deny.waitForExistence(timeout: 20), "Notification permission prompt missing")
        deny.tap()
        label("timer-alert-status", "Bildirim izni verilmedi", partial: true)
        evidence("notification-denied")
    }

    func testAccountNavigationAndRepeatedShortcut() throws {
        tapID("tab-account")
        exists("account-heading")
        exists("account-deletion")
        tapID("account-privacy")
        text("Gizlilik ve kişisel veriler")
        tapID("tab-account")
        tapID("account-deletion")
        text("Test hesabınla giriş yap")
        tapID("tab-account")
        tapID("account-privacy")
        text("Gizlilik ve kişisel veriler")
        evidence("account-privacy")
    }
}
