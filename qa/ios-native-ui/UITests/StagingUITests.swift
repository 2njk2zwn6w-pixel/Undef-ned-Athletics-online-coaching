import XCTest
import CoreGraphics

final class StagingUITests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.undefinedathletics.coaching.staging")
    override func setUpWithError() throws {
        continueAfterFailure = false
        app.launch()
        XCTAssertTrue(app.wait(for:.runningForeground, timeout:45))
        XCTAssertTrue(e("tab-catalog").waitForExistence(timeout:45))
    }
    // Ensure the previous process has exited before launching a new one.
    private func relaunch() {
        app.terminate()
        XCTAssertTrue(app.wait(for:.notRunning, timeout:30),"Previous app process must exit")
        app.launch()
        XCTAssertTrue(app.wait(for:.runningForeground, timeout:60),"Relaunched app must have an active process")
        XCTAssertTrue(e("tab-catalog").waitForExistence(timeout:60))
    }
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
    private func command(_ index:Int,_ example:String) {
        tapID("voice-open")
        label("voice-example-\(index)",example)
        tapID("voice-example-\(index)")
        value("voice-command-input",example)
        tapID("voice-run")
        XCTAssertEqual(XCTWaiter.wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"exists == false"),object:e("voice-run"))],timeout:20),.completed)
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
        command(3,"Start 60 seconds");label("timer-status","Timer running")
        command(4,"Reset timer");label("timer-clock","01:00");label("timer-status","Rest between sets")
        relaunch();label("tab-catalog","Exercises")
        // Move to the native catalog before toggling language: avoid WebKit accessibility snapshots during the toggle.
        tapID("tab-catalog");label("catalog-heading","Exercise library")
        label("language-switch","Language: English. Select Turkish")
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
    func testVoiceInputReviewAndManualOverride() throws {
        english()
        tapID("tab-catalog")
        tapID("voice-open")
        tapID("voice-example-3")
        value("voice-command-input","Start 60 seconds")
        XCTAssertTrue(e("voice-run").exists,"Example command requires explicit review")
        // Replacing the pending command must not execute the earlier selection.
        tapID("voice-example-0")
        value("voice-command-input","Open exercises")
        XCTAssertTrue(e("voice-run").exists)
        tapID("voice-run")
        label("catalog-heading","Exercise library")
        // A reopened panel must not retain a command from a finished session.
        tapID("voice-open")
        XCTAssertTrue(e("voice-command-input").exists)
        XCTAssertNotEqual(e("voice-command-input").value as? String,"Open exercises")
        tapID("voice-example-2")
        value("voice-command-input","Open favorites")
        tapID("voice-run")
        labelContains("catalog-favorites","Favorites")
        print("PASS explicit command review, example override and reopened panel reset (no live microphone)")
    }
    private func recipeVisible(_ id:String, up:Bool=false) {
        let target=e(id)
        for attempt in 0..<7 {
            if target.waitForExistence(timeout:4), !target.frame.isEmpty, app.frame.contains(target.frame) { return }
            if attempt < 6 {
                let start=app.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:up ? 0.36 : 0.72))
                let end=app.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:up ? 0.72 : 0.40))
                start.press(forDuration:0.08,thenDragTo:end)
            }
        }
        XCTFail("Recipe element not visible: "+id)
    }
    private func recipeLabel(_ id:String,_ text:String,up:Bool=false) {
        recipeVisible(id,up:up)
        label(id,text)
    }
    private func recipeTap(_ id:String,up:Bool=true) {
        recipeVisible(id,up:up)
        tapID(id)
    }
    func testRecipeLibrary() throws {
        tapID("tab-catalog")
        english()
        tapID("tab-recipes")
        label("recipes-heading","Recipes")
        label("recipes-count","16 recipes")
        tapID("recipes-category-breakfast")
        label("recipes-count","4 recipes")
        tapID("recipe-open-banana-oats")
        label("recipe-detail-heading","Banana oat bowl")
        label("recipe-detail-image","Banana oat bowl illustrative serving photo")
        recipeLabel("recipe-serving-count","1")
        recipeLabel("recipe-kcal","516 kcal")
        recipeLabel("recipe-protein","17.8 g")
        recipeTap("recipe-serving-plus")
        recipeLabel("recipe-serving-count","2",up:true)
        recipeLabel("recipe-kcal","1033 kcal")
        recipeLabel("recipe-protein","35.6 g")
        recipeLabel("recipe-ingredient-amount-0","120 g")
        recipeVisible("recipe-favorite-banana-oats",up:true)
        if e("recipe-favorite-banana-oats").label.contains("add to favorites") { tapID("recipe-favorite-banana-oats") }
        labelContains("recipe-favorite-banana-oats","remove from favorites")
        recipeTap("recipes-back")
        tapID("recipes-favorites");label("recipes-count","1 recipe")
        relaunch()
        label("tab-catalog","Exercises")
        tapID("tab-recipes")
        label("recipes-heading","Recipes")
        tapID("recipes-favorites");label("recipes-count","1 recipe")
        labelContains("recipe-favorite-banana-oats","remove from favorites")
        tapID("language-switch")
        label("recipes-heading","Tarifler")
        labelContains("recipe-favorite-banana-oats","favorilerden çıkar")
        print("PASS recipes category, loaded image, USDA macros, serving scaling, language and persistence")
    }
}
