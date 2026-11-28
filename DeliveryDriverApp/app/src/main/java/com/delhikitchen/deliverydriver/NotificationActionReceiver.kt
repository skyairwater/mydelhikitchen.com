package com.delhikitchen.deliverydriver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class NotificationActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == ACTION_STOP_SERVICE) {
            Log.d(TAG, "Stop Sharing action clicked on notification! Stopping location service immediately.")
            LocationService.stopFromNotification(context)
        }
    }

    companion object {
        private const val TAG = "NotificationActionReceiver"
        const val ACTION_STOP_SERVICE = "com.delhikitchen.deliverydriver.ACTION_STOP_SERVICE"
    }
}