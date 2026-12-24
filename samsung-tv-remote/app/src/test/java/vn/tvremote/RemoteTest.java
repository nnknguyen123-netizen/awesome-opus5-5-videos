package vn.tvremote;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Looper;
import android.view.MotionEvent;
import android.view.View;

import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

import java.io.File;
import java.io.FileOutputStream;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import okhttp3.tls.HandshakeCertificates;
import okhttp3.tls.HeldCertificate;

/** Chạy TvConnection với một TV giả nói đúng giao thức của Samsung. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w360dp-h780dp-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class RemoteTest {
    private final MockWebServer server = new MockWebServer();
    private final BlockingQueue<String> received = new LinkedBlockingQueue<>();
    private TvStore store;
    private TvConnection connection;

    @Before
    public void setUp() {
        store = new TvStore(RuntimeEnvironment.getApplication());
    }

    @After
    public void tearDown() throws Exception {
        if (connection != null) connection.close();
        server.shutdown();
    }

    private void startTv(boolean tls) throws Exception {
        if (tls) {
            HeldCertificate cert = new HeldCertificate.Builder().commonName("SmartViewSDK").build();
            server.useHttps(new HandshakeCertificates.Builder().heldCertificate(cert).build().sslSocketFactory(), false);
        }
        server.start();
        store.select(tv(tls));
        connection = new TvConnection(new OkHttpClient(), store, s -> { }, server.getPort(), server.getPort());
    }

    private void tvReplies(String message) {
        server.enqueue(new MockResponse().withWebSocketUpgrade(new WebSocketListener() {
            @Override
            public void onOpen(WebSocket ws, okhttp3.Response response) {
                if (message != null) ws.send(message);
            }

            @Override
            public void onMessage(WebSocket ws, String text) {
                received.add(text);
                if (text.contains("ed.installedApp.get")) {
                    ws.send("{\"event\":\"ed.installedApp.get\",\"data\":{\"data\":["
                            + "{\"appId\":\"3201999000001\",\"name\":\"FPT Play\"},"
                            + "{\"appId\":\"../bad\",\"name\":\"Bad\"},"
                            + "{\"appId\":\"11101200001\",\"name\":\"Netflix\"}]}}");
                }
            }
        }));
    }

    private TvInfo tv(boolean needsToken) {
        return new TvInfo(server.getHostName(), "id", "TV", "M", "", needsToken, "on");
    }

    private void await(TvConnection.State expected) throws Exception {
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
        while (connection.state() != expected && System.nanoTime() < end) {
            Shadows.shadowOf(Looper.getMainLooper()).idle();
            Thread.sleep(10);
        }
        assertEquals(expected, connection.state());
    }

    @Test
    public void pairsSavesTokenAndSendsQueuedKeyThenText() throws Exception {
        startTv(true);
        tvReplies("{\"event\":\"ms.channel.connect\",\"data\":{\"token\":12345678}}");
        connection.connect(tv(true));
        connection.sendKey("KEY_VOLUP");
        await(TvConnection.State.CONNECTED);

        JSONObject msg = new JSONObject(received.poll(5, TimeUnit.SECONDS));
        assertEquals("ms.remote.control", msg.getString("method"));
        JSONObject p = msg.getJSONObject("params");
        assertEquals("Click", p.getString("Cmd"));
        assertEquals("KEY_VOLUP", p.getString("DataOfCmd"));
        assertEquals("false", p.getString("Option"));
        assertEquals("SendRemoteKey", p.getString("TypeOfRemote"));
        assertEquals("/api/v2/channels/samsung.remote.control?name=VFYgUmVtb3Rl", server.takeRequest().getPath());

        connection.sendText("Việt");
        p = new JSONObject(received.poll(5, TimeUnit.SECONDS)).getJSONObject("params");
        assertEquals("Vmnhu4d0", p.getString("Cmd"));
        assertEquals("SendInputString", p.getString("TypeOfRemote"));

        assertEquals("12345678", store.token());
        assertFalse(store.certPin().isEmpty());

        // Lần sau gửi lại token, không phải hỏi phép nữa
        tvReplies("{\"event\":\"ms.channel.connect\",\"data\":{}}");
        connection.connect(tv(true));
        await(TvConnection.State.CONNECTED);
        assertTrue(server.takeRequest().getPath().endsWith("&token=12345678"));
        assertEquals("12345678", store.token());
    }

    @Test
    public void eachSavedTvKeepsItsNameAndPairing() {
        TvInfo living = new TvInfo("192.168.1.5", "a", "[TV] Samsung", "UA55", "", true, "");
        TvInfo bedroom = new TvInfo("192.168.1.6", "b", "[TV] Samsung", "UA43", "", true, "");
        store.select(living);
        store.setToken("token-a");
        store.rename(living, "Phòng khách");
        store.select(bedroom);
        assertEquals("", store.token());
        store.setToken("token-b");

        // Router đổi IP: tên và ghép nối vẫn theo đúng TV
        store.refresh(List.of(new TvInfo("192.168.1.9", "a", "[TV] Samsung", "UA55", "", true, "")));
        assertEquals("token-b", store.token());
        store.select(store.all().get(0));
        assertEquals("Phòng khách", store.load().title());
        assertEquals("192.168.1.9", store.load().ip);
        assertEquals("token-a", store.token());

        store.remove(living);
        assertEquals("b", store.load().id);
        assertEquals("token-b", store.token());
        store.remove(bedroom);
        assertNull(store.load());
    }

    @Test
    public void keepsTvFromOlderVersion() {
        android.content.Context app = RuntimeEnvironment.getApplication();
        app.getSharedPreferences("tv", 0).edit().putString("ip", "192.168.1.5").putString("id", "a")
                .putString("name", "TV cũ").putString("token", "t").putString("certPin", "p").apply();
        TvStore migrated = new TvStore(app);
        assertEquals("TV cũ", migrated.load().title());
        assertEquals("t", migrated.token());
        assertEquals("p", migrated.certPin());
        assertEquals(1, new TvStore(app).all().size());
    }

    @Test
    public void switchesTvFromHeader() throws Exception {
        store.select(new TvInfo("127.0.0.1", "a", "[TV] Samsung", "UA55", "", true, ""));
        store.rename(store.load(), "Phòng khách");
        store.select(new TvInfo("127.0.0.2", "b", "[TV] Samsung", "UA43", "", true, ""));
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).create().visible().get();
        android.widget.TextView name = activity.findViewById(R.id.tv_name);
        assertEquals("[TV] Samsung", name.getText().toString());

        activity.findViewById(R.id.header).performClick();
        android.app.AlertDialog dialog = (android.app.AlertDialog) org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertEquals(2, dialog.getListView().getCount());
        assertEquals(1, dialog.getListView().getCheckedItemPosition());
        dialog.getListView().performItemClick(null, 0, 0);
        activity.findViewById(R.id.header).performLongClick();
        assertEquals("a", new TvStore(activity).load().id);
        // Đổi tên cập nhật ngay trên tiêu đề
        dialog = (android.app.AlertDialog) org.robolectric.shadows.ShadowDialog.getLatestDialog();
        android.widget.EditText input = findInput(dialog.getWindow().getDecorView());
        assertEquals("Phòng khách", input.getText().toString());
        input.setText("Phòng ngủ");
        dialog.getButton(android.content.DialogInterface.BUTTON_POSITIVE).performClick();
        Shadows.shadowOf(Looper.getMainLooper()).idle();
        assertEquals("Phòng ngủ", name.getText().toString());
        shoot(activity, "named.png");
    }

    private static android.widget.EditText findInput(View v) {
        if (v instanceof android.widget.EditText) return (android.widget.EditText) v;
        if (v instanceof android.view.ViewGroup) {
            android.view.ViewGroup g = (android.view.ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) {
                android.widget.EditText e = findInput(g.getChildAt(i));
                if (e != null) return e;
            }
        }
        return null;
    }

    @Test
    public void refusesDifferentCertificate() throws Exception {
        startTv(true);
        store.setCertPin("00");
        store.setToken("secret");
        tvReplies(null);
        connection.connect(tv(true));
        await(TvConnection.State.CERT_CHANGED);
        assertEquals("token không được lộ ra", 0, server.getRequestCount());
    }

    @Test
    public void waitsForApprovalOnOlderTvWithoutToken() throws Exception {
        startTv(false);
        tvReplies(null);
        connection.connect(tv(false));
        await(TvConnection.State.WAITING_APPROVAL);
    }

    @Test
    public void deniedClearsToken() throws Exception {
        startTv(true);
        store.setToken("old");
        tvReplies("{\"event\":\"ms.channel.unauthorized\"}");
        connection.connect(tv(true));
        await(TvConnection.State.DENIED);
        assertEquals("", store.token());
    }

    @Test
    public void parsesDeviceInfo() throws Exception {
        TvInfo info = TvInfo.parse("192.168.1.5", "{\"device\":{\"PowerState\":\"standby\",\"TokenAuthSupport\":\"true\","
                + "\"duid\":\"uuid:1\",\"modelName\":\"UA55\",\"name\":\"[TV] Samsung\",\"wifiMac\":\"aa:bb:cc:dd:ee:ff\"}}");
        assertTrue(info.needsToken);
        assertTrue(info.isStandby());
        assertEquals("uuid:1", info.id);
        assertEquals("aa:bb:cc:dd:ee:ff", info.mac);
    }

    @Test
    public void buildsMagicPacket() {
        byte[] p = TvNetwork.magicPacket("aa:bb:cc:dd:ee:ff");
        assertEquals(102, p.length);
        assertArrayEquals(new byte[]{-1, -1, -1, -1, -1, -1}, Arrays.copyOf(p, 6));
        assertArrayEquals(new byte[]{(byte) 0xaa, (byte) 0xbb, (byte) 0xcc, (byte) 0xdd, (byte) 0xee, -1},
                Arrays.copyOfRange(p, 96, 102));
        assertNull(TvNetwork.magicPacket("none"));
    }

    @Test
    public void touchpadTurnsGesturesIntoKeys() {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).create().visible().get();
        TouchpadView pad = activity.findViewById(R.id.touchpad);
        List<String> keys = new ArrayList<>();
        pad.setListener((key, repeat) -> keys.add(key + (repeat ? "*" : "")));
        float dp = activity.getResources().getDisplayMetrics().density;

        touch(pad, MotionEvent.ACTION_DOWN, 100 * dp, 100 * dp);
        touch(pad, MotionEvent.ACTION_UP, 101 * dp, 100 * dp);
        assertEquals(List.of("KEY_ENTER"), keys);

        // Vuốt ngắn đi một ô
        keys.clear();
        touch(pad, MotionEvent.ACTION_DOWN, 100 * dp, 100 * dp);
        touch(pad, MotionEvent.ACTION_MOVE, 100 * dp, 75 * dp);
        touch(pad, MotionEvent.ACTION_UP, 100 * dp, 75 * dp);
        assertEquals(List.of("KEY_UP"), keys);

        // Vuốt dài đi nhiều ô, giữ yên thì lặp, nhấc tay thì dừng và không bấm OK
        keys.clear();
        touch(pad, MotionEvent.ACTION_DOWN, 50 * dp, 100 * dp);
        touch(pad, MotionEvent.ACTION_MOVE, 135 * dp, 105 * dp);
        assertEquals(List.of("KEY_RIGHT", "KEY_RIGHT"), keys);
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(550));
        touch(pad, MotionEvent.ACTION_UP, 135 * dp, 105 * dp);
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(2));
        assertEquals(List.of("KEY_RIGHT", "KEY_RIGHT", "KEY_RIGHT*"), keys);
    }

    private static void touch(View v, int action, float x, float y) {
        MotionEvent e = MotionEvent.obtain(0, 0, action, x, y, 0);
        v.dispatchTouchEvent(e);
        e.recycle();
    }

    /** Dựng màn hình thật và lưu ảnh vào app/build/screens. */
    @Test
    public void rendersScreens() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).create().visible().get();
        shoot(activity, "touch.png");
        activity.findViewById(R.id.toggle_nav).performClick();
        assertEquals(View.GONE, activity.findViewById(R.id.touchpad).getVisibility());
        assertEquals(View.VISIBLE, activity.findViewById(R.id.dpad).getVisibility());
        shoot(activity, "arrows.png");
        activity.findViewById(R.id.toggle_numbers).performClick();
        assertEquals(View.VISIBLE, activity.findViewById(R.id.numbers).getVisibility());
        shoot(activity, "numbers.png");

        // Mở lại ứng dụng vẫn giữ kiểu đã chọn
        MainActivity again = Robolectric.buildActivity(MainActivity.class).create().get();
        assertEquals(View.VISIBLE, again.findViewById(R.id.dpad).getVisibility());
    }

    @Test
    public void readsInstalledAppsFromTv() throws Exception {
        startTv(true);
        tvReplies("{\"event\":\"ms.channel.connect\",\"data\":{}}");
        List<AppShortcut> apps = new ArrayList<>();
        connection = new TvConnection(new OkHttpClient(), store, new TvConnection.Listener() {
            @Override
            public void onState(TvConnection.State s) {
            }

            @Override
            public void onApps(List<AppShortcut> list) {
                apps.addAll(list);
            }
        }, server.getPort(), server.getPort());
        assertFalse(connection.requestApps());
        connection.connect(tv(true));
        await(TvConnection.State.CONNECTED);
        assertTrue(connection.requestApps());
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
        while (apps.isEmpty() && System.nanoTime() < end) {
            Shadows.shadowOf(Looper.getMainLooper()).idle();
            Thread.sleep(10);
        }
        // Mã có ký tự lạ bị loại, Netflix được nhận ra dù TV báo mã cũ
        assertEquals(2, apps.size());
        assertEquals("FPT Play", apps.get(0).name);
        assertEquals(2, apps.get(1).ids.size());
    }

    @Test
    public void customAppsAreOrderedAndRemembered() {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).create().visible().get();
        AppsBar.Host host = new AppsBar.Host() {
            @Override
            public void launch(View button, AppShortcut app) {
            }

            @Override
            public boolean requestInstalled() {
                return false;
            }
        };
        AppsBar bar = new AppsBar(activity, activity.findViewById(R.id.root), host);
        AppShortcut fpt = AppShortcut.of("FPT Play", "3201999000001");
        bar.set(fpt, true);
        bar.set(fpt, true);
        bar.move(fpt, -1);
        bar.move(fpt, -1);
        bar.move(fpt, -1);
        bar.move(fpt, -1);
        bar.set(AppShortcut.of("x", "11101200001"), false);

        new AppsBar(activity, activity.findViewById(R.id.root), host);
        android.view.ViewGroup row = activity.findViewById(R.id.apps);
        List<String> names = new ArrayList<>();
        for (int i = 0; i < row.getChildCount(); i++) {
            names.add(((android.widget.TextView) row.getChildAt(i)).getText().toString());
        }
        assertEquals(List.of("FPT Play", "YouTube", "Spotify"), names);
        assertFalse(AppShortcut.validId("../x"));
    }

    @Test
    public void lookSurvivesSaveAndBadData() {
        Look look = new Look();
        look.preset(1);
        look.move(Look.Block.APPS, -1);
        look.show(Look.Block.MEDIA, false);
        look.show(Look.Block.CENTER, false);
        assertFalse(look.hidden.contains(Look.Block.CENTER));
        assertEquals(look.toJson(), Look.fromJson(look.toJson()).toJson());

        assertEquals(new Look().toJson(), Look.fromJson("hỏng").toJson());
        Look odd = Look.fromJson("{\"style\":\"?\",\"backdrop\":99,\"order\":[\"APPS\",\"APPS\",\"?\"],\"hidden\":[\"CENTER\"]}");
        assertEquals(Look.Block.values().length, odd.order.size());
        assertEquals(Look.Block.APPS, odd.order.get(0));
        assertTrue(odd.hidden.isEmpty());
    }

    @Test
    public void rendersCustomLooks() throws Exception {
        for (int i = 1; i < Look.PRESETS; i++) {
            Look look = new Look();
            look.preset(i);
            render(look, "look" + i + ".png");
        }
        // Ảnh nền, màu lấy theo ảnh, đổi chỗ và ẩn hàng
        Bitmap photo = Bitmap.createBitmap(600, 400, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(photo);
        android.graphics.Paint p = new android.graphics.Paint();
        p.setShader(new android.graphics.LinearGradient(0, 0, 0, 400, new int[]{0xFF1B7FC4, 0xFFF7A65A, 0xFF1E6B4A},
                null, android.graphics.Shader.TileMode.CLAMP));
        c.drawPaint(p);
        try (FileOutputStream out = new FileOutputStream(Look.photoFile(RuntimeEnvironment.getApplication()))) {
            photo.compress(Bitmap.CompressFormat.JPEG, 90, out);
        }
        Look look = new Look();
        look.style = Look.Style.BUBBLE;
        look.photo = 1;
        look.paintFrom(photo);
        look.show(Look.Block.MEDIA, false);
        look.order.remove(Look.Block.APPS);
        look.order.add(0, Look.Block.APPS);
        look.rowHeight = 66;
        look.padClear = 70;
        MainActivity activity = render(look, "photo.png");
        android.view.ViewGroup content = activity.findViewById(R.id.content);
        assertEquals(R.id.apps_row, content.getChildAt(1).getId());
        assertEquals(View.GONE, activity.findViewById(R.id.media_row).getVisibility());

        for (int clear : new int[]{0, 70, 100}) {
            look.padClear = clear;
            look.save(RuntimeEnvironment.getApplication());
            MainActivity remote = Robolectric.buildActivity(MainActivity.class).create().visible().get();
            if (remote.findViewById(R.id.touchpad).getVisibility() != View.VISIBLE) {
                remote.findViewById(R.id.toggle_nav).performClick();
            }
            shoot(remote, "clear" + clear + ".png");
        }
        LookActivity settings = Robolectric.buildActivity(LookActivity.class).setup().get();
        shoot(settings, "settings.png");
        android.widget.ScrollView scroll = (android.widget.ScrollView) settings.findViewById(R.id.page).getParent();
        scroll.scrollTo(0, 100000);
        shoot(settings, "settings-end.png");
    }

    private static MainActivity render(Look look, String name) throws Exception {
        look.save(RuntimeEnvironment.getApplication());
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).create().visible().get();
        activity.findViewById(R.id.toggle_nav).performClick();
        shoot(activity, name);
        return activity;
    }

    @Test
    public void showsDictatedTextBeforeSending() {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).create().visible().get();
        activity.dictate();
        android.content.Intent asked = Shadows.shadowOf(activity).getNextStartedActivityForResult().intent;
        assertEquals(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH, asked.getAction());
        activity.onActivityResult(MainActivity.REQUEST_SPEECH, android.app.Activity.RESULT_OK,
                new android.content.Intent().putStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS,
                        new ArrayList<>(Arrays.asList("nhạc Trịnh", "nhạc chính"))));
        android.app.Dialog dialog = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        ArrayList<View> found = new ArrayList<>();
        dialog.getWindow().getDecorView().findViewsWithText(found, "nhạc Trịnh", View.FIND_VIEWS_WITH_TEXT);
        assertEquals(1, found.size());
    }

    /** Máy nhỏ, tên TV dài và chữ hệ thống phóng to. */
    @Test
    @Config(qualifiers = "w320dp-h568dp-xhdpi", fontScale = 1.3f)
    public void rendersOnSmallScreen() throws Exception {
        store.select(new TvInfo("127.0.0.1", "", "[TV] Samsung Q70 Series (55) phòng khách", "", "", true, ""));
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).create().visible().get();
        shoot(activity, "small.png");
        activity.findViewById(R.id.toggle_numbers).performClick();
        shoot(activity, "small-numbers.png");
    }

    private static void shoot(android.app.Activity activity, String name) throws Exception {
        Shadows.shadowOf(Looper.getMainLooper()).idle();
        View v = activity.getWindow().getDecorView();
        Bitmap bitmap = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(bitmap));
        File dir = new File("build/screens");
        dir.mkdirs();
        try (FileOutputStream out = new FileOutputStream(new File(dir, name))) {
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
        }
    }
}
