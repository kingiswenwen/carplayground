package dev.cartown.valley;

import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.*;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import java.io.*;
import java.util.*;

public final class TownActivity extends Activity {
    private static final String ORIGIN="appassets.androidplatform.net";
    private static final String HOME="https://"+ORIGIN+"/index.html#/explore";
    private FrameLayout surface;
    private WebView app;
    private String lastPage = HOME;
    private long lastFailure;
    private int failures;
    private TextToSpeech reader;
    private boolean readerReady;
    private String waiting;
    private float labelVolume=1f;
    private int speaking;

    // WebView may lack Web Speech. Only accept short local interface labels.
    private final class TownSpeaker {
        @JavascriptInterface public void speak(String label, int id, double volume) {
            if(label==null || id<=0 || !label.matches("[一-龥，。！、]{1,40}")) return;
            runOnUiThread(()->{
                if(app==null || app.getUrl()==null || !local(Uri.parse(app.getUrl()))) return;
                labelVolume=(float)Math.max(0,Math.min(1,volume));
                waiting=label;
                speaking=id;
                if(reader!=null) { if(readerReady) readLabel(); return; }
                reader=new TextToSpeech(getApplicationContext(),status->{
                    if(reader==null)return;
                    if(status!=TextToSpeech.SUCCESS || reader.setLanguage(Locale.SIMPLIFIED_CHINESE)<0){
                        reader.shutdown();
                        reader=null;
                        finishLabel(speaking);
                        return;
                    }
                    readerReady=true;
                    reader.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                        @Override public void onStart(String id){}
                        @Override public void onDone(String id){finishLabel(Integer.parseInt(id));}
                        @Override public void onError(String id){onDone(id);}
                    });
                    readLabel();
                });
            });
        }
        @JavascriptInterface public void cancel(){runOnUiThread(TownActivity.this::stopLabel);}
    }
    private void readLabel(){
        if(waiting==null)return;
        Bundle params=new Bundle();
        params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME,labelVolume);
        if(reader.speak(waiting,TextToSpeech.QUEUE_FLUSH,params,String.valueOf(speaking))==TextToSpeech.ERROR)
            finishLabel(speaking);
    }
    private void finishLabel(int id){
        runOnUiThread(()->{
            if(id==0 || speaking!=id || app==null)return;
            waiting=null;
            speaking=0;
            app.evaluateJavascript("window.dispatchEvent(new CustomEvent('town-spoken',{detail:"+id+"}))",null);
        });
    }
    private void stopLabel(){
        waiting=null;
        speaking=0;
        if(readerReady)reader.stop();
    }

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
        surface=new FrameLayout(this);
        surface.setBackgroundColor(0xff115470);
        if(Build.VERSION.SDK_INT>=30) {
            android.view.WindowManager.LayoutParams limits=getWindow().getAttributes();
            limits.layoutInDisplayCutoutMode=android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            getWindow().setAttributes(limits);
            getWindow().setDecorFitsSystemWindows(false);
        }
        setContentView(surface);
        immersive();
        if(Build.VERSION.SDK_INT>=33){
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
        }
        open(HOME);
    }

    private void open(String page) {
        if (isFinishing() || isDestroyed()) return;
        surface.removeAllViews();
        app=new WebView(this);
        surface.addView(app);
        app.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);
        app.setHorizontalScrollBarEnabled(false);
        app.setVerticalScrollBarEnabled(false);
        app.setBackgroundColor(0xff115470);
        WebSettings s=app.getSettings();
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setDomStorageEnabled(true);
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        app.addJavascriptInterface(new TownSpeaker(),"TownSpeaker");
        app.setWebChromeClient(new WebChromeClient());
        app.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request) {
                return resource(request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request) {
                return !local(request.getUrl());
            }
            @Override public void doUpdateVisitedHistory(WebView view,String url,boolean reload) {
                Uri next=Uri.parse(url);
                if(local(next) && "/index.html".equals(next.getPath())) lastPage=url;
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail) {
                if(view!=app)return true;
                // Never reuse a failed renderer, and never discard local game storage.
                surface.removeView(view);
                app=null;
                view.destroy();
                long now=android.os.SystemClock.elapsedRealtime();
                failures=lastFailure==0||now-lastFailure>=60000?0:failures+1;
                lastFailure=now;
                FrameLayout.LayoutParams center=new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT,FrameLayout.LayoutParams.WRAP_CONTENT,
                    android.view.Gravity.CENTER);
                if(failures<2){
                    surface.addView(new android.widget.ProgressBar(TownActivity.this),center);
                    surface.postDelayed(()->open(failures==0?lastPage:HOME),850);
                }else{
                    android.widget.Button retry=new android.widget.Button(TownActivity.this);
                    retry.setText("重新打开汽车小镇");
                    retry.setOnClickListener(v->{lastFailure=0;open(HOME);});
                    surface.addView(retry,center);
                }
                return true;
            }
        });
        app.loadUrl(page);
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
        if(app!=null && app.canGoBack())app.goBack();
        else finish();
    }
    @Override public void onBackPressed(){back();}
    @Override protected void onPause(){stopLabel();if(app!=null)app.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();if(app!=null)app.onResume();}
    @Override protected void onDestroy(){
        stopLabel();
        if(reader!=null){reader.shutdown();reader=null;readerReady=false;}
        if(app!=null)app.destroy();super.onDestroy();}
}
