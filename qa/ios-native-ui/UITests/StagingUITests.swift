import XCTest

final class StagingUITests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.undefinedathletics.coaching.staging")

    override func setUpWithError() throws {
        continueAfterFailure = false
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 45))
    }
    private func named(_ label: String, within target: XCUIApplication? = nil,
                       partial: Bool = false) -> XCUIElement {
        let owner = target ?? app
        let p = partial
            ? NSPredicate(format: "label CONTAINS %@", label)
            : NSPredicate(format: "label == %@ OR label ENDSWITH %@", label, ", " + label)
        return owner.descendants(matching: .any).matching(p).firstMatch
    }
    private func check(_ label: String, partial: Bool = false, timeout: TimeInterval = 30) {
        XCTAssertTrue(named(label, partial: partial).waitForExistence(timeout: timeout), "Missing: " + label)
        print("PASS " + label)
    }
    private func tap(_ label: String, partial: Bool = false) {
        let e = named(label, partial: partial)
        XCTAssertTrue(e.waitForExistence(timeout: 30), "Missing tap target: " + label)
        if !e.isHittable { app.swipeUp() }
        XCTAssertTrue(e.isHittable, "Element not hittable: " + label)
        e.tap()
    }
    private func evidence(_ name: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    func testCatalogSearchFavoritesPersistence() throws {
        check("Hareketler")
        tap("Hareketler")
        check("Hareket kütüphanesi")
        check("680 hareket")
        let search = app.textFields["Hareket veya kas grubu ara"]
        XCTAssertTrue(search.waitForExistence(timeout: 30))
        search.tap()
        search.typeText("Barbell Squat")
        tap("Hareketler")
        check("Barbell Squat")
        tap("Barbell Squat favorilere ekle")
        check("Barbell Squat favorilerden çıkar")
        tap("Favoriler (1)", partial: true)
        check("Barbell Squat")
        evidence("catalog-favorites")
        app.terminate()
        app.launch()
        check("Hareketler")
        tap("Hareketler")
        tap("Favoriler (1)", partial: true)
        check("Barbell Squat")
        print("PASS favorite persisted after relaunch")

        tap("Barbell Squat favorilerden çıkar")
    }

    func testTimerAndNotificationDenial() throws {
        tap("Dinlenme")
        check("Dinlenme sayacı")
        tap("30 sn")
        check("00:30")
        tap("Başlat")
        check("00:00", timeout: 45)
        check("Dinlenme tamamlandı")
        tap("Sıfırla")
        check("00:30")
        evidence("timer-reset")

        tap("Bitiş bildirimi", partial: true)
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let deny = springboard.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", "Don’t Allow", "Don't Allow")).firstMatch
        XCTAssertTrue(deny.waitForExistence(timeout: 15), "Notification permission prompt did not appear")
        deny.tap()
        check("Bildirim izni verilmedi", partial: true)
        evidence("notification-denied")

    }

    func testAccountControls() throws {
        tap("Hesap")
        check("Hesabım")
        check("Gizlilik ve veriler")
        check("Hesap silme talebi")
        evidence("account")
    }
}
