package vn.tvremote;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Đọc tên và MAC từ chủ thể chứng chỉ. Thường là CN = "atvremote/hãng/máy/Tên TV/AA:BB:CC:DD:EE:FF",
 * đời cũ là dnQualifier = "hãng/máy/Tên TV" kèm CN = "atvremote/AA:BB:CC:DD:EE:FF".
 */
final class GoogleName {
    private static final Pattern MAC = Pattern.compile("(?i)([0-9a-f]{2}(?::[0-9a-f]{2}){5})");

    private GoogleName() {
    }

    static TvInfo parse(String ip, byte[] subject, String fingerprint) {
        String name = "";
        String mac = "";
        for (String value : strings(subject)) {
            String[] parts = value.split("/");
            int last = parts.length - 1;
            Matcher m = MAC.matcher(value);
            if (m.find()) {
                mac = m.group(1).toUpperCase(java.util.Locale.ROOT);
                last--;
            }
            if (last >= 1) name = parts[last].trim();
        }
        // Không có MAC thì nhận diện bằng dấu vân tay chứng chỉ
        return TvInfo.google(ip, mac.isEmpty() ? "cert:" + fingerprint : mac, name.isEmpty() ? "Google TV" : name);
    }

    /** Mọi chuỗi trong cấu trúc DER, bỏ qua các mã định danh. */
    private static List<String> strings(byte[] der) {
        List<String> out = new ArrayList<>();
        walk(der, 0, der.length, out);
        return out;
    }

    private static void walk(byte[] d, int pos, int end, List<String> out) {
        while (pos + 2 <= end) {
            int tag = d[pos++] & 0xFF;
            int length = d[pos++] & 0xFF;
            if (length >= 0x80) {
                int n = length & 0x7F;
                if (n > 2 || pos + n > end) return;
                length = 0;
                while (n-- > 0) length = length << 8 | d[pos++] & 0xFF;
            }
            if (length > end - pos) return;
            if ((tag & 0x20) != 0) walk(d, pos, pos + length, out);
            else if (tag != 0x06) out.add(new String(d, pos, length, StandardCharsets.UTF_8));
            pos += length;
        }
    }
}
