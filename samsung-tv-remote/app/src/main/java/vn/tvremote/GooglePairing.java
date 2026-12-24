package vn.tvremote;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigInteger;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAPublicKey;
import java.util.Arrays;

import javax.net.ssl.SSLSocket;

/** Ghép nối với Google TV (cổng 6467): TV hiện mã 6 ký tự, người dùng nhập lại. Callback ở main thread. */
final class GooglePairing {
    interface Listener {
        /** TV đang hiện mã. */
        void onCodeShown();

        /** Gõ sai, mã trên TV vẫn còn hiệu lực. */
        void onWrongCode();

        void onPaired();

        void onFailed();
    }

    private static final int HEXADECIMAL = 3;
    private static final int ROLE_INPUT = 1;
    private static final int STATUS_OK = 200;

    private final Context context;
    private final String ip;
    private final int port;
    private final Listener listener;
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile SSLSocket socket;
    private volatile boolean closed;
    /** Đã báo kết quả cuối, không báo thêm lỗi do chính việc đóng gây ra. */
    private boolean finished;
    private ClientIdentity identity;

    GooglePairing(Context context, String ip, int port, Listener listener) {
        this.context = context.getApplicationContext();
        this.ip = ip;
        this.port = port;
        this.listener = listener;
    }

    void start() {
        new Thread(this::run, "google-pairing").start();
    }

    /** Hủy, không còn callback nào sau lệnh này. */
    void close() {
        closed = true;
        GoogleConnection.closeInBackground(socket);
    }

    private void run() {
        try {
            identity = ClientIdentity.get(context);
            // Mã ghép nối được tính từ chứng chỉ của cả hai bên nên tự xác thực TV
            socket = identity.open(ip, port, new PinnedTrust(""));
            if (closed) {
                close();
                return;
            }
            socket.setSoTimeout(10000);
            send(message().msg(10, new Proto().str(1, "atvremote").str(2, "TV Remote")));
            InputStream in = socket.getInputStream();
            while (true) {
                Proto.Message m = Proto.readFrom(in);
                if (m.num(2) != STATUS_OK) throw new IOException("Mã trạng thái " + m.num(2));
                Proto encoding = new Proto().num(1, HEXADECIMAL).num(2, 6);
                if (m.has(11)) {
                    send(message().msg(20, new Proto().msg(1, encoding).num(3, ROLE_INPUT)));
                } else if (m.has(20)) {
                    send(message().msg(30, new Proto().msg(1, encoding).num(2, ROLE_INPUT)));
                } else if (m.has(31)) {
                    // Chờ người dùng gõ, TV tự đóng khi hết hạn
                    socket.setSoTimeout(0);
                    post(listener::onCodeShown);
                } else if (m.has(41)) {
                    finish(listener::onPaired);
                    return;
                }
            }
        } catch (IOException | RuntimeException e) {
            finish(listener::onFailed);
        }
    }

    private void finish(Runnable result) {
        GoogleConnection.closeInBackground(socket);
        post(() -> {
            if (finished) return;
            finished = true;
            result.run();
        });
    }

    /** Gọi sau onCodeShown. */
    void submit(String code) {
        new Thread(() -> {
            try {
                X509Certificate server = (X509Certificate) socket.getSession().getPeerCertificates()[0];
                byte[] secret = secret(identity.certificate, server, code);
                if (secret == null) {
                    post(listener::onWrongCode);
                    return;
                }
                send(message().msg(40, new Proto().raw(1, secret)));
            } catch (IOException | GeneralSecurityException | RuntimeException e) {
                finish(listener::onFailed);
            }
        }).start();
    }

    /** Băm khóa của hai bên với 4 ký tự cuối, null nếu không khớp 2 ký tự đầu của mã. */
    static byte[] secret(X509Certificate client, X509Certificate server, String code) throws GeneralSecurityException {
        if (!code.matches("[0-9a-fA-F]{6}")) return null;
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        for (X509Certificate c : new X509Certificate[]{client, server}) {
            RSAPublicKey key = (RSAPublicKey) c.getPublicKey();
            sha.update(unsigned(key.getModulus()));
            sha.update(unsigned(key.getPublicExponent()));
        }
        int n = Integer.parseInt(code, 16);
        sha.update(new byte[]{(byte) (n >> 8), (byte) n});
        byte[] hash = sha.digest();
        return (hash[0] & 0xFF) == n >> 16 ? hash : null;
    }

    private static byte[] unsigned(BigInteger v) {
        byte[] b = v.toByteArray();
        return b.length > 1 && b[0] == 0 ? Arrays.copyOfRange(b, 1, b.length) : b;
    }

    private static Proto message() {
        return new Proto().num(1, 2).num(2, STATUS_OK);
    }

    private void send(Proto message) throws IOException {
        message.writeTo(socket.getOutputStream());
    }

    private void post(Runnable r) {
        main.post(() -> {
            if (!closed) r.run();
        });
    }
}
