package app.golda.mesenger;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.webkit.*;
import android.graphics.Color;
import android.view.*;
import android.widget.*;
import androidx.webkit.WebViewAssetLoader;
import java.util.*;

public class Main extends Activity {
    static volatile boolean fg;
    static final String DEFAULT_BASE = "https://zuxvcqdttptahwinlnpz.supabase.co";
    static final String DEFAULT_KEY = "sb_publishable_crUm-uK9Hs0o_xgD5eVdyg_TaOgO3lH";
    WebView web;
    ValueCallback<Uri[]> fileCallback;
    PermissionRequest pendingWebPermission;
    static final int REQ_MEDIA = 701;
    WebViewAssetLoader assetLoader;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(5,11,7));
        getWindow().setNavigationBarColor(Color.rgb(5,11,7));
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 702);

        assetLoader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(5,11,7));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " YZITKAndroid/4");
        web.addJavascriptInterface(new GoldaBridge(), "GoldaNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("https".equalsIgnoreCase(u.getScheme()) && "appassets.androidplatform.net".equalsIgnoreCase(u.getHost())) return false;
                if ("http".equalsIgnoreCase(u.getScheme()) || "https".equalsIgnoreCase(u.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                    return true;
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                try { startActivityForResult(params.createIntent(), 703); return true; }
                catch (Exception e) { fileCallback = null; return false; }
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> handleWebPermission(request));
            }
        });
        setContentView(web);
        web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
        checkUpdate();
    }

    void handleWebPermission(PermissionRequest request) {
        ArrayList<String> needed = new ArrayList<>();
        for (String r : request.getResources()) {
            if (r.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE) && Build.VERSION.SDK_INT >= 23 &&
                checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) needed.add(Manifest.permission.RECORD_AUDIO);
            if (r.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE) && Build.VERSION.SDK_INT >= 23 &&
                checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) needed.add(Manifest.permission.CAMERA);
        }
        if (needed.isEmpty()) { request.grant(request.getResources()); return; }
        pendingWebPermission = request;
        requestPermissions(needed.toArray(new String[0]), REQ_MEDIA);
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == REQ_MEDIA && pendingWebPermission != null) {
            boolean ok = true;
            for (int r : results) if (r != PackageManager.PERMISSION_GRANTED) ok = false;
            if (ok) pendingWebPermission.grant(pendingWebPermission.getResources());
            else pendingWebPermission.deny();
            pendingWebPermission = null;
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == 703 && fileCallback != null) {
            Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override protected void onResume() { super.onResume(); fg = true; if (web != null) web.onResume(); }
    @Override protected void onPause() { fg = false; if (web != null) web.onPause(); super.onPause(); }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else new AlertDialog.Builder(this).setMessage("Выйти из YZITK Chats?")
            .setNegativeButton("Отмена", null).setPositiveButton("Выйти", (d,w) -> finish()).show();
    }

    final class GoldaBridge {
        @JavascriptInterface public String token() { return getSharedPreferences("golda", MODE_PRIVATE).getString("tok", ""); }
        @JavascriptInterface public String uid() { return getSharedPreferences("golda", MODE_PRIVATE).getString("uid", ""); }
        @JavascriptInterface public void muted(String ids) {
            getSharedPreferences("golda", MODE_PRIVATE).edit().putString("muted", ids == null ? "" : ids).apply();
        }
        @JavascriptInterface public void setup(String base, String key, String token, String uid) {
            if (token == null || token.isEmpty() || uid == null || uid.isEmpty()) return;
            String b = (base == null || base.isEmpty()) ? DEFAULT_BASE : base.replaceAll("/+$", "");
            String k = (key == null || key.isEmpty()) ? DEFAULT_KEY : key;
            getSharedPreferences("golda", MODE_PRIVATE).edit()
                .putString("tok", token).putString("uid", uid).putString("base", b).putString("key", k).apply();
            runOnUiThread(() -> {
                try {
                    Intent service = new Intent(Main.this, Notif.class);
                    if (Build.VERSION.SDK_INT >= 26) startForegroundService(service); else startService(service);
                } catch (Exception ignored) {}
            });
        }
        @JavascriptInterface public void logout() {
            getSharedPreferences("golda", MODE_PRIVATE).edit().remove("tok").remove("uid").remove("refresh").remove("last").apply();
            runOnUiThread(() -> stopService(new Intent(Main.this, Notif.class)));
        }
    }

    void checkUpdate() {
        new Thread(() -> {
            java.net.HttpURLConnection c = null;
            try {
                c = (java.net.HttpURLConnection) new java.net.URL("https://api.github.com/repos/levshlapa919-a11y/QWEN-8/releases/tags/apk-latest").openConnection();
                c.setConnectTimeout(7000); c.setReadTimeout(7000); c.setRequestProperty("Accept", "application/vnd.github+json");
                if (c.getResponseCode() != 200) return;
                java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                try (java.io.InputStream in = c.getInputStream()) { byte[] b = new byte[4096]; int n; while ((n = in.read(b)) != -1) out.write(b,0,n); }
                org.json.JSONObject rel = new org.json.JSONObject(out.toString("UTF-8"));
                java.util.regex.Matcher m = java.util.regex.Pattern.compile("BUILD_NUMBER=(\\d+)").matcher(rel.optString("body",""));
                if (!m.find()) return;
                int remote = Integer.parseInt(m.group(1));
                int current = getPackageManager().getPackageInfo(getPackageName(),0).versionCode;
                if (remote <= current) return;
                org.json.JSONArray assets = rel.optJSONArray("assets");
                if (assets == null) return;
                String url = "";
                for (int i=0;i<assets.length();i++) if ("yzitk.apk".equals(assets.getJSONObject(i).optString("name"))) url=assets.getJSONObject(i).optString("browser_download_url","");
                if (url.isEmpty()) return;
                String download = url;
                runOnUiThread(() -> new AlertDialog.Builder(this).setTitle("Доступно обновление YZITK")
                    .setMessage("Новая версия 4.0." + remote + ". Скачать обновление?")
                    .setNegativeButton("Позже",null).setPositiveButton("Обновить",(d,w)->downloadUpdate(download)).show());
            } catch (Exception ignored) { } finally { if (c != null) c.disconnect(); }
        }, "yzitk-update-check").start();
    }

    void downloadUpdate(String url) {
        try {
            android.app.DownloadManager.Request q = new android.app.DownloadManager.Request(Uri.parse(url));
            q.setTitle("Обновление YZITK Chats"); q.setDescription("Загрузка APK");
            q.setMimeType("application/vnd.android.package-archive");
            q.setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            q.setDestinationInExternalPublicDir(android.os.Environment.DIRECTORY_DOWNLOADS, "yzitk-update.apk");
            ((android.app.DownloadManager)getSystemService(DOWNLOAD_SERVICE)).enqueue(q);
            Toast.makeText(this,"APK загружается. Открой уведомление после загрузки.",Toast.LENGTH_LONG).show();
        } catch (Exception e) { Toast.makeText(this,"Не удалось скачать обновление",Toast.LENGTH_LONG).show(); }
    }
}
