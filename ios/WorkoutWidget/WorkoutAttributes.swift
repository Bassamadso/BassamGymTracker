import ActivityKit
import Foundation

@available(iOS 16.2, *)
struct WorkoutAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    let restEnd: Date?
    let workout: String
    let rest: String
  }

  let start: Date
}
