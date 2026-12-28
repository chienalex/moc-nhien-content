package vn.mocnhien.video;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Matrix;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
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
    private static final int REQ_MEDIA = 3;
    private static final int MAX_ITEMS = 3000;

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
    private boolean immersive;
    private ValueCallback<Uri[]> fileCallback;
    /** Các file đã chọn trong thư viện của app, trả thẳng cho ô chọn file ở lần bấm kế tiếp. */
    private volatile Uri[] picks;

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
                    if (path.startsWith("/media/")) return serveMedia(path.split("/"));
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
                if (picks != null) {
                    Uri[] chosen = picks;
                    picks = null;
                    callback.onReceiveValue(chosen);
                    return true;
                }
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

    /* ---------- Thư viện trong app ---------- */

    private boolean has(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    /** "all": xem được toàn bộ; "some": chỉ các file người dùng cho phép (Android 14); "none": chưa có quyền. */
    private String mediaAccess() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (has("android.permission.READ_MEDIA_VIDEO") && has("android.permission.READ_MEDIA_IMAGES")) return "all";
            if (Build.VERSION.SDK_INT >= 34 && has("android.permission.READ_MEDIA_VISUAL_USER_SELECTED")) return "some";
            if (has("android.permission.READ_MEDIA_VIDEO") || has("android.permission.READ_MEDIA_IMAGES")) return "some";
            return "none";
        }
        return has(Manifest.permission.READ_EXTERNAL_STORAGE) ? "all" : "none";
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        if (code == REQ_MEDIA) web.evaluateJavascript("window.__mediaAccess && window.__mediaAccess('" + mediaAccess() + "')", null);
    }

    private static Uri baseUri(String kind) {
        return "v".equals(kind) ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
    }

    private static Uri itemUri(String kind, String id) {
        return ContentUris.withAppendedId(baseUri(kind), Long.parseLong(id));
    }

    private static WebResourceResponse reply(String mime, byte[] data) {
        return new WebResourceResponse(mime, mime.startsWith("image/") ? null : "utf-8", new ByteArrayInputStream(data));
    }

    /** /media/list · /media/thumb/{v|i}/{id} · /media/info/v/{id} */
    private WebResourceResponse serveMedia(String[] p) throws Exception {
        if ("list".equals(p[2])) {
            JSONArray all = new JSONArray();
            listInto(all, "v");
            listInto(all, "i");
            return reply("application/json", all.toString().getBytes("UTF-8"));
        }
        if ("info".equals(p[2])) return reply("application/json", videoInfo(p[4]).toString().getBytes("UTF-8"));
        Bitmap b = thumb(p[3], Long.parseLong(p[4]));
        if (b == null) throw new Exception("no thumb");
        ByteArrayOutputStream os = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 80, os);
        return reply("image/jpeg", os.toByteArray());
    }

    private void listInto(JSONArray out, String kind) {
        boolean video = "v".equals(kind);
        // Từ Android 11, hệ thống ghi sẵn góc xoay của video; bản cũ hơn phải đọc từng file (videoInfo).
        boolean knowsTurn = !video || Build.VERSION.SDK_INT >= 30;
        String[] cols = {"_id", "width", "height", "date_added", "bucket_display_name", knowsTurn ? "orientation" : "_id", video ? "duration" : "_id"};
        Cursor c = null;
        try {
            c = getContentResolver().query(baseUri(kind), cols, null, null, "date_added DESC");
            for (int n = 0; c != null && n < MAX_ITEMS && c.moveToNext(); n++) {
                int w = c.getInt(1);
                int h = c.getInt(2);
                boolean sure = knowsTurn && w > 0 && h > 0;
                if (knowsTurn && c.getInt(5) % 180 != 0) {
                    int t = w;
                    w = h;
                    h = t;
                }
                JSONObject o = new JSONObject();
                o.put("k", kind);
                o.put("id", String.valueOf(c.getLong(0)));
                o.put("w", w);
                o.put("h", h);
                o.put("sure", sure);
                o.put("t", c.getLong(3));
                o.put("album", c.isNull(4) ? "" : c.getString(4));
                if (video) o.put("dur", c.getLong(6) / 1000.0);
                out.put(o);
            }
        } catch (Exception ignored) {
            // Chỉ được cấp quyền một trong hai loại: bỏ qua loại kia.
        } finally {
            if (c != null) c.close();
        }
    }

    private static int num(String s) {
        try {
            return Integer.parseInt(s);
        } catch (Exception e) {
            return 0;
        }
    }

    private JSONObject videoInfo(String id) throws Exception {
        MediaMetadataRetriever r = new MediaMetadataRetriever();
        try {
            r.setDataSource(this, itemUri("v", id));
            int w = num(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH));
            int h = num(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT));
            boolean turned = num(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)) % 180 != 0;
            JSONObject o = new JSONObject();
            o.put("w", turned ? h : w);
            o.put("h", turned ? w : h);
            return o;
        } finally {
            r.release();
        }
    }

    private Bitmap thumb(String kind, long id) {
        Bitmap b = "v".equals(kind)
                ? MediaStore.Video.Thumbnails.getThumbnail(getContentResolver(), id, MediaStore.Video.Thumbnails.MINI_KIND, null)
                : MediaStore.Images.Thumbnails.getThumbnail(getContentResolver(), id, MediaStore.Images.Thumbnails.MINI_KIND, null);
        if (b == null) return null;
        Matrix m = new Matrix();
        float k = Math.min(1f, 300f / Math.min(b.getWidth(), b.getHeight()));
        m.postScale(k, k);
        if ("i".equals(kind) && Build.VERSION.SDK_INT < 29) {
            // Bản Android cũ không tự xoay ảnh nhỏ theo hướng chụp.
            Cursor c = getContentResolver().query(itemUri(kind, String.valueOf(id)), new String[]{"orientation"}, null, null, null);
            if (c != null) {
                if (c.moveToFirst()) m.postRotate(c.getInt(0));
                c.close();
            }
        }
        return Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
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
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        // Hệ thống có thể hiện lại các thanh khi app mất tiêu điểm.
        if (focus && immersive) applyBars();
    }

    /** Ẩn thanh trạng thái và thanh điều hướng, vẽ tràn cả vùng camera khi xem toàn màn hình. */
    private void applyBars() {
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        try {
            // Có từ Android 9: 0 = mặc định, 1 = tràn ra cạnh ngắn
            WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(lp, immersive ? 1 : 0);
            getWindow().setAttributes(lp);
        } catch (Exception e) {
            // Máy đời cũ không có vùng khuyết
        }
        if (immersive) getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().getDecorView().setSystemUiVisibility(immersive
                ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                : View.SYSTEM_UI_FLAG_VISIBLE);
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
        public String access() {
            return mediaAccess();
        }

        /** Hỏi quyền xem ảnh, video; kết quả trả về qua window.__mediaAccess. */
        @JavascriptInterface
        public void askAccess() {
            final String[] want = Build.VERSION.SDK_INT >= 34
                    ? new String[]{"android.permission.READ_MEDIA_VIDEO", "android.permission.READ_MEDIA_IMAGES", "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"}
                    : Build.VERSION.SDK_INT >= 33
                    ? new String[]{"android.permission.READ_MEDIA_VIDEO", "android.permission.READ_MEDIA_IMAGES"}
                    : new String[]{Manifest.permission.READ_EXTERNAL_STORAGE};
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    requestPermissions(want, REQ_MEDIA);
                }
            });
        }

        /** Nhận danh sách đã chọn, dạng "v:12,i:34"; ô chọn file sẽ nhận đúng các file này. */
        @JavascriptInterface
        public void setPicks(String list) {
            String[] a = list.split(",");
            Uri[] u = new Uri[a.length];
            for (int i = 0; i < a.length; i++) u[i] = itemUri(a[i].substring(0, 1), a[i].substring(2));
            picks = u;
        }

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

        /** Xem toàn màn hình; video ngang thì xoay màn hình sang ngang. */
        @JavascriptInterface
        public void fullscreen(final boolean on, final boolean landscape) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    immersive = on;
                    setRequestedOrientation(on && landscape
                            ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
                    applyBars();
                }
            });
        }

        /** Giữ màn hình sáng trong lúc xuất video. */
        /** Mở website Mộc Nhiên bằng trình duyệt của máy (app không có quyền Internet). Không nhận địa chỉ khác. */
        @JavascriptInterface
        public String openUrl(String url) {
            if (!"https://mocnhienads.com/".equals(url)) return "Địa chỉ không hợp lệ.";
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                return "ok";
            } catch (Exception e) {
                return "Máy không có trình duyệt.";
            }
        }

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
