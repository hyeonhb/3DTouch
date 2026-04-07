import Foundation
import React
import UIKit

@objc(ForceTouchView)
class ForceTouchView: UIView {
  @objc var onSample: RCTBubblingEventBlock?
  @objc var sessionId: NSString = ""

  private var touchStartTimestamp: TimeInterval?
  private var sequence: Int = 0

  override init(frame: CGRect) {
    super.init(frame: frame)
    isMultipleTouchEnabled = false
    backgroundColor = .clear
  }

  required init?(coder: NSCoder) {
    super.init(coder: coder)
    isMultipleTouchEnabled = false
    backgroundColor = .clear
  }

  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
    guard let touch = touches.first else {
      return
    }

    if traitCollection.forceTouchCapability != .available {
      emitUnsupportedEvent()
      return
    }

    touchStartTimestamp = touch.timestamp
    sequence = 0
    emitSample(touch: touch, eventType: "begin")
  }

  override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
    guard let touch = touches.first else {
      return
    }

    emitSample(touch: touch, eventType: "move")
  }

  override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
    guard let touch = touches.first else {
      return
    }

    emitSample(touch: touch, eventType: "end")
    touchStartTimestamp = nil
  }

  override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
    guard let touch = touches.first else {
      return
    }

    emitSample(touch: touch, eventType: "cancel")
    touchStartTimestamp = nil
  }

  private func emitUnsupportedEvent() {
    onSample?([
      "sessionId": sessionId,
      "eventType": "unsupported",
      "sequence": sequence,
      "tMillis": 0,
      "unixMillis": Int64(Date().timeIntervalSince1970 * 1000),
      "force": 0.0,
      "maxForce": 0.0,
      "normalizedForce": 0.0,
      "supported": false
    ])
  }

  private func emitSample(touch: UITouch, eventType: String) {
    let maxForce = touch.maximumPossibleForce
    let force = touch.force
    let normalizedForce: CGFloat = maxForce > 0 ? force / maxForce : 0

    let tMillis: Double
    if let start = touchStartTimestamp {
      tMillis = (touch.timestamp - start) * 1000
    } else {
      tMillis = 0
    }

    onSample?([
      "sessionId": sessionId,
      "eventType": eventType,
      "sequence": sequence,
      "tMillis": tMillis,
      "unixMillis": Int64(Date().timeIntervalSince1970 * 1000),
      "force": force,
      "maxForce": maxForce,
      "normalizedForce": normalizedForce,
      "supported": true
    ])

    sequence += 1
  }
}
