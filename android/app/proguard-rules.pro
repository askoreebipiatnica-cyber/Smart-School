-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Preserve MainActivity and WebView JavaScript bridge methods during R8 release minification
-keep class ru.umnayashkola.app.MainActivity { *; }
-keep class ru.umnayashkola.app.MainActivity$AndroidBridge { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Preserve AndroidX WebKit asset loader classes
-keep class androidx.webkit.** { *; }
