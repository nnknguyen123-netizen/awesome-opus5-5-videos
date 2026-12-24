package vn.tvremote;

import org.json.JSONException;
import org.json.JSONObject;

/** Thông tin TV trả về từ http://IP:8001/api/v2/ */
final class TvInfo {
    final String ip;
    final String id;
    final String name;
    final String model;
    final String mac;
    final boolean needsToken;
    /** "on", "standby", hoặc rỗng nếu đời TV này không báo. */
    final String power;
    /** Tên người dùng tự đặt, rỗng nếu chưa đặt. */
    final String label;
    /** true là Google TV hoặc Android TV, false là TV Samsung. */
    final boolean google;

    TvInfo(String ip, String id, String name, String model, String mac, boolean needsToken, String power) {
        this(ip, id, name, model, mac, needsToken, power, "", false);
    }

    TvInfo(String ip, String id, String name, String model, String mac, boolean needsToken, String power,
           String label, boolean google) {
        this.ip = ip;
        this.id = id;
        this.name = name;
        this.model = model;
        this.mac = mac;
        this.needsToken = needsToken;
        this.power = power;
        this.label = label;
        this.google = google;
    }

    static TvInfo google(String ip, String id, String name) {
        return new TvInfo(ip, id, name, "Google TV", "", true, "", "", true);
    }

    /** Khóa nhận diện TV, không đổi khi router cấp IP mới. */
    String key() {
        return id.isEmpty() ? ip : id;
    }

    /** Tên hiển thị. */
    String title() {
        return label.isEmpty() ? name : label;
    }

    boolean isStandby() {
        return "standby".equalsIgnoreCase(power);
    }

    static TvInfo parse(String ip, String json) throws JSONException {
        JSONObject root = new JSONObject(json);
        JSONObject d = root.getJSONObject("device");
        String name = d.optString("name", root.optString("name", "Samsung TV"));
        return new TvInfo(
                ip,
                d.optString("duid", d.optString("id", root.optString("id"))),
                name.replace("&quot;", "\"").replace("&amp;", "&"),
                d.optString("modelName"),
                d.optString("wifiMac"),
                "true".equalsIgnoreCase(d.optString("TokenAuthSupport")),
                d.optString("PowerState"));
    }
}
