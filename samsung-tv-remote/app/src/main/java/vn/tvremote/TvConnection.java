package vn.tvremote;

import android.os.Handler;
import android.os.Looper;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManager;

import okhttp3.HttpUrl;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;

/** Kênh WebSocket samsung.remote.control. Mọi hàm gọi và callback đều ở main thread. */
final class TvConnection implements RemoteLink {
    enum State { DISCONNECTED, CONNECTING, WAITING_APPROVAL, CONNECTED, DENIED, CERT_CHANGED, NEEDS_PAIRING }

    interface Listener {
        void onState(State state);

        default void onApps(List<AppShortcut> apps) {
        }
    }

    // Độ dài chia hết cho 3 để base64 không có ký tự "=" trong URL
    private static final String APP_NAME = "TV Remote";

    private final TvStore store;
    private final Listener listener;
    private final int plainPort;
    private final int tlsPort;
    private final OkHttpClient http;
    private final Handler main = new Handler(Looper.getMainLooper());

    private WebSocket socket;
    private State state = State.DISCONNECTED;
    private String pendingKey;

    TvConnection(OkHttpClient http, TvStore store, Listener listener) {
        this(http, store, listener, 8001, 8002);
    }

    TvConnection(OkHttpClient http, TvStore store, Listener listener, int plainPort, int tlsPort) {
        this.http = http;
        this.store = store;
        this.listener = listener;
        this.plainPort = plainPort;
        this.tlsPort = tlsPort;
    }

    @Override
    public State state() {
        return state;
    }

    @Override
    public void connect(TvInfo tv) {
        close();
        setState(State.CONNECTING);
        HttpUrl.Builder url = new HttpUrl.Builder()
                .scheme(tv.needsToken ? "https" : "http")
                .host(tv.ip)
                .port(tv.needsToken ? tlsPort : plainPort)
                .addPathSegments("api/v2/channels/samsung.remote.control")
                .addQueryParameter("name", base64(APP_NAME));
        OkHttpClient.Builder client = http.newBuilder().readTimeout(10, TimeUnit.SECONDS);
        PinnedTrust trust = new PinnedTrust(store.certPin());
        if (tv.needsToken) {
            if (!store.token().isEmpty()) url.addQueryParameter("token", store.token());
            try {
                SSLContext ssl = SSLContext.getInstance("TLS");
                ssl.init(null, new TrustManager[]{trust}, null);
                client.sslSocketFactory(ssl.getSocketFactory(), trust);
            } catch (GeneralSecurityException e) {
                throw new IllegalStateException(e);
            }
            // Chứng chỉ của TV không ghi IP, danh tính được kiểm tra bằng PinnedTrust
            client.hostnameVerifier((host, session) -> true);
        }
        socket = client.build().newWebSocket(new Request.Builder().url(url.build()).build(), new Events(trust));
    }

    @Override
    public void close() {
        WebSocket old = socket;
        socket = null;
        pendingKey = null;
        if (old != null) old.cancel();
        if (state != State.DISCONNECTED) setState(State.DISCONNECTED);
    }

    /** Gửi phím ngay, hoặc ngay sau khi kết nối xong. */
    @Override
    public void sendKey(String key) {
        if (state != State.CONNECTED) {
            pendingKey = key;
            return;
        }
        send("Click", key, "SendRemoteKey", true);
    }

    /** Điền chữ vào ô nhập đang mở trên TV. */
    @Override
    public void sendText(String text) {
        if (state == State.CONNECTED) send(base64(text), "base64", "SendInputString", false);
    }

    /** Kết quả về qua Listener.onApps, một số đời TV không trả lời. */
    @Override
    public boolean requestApps() {
        return state == State.CONNECTED && socket.send(
                "{\"method\":\"ms.channel.emit\",\"params\":{\"event\":\"ed.installedApp.get\",\"to\":\"host\"}}");
    }

    private void send(String cmd, String data, String type, boolean option) {
        try {
            JSONObject params = new JSONObject().put("Cmd", cmd).put("DataOfCmd", data).put("TypeOfRemote", type);
            if (option) params.put("Option", "false");
            socket.send(new JSONObject().put("method", "ms.remote.control").put("params", params).toString());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private void setState(State s) {
        state = s;
        listener.onState(s);
    }

    private static String base64(String s) {
        return Base64.encodeToString(s.getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
    }

    private final class Events extends WebSocketListener {
        private final PinnedTrust trust;

        Events(PinnedTrust trust) {
            this.trust = trust;
        }

        /** Bỏ qua sự kiện của kết nối cũ đã bị thay thế. */
        private void onMain(WebSocket ws, Runnable r) {
            main.post(() -> {
                if (ws == socket) r.run();
            });
        }

        @Override
        public void onOpen(WebSocket ws, Response response) {
            onMain(ws, () -> {
                if (state == State.CONNECTING) setState(State.WAITING_APPROVAL);
            });
        }

        @Override
        public void onMessage(WebSocket ws, String text) {
            onMain(ws, () -> handle(ws, text));
        }

        private void handle(WebSocket ws, String text) {
            JSONObject msg;
            try {
                msg = new JSONObject(text);
            } catch (JSONException e) {
                return;
            }
            switch (msg.optString("event")) {
                case "ms.channel.connect":
                    JSONObject data = msg.optJSONObject("data");
                    String token = data == null ? "" : data.optString("token");
                    if (!token.isEmpty()) store.setToken(token);
                    if (!trust.seen().isEmpty()) store.setCertPin(trust.seen());
                    setState(State.CONNECTED);
                    if (pendingKey != null) {
                        String key = pendingKey;
                        pendingKey = null;
                        sendKey(key);
                    }
                    break;
                case "ed.installedApp.get":
                    JSONObject reply = msg.optJSONObject("data");
                    JSONArray list = reply == null ? null : reply.optJSONArray("data");
                    listener.onApps(list == null ? Collections.emptyList() : AppShortcut.fromTv(list));
                    break;
                case "ms.channel.unauthorized":
                    // Token cũ không còn hiệu lực thì lần sau phải xin phép lại
                    store.setToken("");
                    end(ws, State.DENIED);
                    break;
                case "ms.channel.timeOut":
                    end(ws, State.DENIED);
                    break;
                default:
            }
        }

        private void end(WebSocket ws, State s) {
            socket = null;
            pendingKey = null;
            ws.cancel();
            setState(s);
        }

        @Override
        public void onClosing(WebSocket ws, int code, String reason) {
            onMain(ws, () -> end(ws, State.DISCONNECTED));
        }

        @Override
        public void onFailure(WebSocket ws, Throwable t, Response response) {
            boolean certChanged = false;
            for (Throwable c = t; c != null; c = c.getCause()) {
                if (c instanceof PinnedTrust.PinMismatch) certChanged = true;
            }
            State s = certChanged ? State.CERT_CHANGED : State.DISCONNECTED;
            onMain(ws, () -> end(ws, s));
        }
    }
}
