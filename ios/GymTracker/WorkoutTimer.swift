import ActivityKit
import Foundation
import UserNotifications

@objc(WorkoutTimer)
final class WorkoutTimer: NSObject {
  static let notificationID = "gymtracker.rest"
  private let center = UNUserNotificationCenter.current()
  private var previousEnd: Date?
  private var activityUpdate: Task<Void, Never>?
  private var requested = false

  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc(sync:end:workout:rest:done:progress:)
  func sync(
    _ start: Double, end: Double, workout: String, rest: String, done: String,
    progress: NSDictionary
  ) {
    DispatchQueue.main.async {
      let started = start > 0 ? Date(timeIntervalSince1970: start / 1000) : nil
      let deadline = end > 0 ? Date(timeIntervalSince1970: end / 1000) : nil
      if !self.requested && (started != nil || deadline != nil) {
        self.requested = true
        self.center.requestAuthorization(options: [.alert, .sound]) { _, _ in }
      }
      self.scheduleAlert(deadline, done: done, stopped: started == nil && deadline == nil)
      if #available(iOS 16.2, *) {
        let total = progress["total"] as? Int ?? 0
        let sets = total > 0 ? WorkoutAttributes.Sets(
          logged: progress["logged"] as? Int ?? 0,
          total: total,
          label: progress["setsLabel"] as? String ?? ""
        ) : nil
        let state = WorkoutAttributes.ContentState(
          restEnd: deadline, workout: workout, rest: rest, sets: sets)
        // Serialize ActivityKit writes so a quick skip or discard always wins.
        let previous = self.activityUpdate
        self.activityUpdate = Task { @MainActor in
          await previous?.value
          await self.updateActivity(started, state: state)
        }
      }
    }
  }

  private func scheduleAlert(_ end: Date?, done: String, stopped: Bool) {
    let id = Self.notificationID
    defer { previousEnd = end }
    guard let end else {
      // Let the system deliver an alert already due, even if JS reaches zero first.
      if stopped || (previousEnd?.timeIntervalSinceNow ?? 1) > 0 {
        center.removePendingNotificationRequests(withIdentifiers: [id])
      }
      if stopped { center.removeDeliveredNotifications(withIdentifiers: [id]) }
      return
    }

    center.removeDeliveredNotifications(withIdentifiers: [id])
    let content = UNMutableNotificationContent()
    content.title = done
    content.sound = .default
    let trigger = UNTimeIntervalNotificationTrigger(
      timeInterval: max(0.1, end.timeIntervalSinceNow), repeats: false)
    // The same identifier replaces an earlier alert when rest is adjusted.
    center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger)) { error in
      if let error { NSLog("Rest notification: %@", error.localizedDescription) }
    }
  }

  @available(iOS 16.2, *)
  @MainActor
  private func updateActivity(_ start: Date?, state: WorkoutAttributes.ContentState) async {
    typealias Session = Activity<WorkoutAttributes>
    var current: Session?
    for activity in Session.activities {
      if activity.attributes.start == start && current == nil {
        current = activity
      } else {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
    guard let start, ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    let content = ActivityContent(state: state, staleDate: state.restEnd)
    if let current {
      await current.update(content)
    } else {
      do {
        _ = try Session.request(attributes: WorkoutAttributes(start: start), content: content)
      } catch {
        NSLog("Workout Live Activity: %@", error.localizedDescription)
      }
    }
  }
}
