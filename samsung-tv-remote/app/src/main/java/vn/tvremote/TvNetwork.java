package vn.tvremote;

import android.content.Context;

import org.json.JSONException;

import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.security.cert.X509Certificate;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.SSLSocket;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

/** Các thao tác mạng chặn luồng: tìm TV, đọc thông tin, mở ứng dụng, đánh thức. */
final class TvNetwork {
    private static final int PORT = 8001;
    static final int GOOGLE_REMOTE_PORT = 6466;
    static final int GOOGLE_PAIRING_PORT = 6467;

    private final OkHttpClient http;
    private final Context context;

    TvNetwork(Context context, OkHttpClient http) {
        this.context = context.getApplicationContext();
        this.http = http;
    }

    TvInfo fetch(String ip) throws IOException {
        Request req = new Request.Builder().url("http://" + ip + ":" + PORT + "/api/v2/").build();
        try (Response res = http.newCall(req).execute()) {
            if (!res.isSuccessful()) throw new IOException("HTTP " + res.code());
            return TvInfo.parse(ip, res.body().string());
        } catch (JSONException e) {
            throw new IOException("Không phải TV Samsung", e);
        }
    }

    /** Hỏi lại thiết bị ở IP này, theo đúng loại TV. */
    TvInfo identify(TvInfo tv) throws IOException {
        return tv.google ? fetchGoogle(tv.ip) : fetch(tv.ip);
    }

    TvInfo fetchAny(String ip) throws IOException {
        try {
            return fetch(ip);
        } catch (IOException e) {
            return fetchGoogle(ip);
        }
    }

    /** Google TV ghi tên và địa chỉ MAC trong chứng chỉ của cổng ghép nối. */
    TvInfo fetchGoogle(String ip) throws IOException {
        PinnedTrust trust = new PinnedTrust("");
        try (SSLSocket socket = ClientIdentity.get(context).open(ip, GOOGLE_PAIRING_PORT, trust)) {
            X509Certificate cert = (X509Certificate) socket.getSession().getPeerCertificates()[0];
            return GoogleName.parse(ip, cert.getSubjectX500Principal().getEncoded(), trust.seen());
        }
    }

    /** Thử lần lượt các mã ứng dụng vì mã khác nhau giữa các đời TV. */
    boolean launchApp(String ip, List<String> appIds) throws IOException {
        for (String id : appIds) {
            Request req = new Request.Builder()
                    .url("http://" + ip + ":" + PORT + "/api/v2/applications/" + id)
                    .post(RequestBody.create(new byte[0])).build();
            try (Response res = http.newCall(req).execute()) {
                if (res.isSuccessful()) return true;
            }
        }
        return false;
    }

    /** Quét dải /24 của mạng đang dùng. */
    List<TvInfo> scan() throws IOException, InterruptedException {
        List<TvInfo> found = Collections.synchronizedList(new ArrayList<>());
        ExecutorService pool = Executors.newFixedThreadPool(128);
        try {
            for (String prefix : localPrefixes()) {
                for (int i = 1; i < 255; i++) {
                    String ip = prefix + i;
                    for (int port : new int[]{PORT, GOOGLE_REMOTE_PORT}) {
                        pool.execute(() -> {
                            try (Socket s = new Socket()) {
                                s.connect(new InetSocketAddress(ip, port), 800);
                            } catch (IOException e) {
                                return;
                            }
                            try {
                                found.add(port == PORT ? fetch(ip) : fetchGoogle(ip));
                            } catch (IOException ignored) {
                                // Thiết bị khác cũng mở cổng này
                            }
                        });
                    }
                }
            }
            pool.shutdown();
            pool.awaitTermination(20, TimeUnit.SECONDS);
        } finally {
            pool.shutdownNow();
        }
        synchronized (found) {
            return new ArrayList<>(found);
        }
    }

    private static Set<String> localPrefixes() throws IOException {
        Set<String> out = new TreeSet<>();
        for (NetworkInterface nic : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            // Bỏ qua mạng di động và VPN
            if (!nic.isUp() || nic.isLoopback() || nic.isPointToPoint()) continue;
            for (InterfaceAddress a : nic.getInterfaceAddresses()) {
                InetAddress ip = a.getAddress();
                if (ip instanceof Inet4Address && ip.isSiteLocalAddress()) {
                    String s = ip.getHostAddress();
                    out.add(s.substring(0, s.lastIndexOf('.') + 1));
                }
            }
        }
        return out;
    }

    void wake(TvInfo tv) throws IOException {
        byte[] packet = magicPacket(tv.mac);
        if (packet == null) return;
        String subnet = tv.ip.substring(0, tv.ip.lastIndexOf('.') + 1) + "255";
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setBroadcast(true);
            for (String target : new String[]{subnet, "255.255.255.255", tv.ip}) {
                try {
                    socket.send(new DatagramPacket(packet, packet.length, InetAddress.getByName(target), 9));
                } catch (IOException ignored) {
                    // Một số máy chặn một trong các địa chỉ, chỉ cần một gói tới nơi
                }
            }
        }
    }

    /** 6 byte FF rồi lặp địa chỉ MAC 16 lần, null nếu MAC không hợp lệ. */
    static byte[] magicPacket(String mac) {
        String hex = mac.replaceAll("[:-]", "");
        if (!hex.matches("[0-9a-fA-F]{12}") || hex.matches("0{12}")) return null;
        byte[] out = new byte[102];
        for (int i = 0; i < 6; i++) out[i] = (byte) 0xff;
        for (int i = 0; i < 96; i++) {
            int p = (i % 6) * 2;
            out[6 + i] = (byte) Integer.parseInt(hex.substring(p, p + 2), 16);
        }
        return out;
    }
}
