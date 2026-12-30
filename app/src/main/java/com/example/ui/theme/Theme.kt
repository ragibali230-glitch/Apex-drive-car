package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val EpicDriveColorScheme = darkColorScheme(
  primary = RacingOrange,
  secondary = RacingCyan,
  tertiary = RacingYellow,
  background = RacingBgDark,
  surface = RacingSurface,
  onPrimary = RacingBgDark,
  onSecondary = RacingBgDark,
  onBackground = RacingTextPrimary,
  onSurface = RacingTextPrimary
)

@Composable
fun MyApplicationTheme(
  content: @Composable () -> Unit
) {
  MaterialTheme(
    colorScheme = EpicDriveColorScheme,
    typography = Typography,
    content = content
  )
}
