package vn.tvremote;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;

import javax.net.ssl.X509TrustManager;

/**
 * TV Samsung dùng chứng chỉ tự ký nên không kiểm tra được qua CA.
 * Lần đầu ghép nối thì ghi nhớ chứng chỉ, các lần sau chỉ chấp nhận đúng chứng chỉ đó.
 */
final class PinnedTrust implements X509TrustManager {
    private final String expected;
    private volatile String seen = "";

    PinnedTrust(String expected) {
        this.expected = expected;
    }

    String seen() {
        return seen;
    }

    @Override
    public void checkServerTrusted(X509Certificate[] chain, String authType) throws CertificateException {
        String pin;
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(chain[0].getEncoded());
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) sb.append(String.format("%02x", b & 0xff));
            pin = sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new CertificateException(e);
        }
        if (!expected.isEmpty() && !expected.equals(pin)) throw new PinMismatch();
        seen = pin;
    }

    @Override
    public void checkClientTrusted(X509Certificate[] chain, String authType) throws CertificateException {
        throw new CertificateException("Không dùng");
    }

    @Override
    public X509Certificate[] getAcceptedIssuers() {
        return new X509Certificate[0];
    }

    static final class PinMismatch extends CertificateException {
        PinMismatch() {
            super("Chứng chỉ của TV đã thay đổi");
        }
    }
}
