package vn.tvremote;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;

import javax.net.ssl.SSLException;
import javax.net.ssl.SSLSocket;

/** Giao thức Android TV Remote v2 (cổng 6466) của Google TV và Android TV. */
final class GoogleConnection implements RemoteLink {
    /** Giọng nói. Callback ở main thread. */
    interface VoiceListener {
        /** TV đã mở micro, bắt đầu thu âm. */
        void onReady();

        /** TV không mở micro. */
        void onUnavailable();

        /** TV đã nghe đủ hoặc mất kết nối. */
        void onStop();
    }

    private static final int VOICE = 8;
    // Tính năng: ping, phím, nhập chữ, giọng nói, nguồn, âm lượng, mở ứng dụng
    private static final int FEATURES = 1 | 2 | 4 | VOICE | 32 | 64 | 512;
    private static final int KEYCODE_SEARCH = 84;
    private static final int VOICE_WAIT_MS = 3000;
    /** TV gửi ping mỗi 5 giây, lỡ ba lần thì coi như mất kết nối. */
    private static final int IDLE_MS = 16000;
    private static final int SHORT_PRESS = 3;

    private static final Map<String, Integer> KEYS = new HashMap<>();

    static {
        Object[] map = {"KEY_UP", 19, "KEY_DOWN", 20, "KEY_LEFT", 21, "KEY_RIGHT", 22, "KEY_ENTER", 23,
                "KEY_RETURN", 4, "KEY_HOME", 3, "KEY_MENU", 176, "KEY_SOURCE", 178, "KEY_POWER", 26,
                "KEY_VOLUP", 24, "KEY_VOLDOWN", 25, "KEY_MUTE", 164, "KEY_CHUP", 166, "KEY_CHDOWN", 167,
                "KEY_PRECH", 229, "KEY_INFO", 165, "KEY_PLAY", 126, "KEY_PAUSE", 127,
                "KEY_REWIND", 89, "KEY_FF", 90};
        for (int i = 0; i < map.length; i += 2) KEYS.put((String) map[i], (Integer) map[i + 1]);
        for (int d = 0; d < 10; d++) KEYS.put("KEY_" + d, 7 + d);
    }

    private final Context context;
    private final TvStore store;
    private final TvConnection.Listener listener;
    private final int port;
    private final Handler main = new Handler(Looper.getMainLooper());

    private volatile Session session;
    private TvConnection.State state = TvConnection.State.DISCONNECTED;
    private String pendingKey;
    private VoiceListener voice;
    /** Lượt nói TV đã mở, null khi còn đang chờ. */
    private volatile Long voiceId;
    private final Runnable voiceTimeout = () -> {
        VoiceListener l = voice;
        voice = null;
        if (l != null) l.onUnavailable();
    };

    GoogleConnection(Context context, TvStore store, TvConnection.Listener listener, int port) {
        this.context = context.getApplicationContext();
        this.store = store;
        this.listener = listener;
        this.port = port;
    }

    @Override
    public TvConnection.State state() {
        return state;
    }

    @Override
    public void connect(TvInfo tv) {
        close();
        setState(TvConnection.State.CONNECTING);
        session = new Session(tv.ip, store.certPin(), !store.token().isEmpty());
        new Thread(session, "google-tv").start();
    }

    @Override
    public void close() {
        Session old = session;
        session = null;
        pendingKey = null;
        if (old != null) old.stop();
        dropVoice();
        if (state != TvConnection.State.DISCONNECTED) setState(TvConnection.State.DISCONNECTED);
    }

    @Override
    public void sendKey(String key) {
        Integer code = KEYS.get(key);
        if (code == null) return;
        if (state != TvConnection.State.CONNECTED) {
            pendingKey = key;
            return;
        }
        session.send(new Proto().msg(10, new Proto().num(1, code).num(2, SHORT_PRESS)));
    }

    @Override
    public void sendText(String text) {
        if (state != TvConnection.State.CONNECTED || text.isEmpty()) return;
        Proto field = new Proto().num(1, text.length()).num(2, text.length()).str(3, text);
        session.send(new Proto().msg(21, new Proto().num(1, session.imeCounter).num(2, session.fieldCounter)
                .msg(3, new Proto().num(1, 1).msg(2, field))));
    }

    /** Google TV không có lệnh liệt kê ứng dụng. */
    @Override
    public boolean requestApps() {
        return false;
    }

    /** Mở theo tên gói hoặc theo đường dẫn. TV không báo lại nếu chưa cài. */
    void openApp(String id) {
        if (state != TvConnection.State.CONNECTED) return;
        session.send(new Proto().msg(90, new Proto().str(1, id.contains("://") ? id : "market://launch?id=" + id)));
    }

    /** Box có nhận giọng nói từ điện thoại không. */
    boolean supportsVoice() {
        return state == TvConnection.State.CONNECTED && (session.features & VOICE) != 0;
    }

    /** Phím tìm kiếm làm TV mở micro, TV trả về mã lượt nói rồi mới nhận âm thanh. */
    void startVoice(VoiceListener l) {
        endVoice();
        voice = l;
        session.send(new Proto().msg(10, new Proto().num(1, KEYCODE_SEARCH).num(2, SHORT_PRESS)));
        main.postDelayed(voiceTimeout, VOICE_WAIT_MS);
    }

    /** Gọi được từ luồng thu âm. */
    void sendVoice(byte[] audio) {
        Session s = session;
        Long id = voiceId;
        if (s != null && id != null) s.send(new Proto().msg(31, new Proto().num(1, id).raw(2, audio)));
    }

    /** Báo đã nói xong để TV tìm. */
    void endVoice() {
        main.removeCallbacks(voiceTimeout);
        Long id = voiceId;
        voiceId = null;
        voice = null;
        if (session != null && id != null) session.send(new Proto().msg(32, new Proto().num(1, id)));
    }

    private void dropVoice() {
        main.removeCallbacks(voiceTimeout);
        VoiceListener l = voice;
        voiceId = null;
        voice = null;
        if (l != null) l.onStop();
    }

    private void setState(TvConnection.State s) {
        state = s;
        listener.onState(s);
    }

    private final class Session implements Runnable {
        private final String ip;
        private final boolean paired;
        private final PinnedTrust trust;
        private final ExecutorService writer = Executors.newSingleThreadExecutor();
        private volatile SSLSocket socket;
        private volatile boolean stopped;
        private boolean ready;
        private volatile long features = FEATURES;
        /** Bộ đếm ô nhập chữ, TV bỏ qua chữ nếu gửi kèm số cũ. */
        private volatile long imeCounter;
        private volatile long fieldCounter;

        Session(String ip, String pin, boolean paired) {
            this.ip = ip;
            this.paired = paired;
            trust = new PinnedTrust(pin);
        }

        @Override
        public void run() {
            TvConnection.State end;
            boolean handshaken = false;
            try {
                SSLSocket s = ClientIdentity.get(context).open(ip, port, trust);
                socket = s;
                if (stopped) throw new EOFException();
                handshaken = true;
                s.setSoTimeout(IDLE_MS);
                InputStream in = new java.io.BufferedInputStream(s.getInputStream());
                while (!stopped) handle(Proto.readFrom(in));
                end = TvConnection.State.DISCONNECTED;
            } catch (IOException | RuntimeException e) {
                end = classify(e, handshaken);
            }
            TvConnection.State result = end;
            stop();
            main.post(() -> {
                if (session != this) return;
                session = null;
                pendingKey = null;
                dropVoice();
                setState(result);
            });
        }

        /** TV chưa biết chứng chỉ của điện thoại thì từ chối ngay trong bước TLS. */
        private TvConnection.State classify(Exception e, boolean handshaken) {
            boolean eof = false;
            for (Throwable c = e; c != null; c = c.getCause()) {
                if (c instanceof PinnedTrust.PinMismatch) return TvConnection.State.CERT_CHANGED;
                if (c instanceof EOFException) eof = true;
            }
            boolean rejected = e instanceof SSLException && !eof;
            boolean dropped = (handshaken || e instanceof SSLException)
                    && !(e instanceof java.net.SocketTimeoutException);
            return !ready && (rejected || !paired && dropped)
                    ? TvConnection.State.NEEDS_PAIRING : TvConnection.State.DISCONNECTED;
        }

        private void handle(Proto.Message m) throws IOException {
            if (m.has(8)) {
                send(new Proto().msg(9, new Proto().num(1, m.msg(8).num(1))));
            } else if (m.has(1)) {
                features &= m.msg(1).num(1);
                Proto device = new Proto().num(3, 1).str(4, "1").str(5, "atvremote").str(6, "1.0.0");
                send(new Proto().msg(1, new Proto().num(1, features).msg(2, device)));
            } else if (m.has(2)) {
                send(new Proto().msg(2, new Proto().num(1, features)));
            } else if (m.has(20)) {
                imeCounter = m.msg(20).msg(1).num(1);
                fieldCounter = m.msg(20).msg(2).num(1);
            } else if (m.has(22)) {
                if (m.msg(22).has(2)) fieldCounter = m.msg(22).msg(2).num(1);
            } else if (m.has(21)) {
                if (imeCounter == 0) imeCounter = m.msg(21).num(1);
                if (fieldCounter == 0) fieldCounter = m.msg(21).num(2);
            } else if (m.has(30)) {
                long id = m.msg(30).num(1);
                main.post(() -> onVoiceBegin(id));
            } else if (m.has(32)) {
                long id = m.msg(32).num(1);
                main.post(() -> {
                    if (session == this && voiceId != null && voiceId == id) dropVoice();
                });
            } else if (m.has(40) && !ready) {
                ready = true;
                main.post(this::onReady);
            }
        }

        private void onVoiceBegin(long id) {
            // Bỏ qua nếu không phải do mình yêu cầu
            if (session != this || voice == null || voiceId != null) return;
            main.removeCallbacks(voiceTimeout);
            voiceId = id;
            send(new Proto().msg(30, new Proto().num(1, id)));
            voice.onReady();
        }

        private void onReady() {
            if (session != this) return;
            store.setCertPin(trust.seen());
            store.setToken("paired");
            setState(TvConnection.State.CONNECTED);
            if (pendingKey != null) {
                String key = pendingKey;
                pendingKey = null;
                sendKey(key);
            }
        }

        void send(Proto message) {
            try {
                writer.execute(() -> {
                    SSLSocket s = socket;
                    if (s == null || stopped) return;
                    try {
                        message.writeTo(s.getOutputStream());
                    } catch (IOException e) {
                        // Đóng để luồng đọc báo mất kết nối
                        stop();
                    }
                });
            } catch (RejectedExecutionException ignored) {
                // Kết nối vừa đóng
            }
        }

        void stop() {
            stopped = true;
            writer.shutdown();
            closeInBackground(socket);
        }
    }

    /** Đóng TLS có gửi dữ liệu nên không được chạy ở main thread. */
    static void closeInBackground(SSLSocket socket) {
        if (socket == null) return;
        new Thread(() -> {
            try {
                socket.close();
            } catch (IOException ignored) {
                // Đằng nào cũng bỏ
            }
        }).start();
    }
}
