import XCTest

/// Touches only. Every step tells run.py to record the page's state; run.py judges it.
final class Gestures: XCTestCase {
  let page = ProcessInfo.processInfo.environment["PAGE"]!

  func record(_ step: String) {
    _ = try? Data(contentsOf: URL(string: page + "step/" + step)!)
  }

  /// XCUIElement.tap() waits for Safari to go idle, which a running game never does.
  /// Safari drops touches while the page or its toolbar settles, so press until
  /// the button is gone. This only leads up to the gestures under test.
  func press(_ button: XCUIElement) {
    XCTAssertTrue(button.waitForExistence(timeout: 40), "missing \(button)")
    for _ in 1...5 {
      let frame = button.frame
      SynthesizeTap(CGPoint(x: frame.midX, y: frame.midY))
      Thread.sleep(forTimeInterval: 1)
      if !button.exists { return }
    }
    XCTFail("\(button) does not respond")
  }

  func testGestures() {
    continueAfterFailure = false
    let device = XCUIDevice.shared
    device.orientation = .portrait
    record("ready")
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let web = safari.webViews.firstMatch

    press(web.buttons["戦闘開始"])
    press(web.buttons["出 撃"])
    Thread.sleep(forTimeInterval: 1)
    record("start")

    // Synthesized points are always in portrait coordinates.
    let size = safari.frame.size
    SynthesizeDrag(CGPoint(x: size.width * 0.3, y: size.height * 0.65), CGPoint(x: size.width * 0.45, y: size.height * 0.65), nil)
    record("drag")
    SynthesizeDrag(
      CGPoint(x: size.width * 0.3, y: size.height * 0.65), CGPoint(x: size.width * 0.45, y: size.height * 0.65),
      NSValue(cgPoint: CGPoint(x: size.width * 0.75, y: size.height * 0.5)))
    record("two-fingers-portrait")

    device.orientation = .landscapeLeft
    Thread.sleep(forTimeInterval: 1.5)
    record("landscape")
    SynthesizeDrag(
      CGPoint(x: size.width * 0.35, y: size.height * 0.24), CGPoint(x: size.width * 0.35, y: size.height * 0.31),
      NSValue(cgPoint: CGPoint(x: size.width * 0.4, y: size.height * 0.7)))
    record("two-fingers-landscape")

    device.orientation = .portrait
    Thread.sleep(forTimeInterval: 1)
    device.press(.home)
    Thread.sleep(forTimeInterval: 4)
    safari.activate()
    Thread.sleep(forTimeInterval: 1.5)
    record("returned")
    press(web.buttons["再開"])
    Thread.sleep(forTimeInterval: 1.5)
    record("resumed")
    Thread.sleep(forTimeInterval: 2.5)
    record("resumed-later")
  }
}
