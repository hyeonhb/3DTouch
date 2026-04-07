import Foundation
import React
import UIKit

@objc(ForceTouchViewManager)
class ForceTouchViewManager: RCTViewManager {
  override func view() -> UIView! {
    return ForceTouchView()
  }

  override static func requiresMainQueueSetup() -> Bool {
    return true
  }
}
