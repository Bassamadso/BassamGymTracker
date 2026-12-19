import ActivityKit
import Foundation

@available(iOS 16.2, *)
struct WorkoutAttributes: ActivityAttributes {
  struct Sets: Codable, Hashable {
    let logged: Int
    let total: Int
    let label: String

    var count: String { "\(logged)/\(total)" }
  }

  struct ContentState: Codable, Hashable {
    let restEnd: Date?
    let workout: String
    let rest: String
    let sets: Sets?
  }

  let start: Date
}
