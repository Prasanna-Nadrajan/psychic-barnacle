package com.streetarcade.app

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        // Switch back to normal theme from splash theme
        setTheme(R.style.Theme_StreetArcade)
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webView)

        // Configuration to make the PWA/React app feel native
        val webSettings: WebSettings = webView.settings
        webSettings.javaScriptEnabled = true
        webSettings.domStorageEnabled = true
        webSettings.databaseEnabled = true
        webSettings.mediaPlaybackRequiresUserGesture = false
        webSettings.setSupportMultipleWindows(false)

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                return false // Let WebView handle all routing internally
            }
        }
        
        webView.webChromeClient = WebChromeClient()
        
        // Disable overscroll bounce for better native game feel
        webView.overScrollMode = WebView.OVER_SCROLL_NEVER

        // Load the React Vite development server (10.0.2.2 is the emulator's host IP loopback)
        // In production, this would be the deployed HTTPS URL
        webView.loadUrl("http://10.0.2.2:5173")
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}
