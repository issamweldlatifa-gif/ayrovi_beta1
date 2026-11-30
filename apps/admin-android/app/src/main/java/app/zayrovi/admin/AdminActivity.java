package app.zayrovi.admin;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Bundle;
import android.os.Message;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/** Separate Admin application. Uses the existing HTTPS, HttpOnly path-scoped
 * sessions in this app's WebView cookie container, never customer bearer tokens.
 * No JavaScript/native bridge, credential extraction or permission bootstrap.
 */
public final class AdminActivity extends Activity {
    private WebView web;
    private TextView connection;
    private boolean documentFailed;
    private final Uri origin = Uri.parse(BuildConfig.ADMIN_ORIGIN);
    private final Set<String> systems = new HashSet<>(Arrays.asList(BuildConfig.SYSTEM_KEYS.split(",")));

    private boolean trustedOrigin(Uri uri) {
        return "https".equals(uri.getScheme()) && uri.getHost() != null
            && uri.getHost().equalsIgnoreCase(origin.getHost())
            && uri.getUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }
    private boolean allowedPage(Uri uri) {
        if (!trustedOrigin(uri)) return false;
        String path = uri.getPath();
        for (String system : systems) {
            if (("/" + system).equals(path) || ("/" + system + "/login").equals(path)) return true;
        }
        return false;
    }
    private WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Outside approved Admin origin",
            java.util.Collections.emptyMap(), new ByteArrayInputStream("ADMIN_RESOURCE_BLOCKED".getBytes(StandardCharsets.UTF_8)));
    }
    private void retryDocument() {
        new AlertDialog.Builder(this).setTitle("إعادة تحميل الواجهة؟")
            .setMessage("قد تفقد الإدخال غير المحفوظ. إعادة التحميل ليست إعادة تنفيذ لعملية غير محسومة؛ راجع نتيجتها قبل إرسال أمر آخر.")
            .setNegativeButton("إلغاء", null).setPositiveButton("إعادة التحميل", (dialog, which) -> {
                String url = web.getUrl();
                if (url != null && allowedPage(Uri.parse(url))) web.reload();
                else web.loadUrl(BuildConfig.ADMIN_ORIGIN + "/admin");
            }).show();
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(Color.WHITE);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        LinearLayout toolbar = new LinearLayout(this);
        Button home = new Button(this); home.setText("Admin / الأنظمة"); home.setTextColor(Color.parseColor(BuildConfig.PRIMARY_COLOR));
        home.setOnClickListener(view -> {
            new AlertDialog.Builder(this).setTitle("الرجوع إلى Admin؟").setMessage("الدخول إلى Admin يبقى بجلسته وكلمة السرّ الحالية. لا تنتقل صلاحيات القسم إلى Admin ولا العكس؛ قد تفقد إدخالاً غير محفوظ.")
                .setNegativeButton("إلغاء", null).setPositiveButton("متابعة", (dialog, which) -> web.loadUrl(BuildConfig.ADMIN_ORIGIN + "/admin")).show();
        });
        Button retry = new Button(this); retry.setText("إعادة التحميل"); retry.setOnClickListener(view -> retryDocument());
        toolbar.addView(home, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        toolbar.addView(retry); root.addView(toolbar);
        connection = new TextView(this); connection.setPadding(20, 8, 20, 8); connection.setText("جارٍ فتح الواجهة الآمنة…"); root.addView(connection);
        web = new WebView(this); web.setBackgroundColor(Color.WHITE); web.setSaveEnabled(false);
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true); // Existing nonce-only server scripts, no injected application code.
        settings.setDomStorageEnabled(false);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSafeBrowsingEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE); settings.setSaveFormData(false);
        settings.setSupportMultipleWindows(false); settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMediaPlaybackRequiresUserGesture(true); settings.setGeolocationEnabled(false);
        CookieManager.getInstance().setAcceptCookie(true); CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebChromeClient(new WebChromeClient());
        web.setDownloadListener((url, agent, disposition, mime, bytes) -> Toast.makeText(this, "تنزيل الملفات غير مفعّل في نسخة الاختبار؛ استعمل إجراءً معتمداً على Web.", Toast.LENGTH_LONG).show());
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                documentFailed = false;
                if (!allowedPage(Uri.parse(url))) {
                    documentFailed = true; view.stopLoading();
                    connection.setText("رُفض مسار خارج مداخل الأنظمة المعتمدة. لم تُنقل جلسة أو صلاحية.");
                } else connection.setText("جارٍ تحميل الواجهة من " + origin.getHost() + "…");
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request.isForMainFrame() && "GET".equals(request.getMethod())
                    && trustedOrigin(request.getUrl()) && "/admin/legacy".equals(request.getUrl().getPath())) {
                    new AlertDialog.Builder(AdminActivity.this).setTitle("فتح المراجعة الكاملة على Web؟")
                        .setMessage("تفتح الوجهة الموثوقة في المتصفح. جلستها وصلاحياتها مستقلة؛ لا ننقل كلمة السرّ أو الكوكيز.")
                        .setNegativeButton("إلغاء", null).setPositiveButton("فتح Web", (dialog, which) -> {
                            try { startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl())); }
                            catch (android.content.ActivityNotFoundException error) { Toast.makeText(AdminActivity.this, "لا يوجد متصفح متاح.", Toast.LENGTH_LONG).show(); }
                        }).show();
                    return true;
                }
                if (allowedPage(request.getUrl())) return false;
                Toast.makeText(AdminActivity.this, "هذا المسار خارج مداخل Admin المسموح بها.", Toast.LENGTH_LONG).show(); return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                // Main documents must satisfy the path policy too, including
                // native loads/POSTs that may bypass shouldOverrideUrlLoading.
                if (request.isForMainFrame()) return allowedPage(uri) ? null : blocked();
                if (trustedOrigin(uri) || "data".equals(uri.getScheme())) return null;
                return blocked();
            }
            @Override public void onFormResubmission(WebView view, Message dontResend, Message resend) {
                // Back/reload must never silently replay a mutation. Reconcile
                // through the server's original command receipt instead.
                dontResend.sendToTarget();
                connection.setText("لم تُعد إرسال البيانات. راجع نتيجة العملية الأصلية قبل أي إرسال آخر.");
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame()) {
                    documentFailed = true;
                    connection.setText("رفض الخادم تحميل الواجهة (HTTP " + response.getStatusCode() + "). لا يعني هذا فشل عملية سابقة؛ تحقّق من نتيجتها.");
                }
            }
            @Override public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                handler.cancel(); documentFailed = true;
                connection.setText("تعذّر التثبت من TLS. الاتصال مرفوض؛ لن نتجاوز خطأ الشهادة.");
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (!documentFailed && allowedPage(Uri.parse(url))) connection.setText(Uri.parse(url).getHost() + " · تحقق الخادم مطلوب لكل قسم وعملية");
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    documentFailed = true;
                    connection.setText("تعذّر تحميل الواجهة. لا توجد قائمة أوامر Offline؛ فقدان الردّ لا يثبت فشل العملية. أعد التثبت قبل أي إرسال آخر.");
                }
            }
        });
        root.addView(web, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));
        setContentView(root); root.requestApplyInsets();
        web.loadUrl(BuildConfig.ADMIN_ORIGIN + "/admin");
    }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (web != null) { web.stopLoading(); web.clearCache(true); web.destroy(); }
        super.onDestroy();
    }
}
