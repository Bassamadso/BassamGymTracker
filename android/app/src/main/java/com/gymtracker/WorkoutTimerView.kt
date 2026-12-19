package com.gymtracker

import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import android.view.View
import java.util.Locale
import kotlin.math.min

internal fun Context.supportsWorkoutPip() =
  Build.VERSION.SDK_INT >= 26 &&
    packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE)

internal data class WorkoutProgress(
  val start: Long,
  val end: Long,
  val logged: Int,
  val total: Int,
  val setsLabel: String,
  val workoutLabel: String,
  val restLabel: String,
)

// Use the original deadlines even when the JS runtime is paused.
internal open class WorkoutTimerView(context: Context) : View(context) {
  var progress: WorkoutProgress? = null
    set(value) {
      field = value
      invalidate()
    }

  private val ink = context.getColor(R.color.brand_bg)
  private val lime = context.getColor(R.color.brand_lime)
  private val card = context.getColor(R.color.timer_card)
  private val restCard = context.getColor(R.color.timer_rest)
  private val border = context.getColor(R.color.timer_border)
  private val text = context.getColor(R.color.timer_text)
  private val muted = context.getColor(R.color.timer_muted)
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    typeface = Typeface.create("sans-serif-black", Typeface.NORMAL)
    strokeCap = Paint.Cap.ROUND
  }

  override fun onDraw(canvas: Canvas) {
    val progress = progress ?: return
    val now = System.currentTimeMillis()
    val remaining = progress.end - now
    val resting = remaining > 0
    val elapsed = (now - progress.start).coerceAtLeast(0)
    val seconds = if (resting) (remaining + 999) / 1000 else elapsed / 1000
    val label = if (resting) progress.restLabel else progress.workoutLabel
    val clock = if (seconds >= 3600) {
      String.format(Locale.ROOT, "%d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)
    } else {
      String.format(Locale.ROOT, "%02d:%02d", seconds / 60, seconds % 60)
    }
    val sets = if (progress.total > 0) "${progress.logged}/${progress.total}" else ""
    val scale = min(width / 148f, height / 64f)
    canvas.translate((width - 148 * scale) / 2, (height - 64 * scale) / 2)
    canvas.scale(scale, scale)
    paint.color = if (resting) restCard else card
    canvas.drawRoundRect(0f, 0f, 148f, 64f, 21f, 21f, paint)
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 1.2f
    paint.color = if (resting) lime else border
    canvas.drawRoundRect(0.7f, 0.7f, 147.3f, 63.3f, 21f, 21f, paint)
    paint.style = Paint.Style.FILL
    drawFace(canvas, resting)

    val left = 51f
    val right = 135f
    val span = right - left
    paint.color = lime
    paint.textAlign = Paint.Align.LEFT
    paint.textSize = 10.5f
    paint.textSize *= min(1f, (span - 4f) / (paint.measureText(label) + paint.measureText(sets)))
    canvas.drawText(label, left, 18f, paint)
    paint.textAlign = Paint.Align.RIGHT
    paint.color = muted
    canvas.drawText(sets, right, 18f, paint)
    paint.textAlign = Paint.Align.CENTER
    paint.color = text
    paint.textSize = 25f
    paint.textSize *= min(1f, (span + 2f) / paint.measureText(clock))
    val center = if (sets.isEmpty()) 40f else 34f
    canvas.drawText(clock, left + span / 2, center - (paint.ascent() + paint.descent()) / 2, paint)
    if (sets.isNotEmpty()) {
      paint.color = border
      canvas.drawRoundRect(left, 50f, right, 54f, 2f, 2f, paint)
      paint.color = lime
      val fraction = progress.logged.toFloat() / progress.total
      canvas.drawRoundRect(left, 50f, left + span * fraction, 54f, 2f, 2f, paint)
    }
    contentDescription = if (sets.isEmpty()) "$label $clock"
      else "$label $clock, $sets ${progress.setsLabel}"
    val delay = if (resting) (remaining - 1) % 1000 + 1 else 1000 - elapsed % 1000
    postInvalidateDelayed(delay)
  }

  private fun drawFace(canvas: Canvas, resting: Boolean) {
    paint.color = lime
    canvas.drawCircle(27f, 32f, 18f, paint)
    paint.color = ink
    canvas.drawRoundRect(10f, 20f, 44f, 25.5f, 3f, 3f, paint)
    for (x in floatArrayOf(19.5f, 34.5f)) {
      if (resting) {
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = 2f
        canvas.drawArc(x - 3f, 28.5f, x + 3f, 33.5f, 15f, 150f, false, paint)
      } else {
        canvas.drawOval(x - 2f, 28.5f, x + 2f, 34.5f, paint)
      }
    }
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 1.9f
    canvas.drawArc(23.5f, 33.5f, 30.5f, 39.5f, 15f, 150f, false, paint)
    paint.style = Paint.Style.FILL
  }
}
