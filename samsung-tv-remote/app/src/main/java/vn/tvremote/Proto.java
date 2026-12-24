package vn.tvremote;

import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Phần nhỏ của protobuf đủ cho giao thức điều khiển Google TV. */
final class Proto {
    private static final int MAX_FRAME = 1 << 20;

    private final ByteArrayOutputStream out = new ByteArrayOutputStream();

    // ---- Ghi ----

    Proto num(int field, long value) {
        varint(out, (long) field << 3);
        varint(out, value);
        return this;
    }

    Proto raw(int field, byte[] value) {
        varint(out, (long) field << 3 | 2);
        varint(out, value.length);
        out.write(value, 0, value.length);
        return this;
    }

    Proto str(int field, String value) {
        return raw(field, value.getBytes(StandardCharsets.UTF_8));
    }

    Proto msg(int field, Proto value) {
        return raw(field, value.bytes());
    }

    byte[] bytes() {
        return out.toByteArray();
    }

    /** Mỗi thông điệp trên đường truyền có độ dài đứng trước. */
    void writeTo(OutputStream stream) throws IOException {
        ByteArrayOutputStream frame = new ByteArrayOutputStream();
        varint(frame, out.size());
        out.writeTo(frame);
        stream.write(frame.toByteArray());
        stream.flush();
    }

    private static void varint(ByteArrayOutputStream out, long v) {
        while ((v & ~0x7FL) != 0) {
            out.write((int) (v & 0x7F | 0x80));
            v >>>= 7;
        }
        out.write((int) v);
    }

    // ---- Đọc ----

    /** Thông điệp đã đọc, trường lặp lại thì giữ giá trị cuối. */
    static final class Message {
        private final Map<Integer, Object> fields = new HashMap<>();

        boolean has(int field) {
            return fields.containsKey(field);
        }

        long num(int field) {
            Object v = fields.get(field);
            return v instanceof Long ? (Long) v : 0;
        }

        byte[] raw(int field) {
            Object v = fields.get(field);
            return v instanceof byte[] ? (byte[]) v : new byte[0];
        }

        String str(int field) {
            return new String(raw(field), StandardCharsets.UTF_8);
        }

        Message msg(int field) throws IOException {
            return parse(raw(field));
        }
    }

    static Message readFrom(InputStream in) throws IOException {
        long size = 0;
        for (int shift = 0; ; shift += 7) {
            int b = in.read();
            if (b < 0) throw new EOFException();
            if (shift > 28) throw new IOException("Độ dài không hợp lệ");
            size |= (long) (b & 0x7F) << shift;
            if (b < 0x80) break;
        }
        if (size > MAX_FRAME) throw new IOException("Thông điệp quá dài");
        byte[] data = new byte[(int) size];
        for (int n = 0; n < data.length; ) {
            int r = in.read(data, n, data.length - n);
            if (r < 0) throw new EOFException();
            n += r;
        }
        return parse(data);
    }

    static Message parse(byte[] data) throws IOException {
        Message m = new Message();
        int[] pos = {0};
        while (pos[0] < data.length) {
            long tag = varint(data, pos);
            int field = (int) (tag >>> 3);
            switch ((int) (tag & 7)) {
                case 0:
                    m.fields.put(field, varint(data, pos));
                    break;
                case 1:
                    slice(data, pos, 8);
                    break;
                case 2:
                    m.fields.put(field, slice(data, pos, varint(data, pos)));
                    break;
                case 5:
                    slice(data, pos, 4);
                    break;
                default:
                    throw new IOException("Kiểu trường lạ");
            }
        }
        return m;
    }

    private static long varint(byte[] data, int[] pos) throws IOException {
        long v = 0;
        for (int shift = 0; shift < 64; shift += 7) {
            if (pos[0] >= data.length) throw new EOFException();
            byte b = data[pos[0]++];
            v |= (long) (b & 0x7F) << shift;
            if (b >= 0) return v;
        }
        throw new IOException("Số quá dài");
    }

    private static byte[] slice(byte[] data, int[] pos, long length) throws IOException {
        if (length < 0 || length > data.length - pos[0]) throw new EOFException();
        byte[] out = java.util.Arrays.copyOfRange(data, pos[0], pos[0] + (int) length);
        pos[0] += (int) length;
        return out;
    }
}
