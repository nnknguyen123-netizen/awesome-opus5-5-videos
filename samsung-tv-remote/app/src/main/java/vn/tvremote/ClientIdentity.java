package vn.tvremote;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Principal;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.spec.PKCS8EncodedKeySpec;

import javax.net.ssl.KeyManager;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLEngine;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509ExtendedKeyManager;

/**
 * Khóa và chứng chỉ tự ký của ứng dụng. Google TV nhận ra điện thoại đã ghép nối
 * qua chứng chỉ này nên nó được tạo một lần rồi giữ lại.
 */
final class ClientIdentity {
    private static final int CONNECT_MS = 4000;
    private static ClientIdentity instance;

    final X509Certificate certificate;
    private final PrivateKey key;

    private ClientIdentity(PrivateKey key, X509Certificate certificate) {
        this.key = key;
        this.certificate = certificate;
    }

    /** Lần đầu tạo khóa mất khoảng một giây, chỉ gọi ở luồng nền. */
    static synchronized ClientIdentity get(Context context) throws IOException {
        if (instance != null) return instance;
        SharedPreferences prefs = context.getSharedPreferences("identity", Context.MODE_PRIVATE);
        try {
            String savedKey = prefs.getString("key", null);
            String savedCert = prefs.getString("cert", null);
            if (savedKey != null && savedCert != null) {
                PrivateKey key = KeyFactory.getInstance("RSA")
                        .generatePrivate(new PKCS8EncodedKeySpec(Base64.decode(savedKey, Base64.NO_WRAP)));
                instance = new ClientIdentity(key, parse(Base64.decode(savedCert, Base64.NO_WRAP)));
            } else {
                KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
                generator.initialize(2048);
                KeyPair pair = generator.generateKeyPair();
                X509Certificate cert = parse(selfSign(pair, "TV Remote"));
                prefs.edit().putString("key", Base64.encodeToString(pair.getPrivate().getEncoded(), Base64.NO_WRAP))
                        .putString("cert", Base64.encodeToString(cert.getEncoded(), Base64.NO_WRAP)).commit();
                instance = new ClientIdentity(pair.getPrivate(), cert);
            }
            return instance;
        } catch (GeneralSecurityException e) {
            throw new IOException(e);
        }
    }

    /** Mở kết nối TLS có xuất trình chứng chỉ của ứng dụng. */
    SSLSocket open(String host, int port, PinnedTrust trust) throws IOException {
        Socket plain = new Socket();
        try {
            plain.connect(new InetSocketAddress(host, port), CONNECT_MS);
            plain.setSoTimeout(CONNECT_MS);
            plain.setTcpNoDelay(true);
            SSLContext ssl = SSLContext.getInstance("TLS");
            ssl.init(new KeyManager[]{new OnlyKey()}, new TrustManager[]{trust}, null);
            SSLSocket socket = (SSLSocket) ssl.getSocketFactory().createSocket(plain, host, port, true);
            socket.startHandshake();
            return socket;
        } catch (IOException | GeneralSecurityException | RuntimeException e) {
            plain.close();
            if (e instanceof IOException) throw (IOException) e;
            throw new IOException(e);
        }
    }

    private static X509Certificate parse(byte[] der) throws GeneralSecurityException {
        return (X509Certificate) CertificateFactory.getInstance("X.509")
                .generateCertificate(new ByteArrayInputStream(der));
    }

    /** Luôn đưa ra đúng một chứng chỉ, kể cả khi TV gợi ý danh sách nơi cấp khác. */
    private final class OnlyKey extends X509ExtendedKeyManager {
        private static final String ALIAS = "remote";

        @Override
        public String chooseClientAlias(String[] types, Principal[] issuers, Socket socket) {
            return ALIAS;
        }

        @Override
        public String chooseEngineClientAlias(String[] types, Principal[] issuers, SSLEngine engine) {
            return ALIAS;
        }

        @Override
        public String[] getClientAliases(String type, Principal[] issuers) {
            return new String[]{ALIAS};
        }

        @Override
        public X509Certificate[] getCertificateChain(String alias) {
            return new X509Certificate[]{certificate};
        }

        @Override
        public PrivateKey getPrivateKey(String alias) {
            return key;
        }

        @Override
        public String[] getServerAliases(String type, Principal[] issuers) {
            return null;
        }

        @Override
        public String chooseServerAlias(String type, Principal[] issuers, Socket socket) {
            return null;
        }
    }

    // ---- Chứng chỉ X.509 tối giản (Android không có API công khai để tạo) ----

    private static final byte[] SHA256_RSA = {0x30, 0x0D, 0x06, 0x09, 0x2A, (byte) 0x86, 0x48, (byte) 0x86,
            (byte) 0xF7, 0x0D, 0x01, 0x01, 0x0B, 0x05, 0x00};
    private static final byte[] OID_CN = {0x06, 0x03, 0x55, 0x04, 0x03};
    /** basicConstraints: CA = true. */
    private static final byte[] EXTENSIONS = {0x30, 0x0E, 0x30, 0x0C, 0x06, 0x03, 0x55, 0x1D, 0x13,
            0x04, 0x05, 0x30, 0x03, 0x01, 0x01, (byte) 0xFF};

    static byte[] selfSign(KeyPair pair, String name) throws GeneralSecurityException {
        byte[] subject = der(0x30, der(0x31, der(0x30, OID_CN, der(0x0C, name.getBytes(StandardCharsets.UTF_8)))));
        // Khoảng thời gian rộng vì đồng hồ của TV box có thể chạy sai
        byte[] validity = der(0x30, der(0x17, "200101000000Z".getBytes(StandardCharsets.US_ASCII)),
                der(0x17, "491231235959Z".getBytes(StandardCharsets.US_ASCII)));
        byte[] body = der(0x30, der(0xA0, der(0x02, new byte[]{2})), der(0x02, new byte[]{0x03, (byte) 0xE8}),
                SHA256_RSA, subject, validity, subject, pair.getPublic().getEncoded(), der(0xA3, EXTENSIONS));
        Signature signature = Signature.getInstance("SHA256withRSA");
        signature.initSign(pair.getPrivate());
        signature.update(body);
        return der(0x30, body, SHA256_RSA, der(0x03, new byte[]{0}, signature.sign()));
    }

    private static byte[] der(int tag, byte[]... parts) {
        ByteArrayOutputStream content = new ByteArrayOutputStream();
        for (byte[] p : parts) content.write(p, 0, p.length);
        int n = content.size();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(tag);
        if (n < 0x80) {
            out.write(n);
        } else if (n < 0x100) {
            out.write(0x81);
            out.write(n);
        } else {
            out.write(0x82);
            out.write(n >> 8);
            out.write(n);
        }
        out.write(content.toByteArray(), 0, n);
        return out.toByteArray();
    }
}
