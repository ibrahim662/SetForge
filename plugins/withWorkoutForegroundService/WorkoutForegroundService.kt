package com.setforge.app

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/**
 * Android foreground service that drives the live workout notification.
 *
 * Updating via NotificationManager.notify() directly bypasses any throttling
 * that occurs when going through expo-notifications' scheduler. The Handler
 * posts a 1-second tick loop entirely on the native side — JS involvement is
 * only required when the set count changes.
 *
 * Lifecycle:
 *  startService(ACTION_START)       → starts foreground mode + 1 s tick loop
 *  startService(ACTION_UPDATE_SETS) → update set count, re-notify immediately
 *  startService(ACTION_STOP)        → stop foreground, cancel notification
 *
 * When the task is removed from Recents, the service stays alive so the
 * notification remains visible, but the workout elapsed timer is frozen until
 * the app is opened again. The frozen elapsed value is also persisted for JS
 * recovery if the process is later killed.
 */
class WorkoutForegroundService : Service() {

    // ── Native tick loop ───────────────────────────────────────────────────
    private val handler = Handler(Looper.getMainLooper())
    private val tickRunnable = object : Runnable {
        override fun run() {
            val now = System.currentTimeMillis()

            if (restEndsAtMs > 0L) {
                // Use ceiling division so "3s remaining" fires at exactly 3 ticks left.
                val remainingSecs = ((restEndsAtMs - now + 999L) / 1_000L).toInt()

                // Countdown vibration: fire once at each of 3, 2, 1 seconds remaining.
                if (remainingSecs in 1..3 && vibratedSeconds.add(remainingSecs)) {
                    vibrateOnce()
                }

                // Bell at completion: play once when the timer hits zero.
                if (remainingSecs <= 0 && !bellPlayed) {
                    bellPlayed = true
                    restEndsAtMs = 0L
                    restExerciseName = ""
                    playBell()
                }
            }

            // Auto-clear any residual rest state (safety net for the non-bell path).
            if (restEndsAtMs > 0L && now >= restEndsAtMs) {
                restEndsAtMs = 0L
                restExerciseName = ""
            }

            postNotification()
            handler.postDelayed(this, 1_000L)
        }
    }

    // ── Session state (populated from Intent extras) ─────────────────
    private var startTimeMs: Long = 0L
    private var dayName: String = "Workout"
    private var completedSets: Int = 0
    private var routineId: String = ""
    private var dayId: String = ""
    private var sessionId: String = ""
    private var pausedWorkoutElapsedSeconds: Long? = null

    // ── Rest timer state ──────────────────────────────────────
    private var restEndsAtMs: Long = 0L
    private var restExerciseName: String = ""
    // Guards so vibration and bell each fire at most once per rest session.
    private val vibratedSeconds = mutableSetOf<Int>()
    private var bellPlayed = false

    companion object {
        private const val TAG = "SetForge"
        const val CHANNEL_ID = "setforge-workout-fg-v2"
        const val NOTIFICATION_ID = 4242

        const val ACTION_START = "com.setforge.app.WORKOUT_FG_START"
        const val ACTION_UPDATE_SETS = "com.setforge.app.WORKOUT_FG_UPDATE_SETS"
        const val ACTION_STOP = "com.setforge.app.WORKOUT_FG_STOP"
        const val ACTION_START_REST = "com.setforge.app.WORKOUT_FG_START_REST"
        const val ACTION_STOP_REST = "com.setforge.app.WORKOUT_FG_STOP_REST"

        const val EXTRA_DAY_NAME = "sf_dayName"
        const val EXTRA_START_TIME_MS = "sf_startTimeMs"
        const val EXTRA_COMPLETED_SETS = "sf_completedSets"
        const val EXTRA_ROUTINE_ID = "sf_routineId"
        const val EXTRA_DAY_ID = "sf_dayId"
        const val EXTRA_SESSION_ID = "sf_sessionId"
        const val EXTRA_REST_ENDS_AT_MS = "sf_restEndsAtMs"
        const val EXTRA_REST_EXERCISE_NAME = "sf_restExerciseName"
        const val STOPPED_SESSION_PREFS_NAME = "setforge_workout_service"
        const val KEY_LAST_STOPPED_SESSION_ID = "last_stopped_session_id"
        const val KEY_LAST_STOPPED_ELAPSED_SECONDS = "last_stopped_elapsed_seconds"

        /** Live reference used by the JS module to call updateSets without an Intent round-trip. */
        @Volatile var instance: WorkoutForegroundService? = null
    }

    fun getWorkoutElapsedSeconds(): Long {
        pausedWorkoutElapsedSeconds?.let { return it }
        return ((System.currentTimeMillis() - startTimeMs).coerceAtLeast(0L)) / 1_000L
    }

    // ── Service lifecycle ──────────────────────────────────────────────────

    override fun onCreate() {
        super.onCreate()
        instance = this
        Log.d(TAG, "[FGService] onCreate — service created, process=${android.os.Process.myPid()}")
        ensureChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent == null) {
            Log.w(TAG, "[FGService] onStartCommand — null intent (OS restart). Stopping self.")
            stopSelf()
            return START_NOT_STICKY
        }
        Log.d(TAG, "[FGService] onStartCommand — action=${intent.action} sdk=${Build.VERSION.SDK_INT}")

        // ── Permission diagnostic (Android 13+ / API 33+) ──────────────────
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val postResult = ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            val granted = postResult == PackageManager.PERMISSION_GRANTED
            Log.d(TAG, "[FGService] POST_NOTIFICATIONS granted=$granted (raw=$postResult)")
        }

        when (intent.action) {
            ACTION_START -> {
                dayName = intent.getStringExtra(EXTRA_DAY_NAME) ?: "Workout"
                startTimeMs = intent.getLongExtra(EXTRA_START_TIME_MS, System.currentTimeMillis())
                completedSets = intent.getIntExtra(EXTRA_COMPLETED_SETS, 0)
                routineId = intent.getStringExtra(EXTRA_ROUTINE_ID) ?: ""
                dayId = intent.getStringExtra(EXTRA_DAY_ID) ?: ""
                sessionId = intent.getStringExtra(EXTRA_SESSION_ID) ?: ""
                pausedWorkoutElapsedSeconds = null
                clearPersistedStoppedSessionState()
                Log.d(TAG, "[FGService] ACTION_START — dayName=$dayName startTimeMs=$startTimeMs sets=$completedSets")

                val notification = buildNotification()
                @Suppress("DEPRECATION")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    Log.d(TAG, "[FGService] startForeground with FOREGROUND_SERVICE_TYPE_DATA_SYNC (API 34+)")
                    startForeground(
                        NOTIFICATION_ID,
                        notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC,
                    )
                } else {
                    Log.d(TAG, "[FGService] startForeground without type (API<34)")
                    startForeground(NOTIFICATION_ID, notification)
                }

                handler.removeCallbacks(tickRunnable)
                handler.postDelayed(tickRunnable, 1_000L)
                Log.d(TAG, "[FGService] Tick loop started")
            }
            ACTION_UPDATE_SETS -> {
                val prev = completedSets
                completedSets = intent.getIntExtra(EXTRA_COMPLETED_SETS, completedSets)
                Log.d(TAG, "[FGService] ACTION_UPDATE_SETS — sets $prev → $completedSets")
                postNotification()
            }
            ACTION_STOP -> {
                Log.d(TAG, "[FGService] ACTION_STOP — stopping foreground service")
                stopForegroundAndNotification()
                stopSelf()
            }
            ACTION_START_REST -> {
                restEndsAtMs = intent.getLongExtra(EXTRA_REST_ENDS_AT_MS, 0L)
                restExerciseName = intent.getStringExtra(EXTRA_REST_EXERCISE_NAME) ?: ""
                vibratedSeconds.clear()
                bellPlayed = false
                Log.d(TAG, "[FGService] ACTION_START_REST — restEndsAtMs=$restEndsAtMs exercise=$restExerciseName")
                postNotification()
            }
            ACTION_STOP_REST -> {
                Log.d(TAG, "[FGService] ACTION_STOP_REST — clearing rest state")
                restEndsAtMs = 0L
                restExerciseName = ""
                vibratedSeconds.clear()
                bellPlayed = false
                postNotification()
            }
        }

        return START_STICKY
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        pausedWorkoutElapsedSeconds = ((System.currentTimeMillis() - startTimeMs).coerceAtLeast(0L)) / 1_000L
        Log.d(TAG, "[FGService] onTaskRemoved — freezing workout timer because task was removed from Recents")
        persistStoppedSessionState("task_removed")
        handler.removeCallbacks(tickRunnable)
        postNotification()
        if (restEndsAtMs > 0L) {
            handler.postDelayed(tickRunnable, 1_000L)
        }
        super.onTaskRemoved(rootIntent)
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        Log.d(TAG, "[FGService] onDestroy")
        handler.removeCallbacks(tickRunnable)
        instance = null
        super.onDestroy()
    }

    // ── Notification helpers ───────────────────────────────────────────────

    private fun postNotification() {
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(NOTIFICATION_ID, buildNotification())
    }

    private fun persistStoppedSessionState(reason: String) {
        if (sessionId.isBlank()) {
            Log.d(TAG, "[FGService] persistStoppedSessionState skipped — missing sessionId ($reason)")
            return
        }

        val elapsedSeconds = getWorkoutElapsedSeconds()
        getSharedPreferences(STOPPED_SESSION_PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_LAST_STOPPED_SESSION_ID, sessionId)
            .putLong(KEY_LAST_STOPPED_ELAPSED_SECONDS, elapsedSeconds)
            .apply()
        Log.d(TAG, "[FGService] Persisted stopped session state — sessionId=$sessionId elapsed=$elapsedSeconds reason=$reason")
    }

    private fun clearPersistedStoppedSessionState() {
        getSharedPreferences(STOPPED_SESSION_PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_LAST_STOPPED_SESSION_ID)
            .remove(KEY_LAST_STOPPED_ELAPSED_SECONDS)
            .apply()
    }

    private fun buildNotification(): Notification {
        // Tap opens (or brings back to front) the active workout screen.
        val tapIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("routineId", routineId)
            putExtra("dayId", dayId)
        }
        val pendingTap = PendingIntent.getActivity(
            this,
            0,
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val now = System.currentTimeMillis()

        // ── Rest-timer mode ─────────────────────────────────────────
        if (restEndsAtMs > now) {
            val remainingSecs = ((restEndsAtMs - now) / 1_000L).toInt()
            val restStr = when {
                remainingSecs >= 60 -> "${remainingSecs / 60}m ${remainingSecs % 60}s"
                else -> "${remainingSecs}s"
            }
            return NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.notification_icon)
                .setContentTitle("⏱ $restStr — $dayName")
                .setContentText("Resting after $restExerciseName")
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setContentIntent(pendingTap)
                .build()
        }

        // ── Workout mode ───────────────────────────────────────────
        val elapsed = getWorkoutElapsedSeconds()
        val totalMinutes = elapsed / 60L
        val seconds = elapsed % 60L
        val timeStr = String.format("%02d:%02d", totalMinutes, seconds)
        val setsStr = if (completedSets == 1) "1 set completed" else "$completedSets sets completed"

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.notification_icon)
            .setContentTitle("SetForge · $dayName")
            .setContentText("$setsStr · $timeStr")
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(pendingTap)
            .build()
    }

    // ── Vibration ─────────────────────────────────────────────────────────────

    @Suppress("DEPRECATION")
    private fun vibrateOnce() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE)
                        as android.os.VibratorManager
                vm.defaultVibrator.vibrate(
                    VibrationEffect.createOneShot(80L, VibrationEffect.DEFAULT_AMPLITUDE),
                )
            } else {
                val vib = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vib.vibrate(VibrationEffect.createOneShot(80L, VibrationEffect.DEFAULT_AMPLITUDE))
                } else {
                    vib.vibrate(80L)
                }
            }
        } catch (e: Exception) {
            Log.w(TAG, "[FGService] vibrateOnce failed: ${e.message}")
        }
    }

    // ── Bell sound ────────────────────────────────────────────────────────────
    // Played via USAGE_ALARM so it bypasses silent/DND mode.

    private fun playBell() {
        try {
            val mp = MediaPlayer()
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build(),
            )
            val afd = resources.openRawResourceFd(R.raw.bell) ?: run {
                mp.release()
                return
            }
            mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
            afd.close()
            mp.isLooping = false
            mp.setOnCompletionListener { it.release() }
            mp.setOnErrorListener { p, _, _ -> p.release(); true }
            mp.prepare()
            mp.start()
            Log.d(TAG, "[FGService] playBell — started")
        } catch (e: Exception) {
            Log.e(TAG, "[FGService] playBell failed: ${e.message}")
        }
    }

    private fun stopForegroundAndNotification(clearPersistedState: Boolean = true) {
        handler.removeCallbacks(tickRunnable)
        if (clearPersistedState) {
            clearPersistedStoppedSessionState()
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        nm.cancel(NOTIFICATION_ID)
    }

    private fun ensureChannel() {
        val bellResId = resources.getIdentifier("bell", "raw", packageName)
        Log.d(TAG, "[FGService] bell resource id=$bellResId")

        val soundUri = android.net.Uri.parse("android.resource://$packageName/raw/bell")
        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()

        val channel = NotificationChannel(
            CHANNEL_ID,
            "Active Workout",
            NotificationManager.IMPORTANCE_HIGH,
        ).apply {
            description = "Live workout session tracker"
            setSound(soundUri, attrs)
            enableVibration(true)
            vibrationPattern = longArrayOf(0L, 220L, 80L, 220L)
            setShowBadge(false)
        }
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(channel)
    }
}
