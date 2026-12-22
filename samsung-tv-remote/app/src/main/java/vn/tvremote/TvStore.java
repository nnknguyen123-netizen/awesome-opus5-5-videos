package vn.tvremote;

import android.content.Context;
import android.content.SharedPreferences;

/** Lưu TV đang dùng cùng token ghép nối và dấu vân tay chứng chỉ của nó. */
final class TvStore {
    private final SharedPreferences prefs;

    TvStore(Context context) {
        prefs = context.getSharedPreferences("tv", Context.MODE_PRIVATE);
    }

    TvInfo load() {
        String ip = prefs.getString("ip", null);
        if (ip == null) return null;
        return new TvInfo(ip, prefs.getString("id", ""), prefs.getString("name", ""),
                prefs.getString("model", ""), prefs.getString("mac", ""),
                prefs.getBoolean("needsToken", true), "");
    }

    /** Cập nhật thông tin (ví dụ IP đổi), giữ nguyên ghép nối. */
    void save(TvInfo tv) {
        prefs.edit().putString("ip", tv.ip).putString("id", tv.id).putString("name", tv.name)
                .putString("model", tv.model).putString("mac", tv.mac)
                .putBoolean("needsToken", tv.needsToken).apply();
    }

    /** Người dùng chủ động chọn TV: ghép nối lại từ đầu. */
    void select(TvInfo tv) {
        prefs.edit().clear().apply();
        save(tv);
    }

    String token() {
        return prefs.getString("token", "");
    }

    void setToken(String token) {
        prefs.edit().putString("token", token).apply();
    }

    String certPin() {
        return prefs.getString("certPin", "");
    }

    void setCertPin(String pin) {
        prefs.edit().putString("certPin", pin).apply();
    }
}
