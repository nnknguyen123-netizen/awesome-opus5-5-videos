package vn.tvremote;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/** Mọi lựa chọn giao diện của người dùng: kiểu nút, màu, nền và bố cục. */
final class Look {
    enum Style { RAISED, BUBBLE, GLASS, FLAT }

    /** Nhóm nút có màu riêng. */
    enum Group { POWER, PAD, OK, NAV, VOLUME, CHANNEL, MEDIA }

    /** Hàng có thể đổi chỗ. CENTER luôn hiện vì là phần điều khiển chính. */
    enum Block { TOOLS, CENTER, NAV, VOLUME, MEDIA, APPS }

    static final int SURFACE = 0xFF242B38;
    static final int BLUE = 0xFF3F72F5;

    /** Màu trên và dưới của các nền có sẵn. */
    static final int[][] BACKDROPS = {
            {0xFF0F1218, 0xFF0F1218}, {0xFF1B1446, 0xFF4A1D5E}, {0xFF06263F, 0xFF0A5566},
            {0xFF3A1533, 0xFF8A3A2E}, {0xFF0C2B22, 0xFF24553A}, {0xFF43193A, 0xFF7A2F5C},
            {0xFF23262D, 0xFF3C414B}, {0xFF000000, 0xFF000000}};

    Style style = Style.RAISED;
    final int[] colors = new int[Group.values().length];
    int backdrop = 0;
    /** 0 là không dùng ảnh, số khác là phiên bản ảnh đang lưu. */
    int photo = 0;
    /** Độ tối phủ lên ảnh, 0 tới 90 phần trăm. */
    int dim = 35;
    /** Độ trong suốt của vùng giữa khi dùng ảnh nền, 0 tới 100 phần trăm. */
    int padClear = 70;
    int rowHeight = 56;
    final List<Block> order = new ArrayList<>(Arrays.asList(Block.values()));
    final Set<Block> hidden = EnumSet.noneOf(Block.class);

    Look() {
        paint(SURFACE);
        color(Group.OK, BLUE);
    }

    int color(Group g) {
        return colors[g.ordinal()];
    }

    void color(Group g, int c) {
        colors[g.ordinal()] = c;
    }

    void paint(int c) {
        Arrays.fill(colors, c);
    }

    // ---- Bộ giao diện có sẵn ----

    static final int PRESETS = 5;

    /** Đổi kiểu, màu và nền, giữ nguyên bố cục. Ảnh nền được bỏ. */
    void preset(int index) {
        photo = 0;
        switch (index) {
            case 1: // Bong bóng kẹo
                set(Style.BUBBLE, 1, 0xFFE8475F, 0xFF5B45B8, 0xFFFF5FA2, 0xFF7C5CFF, 0xFF1FA8E0, 0xFF16B08A, 0xFFF08A2C);
                break;
            case 2: // Đại dương
                set(Style.BUBBLE, 2, 0xFFE0605A, 0xFF0F5F78, 0xFF19B5C9, 0xFF1580A8, 0xFF1580A8, 0xFF1580A8, 0xFF12939B);
                break;
            case 3: // Hoàng hôn
                set(Style.RAISED, 3, 0xFFD6453D, 0xFF5E2843, 0xFFFF8A3D, 0xFFA83E5C, 0xFFC4553F, 0xFFC4553F, 0xFFA83E5C);
                break;
            case 4: // Kính
                set(Style.GLASS, 5, 0xFFFF6B6B, 0xFFFFFFFF, 0xFFFF9BD0, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF);
                break;
            default:
                set(Style.RAISED, 0, SURFACE, SURFACE, BLUE, SURFACE, SURFACE, SURFACE, SURFACE);
        }
    }

    private void set(Style s, int bg, int... groupColors) {
        style = s;
        backdrop = bg;
        System.arraycopy(groupColors, 0, colors, 0, colors.length);
    }

    // ---- Bố cục ----

    void move(Block b, int offset) {
        int from = order.indexOf(b);
        int to = from + offset;
        if (to >= 0 && to < order.size()) Collections.swap(order, from, to);
    }

    void show(Block b, boolean visible) {
        if (visible || b == Block.CENTER) hidden.remove(b);
        else hidden.add(b);
    }

    // ---- Màu ----

    /** Màu chữ và biểu tượng dễ đọc trên nền màu c. */
    int ink(int c) {
        return style != Style.GLASS && Color.luminance(c) > 0.42f ? 0xFF14171E : 0xFFF7F8FB;
    }

    /** Vùng giữa chỉ trong suốt khi có ảnh để nhìn xuyên qua. */
    int padClear() {
        return photo == 0 ? 0 : padClear;
    }

    /** Vùng giữa đã trong thì chữ nằm trên ảnh phủ tối, nên dùng chữ sáng. */
    int padInk() {
        return padClear() >= 50 ? 0xFFF7F8FB : ink(color(Group.PAD));
    }

    /** Lấy các màu nổi bật của ảnh để tô nút. */
    void paintFrom(Bitmap image) {
        int[] found = dominant(image);
        color(Group.PAD, tone(found[0], 0.55f, 0.32f));
        color(Group.OK, tone(found[1], 0.7f, 0.9f));
        color(Group.NAV, tone(found[0], 0.6f, 0.62f));
        color(Group.VOLUME, tone(found[1], 0.6f, 0.62f));
        color(Group.CHANNEL, tone(found[1], 0.6f, 0.62f));
        color(Group.MEDIA, tone(found[2], 0.6f, 0.62f));
        color(Group.POWER, 0xFFD9484F);
    }

    /** Giữ sắc độ, đưa độ đậm về tối đa sat và độ sáng về value. */
    private static int tone(int c, float sat, float value) {
        float[] hsv = new float[3];
        Color.colorToHSV(c, hsv);
        hsv[1] = Math.min(hsv[1], sat);
        hsv[2] = value;
        return Color.HSVToColor(hsv);
    }

    /** Ba màu chiếm nhiều nhất, tính theo 12 khoảng sắc độ, màu rực được ưu tiên. */
    static int[] dominant(Bitmap image) {
        Bitmap small = Bitmap.createScaledBitmap(image, 48, 48, true);
        int[] px = new int[48 * 48];
        small.getPixels(px, 0, 48, 0, 0, 48, 48);
        float[] weight = new float[12];
        float[][] sum = new float[12][3];
        float[] hsv = new float[3];
        for (int p : px) {
            Color.colorToHSV(p, hsv);
            float w = hsv[1] * hsv[2];
            if (w < 0.08f) continue;
            int k = (int) (hsv[0] / 30) % 12;
            weight[k] += w;
            sum[k][0] += w * Color.red(p);
            sum[k][1] += w * Color.green(p);
            sum[k][2] += w * Color.blue(p);
        }
        int[] out = new int[3];
        for (int i = 0; i < 3; i++) {
            int best = 0;
            for (int k = 1; k < 12; k++) if (weight[k] > weight[best]) best = k;
            if (weight[best] == 0) {
                // Ảnh ít màu: lặp lại màu đã có, ảnh đen trắng thì dùng xám xanh
                out[i] = i == 0 ? 0xFF5A6A85 : out[i - 1];
                continue;
            }
            out[i] = Color.rgb((int) (sum[best][0] / weight[best]), (int) (sum[best][1] / weight[best]),
                    (int) (sum[best][2] / weight[best]));
            weight[best] = 0;
        }
        return out;
    }

    // ---- Lưu ----

    static File photoFile(Context context) {
        return new File(context.getFilesDir(), "background.jpg");
    }

    Bitmap loadPhoto(Context context) {
        return photo == 0 ? null : BitmapFactory.decodeFile(photoFile(context).getPath());
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("look", Context.MODE_PRIVATE);
    }

    void save(Context context) {
        prefs(context).edit().putString("look", toJson()).apply();
    }

    static Look load(Context context) {
        return fromJson(prefs(context).getString("look", "{}"));
    }

    String toJson() {
        try {
            JSONArray c = new JSONArray();
            for (int v : colors) c.put(v);
            JSONArray o = new JSONArray();
            for (Block b : order) o.put(b.name());
            JSONArray h = new JSONArray();
            for (Block b : hidden) h.put(b.name());
            return new JSONObject().put("style", style.name()).put("colors", c).put("backdrop", backdrop)
                    .put("photo", photo).put("dim", dim).put("padClear", padClear).put("rowHeight", rowHeight)
                    .put("order", o).put("hidden", h).toString();
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Giá trị thiếu hoặc lạ thì giữ mặc định. */
    static Look fromJson(String json) {
        Look look = new Look();
        JSONObject o;
        try {
            o = new JSONObject(json);
        } catch (JSONException e) {
            return look;
        }
        for (Style s : Style.values()) if (s.name().equals(o.optString("style"))) look.style = s;
        JSONArray c = o.optJSONArray("colors");
        if (c != null) {
            for (int i = 0; i < look.colors.length; i++) look.colors[i] = c.optInt(i, look.colors[i]) | 0xFF000000;
        }
        look.backdrop = Math.floorMod(o.optInt("backdrop"), BACKDROPS.length);
        look.photo = o.optInt("photo");
        look.dim = clamp(o.optInt("dim", look.dim), 0, 90);
        look.padClear = clamp(o.optInt("padClear", look.padClear), 0, 100);
        look.rowHeight = clamp(o.optInt("rowHeight", look.rowHeight), 44, 72);
        List<Block> order = blocks(o.optJSONArray("order"));
        for (Block b : Block.values()) if (!order.contains(b)) order.add(b);
        look.order.clear();
        look.order.addAll(order);
        for (Block b : blocks(o.optJSONArray("hidden"))) look.show(b, false);
        return look;
    }

    private static List<Block> blocks(JSONArray names) {
        List<Block> out = new ArrayList<>();
        for (int i = 0; names != null && i < names.length(); i++) {
            for (Block b : Block.values()) {
                if (b.name().equals(names.optString(i)) && !out.contains(b)) out.add(b);
            }
        }
        return out;
    }

    private static int clamp(int v, int min, int max) {
        return Math.max(min, Math.min(max, v));
    }
}
