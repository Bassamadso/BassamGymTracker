import ActivityKit
import SwiftUI
import WidgetKit

private let lime = Color(red: 0.78, green: 1, blue: 0.24)

private struct WorkoutClock: View {
  let context: ActivityViewContext<WorkoutAttributes>

  var body: some View {
    Group {
      if let end = context.state.restEnd, !context.isStale, end > context.attributes.start {
        Text(timerInterval: context.attributes.start...end, countsDown: true)
      } else {
        Text(context.attributes.start, style: .timer)
      }
    }
    .monospacedDigit()
    .lineLimit(1)
    .minimumScaleFactor(0.65)
    .multilineTextAlignment(.trailing)
  }
}

@main
struct WorkoutWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: WorkoutAttributes.self) { context in
      HStack(spacing: 12) {
        Image(systemName: icon(context))
          .foregroundStyle(lime)
        VStack(alignment: .leading, spacing: 4) {
          Text(label(context))
          if let sets = context.state.sets {
            Text("\(sets.count) \(sets.label)")
              .font(.subheadline.monospacedDigit())
              .foregroundStyle(lime)
          }
        }
        .foregroundStyle(.white)
        .layoutPriority(1)
        WorkoutClock(context: context)
          .font(.title2.bold())
          .foregroundStyle(lime)
      }
      .font(.headline)
      .padding()
      .activityBackgroundTint(Color(white: 0.09))
      .activitySystemActionForegroundColor(lime)
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Label(label(context), systemImage: icon(context))
        }
        DynamicIslandExpandedRegion(.trailing) {
          WorkoutClock(context: context).foregroundStyle(lime)
        }
        DynamicIslandExpandedRegion(.bottom) {
          if let sets = context.state.sets {
            HStack {
              Text("\(sets.count) \(sets.label)").font(.caption.monospacedDigit())
              ProgressView(value: Double(sets.logged), total: Double(sets.total))
                .tint(lime)
            }
          }
        }
      } compactLeading: {
        HStack(spacing: 3) {
          Image(systemName: icon(context)).foregroundStyle(lime)
          if let sets = context.state.sets {
            Text(sets.count).font(.caption.bold().monospacedDigit())
          }
        }
      } compactTrailing: {
        WorkoutClock(context: context).frame(width: 62).foregroundStyle(lime)
      } minimal: {
        Image(systemName: icon(context)).foregroundStyle(lime)
      }
    }
  }

  private func label(_ context: ActivityViewContext<WorkoutAttributes>) -> String {
    context.state.restEnd != nil && !context.isStale ? context.state.rest : context.state.workout
  }

  private func icon(_ context: ActivityViewContext<WorkoutAttributes>) -> String {
    context.state.restEnd != nil && !context.isStale ? "timer" : "dumbbell.fill"
  }
}
