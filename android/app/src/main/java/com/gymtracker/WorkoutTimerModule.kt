package com.gymtracker

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.Promise
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

private const val NAME = "WorkoutTimer"

class WorkoutTimerPackage : BaseReactPackage() {
  override fun getModule(name: String, context: ReactApplicationContext) =
    if (name == NAME) WorkoutTimerModule(context) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(NAME to ReactModuleInfo(NAME, WorkoutTimerModule::class.java.name, false, false, false, false))
  }
}

class WorkoutTimerModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  override fun getName() = NAME

  override fun getConstants(): Map<String, Any> =
    mapOf("supportsPictureInPicture" to context.supportsWorkoutPip())

  @ReactMethod
  fun sync(start: Double, end: Double, workout: String, rest: String, done: String, progress: ReadableMap) {
    val floating = if (start > 0 && progress.getBoolean("floating")) {
      WorkoutProgress(
        start.toLong(), end.toLong(), progress.getInt("logged"), progress.getInt("total"),
        progress.getString("setsLabel").orEmpty(), progress.getString("workoutLabel").orEmpty(),
        progress.getString("restLabel").orEmpty(),
      )
    } else null
    context.runOnUiQueueThread {
      (context.currentActivity as? MainActivity)?.updateWorkoutPip(floating)
      WorkoutNotifications(context.applicationContext)
        .sync(start.toLong(), end.toLong(), workout, rest, done)
    }
  }

  @ReactMethod
  fun canDrawOverlays(promise: Promise) {
    promise.resolve(Settings.canDrawOverlays(context))
  }

  @ReactMethod
  fun openOverlaySettings() {
    context.runOnUiQueueThread {
      (context.currentActivity as? MainActivity)?.openOverlaySettings()
    }
  }

  @ReactMethod
  fun setVibration(enabled: Boolean) {
    context.runOnUiQueueThread {
      WorkoutNotifications(context.applicationContext).setVibration(enabled)
    }
  }

  @ReactMethod
  fun openAlarmSettings() {
    if (Build.VERSION.SDK_INT < 31) return
    val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${context.packageName}"))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      context.startActivity(intent)
    } catch (_: ActivityNotFoundException) {
      context.startActivity(intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS))
    }
  }
}
