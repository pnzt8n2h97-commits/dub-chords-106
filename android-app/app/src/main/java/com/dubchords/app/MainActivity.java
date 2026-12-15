package com.dubchords.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.OutputStream;

/** Dub Chords 106: the web app (index.html + drum-samples.js, bundled so it works offline) in a WebView. */
public class MainActivity extends Activity {
    private static final int PICK = 1, SAVE = 2;
    private WebView web;
    private ValueCallback<Uri[]> picked;      // the page's <input type=file> waiting for the picker
    private byte[] pendingSave;               // a download waiting for its Save-as window
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();   // https://appassets.androidplatform.net/ = assets/ (a real origin: AudioWorklet, storage)
        WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        if(BuildConfig.TV) s.setUserAgentString(s.getUserAgentString()+" DubChordsTV");   // TV: web app switches to its lite audio mode
         s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {      // no "tap to start" in the app: audio is allowed without a gesture (like the Mac app)
                v.evaluateJavascript("(function(){var s=document.getElementById('start'); if(s) s.click();})()", null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {      // links to the website (e.g. the beta plugin page) open in the browser, not inside the app
                if ("appassets.androidplatform.net".equals(r.getUrl().getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) {}
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return loader.shouldInterceptRequest(r.getUrl()); }
        });
        web.setWebChromeClient(new WebChromeClient() {      // without this the page's "open a file" buttons do nothing on Android
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picked != null) picked.onReceiveValue(null);
                picked = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");   // any type: .json often has no MIME on Android
                try { startActivityForResult(i, PICK); } catch (Exception e) { picked = null; cb.onReceiveValue(null); return false; }
                return true;
            }
        });
        web.addJavascriptInterface(new Object() {          // the page sends every download here (the WebView ignores <a download>)
            @JavascriptInterface public void save(final String name, final String mime, final String b64) {
                runOnUiThread(() -> {
                    pendingSave = Base64.decode(b64, Base64.DEFAULT);
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name);
                    try { startActivityForResult(i, SAVE); } catch (Exception e) { pendingSave = null; Toast.makeText(MainActivity.this, "Could not save " + name, Toast.LENGTH_LONG).show(); }
                });
            }
        }, "DubAndroid");
        setContentView(web);
        web.loadUrl("https://appassets.androidplatform.net/index.html");
    }
    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        final Uri u = (res == RESULT_OK && data != null) ? data.getData() : null;
        if (req == PICK && picked != null) { picked.onReceiveValue(u != null ? new Uri[] { u } : null); picked = null; }   // null = cancelled; the page must still hear back
        if (req == SAVE && pendingSave != null) {
            final byte[] bytes = pendingSave; pendingSave = null;
            if (u != null) try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(bytes); Toast.makeText(this, "Saved", Toast.LENGTH_SHORT).show(); }
            catch (Exception e) { Toast.makeText(this, "Could not save the file", Toast.LENGTH_LONG).show(); }
        }
    }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onPause() { super.onPause(); }
}
