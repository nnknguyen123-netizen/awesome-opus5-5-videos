package vn.tvremote;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Các TV đã lưu và TV đang dùng. Mỗi TV có tên riêng, token ghép nối và
 * dấu vân tay chứng chỉ của nó, nên chuyển qua lại không phải xin phép lại.
 */
final class TvStore {
    private static final String TVS = "tvs";
    private static final String CURRENT = "current";

    private final SharedPreferences prefs;

    TvStore(Context context) {
        prefs = context.getSharedPreferences("tv", Context.MODE_PRIVATE);
        migrate();
    }

    /** Bản 1.5 trở về trước chỉ lưu một TV, mỗi trường là một mục riêng. */
    private void migrate() {
        String ip = prefs.getString("ip", null);
        if (ip == null) return;
        TvInfo tv = new TvInfo(ip, prefs.getString("id", ""), prefs.getString("name", ""),
                prefs.getString("model", ""), prefs.getString("mac", ""),
                prefs.getBoolean("needsToken", true), "");
        String token = prefs.getString("token", "");
        String pin = prefs.getString("certPin", "");
        prefs.edit().clear().apply();
        select(tv);
        setToken(token);
        setCertPin(pin);
    }

    // ---- Danh sách ----

    List<TvInfo> all() {
        List<TvInfo> out = new ArrayList<>();
        JSONArray list = read();
        for (int i = 0; i < list.length(); i++) out.add(toTv(list.optJSONObject(i)));
        return out;
    }

    /** TV đang dùng, null nếu chưa có. */
    TvInfo load() {
        JSONObject o = find(read(), prefs.getString(CURRENT, ""));
        return o == null ? null : toTv(o);
    }

    boolean contains(TvInfo tv) {
        return find(read(), tv.key()) != null;
    }

    /** Chọn TV để dùng, thêm vào danh sách nếu chưa có. TV đã lưu thì giữ tên và ghép nối. */
    void select(TvInfo tv) {
        JSONArray list = read();
        JSONObject o = find(list, tv.key());
        if (o == null) {
            o = new JSONObject();
            list.put(o);
        }
        fill(o, tv);
        prefs.edit().putString(TVS, list.toString()).putString(CURRENT, tv.key()).apply();
    }

    /** Cập nhật thông tin mạng (ví dụ IP đổi) của những TV đã lưu. */
    void refresh(List<TvInfo> found) {
        JSONArray list = read();
        for (TvInfo tv : found) {
            JSONObject o = find(list, tv.key());
            if (o != null) fill(o, tv);
        }
        prefs.edit().putString(TVS, list.toString()).apply();
    }

    void rename(TvInfo tv, String label) {
        set(tv.key(), "label", label);
    }

    /** Bỏ TV khỏi danh sách, nếu đang dùng nó thì chuyển sang TV còn lại đầu tiên. */
    void remove(TvInfo tv) {
        JSONArray old = read();
        JSONArray list = new JSONArray();
        for (int i = 0; i < old.length(); i++) {
            JSONObject o = old.optJSONObject(i);
            if (!toTv(o).key().equals(tv.key())) list.put(o);
        }
        SharedPreferences.Editor edit = prefs.edit().putString(TVS, list.toString());
        if (tv.key().equals(prefs.getString(CURRENT, ""))) {
            edit.putString(CURRENT, list.length() == 0 ? "" : toTv(list.optJSONObject(0)).key());
        }
        edit.apply();
    }

    // ---- Ghép nối của TV đang dùng ----

    String token() {
        return get("token");
    }

    void setToken(String token) {
        set(prefs.getString(CURRENT, ""), "token", token);
    }

    String certPin() {
        return get("certPin");
    }

    void setCertPin(String pin) {
        set(prefs.getString(CURRENT, ""), "certPin", pin);
    }

    // ---- JSON ----

    private JSONArray read() {
        try {
            JSONArray raw = new JSONArray(prefs.getString(TVS, "[]"));
            JSONArray out = new JSONArray();
            for (int i = 0; i < raw.length(); i++) {
                if (raw.optJSONObject(i) != null) out.put(raw.optJSONObject(i));
            }
            return out;
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private static JSONObject find(JSONArray list, String key) {
        for (int i = 0; i < list.length(); i++) {
            JSONObject o = list.optJSONObject(i);
            if (toTv(o).key().equals(key)) return o;
        }
        return null;
    }

    private String get(String field) {
        JSONObject o = find(read(), prefs.getString(CURRENT, ""));
        return o == null ? "" : o.optString(field);
    }

    private void set(String key, String field, String value) {
        JSONArray list = read();
        JSONObject o = find(list, key);
        if (o == null) return;
        put(o, field, value);
        prefs.edit().putString(TVS, list.toString()).apply();
    }

    private static void fill(JSONObject o, TvInfo tv) {
        put(o, "ip", tv.ip);
        put(o, "id", tv.id);
        put(o, "name", tv.name);
        put(o, "model", tv.model);
        put(o, "mac", tv.mac);
        put(o, "needsToken", tv.needsToken);
        put(o, "google", tv.google);
    }

    private static void put(JSONObject o, String field, Object value) {
        try {
            o.put(field, value);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private static TvInfo toTv(JSONObject o) {
        return new TvInfo(o.optString("ip"), o.optString("id"), o.optString("name"), o.optString("model"),
                o.optString("mac"), o.optBoolean("needsToken", true), "", o.optString("label"),
                o.optBoolean("google"));
    }
}
