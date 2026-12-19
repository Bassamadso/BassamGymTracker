package com.gymtracker

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.drawable.GradientDrawable
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.ImageView
import androidx.annotation.RequiresApi
import androidx.core.net.toUri
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat
import kotlin.math.hypot
import kotlin.math.roundToInt

/** A single, touchable timer over other apps, only while a workout is active. */
@RequiresApi(26)
internal class MiniTimer(context: Context) : WorkoutTimerView(context) {
  private val windows = context.getSystemService(WindowManager::class.java)
  private val metrics = resources.displayMetrics
  private fun dp(value: Int) = (value * metrics.density).roundToInt()
  private val slop = ViewConfiguration.get(context).scaledTouchSlop
  private var downX = 0f
  private var downY = 0f
  private var originX = 0
  private var originY = 0
  private var dragging = false

  @SuppressLint("RtlHardcoded") // rawX is measured from the left in both layouts.
  private val params = LayoutParams(
    dp(148), dp(64), LayoutParams.TYPE_APPLICATION_OVERLAY,
    LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.TRANSLUCENT,
  ).apply {
    gravity = Gravity.TOP or Gravity.LEFT
    x = metrics.widthPixels - width - dp(12)
    y = metrics.heightPixels / 4
    title = context.getString(R.string.workout_timer)
  }

  // The target is a separate, non-interactive window so the timer keeps
  // receiving the drag even when the finger is over the target.
  private val targetParams = LayoutParams(
    dp(76), dp(76), LayoutParams.TYPE_APPLICATION_OVERLAY,
    LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_NOT_TOUCHABLE,
    PixelFormat.TRANSLUCENT,
  ).apply {
    gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
    y = dp(26)
    title = context.getString(R.string.close_timer)
  }
  private val circle = GradientDrawable().apply { shape = GradientDrawable.OVAL }
  private val target = ImageView(context).apply {
    background = circle
    scaleType = ImageView.ScaleType.CENTER
    setImageResource(R.drawable.ic_close_timer)
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }
  private val location = IntArray(2)
  private val fade = Runnable { animate().alpha(0.54f).setDuration(280).start() }

  init {
    isClickable = true
    ViewCompat.replaceAccessibilityAction(
      this, AccessibilityActionCompat.ACTION_DISMISS, context.getString(R.string.close_timer)
    ) { _, _ ->
      hide()
      true
    }
  }

  override fun performClick(): Boolean {
    super.performClick()
    val intent = Intent(context, MainActivity::class.java)
      .setAction(Intent.ACTION_VIEW)
      .setData("gymtracker://workout".toUri())
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
    return true
  }

  private fun brighten() {
    removeCallbacks(fade)
    animate().cancel()
    alpha = 1f
  }

  private fun scheduleFade() {
    removeCallbacks(fade)
    postDelayed(fade, 4000)
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    val dx = event.rawX - downX
    val dy = event.rawY - downY
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        brighten()
        downX = event.rawX
        downY = event.rawY
        originX = params.x
        originY = params.y
      }
      MotionEvent.ACTION_MOVE -> {
        if (!dragging) {
          if (hypot(dx, dy) <= slop) return true
          dragging = true
          showTarget()
        }
        moveTo(originX + dx.roundToInt(), originY + dy.roundToInt())
        val inside = overTarget(event)
        if (inside != target.isSelected) highlight(inside)
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        val cancelled = event.actionMasked == MotionEvent.ACTION_CANCEL
        val tap = !dragging && !cancelled
        val dismiss = dragging && !cancelled && overTarget(event)
        if (dragging && (dismiss || cancelled)) moveTo(originX, originY)
        if (dismiss) {
          hide()
        } else {
          removeTarget()
          scheduleFade()
          if (tap) performClick()
        }
      }
    }
    return true
  }

  private fun moveTo(x: Int, y: Int) {
    params.x = x.coerceIn(0, (metrics.widthPixels - params.width).coerceAtLeast(0))
    params.y = y.coerceIn(0, (metrics.heightPixels - params.height).coerceAtLeast(0))
    windows.updateViewLayout(this, params)
  }

  private fun showTarget() {
    target.scaleX = 0.4f
    target.scaleY = 0.4f
    if (attach(target, targetParams)) highlight(false)
  }

  private fun overTarget(event: MotionEvent): Boolean {
    if (target.parent == null) return false
    // Use screen coordinates so the hit area follows navigation bars and rotation.
    if (target.isLaidOut) {
      target.getLocationOnScreen(location)
      location[0] += (target.width * target.scaleX / 2).roundToInt()
      location[1] += (target.height * target.scaleY / 2).roundToInt()
    } else {
      // A quick swipe can finish before the first layout pass.
      val frame = Rect()
      getWindowVisibleDisplayFrame(frame)
      location[0] = frame.centerX()
      location[1] = frame.bottom - targetParams.y - targetParams.height / 2
    }
    return hypot(event.rawX - location[0], event.rawY - location[1]) <= dp(62)
  }

  private fun highlight(inside: Boolean) {
    target.isSelected = inside
    circle.setColor(context.getColor(if (inside) R.color.timer_dismiss else R.color.timer_card))
    circle.setStroke(dp(2), context.getColor(if (inside) R.color.timer_text else R.color.brand_lime))
    val scale = if (inside) 1f else 0.76f
    target.animate().scaleX(scale).scaleY(scale).setDuration(140).start()
    alpha = if (inside) 0.28f else 1f
  }

  private fun removeTarget() {
    dragging = false
    target.animate().cancel()
    if (target.parent != null) windows.removeViewImmediate(target)
    alpha = 1f
  }

  private fun attach(view: View, layout: LayoutParams): Boolean {
    try {
      windows.addView(view, layout)
      return true
    } catch (_: WindowManager.BadTokenException) {
      // Overlay access may have been withdrawn during the app switch.
    } catch (_: SecurityException) {
      // The device may restrict overlays even with the user grant.
    }
    return false
  }

  fun show(value: WorkoutProgress) {
    progress = value
    if (parent != null || !Settings.canDrawOverlays(context)) return
    brighten()
    if (attach(this, params)) scheduleFade()
  }

  fun hide() {
    brighten()
    removeTarget()
    if (parent != null) windows.removeViewImmediate(this)
  }
}
