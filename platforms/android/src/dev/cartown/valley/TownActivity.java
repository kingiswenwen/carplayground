package dev.cartown.valley;

import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import java.io.*;
import java.util.*;

public final class TownActivity extends Activity {
    private static final String ORIGIN="appassets.androidplatform.net";
    private static final String HOME="https://"+ORIGIN+"/index.html#/explore";
    private WebView app;

    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && ORIGIN.equals(uri.getAuthority());
    }
    private static String mime(String path) {
        switch(path.substring(path.lastIndexOf('.')+1)) {
            case "js": return "text/javascript";
            case "html": return "text/html";
            case "css": return "text/css";
            case "webp": return "image/webp";
            case "woff": return "font/woff";
            case "mp3": return "audio/mpeg";
            case "json": return "application/json";
            case "glb": return "model/gltf-binary";
            case "wasm": return "application/wasm";
            case "png": return "image/png";
            default: return "application/octet-stream";
        }
    }
    private WebResourceResponse resource(WebResourceRequest req) {
        Uri uri=req.getUrl();
        String path=uri.getPath();
        if (local(uri) && "GET".equals(req.getMethod()) && path!=null
            && (path.equals("/index.html")||path.startsWith("/assets/")||path.startsWith("/media/"))
            && !path.contains("..")&&!path.contains("\\")) {
            try {
                InputStream stream=getAssets().open("site"+path);
                String mime=mime(path);
                return new WebResourceResponse(mime,mime.startsWith("text/")?"utf-8":null,stream);
            } catch(IOException ignored) {}
        }
        return new WebResourceResponse("text/plain","utf-8",404,"Not Found",Collections.emptyMap(),
              new ByteArrayInputStream(new byte[0]));
    }
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout surface=new FrameLayout(this);
        surface.setBackgroundColor(0xff154c46);
        if(Build.VERSION.SDK_INT>=30) {
            android.view.WindowManager.LayoutParams limits=getWindow().getAttributes();
            limits.layoutInDisplayCutoutMode=android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            getWindow().setAttributes(limits);
            getWindow().setDecorFitsSystemWindows(false);
        }
        app=new WebView(this);
        surface.addView(app);
        setContentView(surface);
        immersive();
        app.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);
        app.setHorizontalScrollBarEnabled(false);
        app.setVerticalScrollBarEnabled(false);
        app.setBackgroundColor(0xff154c46);
        WebSettings s=app.getSettings();
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setDomStorageEnabled(true);
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        app.setWebChromeClient(new WebChromeClient());
        app.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request) {
                return resource(request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request) {
                return !local(request.getUrl());
            }
        });
        if(Build.VERSION.SDK_INT>=33){
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
        }
        app.loadUrl(HOME);
    }
    @SuppressWarnings("deprecation")
    private void immersive() {
        if(Build.VERSION.SDK_INT>=30) {
            android.view.WindowInsetsController bars=getWindow().getInsetsController();
            if(bars!=null) {
                bars.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_FULLSCREEN
                |android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(focused)immersive();
    }
    private void back(){
        if(app.canGoBack())app.goBack();
        else finish();
    }
    @Override public void onBackPressed(){back();}
    @Override protected void onPause(){app.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();app.onResume();}
    @Override protected void onDestroy(){app.destroy();super.onDestroy();}
}
