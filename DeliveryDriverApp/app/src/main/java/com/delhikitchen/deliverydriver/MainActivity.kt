package com.delhikitchen.deliverydriver

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.ColorStateList
import android.graphics.Color
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.LayoutInflater
import android.view.View
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.delhikitchen.deliverydriver.databinding.ActivityMainBinding
import android.graphics.drawable.ColorDrawable
import android.view.ViewGroup
import android.widget.PopupWindow
import com.delhikitchen.deliverydriver.databinding.DialogAdvancedConfigBinding
import com.delhikitchen.deliverydriver.databinding.LayoutMoodDropdownBinding
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding

    private val defaultServerUrl = "http://192.168.1.94:5140/api/tracking/location"

    private val prefs by lazy {
        getSharedPreferences("driver_prefs", Context.MODE_PRIVATE)
    }

    private var selectedCategory: String = "Food"

    // Website Moods
    private data class MoodItem(val name: String, val colorHex: String)
    private val websiteMoods = listOf(
        MoodItem("Classic Blue", "#0288D1"),
        MoodItem("Fresh Green", "#236348"),
        MoodItem("Warm Linen", "#B85D3A"),
        MoodItem("Cool Fog", "#2C5E8A"),
        MoodItem("Baby Pink", "#D81B60"),
        MoodItem("Dark Mode", "#1E293B")
    )

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { permissions ->
        val fineLocationGranted = permissions[Manifest.permission.ACCESS_FINE_LOCATION] ?: false
        val coarseLocationGranted = permissions[Manifest.permission.ACCESS_COARSE_LOCATION] ?: false
        val notificationGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            permissions[Manifest.permission.POST_NOTIFICATIONS] ?: true
        } else {
            true
        }

        if (fineLocationGranted || coarseLocationGranted) {
            if (!notificationGranted || !NotificationManagerCompat.from(this).areNotificationsEnabled()) {
                showNotificationPermissionDialog()
            }
            startSharingService()
        } else {
            Toast.makeText(
                this,
                "Precise location permission is required for live delivery tracking.",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        loadSavedSettings()
        setupListeners()
        observeServiceState()
    }

    override fun onResume() {
        super.onResume()
        updateUiForSharingState(LocationService.isRunning.value)
    }

    private fun loadSavedSettings() {
        val randomSuffix = (100..999).random()
        val defaultId = "Driver-$randomSuffix"
        val savedDriverId = prefs.getString("driver_id", defaultId) ?: defaultId
        val savedDeliveryType = prefs.getString("delivery_type", "Food") ?: "Food"
        val savedMoodHex = prefs.getString("mood_color", "#0288D1") ?: "#0288D1"

        binding.etDriverName.setText(savedDriverId)
        applyCategorySelection(savedDeliveryType)
        applyMoodColor(savedMoodHex)
    }

    private fun saveSettings() {
        val driverId = binding.etDriverName.text?.toString()?.trim() ?: "Driver 1"
        prefs.edit()
            .putString("driver_id", driverId)
            .putString("delivery_type", selectedCategory)
            .apply()
    }

    private fun setupListeners() {
        // Mood Dropdown
        binding.btnMoodDropdown.setOnClickListener {
            showMoodDropdownPopup()
        }

        // Toggle Sharing button
        binding.btnToggleSharing.setOnClickListener {
            saveSettings()
            if (LocationService.isRunning.value) {
                stopSharingService()
            } else {
                checkDeviceGpsAndPermissions()
            }
        }

        // Category Cards (Food & Grocery)
        binding.cardFood.setOnClickListener {
            if (!LocationService.isRunning.value) {
                applyCategorySelection("Food")
                saveSettings()
            }
        }

        binding.cardGrocery.setOnClickListener {
            if (!LocationService.isRunning.value) {
                applyCategorySelection("Grocery")
                saveSettings()
            }
        }

        // Gear Icon (Advanced Configuration)
        binding.btnGearSettings.setOnClickListener {
            promptAdvancedConfigConfirmation()
        }
    }

    private fun applyCategorySelection(category: String) {
        selectedCategory = if (category.equals("Grocery", true)) "Grocery" else "Food"
        if (selectedCategory == "Food") {
            binding.cardFood.strokeColor = ContextCompat.getColor(this, R.color.black)
            binding.cardFood.strokeWidth = dpToPx(3)
            binding.cardGrocery.strokeColor = ContextCompat.getColor(this, android.R.color.transparent)
            binding.cardGrocery.strokeWidth = dpToPx(0)
            binding.tvFoodLabel.text = "Food ✓"
            binding.tvGroceryLabel.text = "Grocery"
        } else {
            binding.cardGrocery.strokeColor = ContextCompat.getColor(this, R.color.black)
            binding.cardGrocery.strokeWidth = dpToPx(3)
            binding.cardFood.strokeColor = ContextCompat.getColor(this, android.R.color.transparent)
            binding.cardFood.strokeWidth = dpToPx(0)
            binding.tvGroceryLabel.text = "Grocery ✓"
            binding.tvFoodLabel.text = "Food"
        }
    }

    private fun showMoodDropdownPopup() {
        val popupBinding = LayoutMoodDropdownBinding.inflate(layoutInflater)
        val currentMoodHex = prefs.getString("mood_color", "#0288D1") ?: "#0288D1"

        // Set checkmark visibility based on current selection
        popupBinding.checkFreshGreen.visibility = if (currentMoodHex.equals("#236348", true)) View.VISIBLE else View.GONE
        popupBinding.checkWarmLinen.visibility = if (currentMoodHex.equals("#B85D3A", true)) View.VISIBLE else View.GONE
        popupBinding.checkCoolFog.visibility = if (currentMoodHex.equals("#2C5E8A", true)) View.VISIBLE else View.GONE
        popupBinding.checkBabyPink.visibility = if (currentMoodHex.equals("#C84B70", true) || currentMoodHex.equals("#D81B60", true)) View.VISIBLE else View.GONE
        popupBinding.checkMidnightDark.visibility = if (currentMoodHex.equals("#121E17", true) || currentMoodHex.equals("#1E293B", true)) View.VISIBLE else View.GONE
        popupBinding.checkClassicBlue.visibility = if (currentMoodHex.equals("#0288D1", true)) View.VISIBLE else View.GONE

        val popup = PopupWindow(
            popupBinding.root,
            dpToPx(230),
            ViewGroup.LayoutParams.WRAP_CONTENT,
            true
        ).apply {
            isOutsideTouchable = true
            isFocusable = true
            elevation = dpToPx(10).toFloat()
            setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        }

        fun onMoodSelected(name: String, colorHex: String) {
            prefs.edit().putString("mood_color", colorHex).putString("mood_name", name).apply()
            applyMoodColor(colorHex)
            popup.dismiss()
        }

        popupBinding.rowFreshGreen.setOnClickListener { onMoodSelected("Fresh Green", "#236348") }
        popupBinding.rowWarmLinen.setOnClickListener { onMoodSelected("Warm Linen", "#B85D3A") }
        popupBinding.rowCoolFog.setOnClickListener { onMoodSelected("Cool Fog", "#2C5E8A") }
        popupBinding.rowBabyPink.setOnClickListener { onMoodSelected("Baby Pink", "#C84B70") }
        popupBinding.rowMidnightDark.setOnClickListener { onMoodSelected("Midnight Dark", "#121E17") }
        popupBinding.rowClassicBlue.setOnClickListener { onMoodSelected("Classic Blue", "#0288D1") }

        // Align right edge of popup with the right edge of Mood dropdown
        val xOffset = -dpToPx(140)
        val yOffset = dpToPx(6)
        popup.showAsDropDown(binding.btnMoodDropdown, xOffset, yOffset)
    }

    private fun applyMoodColor(hexColor: String) {
        try {
            val color = Color.parseColor(hexColor)
            binding.headerBar.setBackgroundColor(color)
            binding.dotCurrentMood.backgroundTintList = ColorStateList.valueOf(color)

            val isDark = hexColor.equals("#121E17", true) || hexColor.equals("#1E293B", true)
            if (isDark) {
                // Dark mode contrast
                binding.tvAppTitle.setTextColor(Color.WHITE)
                binding.tvMoodLabel.setTextColor(Color.WHITE)
                binding.ivMoodArrow.imageTintList = ColorStateList.valueOf(Color.WHITE)
            } else {
                binding.tvAppTitle.setTextColor(Color.BLACK)
                binding.tvMoodLabel.setTextColor(Color.BLACK)
                binding.ivMoodArrow.imageTintList = ColorStateList.valueOf(Color.BLACK)
            }
        } catch (e: Exception) {
            binding.headerBar.setBackgroundColor(ContextCompat.getColor(this, R.color.header_bg))
        }
    }

    private fun promptAdvancedConfigConfirmation() {
        AlertDialog.Builder(this)
            .setTitle("Advanced Configuration")
            .setMessage("This is advanced configuration. Do you want to proceed?")
            .setPositiveButton("OK") { _, _ ->
                showAdvancedConfigDialog()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showAdvancedConfigDialog() {
        val dialogBinding = DialogAdvancedConfigBinding.inflate(LayoutInflater.from(this))
        val savedServerUrl = prefs.getString("server_url", defaultServerUrl) ?: defaultServerUrl
        dialogBinding.etDialogServerUrl.setText(savedServerUrl)

        val dialog = AlertDialog.Builder(this)
            .setView(dialogBinding.root)
            .setCancelable(false)
            .create()

        // Test Connection Button inside dialog
        dialogBinding.btnDialogTestConnection.setOnClickListener {
            val url = dialogBinding.etDialogServerUrl.text?.toString()?.trim() ?: defaultServerUrl
            dialogBinding.btnDialogTestConnection.isEnabled = false
            dialogBinding.btnDialogTestConnection.text = "Testing Connection..."
            dialogBinding.tvDialogTestResult.visibility = View.VISIBLE
            dialogBinding.tvDialogTestResult.text = "Sending ping to server..."
            dialogBinding.tvDialogTestResult.setTextColor(ContextCompat.getColor(this, R.color.text_secondary))

            lifecycleScope.launch {
                val (success, message) = NetworkClient.testConnection(url)
                dialogBinding.btnDialogTestConnection.isEnabled = true
                dialogBinding.btnDialogTestConnection.text = "Test Connection"
                dialogBinding.tvDialogTestResult.text = if (success) "✅ $message" else "❌ $message"
                dialogBinding.tvDialogTestResult.setTextColor(
                    if (success) ContextCompat.getColor(this@MainActivity, R.color.accent)
                    else ContextCompat.getColor(this@MainActivity, R.color.danger)
                )
            }
        }

        // Cancel
        dialogBinding.btnDialogCancel.setOnClickListener {
            dialog.dismiss()
        }

        // Save & Close
        dialogBinding.btnDialogSave.setOnClickListener {
            val newUrl = dialogBinding.etDialogServerUrl.text?.toString()?.trim().takeUnless { it.isNullOrEmpty() } ?: defaultServerUrl
            prefs.edit().putString("server_url", newUrl).apply()
            Toast.makeText(this, "Settings saved!", Toast.LENGTH_SHORT).show()
            dialog.dismiss()
        }

        dialog.show()
    }

    private fun checkDeviceGpsAndPermissions() {
        val locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        val isGpsEnabled = locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
        val isNetworkEnabled = locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)

        if (!isGpsEnabled && !isNetworkEnabled) {
            AlertDialog.Builder(this)
                .setTitle("Turn On Device Location (GPS)")
                .setMessage("Your phone's Location / GPS toggle is currently turned OFF. Please turn on Location in Quick Settings or Android Settings to allow live GPS tracking.")
                .setPositiveButton("Open Location Settings") { _, _ ->
                    startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
                }
                .setNegativeButton("Cancel", null)
                .show()
            return
        }

        checkPermissionsAndStart()
    }

    private fun checkPermissionsAndStart() {
        val permissionsToRequest = mutableListOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION
        )

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                permissionsToRequest.add(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        val missingPermissions = permissionsToRequest.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }

        if (missingPermissions.isEmpty()) {
            if (!NotificationManagerCompat.from(this).areNotificationsEnabled()) {
                showNotificationPermissionDialog()
                return
            }
            startSharingService()
        } else {
            permissionLauncher.launch(missingPermissions.toTypedArray())
        }
    }

    private fun showNotificationPermissionDialog() {
        AlertDialog.Builder(this)
            .setTitle("Enable Notifications")
            .setMessage("Notifications must be turned ON so the live location widget and Stop button can appear on your lock screen and notification bar.")
            .setPositiveButton("Open Settings") { _, _ ->
                val intent = Intent().apply {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        action = Settings.ACTION_APP_NOTIFICATION_SETTINGS
                        putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                    } else {
                        action = Settings.ACTION_APPLICATION_DETAILS_SETTINGS
                        data = Uri.fromParts("package", packageName, null)
                    }
                }
                startActivity(intent)
            }
            .setNegativeButton("Continue Anyway") { _, _ ->
                startSharingService()
            }
            .show()
    }

    private fun startSharingService() {
        val driverId = binding.etDriverName.text?.toString()?.trim().takeUnless { it.isNullOrEmpty() } ?: "Driver 1"
        val serverUrl = prefs.getString("server_url", defaultServerUrl) ?: defaultServerUrl
        val deliveryType = selectedCategory

        val serviceIntent = Intent(this, LocationService::class.java).apply {
            action = LocationService.ACTION_START
            putExtra(LocationService.EXTRA_DRIVER_ID, driverId)
            putExtra(LocationService.EXTRA_DELIVERY_TYPE, deliveryType)
            putExtra(LocationService.EXTRA_SERVER_URL, serverUrl)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ContextCompat.startForegroundService(this, serviceIntent)
        } else {
            startService(serviceIntent)
        }
    }

    private fun stopSharingService() {
        LocationService.forceStopLocally()
        updateUiForSharingState(false)

        val stopIntent = Intent(this, LocationService::class.java).apply {
            action = LocationService.ACTION_STOP
        }
        try {
            startService(stopIntent)
        } catch (e: Exception) {
            // Already stopped via forceStopLocally
        }
    }

    private fun observeServiceState() {
        lifecycleScope.launch {
            LocationService.isRunning.collectLatest { running ->
                updateUiForSharingState(running)
            }
        }

        lifecycleScope.launch {
            LocationService.latestLocation.collectLatest { update ->
                if (update != null && LocationService.isRunning.value) {
                    binding.tvLocationCoords.text = String.format(
                        Locale.US,
                        "Location: %.5f, %.5f",
                        update.latitude,
                        update.longitude
                    )
                    val speedMph = (update.speed ?: 0f) * 2.23694f
                    val accuracyText = if (update.accuracy != null) "±${update.accuracy.toInt()}m" else "High"
                    binding.tvTelemetryExtra.visibility = View.VISIBLE
                    binding.tvTelemetryExtra.text = String.format(
                        Locale.US,
                        "Speed: %.1f mph • Accuracy: %s",
                        speedMph,
                        accuracyText
                    )
                } else if (!LocationService.isRunning.value) {
                    binding.tvLocationCoords.text = "Location: Not sharing"
                    binding.tvTelemetryExtra.visibility = View.GONE
                }
            }
        }
    }

    private fun updateUiForSharingState(isSharing: Boolean) {
        if (isSharing) {
            val typeEmoji = if (selectedCategory == "Grocery") "🛒" else "🍔"

            // Button changes to STOP SHARING (Red)
            binding.btnToggleSharing.text = getString(R.string.stop_sharing)
            binding.btnToggleSharing.setIconResource(R.drawable.ic_stop)
            binding.btnToggleSharing.backgroundTintList = ColorStateList.valueOf(
                ContextCompat.getColor(this, R.color.danger)
            )

            // Status Card
            binding.tvStatusHeader.text = "Sharing Location ($typeEmoji $selectedCategory)"
            binding.tvStatusHeader.setTextColor(ContextCompat.getColor(this, R.color.accent))

            // Disable editing while active
            binding.etDriverName.isEnabled = false
            binding.cardFood.isClickable = false
            binding.cardGrocery.isClickable = false
        } else {
            // Button changes to START SHARING (Green)
            binding.btnToggleSharing.text = getString(R.string.start_sharing)
            binding.btnToggleSharing.setIconResource(R.drawable.ic_location)
            binding.btnToggleSharing.backgroundTintList = ColorStateList.valueOf(
                ContextCompat.getColor(this, R.color.accent)
            )

            // Status Card
            binding.tvStatusHeader.text = "Idle"
            binding.tvStatusHeader.setTextColor(ContextCompat.getColor(this, R.color.text_primary))
            binding.tvLocationCoords.text = "Location: Not sharing"
            binding.tvTelemetryExtra.visibility = View.GONE

            // Re-enable editing
            binding.etDriverName.isEnabled = true
            binding.cardFood.isClickable = true
            binding.cardGrocery.isClickable = true
        }
    }

    private fun dpToPx(dp: Int): Int {
        val density = resources.displayMetrics.density
        return (dp * density).toInt()
    }
}