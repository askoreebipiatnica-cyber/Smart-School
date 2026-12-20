package ru.umnayashkola.app

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.speech.tts.TextToSpeech
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var lastBackPressTime: Long = 0L
    private var textToSpeech: TextToSpeech? = null
    @Volatile
    private var isTtsReady: Boolean = false

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback
        filePathCallback = null
        if (callback == null) return@registerForActivityResult

        val results = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        callback.onReceiveValue(results)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WebView.setWebContentsDebuggingEnabled(false)
        initRussianTts()

        webView = WebView(this)
        setContentView(webView)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = false
            allowFileAccess = false
            allowContentAccess = false
            setGeolocationEnabled(false)
            setSupportMultipleWindows(false)
            @Suppress("DEPRECATION")
            saveFormData = false
            @Suppress("DEPRECATION")
            allowFileAccessFromFileURLs = false
            @Suppress("DEPRECATION")
            allowUniversalAccessFromFileURLs = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            builtInZoomControls = false
            displayZoomControls = false
            useWideViewPort = true
            loadWithOverviewMode = true
            userAgentString = "$userAgentString UmnayaShkolaAPK/2.1.6"
        }

        webView.addJavascriptInterface(
            AndroidBridge(
                activity = this,
                webView = webView,
                speakCallback = { text -> speakRussian(text) },
                stopSpeakCallback = { stopSpeakingRussian() }
            ),
            "AndroidBridge"
        )

        webView.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse {
                val url = request.url
                if (url != null && url.scheme.equals("https", ignoreCase = true) &&
                    url.host.equals(VIRTUAL_HOST, ignoreCase = true)
                ) {
                    val assetResponse = assetLoader.shouldInterceptRequest(url)
                    if (assetResponse != null) {
                        return assetResponse
                    }
                }
                // Strictly block any external or unknown subresource requests inside offline WebView
                return WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    403,
                    "Forbidden",
                    emptyMap(),
                    ByteArrayInputStream(ByteArray(0))
                )
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val url = request.url ?: return true
                val host = url.host ?: ""
                if (url.scheme.equals("https", ignoreCase = true) && host.equals(VIRTUAL_HOST, ignoreCase = true)) {
                    return false
                }
                if (isSafePublicHttpsUrl(url)) {
                    return try {
                        val intent = Intent(Intent.ACTION_VIEW, url).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(intent)
                        true
                    } catch (_: Exception) {
                        true
                    }
                }
                // Block non-HTTPS schemes and local/private network addresses
                return true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                return try {
                    val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "application/json"
                    }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    false
                }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "(function(){ return window.__handleAndroidBack ? window.__handleAndroidBack() : false; })()"
                ) { rawResult ->
                    val handled = rawResult?.trim() == "true"
                    if (!handled) {
                        val now = System.currentTimeMillis()
                        if (now - lastBackPressTime < 2000L) {
                            finish()
                        } else {
                            lastBackPressTime = now
                            Toast.makeText(
                                this@MainActivity,
                                "Нажмите «Назад» ещё раз для выхода",
                                Toast.LENGTH_SHORT
                            ).show()
                        }
                    }
                }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl("https://$VIRTUAL_HOST/assets/www/index.html")
        }
    }

    private fun initRussianTts() {
        try {
            textToSpeech = TextToSpeech(this) { status ->
                if (status == TextToSpeech.SUCCESS) {
                    val ruLocale = Locale("ru", "RU")
                    val res = textToSpeech?.setLanguage(ruLocale)
                    textToSpeech?.setSpeechRate(0.92f)
                    textToSpeech?.setPitch(1.03f)
                    isTtsReady = res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED
                } else {
                    isTtsReady = false
                }
            }
        } catch (_: Exception) {
            isTtsReady = false
        }
    }

    private fun speakRussian(rawText: String): Boolean {
        val clean = rawText.trim().take(400)
        if (clean.isEmpty() || !isTtsReady) return false
        return try {
            textToSpeech?.stop()
            val code = textToSpeech?.speak(clean, TextToSpeech.QUEUE_FLUSH, null, "umnaya_shkola_tts")
            code == TextToSpeech.SUCCESS
        } catch (_: Exception) {
            false
        }
    }

    private fun stopSpeakingRussian() {
        try {
            textToSpeech?.stop()
        } catch (_: Exception) {}
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        try {
            textToSpeech?.stop()
            textToSpeech?.shutdown()
            textToSpeech = null
        } catch (_: Exception) {}
        webView.removeJavascriptInterface("AndroidBridge")
        webView.destroy()
        super.onDestroy()
    }

    private class AndroidBridge(
        private val activity: AppCompatActivity,
        private val webView: WebView,
        private val speakCallback: (String) -> Boolean,
        private val stopSpeakCallback: () -> Unit
    ) {
        @JavascriptInterface
        fun isNativeApk(): Boolean = true

        @JavascriptInterface
        fun speakText(text: String): Boolean {
            return speakCallback(text)
        }

        @JavascriptInterface
        fun stopSpeaking() {
            stopSpeakCallback()
        }

        @JavascriptInterface
        fun openExternalUrl(url: String) {
            val trimmed = url.trim()
            if (trimmed.length > 500) return
            val parsed = try {
                Uri.parse(trimmed)
            } catch (_: Exception) {
                return
            }
            if (!isSafePublicHttpsUrl(parsed)) return
            activity.runOnUiThread {
                try {
                    val intent = Intent(Intent.ACTION_VIEW, parsed).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    activity.startActivity(intent)
                } catch (_: Exception) {
                    Toast.makeText(activity, "Не удалось открыть ссылку в браузере", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun printPage() {
            activity.runOnUiThread {
                try {
                    val printManager = activity.getSystemService(Context.PRINT_SERVICE) as? PrintManager
                    if (printManager != null) {
                        val adapter = webView.createPrintDocumentAdapter("Умная Школа")
                        printManager.print(
                            "Умная Школа",
                            adapter,
                            PrintAttributes.Builder().build()
                        )
                    }
                } catch (_: Exception) {
                    Toast.makeText(activity, "Не удалось открыть печать на устройстве", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun saveBase64File(filename: String, mimeType: String, base64Data: String): Boolean {
            return try {
                val safeName = filename
                    .replace(Regex("[^a-zA-Z0-9а-яА-ЯёЁ._-]"), "_")
                    .replace("..", "_")
                    .trim('_', '.')
                    .take(120)
                val ext = safeName.substringAfterLast('.', "").lowercase(Locale.ROOT)
                val allowedMime = ALLOWED_EXPORT_TYPES[ext] ?: return false
                val reqMime = mimeType.trim().lowercase(Locale.ROOT)
                if (reqMime.isNotEmpty() && reqMime != allowedMime) return false

                val cleanBase64 = if (base64Data.contains(",")) {
                    base64Data.substringAfter(",")
                } else {
                    base64Data
                }
                val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)
                if (bytes.isEmpty() || bytes.size > 10 * 1024 * 1024) return false

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                        put(MediaStore.Downloads.MIME_TYPE, allowedMime)
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val resolver = activity.contentResolver
                    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return false
                    try {
                        val stream = resolver.openOutputStream(uri) ?: run {
                            resolver.delete(uri, null, null)
                            return false
                        }
                        stream.use { out ->
                            out.write(bytes)
                        }
                        values.clear()
                        values.put(MediaStore.Downloads.IS_PENDING, 0)
                        resolver.update(uri, values, null, null)
                    } catch (writeErr: Exception) {
                        try {
                            resolver.delete(uri, null, null)
                        } catch (_: Exception) {}
                        throw writeErr
                    }
                } else {
                    @Suppress("DEPRECATION")
                    val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                    if (!downloadsDir.exists()) downloadsDir.mkdirs()
                    val outFile = File(downloadsDir, safeName)
                    if (!outFile.canonicalPath.startsWith(downloadsDir.canonicalPath + File.separator)) {
                        return false
                    }
                    FileOutputStream(outFile).use { it.write(bytes) }
                }

                activity.runOnUiThread {
                    Toast.makeText(
                        activity,
                        "Сохранено в «Загрузки»: $safeName",
                        Toast.LENGTH_LONG
                    ).show()
                }
                true
            } catch (_: Exception) {
                activity.runOnUiThread {
                    Toast.makeText(
                        activity,
                        "Не удалось сохранить файл в «Загрузки»",
                        Toast.LENGTH_SHORT
                    ).show()
                }
                false
            }
        }
    }

    companion object {
        private const val VIRTUAL_HOST = "appassets.androidplatform.net"

        private val ALLOWED_EXPORT_TYPES = mapOf(
            "png" to "image/png",
            "json" to "application/json",
            "html" to "text/html",
            "txt" to "text/plain"
        )

        private fun isSafePublicHttpsUrl(uri: Uri?): Boolean {
            if (uri == null) return false
            if (!uri.scheme.equals("https", ignoreCase = true)) return false
            val host = uri.host?.trim()?.lowercase(Locale.ROOT) ?: return false
            if (host.isEmpty() || !host.contains('.')) return false
            if (host == "localhost" || host == "0.0.0.0" || host.endsWith(".local")) return false
            if (host.startsWith("127.") || host.startsWith("10.") ||
                host.startsWith("192.168.") || host.startsWith("169.254.") ||
                host.startsWith("[") || host.contains(":")
            ) {
                return false
            }
            if (host.startsWith("172.")) {
                val second = host.removePrefix("172.").substringBefore('.').toIntOrNull()
                if (second != null && second in 16..31) return false
            }
            return true
        }
    }
}
