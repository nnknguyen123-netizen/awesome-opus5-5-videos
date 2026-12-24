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
        AppsBar bar = new AppsBar(activity, host);
        AppShortcut fpt = AppShortcut.of("FPT Play", "3201999000001");
        bar.set(fpt, true);
        bar.set(fpt, true);
        bar.move(fpt, -1);
        bar.move(fpt, -1);
        bar.move(fpt, -1);
        bar.move(fpt, -1);
        bar.set(AppShortcut.of("x", "11101200001"), false);

        new AppsBar(activity, host);
        android.view.ViewGroup row = activity.findViewById(R.id.apps);
        List<String> names = new ArrayList<>();
        for (int i = 0; i < row.getChildCount(); i++) {
            names.add(((android.widget.TextView) row.getChildAt(i)).getText().toString());
        }
        assertEquals(List.of("FPT Play", "YouTube", "Spotify"), names);
        assertFalse(AppShortcut.validId("../x"));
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

    private static void shoot(MainActivity activity, String name) throws Exception {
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
