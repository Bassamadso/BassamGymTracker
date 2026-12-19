package com.gymtracker

import android.app.PictureInPictureParams
import android.content.ActivityNotFoundException
import android.content.Intent
import android.provider.Settings
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.util.Rational
import android.view.WindowManager.LayoutParams
import androidx.annotation.RequiresApi
import androidx.core.net.toUri
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  private var progress: WorkoutProgress? = null
  private var pipView: WorkoutTimerView? = null

  private var miniTimer: MiniTimer? = null
  private var openingPermission = false
  private var autoPip = false

  internal fun updateWorkoutPip(value: WorkoutProgress?) {
    if (Build.VERSION.SDK_INT < 26) return
    progress = value
    if (value == null) miniTimer?.hide() else miniTimer?.progress = value
    configurePip()
    if (isInPictureInPictureMode) showWorkoutPip(value)
  }

  // The system PiP window remains available without overlay permission.
  @RequiresApi(26)
  private fun configurePip() {
    val enabled = progress != null && !openingPermission &&
      supportsWorkoutPip() && !Settings.canDrawOverlays(this)
    if (enabled == autoPip) return
    autoPip = enabled
    setPictureInPictureParams(pipParams())
  }

  @RequiresApi(26)
  private fun pipParams(): PictureInPictureParams {
    val builder = PictureInPictureParams.Builder().setAspectRatio(Rational(37, 16))
    if (Build.VERSION.SDK_INT >= 31) builder.setAutoEnterEnabled(autoPip)
    return builder.build()
  }

  internal fun openOverlaySettings() {
    if (Build.VERSION.SDK_INT < 26) return
    openingPermission = true
    configurePip()
    val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION)
    if (Build.VERSION.SDK_INT < 30) intent.data = "package:$packageName".toUri()
    try {
      startActivity(intent)
    } catch (_: ActivityNotFoundException) {
      openingPermission = false
      configurePip()
      startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, "package:$packageName".toUri()))
    }
  }

  override fun onStart() {
    super.onStart()
    if (Build.VERSION.SDK_INT >= 26) miniTimer?.hide()
  }

  override fun onResume() {
    super.onResume()
    openingPermission = false
    if (Build.VERSION.SDK_INT >= 26) configurePip()
  }

  override fun onStop() {
    super.onStop()
    val current = progress ?: return
    if (Build.VERSION.SDK_INT < 26 || openingPermission || isFinishing ||
        isChangingConfigurations || isInPictureInPictureMode || !Settings.canDrawOverlays(this)) return
    val timer = miniTimer ?: MiniTimer(applicationContext).also { miniTimer = it }
    timer.show(current)
  }

  override fun onUserLeaveHint() {
    super.onUserLeaveHint()
    if (Build.VERSION.SDK_INT in 26..30 && autoPip &&
        !isFinishing && !isInPictureInPictureMode) {
      try {
        enterPictureInPictureMode(pipParams())
      } catch (_: IllegalStateException) {
        // The system can pause the activity before processing the request.
      }
    }
  }

  override fun onPictureInPictureModeChanged(inPip: Boolean, config: Configuration) {
    super.onPictureInPictureModeChanged(inPip, config)
    showWorkoutPip(if (inPip) progress else null)
  }

  private fun showWorkoutPip(value: WorkoutProgress?) {
    val view = pipView
    if (value == null) {
      if (view != null) windowManager.removeViewImmediate(view)
      pipView = null
    } else if (view == null) {
      // RN modals use their own windows above the activity content. Create a
      // non-interactive window in this task above them, only while pinned.
      val params = LayoutParams().apply {
        type = LayoutParams.TYPE_APPLICATION
        flags = LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_NOT_TOUCHABLE
        title = "Workout timer"
      }
      pipView = WorkoutTimerView(this).also {
        it.setBackgroundColor(getColor(R.color.brand_bg))
        it.progress = value
        windowManager.addView(it, params)
      }
    } else {
      view.progress = value
    }
  }

  override fun onDestroy() {
    if (Build.VERSION.SDK_INT >= 26) miniTimer?.hide()
    showWorkoutPip(null)
    super.onDestroy()
  }

  /** Swap the launch (splash) theme for the normal app theme once started. */
  override fun onCreate(savedInstanceState: Bundle?) {
    setTheme(R.style.AppTheme)
    super.onCreate(savedInstanceState)
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "GymTracker"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
