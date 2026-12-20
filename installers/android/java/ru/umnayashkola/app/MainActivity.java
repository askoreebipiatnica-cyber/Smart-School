package ru.umnayashkola.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;
import java.util.Locale;

public class MainActivity extends Activity {

    private static final int FILE_CHOOSER_REQUEST_CODE = 1001;
    private static final String VIRTUAL_HOST = "appassets.androidplatform.net";
    private static final String ASSETS_PREFIX = "/assets/";
    private static final String ENTRY_URL = "https://" + VIRTUAL_HOST + "/assets/www/index.html";

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private long lastBackPressTime = 0L;
    private TextToSpeech textToSpeech;
    private volatile boolean isTtsReady = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WebView.setWebContentsDebuggingEnabled(false);
        initRussianTts();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(false);
        settings.setSupportMultipleWindows(false);
        applyLegacyWebSettingsLock(settings);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUserAgentString(settings.getUserAgentString() + " UmnayaShkolaAPK/2.1.6");

        webView.addJavascriptInterface(new AndroidBridge(this, webView), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request != null ? request.getUrl() : null;
                if (url != null
                    && "https".equalsIgnoreCase(url.getScheme())
                    && VIRTUAL_HOST.equalsIgnoreCase(url.getHost())) {
                    String path = url.getPath();
                    if (path != null && path.startsWith(ASSETS_PREFIX)) {
                        String relPath = path.substring(ASSETS_PREFIX.length());
                        if (!relPath.isEmpty() && !relPath.contains("..") && !relPath.contains("\\")) {
                            try {
                                InputStream stream = getAssets().open(relPath);
                                String mime = guessMimeType(relPath);
                                String encoding = isTextMime(mime) ? "UTF-8" : null;
                                return new WebResourceResponse(mime, encoding, stream);
                            } catch (IOException ignored) {
                                // Fall through to 403 block below
                            }
                        }
                    }
                }
                return new WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    403,
                    "Forbidden",
                    Collections.<String, String>emptyMap(),
                    new ByteArrayInputStream(new byte[0])
                );
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request != null ? request.getUrl() : null;
                if (url == null) return true;
                String scheme = url.getScheme() != null ? url.getScheme().toLowerCase(Locale.ROOT) : "";
                String host = url.getHost() != null ? url.getHost().toLowerCase(Locale.ROOT) : "";

                if ("https".equals(scheme) && VIRTUAL_HOST.equals(host)) {
                    return false;
                }
                if (isSafePublicHttpsUrl(url)) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, url);
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(intent);
                    } catch (Exception ignored) {
                    }
                    return true;
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                WebView view,
                ValueCallback<Uri[]> callback,
                FileChooserParams params
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = params != null ? params.createIntent() : null;
                    if (intent == null) {
                        intent = new Intent(Intent.ACTION_GET_CONTENT);
                        intent.addCategory(Intent.CATEGORY_OPENABLE);
                        intent.setType("application/json");
                    }
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST_CODE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(ENTRY_URL);
        }
    }

    private void initRussianTts() {
        try {
            textToSpeech = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    if (status == TextToSpeech.SUCCESS && textToSpeech != null) {
                        Locale ruLocale = new Locale("ru", "RU");
                        int res = textToSpeech.setLanguage(ruLocale);
                        textToSpeech.setSpeechRate(0.92f);
                        textToSpeech.setPitch(1.03f);
                        isTtsReady = res != TextToSpeech.LANG_MISSING_DATA
                            && res != TextToSpeech.LANG_NOT_SUPPORTED;
                    } else {
                        isTtsReady = false;
                    }
                }
            });
        } catch (Exception ignored) {
            isTtsReady = false;
        }
    }

    boolean speakRussian(String rawText) {
        if (rawText == null || !isTtsReady || textToSpeech == null) return false;
        String clean = rawText.trim();
        if (clean.length() > 400) clean = clean.substring(0, 400);
        if (clean.isEmpty()) return false;
        try {
            textToSpeech.stop();
            int code = textToSpeech.speak(clean, TextToSpeech.QUEUE_FLUSH, null, "umnaya_shkola_tts");
            return code == TextToSpeech.SUCCESS;
        } catch (Exception ignored) {
            return false;
        }
    }

    void stopSpeakingRussian() {
        try {
            if (textToSpeech != null) textToSpeech.stop();
        } catch (Exception ignored) {
        }
    }

    @SuppressWarnings("deprecation")
    private static void applyLegacyWebSettingsLock(WebSettings settings) {
        settings.setSaveFormData(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST_CODE) {
            ValueCallback<Uri[]> callback = filePathCallback;
            filePathCallback = null;
            if (callback != null) {
                Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
                callback.onReceiveValue(results);
            }
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript(
            "(function(){ return window.__handleAndroidBack ? window.__handleAndroidBack() : false; })()",
            new ValueCallback<String>() {
                @Override
                public void onReceiveValue(String rawResult) {
                    boolean handled = rawResult != null && "true".equals(rawResult.trim());
                    if (!handled) {
                        long now = System.currentTimeMillis();
                        if (now - lastBackPressTime < 2000L) {
                            finish();
                        } else {
                            lastBackPressTime = now;
                            Toast.makeText(
                                MainActivity.this,
                                "Нажмите «Назад» ещё раз для выхода",
                                Toast.LENGTH_SHORT
                            ).show();
                        }
                    }
                }
            }
        );
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        try {
            if (textToSpeech != null) {
                textToSpeech.stop();
                textToSpeech.shutdown();
                textToSpeech = null;
            }
        } catch (Exception ignored) {
        }
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidBridge");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private static boolean isSafePublicHttpsUrl(Uri uri) {
        if (uri == null || !"https".equalsIgnoreCase(uri.getScheme())) return false;
        String rawHost = uri.getHost();
        if (rawHost == null) return false;
        String host = rawHost.trim().toLowerCase(Locale.ROOT);
        if (host.isEmpty() || !host.contains(".")) return false;
        if ("localhost".equals(host) || "0.0.0.0".equals(host) || host.endsWith(".local")) return false;
        if (host.startsWith("127.") || host.startsWith("10.")
            || host.startsWith("192.168.") || host.startsWith("169.254.")
            || host.startsWith("[") || host.contains(":")) {
            return false;
        }
        if (host.startsWith("172.")) {
            String rest = host.substring(4);
            int dotIdx = rest.indexOf('.');
            if (dotIdx > 0) {
                try {
                    int second = Integer.parseInt(rest.substring(0, dotIdx));
                    if (second >= 16 && second <= 31) return false;
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return true;
    }

    private static String resolveAllowedExportMime(String safeName) {
        int dot = safeName.lastIndexOf('.');
        if (dot <= 0 || dot >= safeName.length() - 1) return null;
        String ext = safeName.substring(dot + 1).toLowerCase(Locale.ROOT);
        if ("png".equals(ext)) return "image/png";
        if ("json".equals(ext)) return "application/json";
        if ("html".equals(ext)) return "text/html";
        if ("txt".equals(ext)) return "text/plain";
        return null;
    }

    private static String guessMimeType(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static boolean isTextMime(String mime) {
        return mime.startsWith("text/")
            || "application/javascript".equals(mime)
            || "application/json".equals(mime)
            || "image/svg+xml".equals(mime);
    }

    private static final class AndroidBridge {
        private final MainActivity activity;
        private final WebView webView;

        AndroidBridge(MainActivity activity, WebView webView) {
            this.activity = activity;
            this.webView = webView;
        }

        @JavascriptInterface
        public boolean isNativeApk() {
            return true;
        }

        @JavascriptInterface
        public boolean speakText(String text) {
            return activity.speakRussian(text);
        }

        @JavascriptInterface
        public void stopSpeaking() {
            activity.stopSpeakingRussian();
        }

        @JavascriptInterface
        public void openExternalUrl(String url) {
            if (url == null) return;
            final String trimmed = url.trim();
            if (trimmed.isEmpty() || trimmed.length() > 500) return;
            final Uri parsed;
            try {
                parsed = Uri.parse(trimmed);
            } catch (Exception e) {
                return;
            }
            if (!isSafePublicHttpsUrl(parsed)) {
                return;
            }
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, parsed);
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        activity.startActivity(intent);
                    } catch (Exception e) {
                        Toast.makeText(activity, "Не удалось открыть ссылку в браузере", Toast.LENGTH_SHORT).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public void printPage() {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        PrintManager printManager = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                        if (printManager != null) {
                            PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter("Умная Школа");
                            printManager.print("Умная Школа", adapter, new PrintAttributes.Builder().build());
                        }
                    } catch (Exception e) {
                        Toast.makeText(activity, "Не удалось открыть печать на устройстве", Toast.LENGTH_SHORT).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public boolean saveBase64File(String filename, String mimeType, String base64Data) {
            try {
                if (filename == null || base64Data == null) return false;
                String safeName = filename
                    .replaceAll("[^a-zA-Z0-9а-яА-ЯёЁ._-]", "_")
                    .replace("..", "_");
                while (safeName.startsWith("_") || safeName.startsWith(".")) {
                    safeName = safeName.substring(1);
                }
                while (safeName.endsWith("_") || safeName.endsWith(".")) {
                    safeName = safeName.substring(0, safeName.length() - 1);
                }
                if (safeName.length() > 120) safeName = safeName.substring(0, 120);
                String allowedMime = resolveAllowedExportMime(safeName);
                if (allowedMime == null) return false;
                String reqMime = mimeType == null ? "" : mimeType.trim().toLowerCase(Locale.ROOT);
                if (!reqMime.isEmpty() && !reqMime.equals(allowedMime)) return false;

                String cleanBase64 = base64Data.contains(",")
                    ? base64Data.substring(base64Data.indexOf(',') + 1)
                    : base64Data;
                byte[] bytes = Base64.decode(cleanBase64, Base64.DEFAULT);
                if (bytes.length == 0 || bytes.length > 10 * 1024 * 1024) return false;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, allowedMime);
                    values.put(MediaStore.Downloads.IS_PENDING, 1);

                    ContentResolver resolver = activity.getContentResolver();
                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) return false;
                    try {
                        OutputStream out = resolver.openOutputStream(uri);
                        if (out == null) {
                            resolver.delete(uri, null, null);
                            return false;
                        }
                        try {
                            out.write(bytes);
                        } finally {
                            out.close();
                        }
                        values.clear();
                        values.put(MediaStore.Downloads.IS_PENDING, 0);
                        resolver.update(uri, values, null, null);
                    } catch (Exception writeErr) {
                        try {
                            resolver.delete(uri, null, null);
                        } catch (Exception ignored) {
                        }
                        throw writeErr;
                    }
                } else {
                    @SuppressWarnings("deprecation")
                    File downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    if (!downloadsDir.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        downloadsDir.mkdirs();
                    }
                    File outFile = new File(downloadsDir, safeName);
                    if (!outFile.getCanonicalPath().startsWith(downloadsDir.getCanonicalPath() + File.separator)) {
                        return false;
                    }
                    FileOutputStream fos = new FileOutputStream(outFile);
                    try {
                        fos.write(bytes);
                    } finally {
                        fos.close();
                    }
                }

                final String savedLabel = safeName;
                activity.runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(
                            activity,
                            "Сохранено в «Загрузки»: " + savedLabel,
                            Toast.LENGTH_LONG
                        ).show();
                    }
                });
                return true;
            } catch (Exception e) {
                activity.runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(
                            activity,
                            "Не удалось сохранить файл в «Загрузки»",
                            Toast.LENGTH_SHORT
                        ).show();
                    }
                });
                return false;
            }
        }
    }
}
