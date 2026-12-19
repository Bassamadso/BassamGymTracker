package com.gymtracker

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings

class RestReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    WorkoutNotifications(context).complete(intent.getLongExtra("end", 0))
  }
}

// All updates and alarm callbacks run on the main thread. The persisted
// deadline lets a receiver safely ignore superseded or already played alarms.
class WorkoutNotifications(private val context: Context) {
  companion object {
    private const val CLOCK = 101
    private const val ALERT = 102
    private const val CLOCK_CHANNEL = "workout_clock"
    private const val ALERT_CHANNEL = "rest_complete"
    private var listener: AlarmManager.OnAlarmListener? = null
  }

  private val notifications = context.getSystemService(NotificationManager::class.java)
  private val alarms = context.getSystemService(AlarmManager::class.java)
  private val state = context.getSharedPreferences("workout_timer", Context.MODE_PRIVATE)

  // Mirror the switch for the receiver, which can run without React Native.
  fun setVibration(enabled: Boolean) {
    state.edit().putBoolean("vibration", enabled).apply()
  }

  fun sync(start: Long, end: Long, workout: String, rest: String, done: String) {
    val pending = state.getLong("end", 0)
    // The in-app countdown may reach zero just before the OS delivers its alarm.
    if (start != 0L && end == 0L && pending != 0L && pending <= System.currentTimeMillis()) {
      complete(pending)
      return
    }
    cancelAlarm()
    if (start == 0L || end != 0L) notifications.cancel(ALERT)
    if (start == 0L && end == 0L) {
      state.edit().remove("start").remove("end").remove("workout").remove("done").apply()
      notifications.cancel(CLOCK)
      return
    }
    if (Build.VERSION.SDK_INT >= 26) {
      notifications.createNotificationChannels(listOf(
        NotificationChannel(
          CLOCK_CHANNEL, context.getString(R.string.workout_timer), NotificationManager.IMPORTANCE_DEFAULT
        )
          .apply { setSound(null, null) },
        NotificationChannel(
          ALERT_CHANNEL, context.getString(R.string.rest_alerts), NotificationManager.IMPORTANCE_DEFAULT
        )
      ))
    }
    state.edit().putLong("start", start).putLong("end", end)
      .putString("workout", workout).putString("done", done).apply()

    if (end != 0L) {
      if (end <= System.currentTimeMillis()) return complete(end)
      schedule(end)
      showClock(rest, end, true)
    } else {
      showClock(workout, start, false)
    }
  }

  fun complete(end: Long) {
    if (end == 0L || state.getLong("end", 0) != end) return
    state.edit().remove("end").apply()
    cancelAlarm()
    // Send the audible notification first. Android can rate-limit a second
    // notification posted immediately after the silent clock update.
    if (System.currentTimeMillis() - end <= 30_000) showAlert()
    val start = state.getLong("start", 0)
    if (start == 0L) notifications.cancel(CLOCK)
    else showClock(state.getString("workout", "")!!, start, false)
  }

  @Suppress("DEPRECATION")
  private fun vibrate() {
    val vibrator = context.getSystemService(Vibrator::class.java)
    val pattern = longArrayOf(0, 250, 120, 250)
    val attributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build()
    if (Build.VERSION.SDK_INT >= 26) {
      vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1), attributes)
    } else {
      vibrator.vibrate(pattern, -1, attributes)
    }
  }

  private fun showAlert() {
    if (state.getBoolean("vibration", true)) vibrate()
    if (!notifications.areNotificationsEnabled()) return
    val alert = builder(ALERT_CHANNEL)
      .setContentTitle(state.getString("done", ""))
      .setAutoCancel(true)
      .setShowWhen(false)
    if (Build.VERSION.SDK_INT >= 26) alert.setTimeoutAfter(15_000)
    else alert.setSound(Settings.System.DEFAULT_NOTIFICATION_URI)
    notifications.notify(ALERT, alert.build())
  }

  private fun showClock(label: String, time: Long, countdown: Boolean) {
    if (!notifications.areNotificationsEnabled()) return
    val clock = builder(CLOCK_CHANNEL)
      .setContentTitle(label)
      .setWhen(time)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(countdown)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
    notifications.notify(CLOCK, clock.build())
  }

  @Suppress("DEPRECATION")
  private fun builder(channel: String): Notification.Builder {
    val open = PendingIntent.getActivity(context, 0, Intent(context, MainActivity::class.java),
      PendingIntent.FLAG_IMMUTABLE)
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context, channel)
      else Notification.Builder(context)
    return builder.setSmallIcon(R.drawable.ic_workout)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setCategory(if (Build.VERSION.SDK_INT >= 31) Notification.CATEGORY_STOPWATCH
        else Notification.CATEGORY_STATUS)
      .setGroup(channel)
      .setContentIntent(open)
  }

  private fun alarmIntent(end: Long, flags: Int): PendingIntent? =
    PendingIntent.getBroadcast(context, ALERT,
      Intent(context, RestReceiver::class.java).putExtra("end", end),
      flags or PendingIntent.FLAG_IMMUTABLE)

  private fun cancelAlarm() {
    listener?.let { alarms.cancel(it) }
    listener = null
    alarmIntent(0, PendingIntent.FLAG_NO_CREATE)?.let {
      alarms.cancel(it)
      it.cancel()
    }
  }

  private fun schedule(end: Long) {
    val alarm = alarmIntent(end, PendingIntent.FLAG_UPDATE_CURRENT)!!
    if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
      alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, alarm)
    } else {
      // Listener alarms need no special access but can disappear when the
      // process is cached. Keep a wakeup broadcast as a fallback.
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, alarm)
      val callback = AlarmManager.OnAlarmListener { complete(end) }
      listener = callback
      alarms.setExact(AlarmManager.RTC_WAKEUP, end, "rest", callback, null)
    }
  }
}
