package uz.hisobla.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import java.io.IOException;
import java.io.OutputStream;

/** Hisobla ilovasi: interfeys ilova ichidagi fayllardan, internetsiz ishlaydi. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/assets/www/index.html";

    private static final int REQUEST_SAVE = 41;
    private static final int REQUEST_IMAGE = 42;

    private WebView web;
    private byte[] pendingFile;                     // saqlash joyi tanlanishini kutayotgan fayl
    private ValueCallback<Uri[]> pendingImage;      // sahifadagi rasm tanlash maydoni
    private final UpdateInstaller updates = new UpdateInstaller(this, this::reportUpdate);

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyBars(true);

        final WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#121214"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);    // tarix va mavzu saqlanadi
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setTextZoom(100);              // telefon shrift o'lchami dizaynni buzmasin
        settings.setSupportZoom(false);
        settings.setUserAgentString(settings.getUserAgentString() + " HisoblaApp/" + versionName());

        web.addJavascriptInterface(new NativeBridge(), "HisoblaNative");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assets.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOST.equals(uri.getHost())) return false;
                openExternal(uri);
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            /** Sahifadagi "Logotip qo'shish": tizimning rasm tanlash oynasi. */
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingImage != null) pendingImage.onReceiveValue(null);
                pendingImage = callback;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                try {
                    startActivityForResult(pick, REQUEST_IMAGE);
                } catch (ActivityNotFoundException e) {
                    pendingImage = null;
                    return false;
                }
                return true;
            }
        });

        setContentView(web);
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else {
            String page = pageFromIntent(getIntent());
            web.loadUrl(page == null ? START_URL : START_URL + "#" + page);
        }
    }

    /** Tezkor yorliq (hisobla://open/fractions) qaysi bo'limni ochishini aniqlaydi. */
    private static String pageFromIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return null;
        String page = intent.getData().getLastPathSegment();
        return page != null && page.matches("[a-z]{2,20}") ? page : null;
    }

    /** Ilova ochiq turganda yorliq bosilsa — sahifani qayta yuklamay, bo'limga o'tamiz. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String page = pageFromIntent(intent);
        if (page != null && web != null) {
            web.evaluateJavascript("window.hisoblaOpen && window.hisoblaOpen('" + page + "')", null);
        }
    }

    private String versionName() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "1.0";
        }
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException ignored) {
            // havolani ochadigan ilova yo'q
        }
    }

    /** Status bar va pastki tizim paneli rangini mavzuga moslash. */
    private void applyBars(boolean dark) {
        applyBars(dark ? 0xFF121214 : 0xFFF5F7FB, dark ? 0xFF1B1B1F : 0xFFFFFFFF, dark);
    }

    @SuppressWarnings("deprecation")
    private void applyBars(int statusColor, int navColor, boolean dark) {
        Window window = getWindow();
        window.setStatusBarColor(statusColor);
        window.setNavigationBarColor(navColor);
        if (web != null) web.setBackgroundColor(statusColor);
        View decor = window.getDecorView();
        int flags = decor.getSystemUiVisibility();
        if (Build.VERSION.SDK_INT >= 23) {
            flags = dark ? flags & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : flags | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        }
        if (Build.VERSION.SDK_INT >= 26) {
            flags = dark ? flags & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : flags | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        decor.setSystemUiVisibility(flags);
    }

    /** Sahifadagi JavaScript chaqira oladigan ilova funksiyalari. */
    private class NativeBridge {
        @JavascriptInterface
        public void haptic() {
            runOnUiThread(() -> web.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP));
        }

        @JavascriptInterface
        public void setTheme(final boolean dark) {
            runOnUiThread(() -> applyBars(dark));
        }

        /** Har bir rang mavzusi uchun aniq ranglar: "#0a1520" kabi. */
        @JavascriptInterface
        public void setBars(final String status, final String nav, final boolean dark) {
            runOnUiThread(() -> {
                try {
                    applyBars(Color.parseColor(status), Color.parseColor(nav), dark);
                } catch (IllegalArgumentException e) {
                    applyBars(dark);
                }
            });
        }

        /** "Yangilash" bosilganda: yangi APK ilovaning o'zida yuklanadi va o'rnatiladi. */
        @JavascriptInterface
        public void downloadUpdate(final String url) {
            runOnUiThread(() -> updates.download(url));
        }

        /** Excel faylni foydalanuvchi tanlagan joyga saqlash (alohida ruxsat kerak emas). */
        @JavascriptInterface
        public void saveFile(final String base64, final String name, final String mime) {
            final byte[] bytes;
            try {
                bytes = Base64.decode(base64, Base64.DEFAULT);
            } catch (IllegalArgumentException e) {
                runOnUiThread(() -> reportFile(false));
                return;
            }
            runOnUiThread(() -> {
                pendingFile = bytes;
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name);
                try {
                    startActivityForResult(create, REQUEST_SAVE);
                } catch (ActivityNotFoundException e) {
                    pendingFile = null;
                    reportFile(false);
                }
            });
        }

        /** Tizimning chop etish oynasi: u yerda "PDF sifatida saqlash" ham bor. */
        @JavascriptInterface
        public void printPage(final String name) {
            runOnUiThread(() -> {
                PrintManager printer = (PrintManager) getSystemService(PRINT_SERVICE);
                if (printer == null) return;
                printer.print(name, web.createPrintDocumentAdapter(name), new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4.asLandscape()).build());
            });
        }
    }

    /** Yangilanish holatini sahifaga xabar qilamiz (toast ko'rsatadi). */
    private void reportUpdate(String status) {
        if (web != null) web.evaluateJavascript("window.hisoblaUpdateStatus && window.hisoblaUpdateStatus('" + status + "')", null);
    }

    private void reportFile(boolean ok) {
        if (web != null) web.evaluateJavascript("window.hisoblaFileStatus && window.hisoblaFileStatus(" + ok + ")", null);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == REQUEST_IMAGE && pendingImage != null) {
            pendingImage.onReceiveValue(uri == null ? null : new Uri[]{uri});
            pendingImage = null;
        } else if (request == REQUEST_SAVE) {
            byte[] bytes = pendingFile;
            pendingFile = null;
            if (uri == null) return;                // foydalanuvchi bekor qildi
            boolean ok = false;
            if (bytes != null) {
                try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                    if (out != null) {
                        out.write(bytes);
                        ok = true;
                    }
                } catch (IOException | SecurityException e) {
                    ok = false;
                }
            }
            reportFile(ok);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        updates.onResume();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();   // bo'limlar bo'ylab orqaga
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        updates.release();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
