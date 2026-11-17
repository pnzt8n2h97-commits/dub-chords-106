package com.dubchords.app;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;

/** Dub Chords 106: the web app (index.html + drum-samples.js, bundled so it works offline) in a WebView. */
public class MainActivity extends Activity {
    private WebView web;
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();   // https://appassets.androidplatform.net/ = assets/ (a real origin: AudioWorklet, storage)
        WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        if(getPackageManager().hasSystemFeature("android.software.leanback")||getPackageManager().hasSystemFeature("amazon.hardware.fire_tv")) s.setUserAgentString(s.getUserAgentString()+" DubChordsTV");   // TV: web app switches to its lite audio mode
         s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {      // no "tap to start" in the app: audio is allowed without a gesture (like the Mac app)
                v.evaluateJavascript("(function(){var s=document.getElementById('start'); if(s) s.click();})()", null);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return loader.shouldInterceptRequest(r.getUrl()); }
        });
        setContentView(web);
        web.loadUrl("https://appassets.androidplatform.net/index.html");
    }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onPause() { super.onPause(); }
}
