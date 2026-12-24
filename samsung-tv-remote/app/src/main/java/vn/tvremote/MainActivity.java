package vn.tvremote;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognizerIntent;
import android.text.InputFilter;
import android.text.InputType;
import android.view.HapticFeedbackConstants;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.ProgressBar;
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
    private static final int REQUEST_MIC = 1;
    static final int REQUEST_SPEECH = 2;
    private static final String PREF_TOUCH = "touchMode";

    private final Handler main = new Handler(Looper.getMainLooper());
    /** Nhiều luồng để việc chờ TV này khởi động không chặn việc chuyển sang TV khác. */
    private final ExecutorService io = Executors.newCachedThreadPool();
    private final OkHttpClient http = new OkHttpClient.Builder()
            .connectTimeout(3, TimeUnit.SECONDS).readTimeout(3, TimeUnit.SECONDS).build();
    private TvNetwork network;

    private TvStore store;
    private RemoteLink samsung;
    private GoogleConnection google;
    /** Kênh đang dùng, là một trong hai kênh trên. */
    private RemoteLink connection;
    private GooglePairing pairing;
    private AlertDialog codeDialog;
    private AlertDialog voiceDialog;
    private VoiceRecorder recorder;
    /** Đang mở màn hình nhận giọng nói của điện thoại, giữ kết nối để ô chữ trên TV không đóng. */
    private boolean dictating;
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
    /** TV mới thêm, hỏi tên sau khi kết nối được để không che lời nhắc cho phép trên TV. */
    private String askNameFor;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setContentView(R.layout.main);
        nameView = findViewById(R.id.tv_name);
        statusView = findViewById(R.id.tv_status);
        store = new TvStore(this);
        network = new TvNetwork(this, http);
        TvConnection.Listener events = new TvConnection.Listener() {
            @Override
            public void onState(TvConnection.State s) {
                MainActivity.this.onState(s);
                // Chỉ làm khi trạng thái vừa đổi, không làm mỗi lần vẽ lại tiêu đề
                if (s == TvConnection.State.CERT_CHANGED && tv.google) checkIdentity();
                if (s == TvConnection.State.NEEDS_PAIRING && pairing == null) startPairing();
            }

            @Override
            public void onApps(List<AppShortcut> apps) {
                appsBar.onInstalled(apps);
            }
        };
        samsung = new TvConnection(http, store, events);
        google = new GoogleConnection(this, store, events, TvNetwork.GOOGLE_REMOTE_PORT);
        tv = store.load();
        connection = tv != null && tv.google ? google : samsung;

        bindKeys((ViewGroup) findViewById(R.id.root));
        findViewById(R.id.header).setOnClickListener(v -> {
            if (tv == null) scan();
            else showTvs();
        });
        findViewById(R.id.header).setOnLongClickListener(v -> {
            if (tv != null) askName();
            return tv != null;
        });
        findViewById(R.id.power).setOnClickListener(v -> {
            haptic(v);
            power();
        });
        findViewById(R.id.text).setOnClickListener(v -> askText());
        findViewById(R.id.voice).setOnClickListener(v -> {
            haptic(v);
            voice();
        });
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
        main.removeCallbacks(closeIfAway);
        if (tv == null) scan();
        else if (!dictating || connection.state() != TvConnection.State.CONNECTED) connect();
    }

    @Override
    protected void onStop() {
        started = false;
        stopPairing();
        stopVoice();
        if (dictating) main.postDelayed(closeIfAway, 60000);
        else connection.close();
        super.onStop();
    }

    /** Người dùng bỏ đi luôn từ màn hình nhận giọng nói. */
    private final Runnable closeIfAway = () -> {
        if (!started) connection.close();
    };

    @Override
    protected void onDestroy() {
        connection.close();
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
            case NEEDS_PAIRING:
                if (waking) return;
                relocated = false;
                connect();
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
        } else if (tv.google) {
            // Google TV đang ngủ vẫn nhận kết nối, phím nguồn được gửi ngay khi nối xong
            press("KEY_POWER");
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
                    connect();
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
                    // IP này có thể đã thuộc về TV khác
                    if (!now.key().equals(target.key())) return null;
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
        if (tv.google) {
            google.openApp(ids.get(0));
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
        showText("");
    }

    private void showText(String text) {
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_TEXT);
        input.setHint(R.string.text_hint);
        input.setText(text);
        input.setSelection(input.length());
        dialog(text.isEmpty() ? R.string.text_title : R.string.heard_title, input)
                .setPositiveButton(R.string.send, (d, w) -> {
                    if (connection.state() == TvConnection.State.CONNECTED) {
                        connection.sendText(input.getText().toString());
                    } else {
                        toast(R.string.not_connected);
                    }
                })
                .setNegativeButton(R.string.cancel, null).show();
        input.requestFocus();
    }

    // ---- Giọng nói ----

    /** Google TV nghe trực tiếp qua micro điện thoại. TV khác thì điện thoại đổi lời nói thành chữ. */
    private void voice() {
        // Lượt trước đang gửi nốt mẩu cuối
        if (recorder != null) return;
        if (connection.state() != TvConnection.State.CONNECTED) {
            toast(R.string.not_connected);
        } else if (!tv.google || !google.supportsVoice()) {
            dictate();
        } else if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQUEST_MIC);
        } else {
            talk();
        }
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        // Kết quả rỗng là hộp thoại bị ngắt, không phải từ chối
        if (request != REQUEST_MIC || results.length == 0) return;
        if (results[0] == PackageManager.PERMISSION_GRANTED) voice();
        else toast(R.string.mic_denied);
    }

    private void talk() {
        stopVoice();
        ProgressBar level = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        level.setIndeterminate(true);
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        level.setPadding(pad, pad, pad, 0);
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle(R.string.voice_opening).setView(level)
                .setPositiveButton(R.string.voice_done, (d, w) -> stopVoice())
                .setOnCancelListener(d -> stopVoice()).show();
        voiceDialog = dialog;
        google.startVoice(new GoogleConnection.VoiceListener() {
            @Override
            public void onReady() {
                dialog.setTitle(R.string.voice_listening);
                level.setIndeterminate(false);
                record(level);
            }

            @Override
            public void onUnavailable() {
                stopVoice();
                toast(R.string.voice_unavailable);
                dictate();
            }

            @Override
            public void onStop() {
                stopVoice();
            }
        });
    }

    private void record(ProgressBar level) {
        VoiceRecorder current = new VoiceRecorder();
        recorder = current;
        current.start(new VoiceRecorder.Sink() {
            @Override
            public void onAudio(byte[] chunk) {
                google.sendVoice(chunk);
            }

            @Override
            public void onLevel(int value) {
                post(() -> level.setProgress(value));
            }

            @Override
            public void onEnd(boolean ok) {
                // Vào hàng đợi sau mẩu cuối nên TV nhận đủ câu nói
                main.post(() -> {
                    if (recorder != current) return;
                    recorder = null;
                    stopVoice();
                    if (!ok && started) toast(R.string.mic_failed);
                });
            }
        });
    }

    /** Nếu đang thu thì chờ mẩu âm thanh cuối gửi đi rồi mới báo kết thúc cho TV. */
    private void stopVoice() {
        if (voiceDialog != null) voiceDialog.dismiss();
        voiceDialog = null;
        if (recorder != null) recorder.stop();
        else google.endVoice();
    }

    void dictate() {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_WEB_SEARCH)
                .putExtra(RecognizerIntent.EXTRA_PROMPT, getString(R.string.voice_prompt));
        try {
            dictating = true;
            startActivityForResult(intent, REQUEST_SPEECH);
        } catch (ActivityNotFoundException e) {
            dictating = false;
            toast(R.string.no_speech);
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request != REQUEST_SPEECH) return;
        dictating = false;
        List<String> heard = result == RESULT_OK && data != null
                ? data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
        // Cho xem lại vì tên phim, tên bài hát hay bị nghe nhầm
        if (heard != null && !heard.isEmpty()) showText(heard.get(0));
    }

    // ---- Chọn TV ----

    /** Danh sách TV đã lưu, chạm để chuyển. */
    private void showTvs() {
        List<TvInfo> tvs = store.all();
        String[] items = new String[tvs.size()];
        int current = -1;
        for (int i = 0; i < items.length; i++) {
            items[i] = tvs.get(i).title() + "\n" + describe(tvs.get(i));
            if (tvs.get(i).key().equals(tv.key())) current = i;
        }
        new AlertDialog.Builder(this).setTitle(R.string.your_tvs)
                .setSingleChoiceItems(items, current, (d, which) -> {
                    d.dismiss();
                    use(tvs.get(which));
                })
                .setPositiveButton(R.string.add_tv, (d, w) -> scan())
                .setNeutralButton(R.string.edit_tv, (d, w) -> showTvOptions()).show();
    }

    private static String describe(TvInfo info) {
        return info.model.isEmpty() ? info.ip : info.model + " · " + info.ip;
    }

    private void showTvOptions() {
        String[] items = {getString(R.string.rename), getString(R.string.reconnect),
                getString(R.string.pair_again), getString(R.string.remove_tv)};
        new AlertDialog.Builder(this).setTitle(tv.title()).setItems(items, (d, which) -> {
            if (which == 0) {
                askName();
            } else if (which == 1) {
                use(tv);
            } else if (which == 2) {
                store.setToken("");
                store.setCertPin("");
                use(tv);
                // Box có thể vẫn nhớ điện thoại này, nhưng người dùng muốn làm lại từ đầu
                if (tv.google) startPairing();
            } else {
                confirmRemove();
            }
        }).show();
    }

    private void askName() {
        TvInfo target = tv;
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        input.setHint(R.string.name_hint);
        input.setText(target.label);
        input.setSelection(input.length());
        dialog(R.string.name_title, input).setPositiveButton(R.string.save, (d, w) -> {
            // Để trống thì quay về tên gốc của TV
            store.rename(target, input.getText().toString().trim());
            tv = store.load();
            onState(connection.state());
        }).setNegativeButton(R.string.cancel, null).show();
    }

    private void confirmRemove() {
        TvInfo target = tv;
        new AlertDialog.Builder(this).setMessage(getString(R.string.remove_message, target.title()))
                .setPositiveButton(R.string.remove_tv, (d, w) -> {
                    store.remove(target);
                    TvInfo next = store.load();
                    if (next != null) {
                        use(next);
                    } else {
                        tv = null;
                        connection.close();
                        onState(connection.state());
                    }
                }).setNegativeButton(R.string.cancel, null).show();
    }

    private void scan() {
        if (scanning) return;
        scanning = true;
        statusView.setText(R.string.scanning);
        scanInBackground(found -> {
            onState(connection.state());
            store.refresh(found);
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
                TvInfo info = found.get(i);
                String title = info.name;
                for (TvInfo saved : store.all()) {
                    if (saved.key().equals(info.key())) title = getString(R.string.saved_tv, saved.title());
                }
                items[i] = title + "\n" + describe(info);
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
                    result = network.fetchAny(ip);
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
        if (!store.contains(info)) askNameFor = info.key();
        use(info);
    }

    /** Chuyển sang TV này và kết nối. */
    private void use(TvInfo info) {
        store.select(info);
        tv = store.load();
        waking = false;
        relocated = false;
        if (started) connect();
    }

    private void connect() {
        stopPairing();
        RemoteLink next = tv.google ? google : samsung;
        if (connection != next) {
            RemoteLink old = connection;
            connection = next;
            old.close();
        }
        connection.connect(tv);
        // Google TV có chứng chỉ để nhận diện, chỉ cần kiểm tra khi chứng chỉ không khớp
        if (!tv.google) checkIdentity();
    }

    /** Có nhiều TV thì IP cũ có thể đã chuyển sang TV khác, kiểm tra để không điều khiển nhầm. */
    private void checkIdentity() {
        TvInfo target = tv;
        if (target.id.isEmpty()) return;
        io.execute(() -> {
            TvInfo result;
            try {
                result = network.identify(target);
            } catch (IOException e) {
                return;
            }
            post(() -> {
                if (started && tv == target && !result.key().equals(target.key())) {
                    relocated = false;
                    connection.close();
                    // Trường hợp kết nối đã tự ngắt trước đó
                    main.post(this::relocate);
                }
            });
        });
    }

    // ---- Ghép nối Google TV ----

    private void startPairing() {
        stopPairing();
        if (!started || tv == null) return;
        statusView.setText(R.string.pairing);
        pairing = new GooglePairing(this, tv.ip, TvNetwork.GOOGLE_PAIRING_PORT, new GooglePairing.Listener() {
            @Override
            public void onCodeShown() {
                askCode();
            }

            @Override
            public void onWrongCode() {
                toast(R.string.wrong_code);
            }

            @Override
            public void onPaired() {
                store.setToken("paired");
                connect();
            }

            @Override
            public void onFailed() {
                cancelPairing();
                toast(R.string.pairing_failed);
            }
        });
        pairing.start();
    }

    private void stopPairing() {
        if (pairing != null) pairing.close();
        pairing = null;
        if (codeDialog != null) codeDialog.dismiss();
        codeDialog = null;
    }

    private void cancelPairing() {
        stopPairing();
        onState(connection.state());
    }

    private void askCode() {
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS
                | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(6)});
        input.setHint(R.string.code_hint);
        codeDialog = dialog(R.string.code_title, input).setPositiveButton(R.string.connect, null)
                .setNegativeButton(R.string.cancel, (d, w) -> cancelPairing())
                .setOnCancelListener(d -> cancelPairing()).show();
        // Gõ sai thì hộp thoại vẫn mở để sửa, nên không dùng nút tự đóng
        codeDialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            if (pairing != null) pairing.submit(input.getText().toString().trim());
        });
        input.requestFocus();
    }

    // ---- Trạng thái ----

    private void onState(TvConnection.State s) {
        appsBar.setGoogle(tv != null && tv.google);
        nameView.setText(tv == null ? getString(R.string.no_tv) : tv.title());
        int text;
        switch (s) {
            case CONNECTING: text = R.string.connecting; break;
            case WAITING_APPROVAL: text = R.string.waiting; break;
            case CONNECTED: text = R.string.connected; break;
            case DENIED: text = R.string.denied; break;
            case CERT_CHANGED: text = R.string.cert_changed; break;
            case NEEDS_PAIRING: text = R.string.needs_pairing; break;
            default: text = tv == null ? R.string.tap_to_find : R.string.disconnected;
        }
        statusView.setText(text);
        int color = R.color.off;
        if (s == TvConnection.State.CONNECTED) color = R.color.ok;
        else if (s != TvConnection.State.DISCONNECTED) color = R.color.wait;
        findViewById(R.id.dot).setBackgroundTintList(ColorStateList.valueOf(getColor(color)));
        if (s == TvConnection.State.CONNECTED && tv.key().equals(askNameFor)) {
            askNameFor = null;
            askName();
        }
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
            store.refresh(found);
            for (TvInfo info : found) {
                if (tv != null && info.id.equals(tv.id) && !info.ip.equals(tv.ip)
                        && connection.state() == TvConnection.State.DISCONNECTED) {
                    tv = store.load();
                    connect();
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
