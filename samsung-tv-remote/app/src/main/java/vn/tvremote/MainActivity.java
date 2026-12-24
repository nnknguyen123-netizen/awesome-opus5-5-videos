package vn.tvremote;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.HapticFeedbackConstants;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.TextView;
import android.widget.Toast;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;

public class MainActivity extends Activity {
    private static final int REPEAT_MS = 150;
    private static final String PREF_TOUCH = "touchMode";

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final OkHttpClient http = new OkHttpClient.Builder()
            .connectTimeout(3, TimeUnit.SECONDS).readTimeout(3, TimeUnit.SECONDS).build();
    private final TvNetwork network = new TvNetwork(http);

    private TvStore store;
    private TvConnection connection;
    private AppsBar appsBar;
    /** Giao diện đang hiển thị, để chỉ vẽ lại khi có thay đổi. */
    private String appliedLook;
    private TvInfo tv;
    private TextView nameView;
    private TextView statusView;
    private boolean started;
    private boolean touchMode;
    private boolean showNumbers;
    private boolean waking;
    private boolean scanning;
    /** Chỉ tự tìm lại IP một lần cho mỗi lần mất kết nối. */
    private boolean relocated;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setContentView(R.layout.main);
        nameView = findViewById(R.id.tv_name);
        statusView = findViewById(R.id.tv_status);
        store = new TvStore(this);
        connection = new TvConnection(http, store, new TvConnection.Listener() {
            @Override
            public void onState(TvConnection.State s) {
                MainActivity.this.onState(s);
            }

            @Override
            public void onApps(List<AppShortcut> apps) {
                appsBar.onInstalled(apps);
            }
        });
        tv = store.load();

        bindKeys((ViewGroup) findViewById(R.id.root));
        findViewById(R.id.header).setOnClickListener(v -> {
            if (tv == null) scan();
            else showTvMenu();
        });
        findViewById(R.id.power).setOnClickListener(v -> {
            haptic(v);
            power();
        });
        findViewById(R.id.text).setOnClickListener(v -> askText());
        appsBar = new AppsBar(this, findViewById(R.id.root), new AppsBar.Host() {
            @Override
            public void launch(View button, AppShortcut app) {
                MainActivity.this.launch(button, app.ids);
            }

            @Override
            public boolean requestInstalled() {
                return connection.requestApps();
            }
        });
        findViewById(R.id.appearance).setOnClickListener(v -> startActivity(new Intent(this, LookActivity.class)));
        TouchpadView touchpad = findViewById(R.id.touchpad);
        touchpad.setListener((key, repeat) -> {
            // Chỉ lặp khi đang kết nối, tránh mở kết nối mới liên tục
            if (!repeat || connection.state() == TvConnection.State.CONNECTED) press(key);
        });
        touchMode = getPreferences(MODE_PRIVATE).getBoolean(PREF_TOUCH, true);
        findViewById(R.id.toggle_nav).setOnClickListener(v -> {
            touchMode = !touchMode;
            showNumbers = false;
            getPreferences(MODE_PRIVATE).edit().putBoolean(PREF_TOUCH, touchMode).apply();
            showNavigation();
        });
        findViewById(R.id.toggle_numbers).setOnClickListener(v -> {
            showNumbers = !showNumbers;
            showNavigation();
        });
        showNavigation();
        applyLook();
        onState(TvConnection.State.DISCONNECTED);
    }

    @Override
    protected void onStart() {
        super.onStart();
        started = true;
        applyLook();
        relocated = false;
        if (tv == null) scan();
        else connection.connect(tv);
    }

    @Override
    protected void onStop() {
        started = false;
        connection.close();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        io.shutdownNow();
        main.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    private void applyLook() {
        Look look = Look.load(this);
        String json = look.toJson();
        if (json.equals(appliedLook)) return;
        appliedLook = json;
        LookApplier.apply(findViewById(R.id.root), look);
        appsBar.setLook(look);
        getWindow().setBackgroundDrawable(new Backdrop(look, look.loadPhoto(this)));
        if (look.hidden.contains(Look.Block.TOOLS) && showNumbers) {
            // Nút đóng phím số nằm trong hàng công cụ vừa bị ẩn
            showNumbers = false;
            showNavigation();
        }
    }

    /** Vùng giữa hiện một trong ba: cảm ứng, mũi tên, phím số. */
    private void showNavigation() {
        findViewById(R.id.numbers).setVisibility(showNumbers ? View.VISIBLE : View.GONE);
        findViewById(R.id.touchpad).setVisibility(!showNumbers && touchMode ? View.VISIBLE : View.GONE);
        findViewById(R.id.dpad).setVisibility(!showNumbers && !touchMode ? View.VISIBLE : View.GONE);
        findViewById(R.id.toggle_numbers).setSelected(showNumbers);
        ImageButton toggle = findViewById(R.id.toggle_nav);
        toggle.setImageResource(touchMode ? R.drawable.ic_arrows : R.drawable.ic_touch);
        toggle.setContentDescription(getString(touchMode ? R.string.use_arrows : R.string.use_touch));
    }

    // ---- Phím ----

    /** View có android:tag="KEY_..." là một phím, giữ phím có đuôi "*" thì lặp lại. */
    private void bindKeys(ViewGroup group) {
        for (int i = 0; i < group.getChildCount(); i++) {
            View v = group.getChildAt(i);
            if (v instanceof ViewGroup) bindKeys((ViewGroup) v);
            if (!(v.getTag() instanceof String)) continue;
            String tag = (String) v.getTag();
            String key = tag.replace("*", "");
            v.setOnClickListener(x -> {
                haptic(x);
                press(key);
            });
            if (tag.endsWith("*")) {
                v.setOnLongClickListener(x -> {
                    repeat(x, key);
                    return true;
                });
            }
        }
    }

    private void repeat(View v, String key) {
        if (!v.isPressed() || !started) return;
        press(key);
        // Chỉ lặp khi đang kết nối, tránh mở kết nối mới liên tục
        if (connection.state() == TvConnection.State.CONNECTED) {
            main.postDelayed(() -> repeat(v, key), REPEAT_MS);
        }
    }

    private void press(String key) {
        if (tv == null) {
            scan();
            return;
        }
        switch (connection.state()) {
            case DISCONNECTED:
            case DENIED:
                if (waking) return;
                relocated = false;
                connection.connect(tv);
                break;
            case CERT_CHANGED:
                toast(R.string.cert_changed);
                return;
            default:
        }
        connection.sendKey(key);
    }

    /** Nút âm lượng của điện thoại chỉnh âm lượng TV khi đang kết nối. */
    @Override
    public boolean onKeyDown(int code, KeyEvent event) {
        if (isVolume(code) && connection.state() == TvConnection.State.CONNECTED) {
            press(code == KeyEvent.KEYCODE_VOLUME_UP ? "KEY_VOLUP" : "KEY_VOLDOWN");
            return true;
        }
        return super.onKeyDown(code, event);
    }

    @Override
    public boolean onKeyUp(int code, KeyEvent event) {
        if (isVolume(code) && connection.state() == TvConnection.State.CONNECTED) return true;
        return super.onKeyUp(code, event);
    }

    private static boolean isVolume(int code) {
        return code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN;
    }

    private static void haptic(View v) {
        v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
    }

    // ---- Nguồn ----

    private void power() {
        if (tv == null) {
            scan();
        } else if (connection.state() == TvConnection.State.CONNECTED) {
            connection.sendKey("KEY_POWER");
        } else if (!waking) {
            waking = true;
            connection.close();
            statusView.setText(R.string.waking);
            TvInfo target = tv;
            io.execute(() -> {
                Boolean needsKey = wakeAndWait(target);
                post(() -> {
                    waking = false;
                    if (!started || tv != target) return;
                    if (needsKey == null) {
                        onState(TvConnection.State.DISCONNECTED);
                        toast(R.string.wake_failed);
                        return;
                    }
                    connection.connect(tv);
                    if (needsKey) connection.sendKey("KEY_POWER");
                });
            });
        }
    }

    /**
     * Trả về null nếu TV không lên mạng, true nếu TV vẫn ở chế độ chờ và cần thêm KEY_POWER.
     * KEY_POWER là phím bật/tắt nên không gửi khi TV đang tự khởi động, kẻo lại tắt nó.
     */
    private Boolean wakeAndWait(TvInfo target) {
        int standbyCount = 0;
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(25);
        try {
            while (System.nanoTime() < deadline) {
                try {
                    TvInfo now = network.fetch(target.ip);
                    if (!now.isStandby()) return false;
                    if (++standbyCount >= 4) return true;
                } catch (IOException e) {
                    standbyCount = 0;
                }
                try {
                    network.wake(target);
                } catch (IOException ignored) {
                    // Thử lại ở vòng sau
                }
                Thread.sleep(1000);
            }
        } catch (InterruptedException ignored) {
            // Activity đã đóng
        }
        return null;
    }

    // ---- Ứng dụng và nhập chữ ----

    private void launch(View v, List<String> ids) {
        haptic(v);
        if (connection.state() != TvConnection.State.CONNECTED) {
            toast(R.string.not_connected);
            return;
        }
        String ip = tv.ip;
        io.execute(() -> {
            int error = 0;
            try {
                if (!network.launchApp(ip, ids)) error = R.string.app_missing;
            } catch (IOException e) {
                error = R.string.app_failed;
            }
            int message = error;
            if (message != 0) post(() -> toast(message));
        });
    }

    private void askText() {
        if (connection.state() != TvConnection.State.CONNECTED) {
            toast(R.string.not_connected);
            return;
        }
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_TEXT);
        input.setHint(R.string.text_hint);
        dialog(R.string.text_title, input)
                .setPositiveButton(R.string.send, (d, w) -> connection.sendText(input.getText().toString()))
                .setNegativeButton(R.string.cancel, null).show();
        input.requestFocus();
    }

    // ---- Chọn TV ----

    private void showTvMenu() {
        String[] items = {getString(R.string.reconnect), getString(R.string.find_tv), getString(R.string.enter_ip)};
        new AlertDialog.Builder(this).setTitle(tv.name).setItems(items, (d, which) -> {
            if (which == 0) {
                relocated = false;
                connection.connect(tv);
            } else if (which == 1) {
                scan();
            } else {
                askIp();
            }
        }).show();
    }

    private void scan() {
        if (scanning) return;
        scanning = true;
        statusView.setText(R.string.scanning);
        scanInBackground(found -> {
            onState(connection.state());
            showFound(found);
        });
    }

    private interface Found {
        void accept(List<TvInfo> found);
    }

    private void scanInBackground(Found callback) {
        io.execute(() -> {
            List<TvInfo> result;
            try {
                result = network.scan();
            } catch (IOException | InterruptedException e) {
                result = java.util.Collections.emptyList();
            }
            List<TvInfo> found = result;
            post(() -> {
                scanning = false;
                if (started) callback.accept(found);
            });
        });
    }

    private void showFound(List<TvInfo> found) {
        AlertDialog.Builder b = new AlertDialog.Builder(this)
                .setPositiveButton(R.string.rescan, (d, w) -> scan())
                .setNeutralButton(R.string.enter_ip, (d, w) -> askIp());
        if (found.isEmpty()) {
            b.setTitle(R.string.none_title).setMessage(R.string.none_message);
        } else {
            String[] items = new String[found.size()];
            for (int i = 0; i < items.length; i++) {
                items[i] = found.get(i).name + "\n" + found.get(i).model + " · " + found.get(i).ip;
            }
            b.setTitle(R.string.pick_tv).setItems(items, (d, which) -> select(found.get(which)));
        }
        b.show();
    }

    private void askIp() {
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_PHONE);
        input.setHint("192.168.1.10");
        dialog(R.string.enter_ip, input).setPositiveButton(R.string.connect, (d, w) -> {
            String ip = input.getText().toString().trim();
            if (!ip.matches("\\d{1,3}(\\.\\d{1,3}){3}")) {
                toast(R.string.bad_ip);
                return;
            }
            io.execute(() -> {
                TvInfo result;
                try {
                    result = network.fetch(ip);
                } catch (IOException e) {
                    result = null;
                }
                TvInfo info = result;
                post(() -> {
                    if (info == null) toast(R.string.ip_failed);
                    else select(info);
                });
            });
        }).setNegativeButton(R.string.cancel, null).show();
    }

    private void select(TvInfo info) {
        store.select(info);
        tv = info;
        relocated = false;
        if (started) connection.connect(tv);
    }

    // ---- Trạng thái ----

    private void onState(TvConnection.State s) {
        nameView.setText(tv == null ? getString(R.string.no_tv) : tv.name);
        int text;
        switch (s) {
            case CONNECTING: text = R.string.connecting; break;
            case WAITING_APPROVAL: text = R.string.waiting; break;
            case CONNECTED: text = R.string.connected; break;
            case DENIED: text = R.string.denied; break;
            case CERT_CHANGED: text = R.string.cert_changed; break;
            default: text = tv == null ? R.string.tap_to_find : R.string.disconnected;
        }
        statusView.setText(text);
        int color = R.color.off;
        if (s == TvConnection.State.CONNECTED) color = R.color.ok;
        else if (s != TvConnection.State.DISCONNECTED) color = R.color.wait;
        findViewById(R.id.dot).setBackgroundTintList(ColorStateList.valueOf(getColor(color)));
        if (s == TvConnection.State.CONNECTED) relocated = false;
        // Gọi sau khi TvConnection xử lý xong, vì onState cũng chạy bên trong connect() và close()
        if (s == TvConnection.State.DISCONNECTED) main.post(this::relocate);
    }

    /** Router có thể đã cấp IP mới cho TV: quét lại và nhận ra nó qua mã thiết bị. */
    private void relocate() {
        if (!started || waking || relocated || scanning || tv == null || tv.id.isEmpty()
                || connection.state() != TvConnection.State.DISCONNECTED) return;
        relocated = true;
        scanning = true;
        scanInBackground(found -> {
            for (TvInfo info : found) {
                if (info.id.equals(tv.id) && !info.ip.equals(tv.ip)
                        && connection.state() == TvConnection.State.DISCONNECTED) {
                    tv = info;
                    store.save(info);
                    connection.connect(tv);
                }
            }
        });
    }

    // ---- Tiện ích ----

    private AlertDialog.Builder dialog(int title, EditText input) {
        FrameLayout box = new FrameLayout(this);
        int pad = (int) (20 * getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad / 2, pad, 0);
        box.addView(input);
        return new AlertDialog.Builder(this).setTitle(title).setView(box);
    }

    private void post(Runnable r) {
        main.post(() -> {
            if (!isDestroyed()) r.run();
        });
    }

    private void toast(int text) {
        Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }
}
