package com.setforge.app

import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

private const val TAG = "SetForge"

/**
 * React Native bridge module exposing WorkoutForegroundService to JavaScript.
 *
 * JS API (Platform.OS === 'android' only):
 *   WorkoutService.startService(dayName, startTimeMs, completedSets, routineId, dayId)
 *   WorkoutService.updateSets(completedSets)
 *   WorkoutService.stopService()
 *
 * Note: startTimeMs is passed as Double from JS (JS numbers are 64-bit floats).
 */
class WorkoutServiceModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "WorkoutService"

    @ReactMethod
    fun startService(
        dayName: String,
        startTimeMs: Double,
        completedSets: Int,
        routineId: String,
        dayId: String,
        sessionId: String,
    ) {
        Log.d(TAG, "[JSBridge] startService called — dayName=$dayName startTimeMs=$startTimeMs sets=$completedSets")
        val intent = Intent(reactContext, WorkoutForegroundService::class.java).apply {
            action = WorkoutForegroundService.ACTION_START
            putExtra(WorkoutForegroundService.EXTRA_DAY_NAME, dayName)
            putExtra(WorkoutForegroundService.EXTRA_START_TIME_MS, startTimeMs.toLong())
            putExtra(WorkoutForegroundService.EXTRA_COMPLETED_SETS, completedSets)
            putExtra(WorkoutForegroundService.EXTRA_ROUTINE_ID, routineId)
            putExtra(WorkoutForegroundService.EXTRA_DAY_ID, dayId)
            putExtra(WorkoutForegroundService.EXTRA_SESSION_ID, sessionId)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Log.d(TAG, "[JSBridge] calling startForegroundService (API ${Build.VERSION.SDK_INT})")
            reactContext.startForegroundService(intent)
        } else {
            Log.d(TAG, "[JSBridge] calling startService (API<26)")
            reactContext.startService(intent)
        }
    }

    @ReactMethod
    fun updateSets(completedSets: Int) {
        Log.d(TAG, "[JSBridge] updateSets called — sets=$completedSets")
        // Prefer direct instance call to avoid Intent overhead on the hot path.
        val instance = WorkoutForegroundService.instance
        if (instance != null) {
            // Post to the service's main-thread Handler for thread safety.
            android.os.Handler(android.os.Looper.getMainLooper()).post {
                val intent = Intent(reactContext, WorkoutForegroundService::class.java).apply {
                    action = WorkoutForegroundService.ACTION_UPDATE_SETS
                    putExtra(WorkoutForegroundService.EXTRA_COMPLETED_SETS, completedSets)
                }
                reactContext.startService(intent)
            }
        }
    }

    @ReactMethod
    fun stopService() {
        Log.d(TAG, "[JSBridge] stopService called")
        val intent = Intent(reactContext, WorkoutForegroundService::class.java).apply {
            action = WorkoutForegroundService.ACTION_STOP
        }
        reactContext.startService(intent)
    }

    @ReactMethod
    fun startRest(restEndsAtMs: Double, exerciseName: String) {
        Log.d(TAG, "[JSBridge] startRest called — restEndsAtMs=$restEndsAtMs exercise=$exerciseName")
        val intent = Intent(reactContext, WorkoutForegroundService::class.java).apply {
            action = WorkoutForegroundService.ACTION_START_REST
            putExtra(WorkoutForegroundService.EXTRA_REST_ENDS_AT_MS, restEndsAtMs.toLong())
            putExtra(WorkoutForegroundService.EXTRA_REST_EXERCISE_NAME, exerciseName)
        }
        reactContext.startService(intent)
    }

    @ReactMethod
    fun stopRest() {
        Log.d(TAG, "[JSBridge] stopRest called")
        val intent = Intent(reactContext, WorkoutForegroundService::class.java).apply {
            action = WorkoutForegroundService.ACTION_STOP_REST
        }
        reactContext.startService(intent)
    }

    @ReactMethod
    fun getWorkoutElapsedSeconds(promise: Promise) {
        val instance = WorkoutForegroundService.instance
        if (instance == null) {
            promise.resolve(-1.0)
            return
        }
        promise.resolve(instance.getWorkoutElapsedSeconds().toDouble())
    }

    @ReactMethod
    fun consumeLastStoppedElapsedSeconds(sessionId: String, promise: Promise) {
        val prefs = reactContext.getSharedPreferences(
            WorkoutForegroundService.STOPPED_SESSION_PREFS_NAME,
            Context.MODE_PRIVATE,
        )
        val storedSessionId = prefs.getString(WorkoutForegroundService.KEY_LAST_STOPPED_SESSION_ID, null)

        if (storedSessionId != sessionId) {
            promise.resolve(-1.0)
            return
        }

        val elapsedSeconds = prefs.getLong(WorkoutForegroundService.KEY_LAST_STOPPED_ELAPSED_SECONDS, -1L)
        prefs.edit()
            .remove(WorkoutForegroundService.KEY_LAST_STOPPED_SESSION_ID)
            .remove(WorkoutForegroundService.KEY_LAST_STOPPED_ELAPSED_SECONDS)
            .apply()

        promise.resolve(elapsedSeconds.toDouble())
    }
}
