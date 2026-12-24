package vn.tvremote;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.content.Context;
import android.os.Looper;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAPublicKey;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.function.BooleanSupplier;

import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLServerSocket;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

import okhttp3.tls.HandshakeCertificates;
import okhttp3.tls.HeldCertificate;

/** Ghép nối và điều khiển với một Google TV giả. Các chuỗi hex lấy từ protobuf chính thức. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class GoogleTvTest {
    private final HeldCertificate tvCert = new HeldCertificate.Builder().rsa2048()
            .commonName("atvremote/walleye/walleye/Box phòng ngủ/AA:BB:CC:DD:EE:0F").build();
    private final BlockingQueue<String> received = new LinkedBlockingQueue<>();
    private final BlockingQueue<String> events = new LinkedBlockingQueue<>();
    private Context app;
    private TvStore store;
    private SSLServerSocket server;
    private volatile boolean trusted = true;
    private GoogleConnection connection;

    private interface Handler {
        void handle(SSLSocket socket) throws Exception;
    }

    @Before
    public void setUp() {
        app = RuntimeEnvironment.getApplication();
        store = new TvStore(app);
    }

    @After
    public void tearDown() throws Exception {
        if (connection != null) connection.close();
        if (server != null) server.close();
    }

    private TvInfo startTv(Handler handler) throws Exception {
        SSLContext ssl = SSLContext.getInstance("TLS");
        ssl.init(new javax.net.ssl.KeyManager[]{new HandshakeCertificates.Builder().heldCertificate(tvCert).build()
                .keyManager()}, new TrustManager[]{new X509TrustManager() {
            @Override
            public void checkClientTrusted(X509Certificate[] chain, String type) throws CertificateException {
                if (!trusted) throw new CertificateException("chưa ghép nối");
            }

            @Override
            public void checkServerTrusted(X509Certificate[] chain, String type) {
            }

            @Override
            public X509Certificate[] getAcceptedIssuers() {
                return new X509Certificate[0];
            }
        }}, null);
        server = (SSLServerSocket) ssl.getServerSocketFactory().createServerSocket(0);
        server.setNeedClientAuth(true);
        new Thread(() -> {
            while (!server.isClosed()) {
                try (SSLSocket s = (SSLSocket) server.accept()) {
                    handler.handle(s);
                } catch (Exception e) {
                    events.add("tv: " + e);
                }
            }
        }).start();
        TvInfo tv = TvInfo.google("127.0.0.1", "AA", "Box");
        store.select(tv);
        connection = new GoogleConnection(app, store, s -> { }, server.getLocalPort());
        return tv;
    }

    private static void sendHex(SSLSocket s, String hex) throws IOException {
        byte[] b = new byte[hex.length() / 2 + 1];
        b[0] = (byte) (hex.length() / 2);
        for (int i = 1; i < b.length; i++) b[i] = (byte) Integer.parseInt(hex.substring(2 * i - 2, 2 * i), 16);
        s.getOutputStream().write(b);
        s.getOutputStream().flush();
    }

    private static String readHex(SSLSocket s) throws IOException {
        byte[] b = new byte[s.getInputStream().read()];
        for (int n = 0; n < b.length; ) n += s.getInputStream().read(b, n, b.length - n);
        return hex(b);
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte v : b) sb.append(String.format("%02x", v & 0xff));
        return sb.toString();
    }

    private void waitFor(BooleanSupplier done) throws Exception {
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(15);
        while (!done.getAsBoolean() && System.nanoTime() < end) {
            Shadows.shadowOf(Looper.getMainLooper()).idle();
            Thread.sleep(10);
        }
        assertTrue("quá hạn, " + events, done.getAsBoolean());
    }

    @Test
    public void connectsAndSendsCommands() throws Exception {
        TvInfo tv = startTv(s -> {
            sendHex(s, "0a0508ef041200");
            received.add(readHex(s));
            sendHex(s, "120308ef04");
            received.add(readHex(s));
            sendHex(s, "c202020801");
            received.add(readHex(s));
            sendHex(s, "42020819");
            received.add(readHex(s));
            sendHex(s, "a201080a02080512020807");
            // Ping thêm một lần để chắc bộ đếm ô chữ đã được đọc
            sendHex(s, "42020801");
            readHex(s);
            events.add("typing");
            while (true) received.add(readHex(s));
        });
        connection.connect(tv);
        connection.sendKey("KEY_ENTER");
        assertEquals("0a1c08ef04121718012201312a0961747672656d6f74653205312e302e30",
                received.poll(15, TimeUnit.SECONDS));
        assertEquals("120308ef04", received.poll(5, TimeUnit.SECONDS));
        waitFor(() -> connection.state() == TvConnection.State.CONNECTED);
        assertEquals("520408171003", received.poll(5, TimeUnit.SECONDS));
        assertEquals("4a020819", received.poll(5, TimeUnit.SECONDS));
        assertEquals("typing", events.poll(5, TimeUnit.SECONDS));
        connection.sendText("Việt");
        assertEquals("aa0116080510071a100801120c080410041a065669e1bb8774",
                received.poll(5, TimeUnit.SECONDS));
        connection.openApp("com.netflix.ninja");
        assertEquals("d205260a24" + hex("market://launch?id=com.netflix.ninja".getBytes()),
                received.poll(5, TimeUnit.SECONDS));
        assertFalse(store.certPin().isEmpty());
        assertEquals("paired", store.token());
    }

    private final class Voice implements GoogleConnection.VoiceListener {
        @Override
        public void onReady() {
            events.add("ready");
        }

        @Override
        public void onUnavailable() {
            events.add("unavailable");
        }

        @Override
        public void onStop() {
            events.add("stop");
        }
    }

    private void waitForEvent(String expected) throws Exception {
        waitFor(() -> !events.isEmpty());
        assertEquals(expected, events.poll());
    }

    @Test
    public void streamsVoice() throws Exception {
        TvInfo tv = startTv(s -> {
            sendHex(s, "0a0508ff041200");
            readHex(s);
            sendHex(s, "c202020801");
            received.add(readHex(s));
            sendHex(s, "f2010308ac02");
            received.add(readHex(s));
            received.add(readHex(s));
            received.add(readHex(s));
            // Lượt sau TV tự kết thúc
            received.add(readHex(s));
            sendHex(s, "f2010308ac02");
            received.add(readHex(s));
            sendHex(s, "82020308ac02");
            // Lượt cuối TV không trả lời
            received.add(readHex(s));
            s.getInputStream().read();
        });
        connection.connect(tv);
        waitFor(() -> connection.state() == TvConnection.State.CONNECTED);
        assertTrue(connection.supportsVoice());
        connection.sendVoice(new byte[]{9});
        connection.startVoice(new Voice());
        waitForEvent("ready");
        connection.sendVoice(new byte[]{1, 2});
        connection.endVoice();
        assertEquals("520408541003", received.poll(5, TimeUnit.SECONDS));
        assertEquals("f2010308ac02", received.poll(5, TimeUnit.SECONDS));
        assertEquals("fa010708ac0212020102", received.poll(5, TimeUnit.SECONDS));
        assertEquals("82020308ac02", received.poll(5, TimeUnit.SECONDS));

        connection.startVoice(new Voice());
        waitForEvent("ready");
        waitForEvent("stop");

        connection.startVoice(new Voice());
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofSeconds(4));
        waitForEvent("unavailable");
    }

    @Test
    public void knowsWhenTvCannotHear() throws Exception {
        TvInfo tv = startTv(s -> {
            sendHex(s, "0a0508e7041200");
            readHex(s);
            sendHex(s, "c202020801");
            s.getInputStream().read();
        });
        connection.connect(tv);
        waitFor(() -> connection.state() == TvConnection.State.CONNECTED);
        assertFalse(connection.supportsVoice());
    }

    private static int framesUntilStop(int... volumes) {
        VoiceRecorder.SpeechEnd end = new VoiceRecorder.SpeechEnd();
        for (int i = 0; ; i++) if (end.add(volumes[Math.min(i, volumes.length - 1)])) return i + 1;
    }

    @Test
    public void stopsWhenSpeechEnds() {
        int[] speech = new int[40];
        java.util.Arrays.fill(speech, 100);
        // Nói từ khung 10 đến 30, có một chỗ ngắt nghỉ
        java.util.Arrays.fill(speech, 10, 18, 2000);
        java.util.Arrays.fill(speech, 25, 30, 1500);
        assertEquals(45, framesUntilStop(speech));
        assertEquals(60, framesUntilStop(80));
        assertEquals("phòng ồn đều không phải lời nói", 60, framesUntilStop(900));
        int[] endless = new int[400];
        for (int i = 0; i < 400; i++) endless[i] = i % 4 == 0 ? 100 : 2000;
        assertEquals(150, framesUntilStop(endless));
    }

    @Test
    public void recordsWholeChunks() throws Exception {
        java.util.concurrent.atomic.AtomicInteger frames = new java.util.concurrent.atomic.AtomicInteger();
        org.robolectric.shadows.ShadowAudioRecord.setSourceProvider(r ->
                new org.robolectric.shadows.ShadowAudioRecord.AudioRecordSource() {
                    @Override
                    public int readInByteArray(byte[] data, int offset, int size, boolean blocking) {
                        int frame = frames.getAndIncrement();
                        boolean loud = frame >= 2 && frame < 10;
                        for (int i = 0; i < size; i += 2) {
                            data[offset + i] = 0;
                            data[offset + i + 1] = (byte) (loud ? (i % 4 == 0 ? 8 : -8) : 0);
                        }
                        return size;
                    }
                });
        BlockingQueue<Integer> sizes = new LinkedBlockingQueue<>();
        new VoiceRecorder().start(new VoiceRecorder.Sink() {
            @Override
            public void onAudio(byte[] chunk) {
                sizes.add(chunk.length);
            }

            @Override
            public void onLevel(int level) {
            }

            @Override
            public void onEnd(boolean ok) {
                events.add("end " + ok);
            }
        });
        assertEquals("end true", events.poll(10, TimeUnit.SECONDS));
        // 25 khung, mỗi khung 1600 byte
        assertEquals(java.util.Collections.nCopies(5, VoiceRecorder.CHUNK), new java.util.ArrayList<>(sizes));
    }

    @Test
    public void asksToPairWhenTvRejectsUs() throws Exception {
        trusted = false;
        TvInfo tv = startTv(s -> s.getInputStream().read());
        store.setToken("paired");
        connection.connect(tv);
        waitFor(() -> connection.state() == TvConnection.State.NEEDS_PAIRING);
        // Đúng là TV từ chối chứng chỉ, không phải lỗi khác
        String reason = events.poll(5, TimeUnit.SECONDS);
        assertTrue(reason, reason.contains("chưa ghép nối"));
    }

    @Test
    public void refusesAnotherTvAtTheSameAddress() throws Exception {
        TvInfo tv = startTv(s -> s.getInputStream().read());
        store.setCertPin("00");
        connection.connect(tv);
        waitFor(() -> connection.state() == TvConnection.State.CERT_CHANGED);
    }

    @Test
    public void pairsWithCode() throws Exception {
        X509Certificate client = ClientIdentity.get(app).certificate;
        client.verify(client.getPublicKey());
        String code = codeFor(client, tvCert.certificate());
        startTv(s -> {
            received.add(readHex(s));
            sendHex(s, "080210c8015a00");
            received.add(readHex(s));
            sendHex(s, "080210c801a201080a04080310061801");
            received.add(readHex(s));
            sendHex(s, "080210c801fa0100");
            received.add(readHex(s));
            sendHex(s, "080210c801ca0200");
            s.getInputStream().read();
        });
        GooglePairing pairing = new GooglePairing(app, "127.0.0.1", server.getLocalPort(), new GooglePairing.Listener() {
            @Override
            public void onCodeShown() {
                events.add("code");
            }

            @Override
            public void onWrongCode() {
                events.add("wrong");
            }

            @Override
            public void onPaired() {
                events.add("paired");
            }

            @Override
            public void onFailed() {
                events.add("failed");
            }
        });
        pairing.start();
        waitFor(() -> !events.isEmpty());
        assertEquals("code", events.poll());
        assertEquals("080210c8015216" + "0a09" + hex("atvremote".getBytes()) + "1209" + hex("TV Remote".getBytes()),
                received.poll());
        assertEquals("080210c801a201080a04080310061801", received.poll());
        assertEquals("080210c801f201080a04080310061001", received.poll());

        pairing.submit("zz");
        waitFor(() -> !events.isEmpty());
        assertEquals("wrong", events.poll());
        pairing.submit(code.toLowerCase());
        waitFor(() -> !events.isEmpty());
        assertEquals("paired", events.poll());
        assertTrue(received.poll().startsWith("080210c801c202220a20" + code.substring(0, 2).toLowerCase()));
    }

    private static String codeFor(X509Certificate client, X509Certificate tv) throws Exception {
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        for (X509Certificate c : new X509Certificate[]{client, tv}) {
            String n = ((RSAPublicKey) c.getPublicKey()).getModulus().toString(16);
            sha.update(new java.math.BigInteger(n, 16).toByteArray(), 1, 256);
            sha.update(new byte[]{1, 0, 1});
        }
        sha.update(new byte[]{(byte) 0xBE, (byte) 0xEF});
        return String.format("%02XBEEF", sha.digest()[0] & 0xff);
    }

    @Test
    public void readsNameAndMacFromCertificate() {
        TvInfo tv = GoogleName.parse("1.2.3.4", tvCert.certificate().getSubjectX500Principal().getEncoded(), "ff");
        assertEquals("Box phòng ngủ", tv.name);
        assertEquals("AA:BB:CC:DD:EE:0F", tv.id);
        assertTrue(tv.google);
        // Đời cũ: dnQualifier = "fugu/fugu/Nexus Player", CN = "atvremote/MAC"
        byte[] old = ("0..fugu/fugu/Nexus Player" + "0..atvremote/11:22:33:44:55:66").getBytes();
        old[0] = 0x13;
        old[1] = 23;
        old[2] = ' ';
        old[25] = 0x0C;
        old[26] = 28;
        old[27] = ' ';
        tv = GoogleName.parse("1.2.3.4", old, "ff");
        assertEquals("Nexus Player", tv.name);
        assertEquals("11:22:33:44:55:66", tv.id);
        assertEquals("cert:ff", GoogleName.parse("1.2.3.4", new byte[]{0x30, 0x7f, 1}, "ff").id);
    }

    @Test
    public void rejectsDamagedMessages() {
        for (byte[] bad : new byte[][]{{0x0a, 0x7f}, {0x08}, {0x0b}, {0x0a, (byte) 0xff, (byte) 0xff, (byte) 0xff, 0x7f}}) {
            org.junit.Assert.assertThrows(IOException.class, () -> Proto.parse(bad));
        }
        assertArrayEquals(new byte[]{8, (byte) 0xAC, 2}, new Proto().num(1, 300).bytes());
    }

    @Test
    public void googleAppsAreSeparateAndAcceptPlayLinks() {
        store.select(TvInfo.google("127.0.0.1", "AA", "Box"));
        assertTrue(store.load().google);
        assertEquals("com.fplay.activity",
                AppShortcut.fromPlayLink("https://play.google.com/store/apps/details?id=com.fplay.activity&hl=vi"));
        assertEquals("com.netflix.ninja", AppShortcut.fromPlayLink("com.netflix.ninja"));
        assertEquals("Netflix", AppShortcut.of("x", "com.netflix.ninja").name);
        assertNull(app.getSharedPreferences("apps", 0).getString("apps_google", null));
    }
}
