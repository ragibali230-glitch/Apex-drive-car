package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import com.example.ui.theme.MyApplicationTheme
import com.example.ui.theme.RacingBgDark
import com.example.ui.theme.RacingOrange
import com.example.ui.theme.RacingSurface
import com.example.ui.theme.RacingTextMuted
import com.example.ui.theme.RacingTextPrimary

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    WindowCompat.getInsetsController(window, window.decorView).apply {
      isAppearanceLightStatusBars = false
      isAppearanceLightNavigationBars = false
    }

    setContent {
      MyApplicationTheme {
        EpicDriveHostScreen(
          onExitConfirmed = { finish() }
        )
      }
    }
  }
}

class EpicDriveBridge(
  private val context: Context,
  private val onRequestExit: () -> Unit,
  private val onCloseApp: () -> Unit
) {
  @JavascriptInterface
  fun vibrate(durationMs: Long) {
    val safeMs = durationMs.coerceIn(10L, 400L)
    try {
      val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val manager = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        manager?.defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      }
      if (vibrator?.hasVibrator() == true) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          vibrator.vibrate(VibrationEffect.createOneShot(safeMs, VibrationEffect.DEFAULT_AMPLITUDE))
        } else {
          @Suppress("DEPRECATION")
          vibrator.vibrate(safeMs)
        }
      }
    } catch (_e: Exception) {
      // Ignore if device lacks vibrator hardware
    }
  }

  @JavascriptInterface
  fun requestExit() {
    onRequestExit()
  }

  @JavascriptInterface
  fun closeApp() {
    onCloseApp()
  }

  @JavascriptInterface
  fun onAdBannerReady(heightPx: Int) {
    Log.d("EpicDriveAds", "Reserved banner slot ready: ${heightPx}px")
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun EpicDriveHostScreen(
  onExitConfirmed: () -> Unit
) {
  val context = LocalContext.current
  var showExitDialog by remember { mutableStateOf(false) }
  var webViewRef by remember { mutableStateOf<WebView?>(null) }

  BackHandler {
    val wv = webViewRef
    if (wv != null) {
      wv.evaluateJavascript(
        "(function(){ return window.EpicDriveApp ? window.EpicDriveApp.handleBackButton() : false; })()"
      ) { result ->
        if (result != "true") {
          showExitDialog = true
        }
      }
    } else {
      showExitDialog = true
    }
  }

  DisposableEffect(Unit) {
    onDispose {
      webViewRef?.apply {
        stopLoading()
        destroy()
      }
      webViewRef = null
    }
  }

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(RacingBgDark)
      .windowInsetsPadding(WindowInsets.safeDrawing)
  ) {
    AndroidView(
      modifier = Modifier
        .fillMaxSize()
        .testTag("epic_drive_webview"),
      factory = { ctx ->
        WebView(ctx).apply {
          layoutParams = ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
          )
          setBackgroundColor(Color.parseColor("#060A14"))
          setLayerType(View.LAYER_TYPE_HARDWARE, null)
          isVerticalScrollBarEnabled = false
          isHorizontalScrollBarEnabled = false
          overScrollMode = View.OVER_SCROLL_NEVER

          settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            useWideViewPort = true
            loadWithOverviewMode = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
          }

          val activity = context as? ComponentActivity
          addJavascriptInterface(
            EpicDriveBridge(
              context = ctx,
              onRequestExit = {
                activity?.runOnUiThread { showExitDialog = true }
              },
              onCloseApp = {
                activity?.runOnUiThread { onExitConfirmed() }
              }
            ),
            "AndroidBridge"
          )

          webViewClient = object : WebViewClient() {}
          webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
              consoleMessage?.let {
                Log.d("EpicDriveWeb", "${it.message()} @${it.lineNumber()}")
              }
              return true
            }
          }

          loadUrl("file:///android_asset/index.html")
          webViewRef = this
        }
      }
    )

    if (showExitDialog) {
      AlertDialog(
        onDismissRequest = { showExitDialog = false },
        containerColor = RacingSurface,
        titleContentColor = RacingTextPrimary,
        textContentColor = RacingTextMuted,
        title = {
          Text(
            text = "EXIT EPIC DRIVE CAR?",
            style = MaterialTheme.typography.titleLarge
          )
        },
        text = {
          Text(
            text = "Your unlocked cars, upgrades, stars, and coins are saved automatically.",
            style = MaterialTheme.typography.bodyLarge
          )
        },
        confirmButton = {
          Button(
            onClick = {
              showExitDialog = false
              onExitConfirmed()
            },
            colors = ButtonDefaults.buttonColors(containerColor = RacingOrange),
            modifier = Modifier.testTag("confirm_exit_button")
          ) {
            Text(text = "EXIT", style = MaterialTheme.typography.labelLarge)
          }
        },
        dismissButton = {
          TextButton(
            onClick = { showExitDialog = false },
            modifier = Modifier.testTag("cancel_exit_button")
          ) {
            Text(
              text = "STAY",
              color = RacingTextPrimary,
              style = MaterialTheme.typography.labelLarge
            )
          }
        }
      )
    }
  }
}
