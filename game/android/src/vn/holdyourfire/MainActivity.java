package vn.holdyourfire;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Vỏ Android của game. Chơi một mình chạy từ tệp trong APK, chơi chung mở trang của máy chủ. */
public class MainActivity extends Activity {
  static final String LOCAL = "game.holdyourfire.invalid"; // tên miền giả, không bao giờ ra tới mạng
  static final String HOME = "https://" + LOCAL + "/app.html";
  private WebView web;
  private volatile String server = ""; // máy chủ người chơi đã chọn
  private List<String> versions;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    versions = Arrays.asList(getString(R.string.versions).split(","));
    open(HOME);
  }

  private void open(String url) {
    web = new WebView(this);
    web.setBackgroundColor(0xff0b0b10);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setLongClickable(false);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100); // cỡ chữ lớn của máy không làm vỡ bố cục
    s.setSupportZoom(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setUseWideViewPort(true);
    web.setWebChromeClient(new WebChromeClient());
    web.setWebViewClient(new Client());
    FrameLayout box = new FrameLayout(this); box.setBackgroundColor(0xff0b0b10); box.addView(web); box.setOnApplyWindowInsetsListener(MainActivity::keyboard);
    setContentView(box);
    fullscreen();
    web.loadUrl(url);
  }

  // Toàn màn hình thì hệ thống không tự đẩy trang lên khi mở bàn phím, phải tự chừa chỗ
  @SuppressWarnings("deprecation") private static WindowInsets keyboard(View v, WindowInsets in) {
    int up = Build.VERSION.SDK_INT >= 30 ? in.getInsets(WindowInsets.Type.ime()).bottom : in.getSystemWindowInsetBottom() > in.getStableInsetBottom() ? in.getSystemWindowInsetBottom() : 0;
    v.setPadding(0, 0, 0, up); return in;
  }

  private class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
      Uri u = q.getUrl(); String path = u.getPath() == null ? "/" : u.getPath();
      if (LOCAL.equals(u.getHost())) { WebResourceResponse r = asset(path.equals("/") ? "/index.html" : path); return r != null ? r : missing(); }
      // Hình và phông chữ của máy chủ giống hệt bản trong APK thì lấy luôn trong máy, khỏi tải
      if (server.equals(u.getHost()) && (path.startsWith("/font/") || (path.startsWith("/img/") || path.startsWith("/snd/")) && versions.contains(String.valueOf(u.getQuery())))) return asset(path);
      return null;
    }

    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
      Uri u = q.getUrl(); String host = u.getHost();
      if (LOCAL.equals(host) || server.equals(host) && "https".equals(u.getScheme())) return false;
      if (HOME.equals(strip(v.getUrl())) && "https".equals(u.getScheme()) && host != null) { server = host; return false; }
      try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* máy không có ứng dụng mở link này */ }
      return true;
    }

    @Override public void onReceivedError(WebView v, WebResourceRequest q, WebResourceError e) { if (q.isForMainFrame()) v.loadUrl(HOME + "?loi=1"); }
    @Override public void onReceivedHttpError(WebView v, WebResourceRequest q, WebResourceResponse r) { if (q.isForMainFrame() && !LOCAL.equals(q.getUrl().getHost())) v.loadUrl(HOME + "?loi=1"); }
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { open(HOME); v.destroy(); return true; }
  }

  private static String strip(String url) { if (url == null) return ""; int i = url.indexOf('?'); return i < 0 ? url : url.substring(0, i); }

  private WebResourceResponse asset(String path) {
    if (path.contains("..")) return null;
    String ext = path.substring(path.lastIndexOf('.') + 1), type;
    switch (ext) {
      case "html": type = "text/html"; break;
      case "js": type = "text/javascript"; break;
      case "css": type = "text/css"; break;
      case "json": type = "application/json"; break;
      case "webp": type = "image/webp"; break;
      case "mp3": type = "audio/mpeg"; break;
      case "woff2": type = "font/woff2"; break;
      default: return null;
    }
    try {
      WebResourceResponse r = new WebResourceResponse(type, type.startsWith("text") || ext.equals("json") ? "utf-8" : null, getAssets().open("www" + path));
      Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache"); r.setResponseHeaders(h); return r;
    } catch (IOException e) { return null; }
  }

  private static WebResourceResponse missing() { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0])); }

  @SuppressWarnings("deprecation") private void fullscreen() {
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      WindowInsetsController c = getWindow().getInsetsController();
      if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
    } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) fullscreen(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  // Vuốt lùi giữa trận rất dễ chạm nhầm nên luôn hỏi lại
  @SuppressWarnings("deprecation") @Override public void onBackPressed() {
    if (HOME.equals(strip(web.getUrl()))) { finish(); return; }
    new AlertDialog.Builder(this).setMessage("Rời trận và về màn hình chính?").setPositiveButton("Rời trận", (d, w) -> web.loadUrl(HOME)).setNegativeButton("Chơi tiếp", null).show();
  }
}
