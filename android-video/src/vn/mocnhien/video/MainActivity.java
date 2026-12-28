package vn.mocnhien.video;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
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

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/** Vỏ Android cho app Mộc Nhiên Video: hiển thị bản web trong máy (assets/www), không dùng Internet. */
public class MainActivity extends Activity {
    /** Địa chỉ nội bộ: mọi yêu cầu tới đây được trả lời bằng file trong assets, không đi ra Internet. */
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/www/chinh-video/index.html";
    private static final int REQ_PICK = 1;
    private static final int REQ_PERM = 2;

    private static final Map<String, String> MIME = new HashMap<String, String>();
    static {
        MIME.put("html", "text/html");
        MIME.put("js", "text/javascript");
        MIME.put("css", "text/css");
        MIME.put("webmanifest", "application/manifest+json");
        MIME.put("woff2", "font/woff2");
        MIME.put("png", "image/png");
        MIME.put("svg", "image/svg+xml");
    }

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(0xFF121813);
        getWindow().setNavigationBarColor(0xFF1A221C);

        web = new WebView(this);
        web.setBackgroundColor(0xFF121813);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        // Luôn đọc file mới nhất trong APK, không dùng bộ nhớ đệm của bản cũ
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.clearCache(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String path = u.getPath();
                try {
                    InputStream in = getAssets().open(path.substring(1));
                    String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
                    String mime = MIME.containsKey(ext) ? MIME.get(ext) : "application/octet-stream";
                    boolean text = mime.startsWith("text/") || mime.endsWith("json");
                    WebResourceResponse r = new WebResourceResponse(mime, text ? "utf-8" : null, in);
                    Map<String, String> h = new HashMap<String, String>();
                    h.put("Cache-Control", "no-cache");
                    r.setResponseHeaders(h);
                    return r;
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("https://" + HOST + "/")) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                String[] types = params.getAcceptTypes();
                if (types != null && types.length == 1 && types[0].length() > 0) {
                    pick.setType(types[0]);
                } else {
                    pick.setType("*/*");
                    if (types != null && types.length > 1) pick.putExtra(Intent.EXTRA_MIME_TYPES, types);
                }
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                try {
                    startActivityForResult(Intent.createChooser(pick, "Chọn file"), REQ_PICK);
                } catch (Exception e) {
                    fileCallback = null;
                    callback.onReceiveValue(null);
                }
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        setContentView(web);
        web.loadUrl(START);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_PICK) {
            if (fileCallback == null) return;
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null) {
                ClipData clip = data.getClipData();
                if (clip != null && clip.getItemCount() > 0) {
                    result = new Uri[clip.getItemCount()];
                    for (int i = 0; i < result.length; i++) result[i] = clip.getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    result = new Uri[]{data.getData()};
                }
            }
            fileCallback.onReceiveValue(result);
            fileCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.__back && window.__back()) ? 1 : 0", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String r) {
                // Đưa app xuống nền thay vì đóng hẳn, để không mất việc đang làm.
                if (!"1".equals(r)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /**
     * Cầu nối gọi từ JavaScript (window.AndroidBridge). Video được gửi sang theo từng phần nhỏ
     * để không tốn bộ nhớ: saveBegin → saveChunk nhiều lần → saveEnd. Mỗi hàm trả về "ok" hoặc câu báo lỗi.
     */
    private class Bridge {
        private OutputStream out;
        private Uri uri;
        private File file;
        private String mime;
        private Uri saved;

        @JavascriptInterface
        public synchronized String saveBegin(String name, String type) {
            saveAbort();
            mime = type;
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, type);
                    v.put("relative_path", Environment.DIRECTORY_MOVIES + "/MocNhienVideo");
                    v.put("is_pending", 1);
                    uri = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) return "Không tạo được file video trong thư viện.";
                    out = getContentResolver().openOutputStream(uri);
                    return "ok";
                }
                if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_PERM);
                        }
                    });
                    return "Hãy bấm Cho phép, rồi bấm lưu lần nữa.";
                }
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES), "MocNhienVideo");
                if (!dir.exists() && !dir.mkdirs()) return "Không tạo được thư mục lưu video.";
                file = new File(dir, name);
                out = new FileOutputStream(file);
                return "ok";
            } catch (Exception e) {
                saveAbort();
                return "Không lưu được video: " + e.getMessage();
            }
        }

        @JavascriptInterface
        public synchronized String saveChunk(String base64) {
            if (out == null) return "Việc lưu đã bị ngắt.";
            try {
                out.write(Base64.decode(base64, Base64.DEFAULT));
                return "ok";
            } catch (Exception e) {
                saveAbort();
                return "Không lưu được, có thể bộ nhớ máy đã đầy.";
            }
        }

        @JavascriptInterface
        public synchronized String saveEnd() {
            if (out == null) return "Việc lưu đã bị ngắt.";
            try {
                out.close();
                out = null;
                ContentValues v = new ContentValues();
                if (file != null) {
                    v.put(MediaStore.MediaColumns.DATA, file.getAbsolutePath());
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, file.getName());
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.SIZE, file.length());
                    saved = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v);
                } else {
                    v.put("is_pending", 0);
                    getContentResolver().update(uri, v, null, null);
                    saved = uri;
                }
                uri = null;
                file = null;
                return "ok";
            } catch (Exception e) {
                saveAbort();
                return "Không lưu được video: " + e.getMessage();
            }
        }

        /** Dọn file dở dang khi lưu lỗi. */
        @JavascriptInterface
        public synchronized void saveAbort() {
            try {
                if (out != null) out.close();
            } catch (Exception ignored) {
            }
            try {
                if (uri != null) getContentResolver().delete(uri, null, null);
                if (file != null) file.delete();
            } catch (Exception ignored) {
            }
            out = null;
            uri = null;
            file = null;
        }

        /** Mở bảng chia sẻ (Zalo, Facebook, TikTok…) với video vừa lưu. */
        @JavascriptInterface
        public synchronized String share() {
            if (saved == null) return "Chưa có video để chia sẻ.";
            final Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, saved);
            send.setClipData(ClipData.newRawUri("", saved));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        startActivity(Intent.createChooser(send, "Chia sẻ video"));
                    } catch (Exception ignored) {
                    }
                }
            });
            return "ok";
        }

        /** Giữ màn hình sáng trong lúc xuất video. */
        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }
    }
}
