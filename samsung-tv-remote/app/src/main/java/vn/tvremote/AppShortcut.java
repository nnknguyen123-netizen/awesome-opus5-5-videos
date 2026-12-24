package vn.tvremote;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/** Một ứng dụng trên TV. Có thể có nhiều mã vì mã khác nhau giữa các đời TV. */
final class AppShortcut {
    static final List<AppShortcut> CATALOG = Collections.unmodifiableList(Arrays.asList(
            new AppShortcut("YouTube", 0xFFE0322B, "111299001912"),
            new AppShortcut("Netflix", 0xFFB20710, "3201907018807", "11101200001"),
            new AppShortcut("Spotify", 0xFF178A43, "3201606009684"),
            new AppShortcut("Prime Video", 0xFF0B79B8, "3201910019365", "3201512006785"),
            new AppShortcut("Disney+", 0xFF1B3FA8, "3202204027038", "3202009021709", "3201901017640"),
            new AppShortcut("Apple TV", 0xFF4A4F59, "3201807016597"),
            new AppShortcut("Max", 0xFF3A32C8, "3202301029760", "3201601007230"),
            new AppShortcut("Twitch", 0xFF7A3FE0, "3202203026841"),
            new AppShortcut("Plex", 0xFF9A6A00, "3201512006963"),
            new AppShortcut("Trình duyệt", 0xFF2D6A8E, "3202010022079", "3201907018784", "org.tizen.browser")));

    /** Google TV mở ứng dụng theo tên gói. */
    static final List<AppShortcut> GOOGLE = Collections.unmodifiableList(Arrays.asList(
            new AppShortcut("YouTube", 0xFFE0322B, "com.google.android.youtube.tv"),
            new AppShortcut("Netflix", 0xFFB20710, "com.netflix.ninja"),
            new AppShortcut("Spotify", 0xFF178A43, "com.spotify.tv.android"),
            new AppShortcut("Prime Video", 0xFF0B79B8, "com.amazon.amazonvideo.livingroom"),
            new AppShortcut("Disney+", 0xFF1B3FA8, "com.disney.disneyplus"),
            new AppShortcut("Apple TV", 0xFF4A4F59, "com.apple.atve.androidtv.appletv"),
            new AppShortcut("Max", 0xFF3A32C8, "com.wbd.stream"),
            new AppShortcut("Twitch", 0xFF7A3FE0, "tv.twitch.android.app"),
            new AppShortcut("Plex", 0xFF9A6A00, "com.plexapp.android")));

    private static final int[] COLORS = {
            0xFFC2552D, 0xFF2F7D6B, 0xFF7A4FB5, 0xFF2F66C4, 0xFFA83E6C, 0xFF5E7A2E, 0xFF3F6E80};

    final String name;
    final int color;
    final List<String> ids;

    AppShortcut(String name, int color, String... ids) {
        this.name = name;
        this.color = color;
        this.ids = Collections.unmodifiableList(Arrays.asList(ids));
    }

    /** Ứng dụng do người dùng nhập hoặc TV báo về, dùng lại mục có sẵn nếu trùng mã. */
    static AppShortcut of(String name, String id) {
        for (List<AppShortcut> list : Arrays.asList(CATALOG, GOOGLE)) {
            for (AppShortcut a : list) if (a.ids.contains(id)) return a;
        }
        return new AppShortcut(name, COLORS[Math.floorMod(id.hashCode(), COLORS.length)], id);
    }

    /** Mã được ghép vào URL nên chỉ nhận ký tự an toàn. */
    static boolean validId(String id) {
        return id.matches("[A-Za-z0-9][A-Za-z0-9._-]{2,99}");
    }

    /** Chấp nhận cả đường dẫn Play Store, ví dụ ...details?id=com.netflix.ninja&hl=vi. */
    static String fromPlayLink(String text) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("[?&]id=([A-Za-z0-9._]+)").matcher(text);
        return m.find() ? m.group(1) : text;
    }

    boolean sameApp(AppShortcut other) {
        return !Collections.disjoint(ids, other.ids);
    }

    static String toJson(List<AppShortcut> apps) {
        JSONArray out = new JSONArray();
        try {
            for (AppShortcut a : apps) {
                out.put(new JSONObject().put("name", a.name).put("id", a.ids.get(0)));
            }
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        return out.toString();
    }

    static List<AppShortcut> fromJson(String json) throws JSONException {
        return read(new JSONArray(json), "id");
    }

    /** Phần data của sự kiện ed.installedApp.get. */
    static List<AppShortcut> fromTv(JSONArray apps) {
        return read(apps, "appId");
    }

    private static List<AppShortcut> read(JSONArray array, String idKey) {
        List<AppShortcut> out = new ArrayList<>();
        for (int i = 0; i < array.length(); i++) {
            JSONObject o = array.optJSONObject(i);
            if (o == null) continue;
            String id = o.optString(idKey);
            String name = o.optString("name").trim();
            if (validId(id) && !name.isEmpty()) out.add(of(name, id));
        }
        return out;
    }
}
