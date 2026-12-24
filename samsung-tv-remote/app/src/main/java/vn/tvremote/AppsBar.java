package vn.tvremote;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.text.InputType;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Toast;

import org.json.JSONException;

import java.util.ArrayList;
import java.util.List;

/** Hàng ứng dụng ở cuối remote: chọn, thêm, sắp xếp và lưu lại. */
final class AppsBar {
    interface Host {
        void launch(View button, AppShortcut app);

        /** Hỏi TV danh sách đã cài, false nếu chưa kết nối. */
        boolean requestInstalled();
    }

    private static final String PREF_APPS = "apps";
    private static final String PREF_GOOGLE = "apps_google";
    private static final int TV_REPLY_MS = 6000;

    private final Activity activity;
    private final LinearLayout row;
    private final Host host;
    private final SharedPreferences prefs;
    private List<AppShortcut> apps;
    /** Google TV dùng danh sách riêng vì mã ứng dụng khác hẳn. */
    private boolean google;
    private Look look = new Look();
    private boolean waitingForTv;
    private final Runnable noReply = this::showNoReply;

    /** host = null khi chỉ dùng để xem trước. */
    AppsBar(Activity activity, View root, Host host) {
        this.activity = activity;
        this.host = host;
        row = root.findViewById(R.id.apps);
        prefs = activity.getSharedPreferences("apps", Context.MODE_PRIVATE);
        apps = load();
        root.findViewById(R.id.edit_apps).setOnClickListener(v -> edit());
        render();
    }

    private boolean active() {
        return !activity.isFinishing() && !activity.isDestroyed();
    }

    void setGoogle(boolean google) {
        if (this.google == google) return;
        this.google = google;
        waitingForTv = false;
        row.removeCallbacks(noReply);
        apps = load();
        render();
    }

    private String prefKey() {
        return google ? PREF_GOOGLE : PREF_APPS;
    }

    private List<AppShortcut> catalog() {
        return google ? AppShortcut.GOOGLE : AppShortcut.CATALOG;
    }

    private List<AppShortcut> load() {
        String json = prefs.getString(prefKey(), null);
        if (json != null) {
            try {
                return AppShortcut.fromJson(json);
            } catch (JSONException ignored) {
                // Dữ liệu hỏng thì về mặc định
            }
        }
        return new ArrayList<>(catalog().subList(0, 3));
    }

    void setLook(Look look) {
        this.look = look;
        render();
    }

    private void changed() {
        prefs.edit().putString(prefKey(), AppShortcut.toJson(apps)).apply();
        render();
    }

    private void render() {
        row.removeAllViews();
        for (AppShortcut app : apps) {
            Button b = (Button) activity.getLayoutInflater().inflate(R.layout.app_button, row, false);
            b.setText(app.name);
            LookApplier.surface(b, look, app.color, 18, activity.getResources().getDisplayMetrics().density);
            b.setOnClickListener(v -> host.launch(v, app));
            b.setOnLongClickListener(v -> {
                arrange(app);
                return true;
            });
            row.addView(b);
        }
    }

    private int indexOf(AppShortcut app) {
        for (int i = 0; i < apps.size(); i++) {
            if (apps.get(i).sameApp(app)) return i;
        }
        return -1;
    }

    void set(AppShortcut app, boolean shown) {
        int i = indexOf(app);
        if (shown && i < 0) apps.add(app);
        else if (!shown && i >= 0) apps.remove(i);
        else return;
        changed();
    }

    void move(AppShortcut app, int offset) {
        int from = indexOf(app);
        int to = from + offset;
        if (from < 0 || to < 0 || to >= apps.size()) return;
        apps.add(to, apps.remove(from));
        changed();
    }

    /** Nhấn giữ một ứng dụng. */
    private void arrange(AppShortcut app) {
        String[] items = {activity.getString(R.string.move_left), activity.getString(R.string.move_right),
                activity.getString(R.string.remove_app)};
        new AlertDialog.Builder(activity).setTitle(app.name).setItems(items, (d, which) -> {
            if (which == 0) move(app, -1);
            else if (which == 1) move(app, 1);
            else set(app, false);
        }).show();
    }

    private void edit() {
        List<AppShortcut> all = new ArrayList<>(apps);
        for (AppShortcut a : catalog()) {
            if (indexOf(a) < 0) all.add(a);
        }
        checklist(R.string.edit_apps, all).setNeutralButton(R.string.other_app, (d, w) -> addOther()).show();
    }

    private AlertDialog.Builder checklist(int title, List<AppShortcut> list) {
        String[] names = new String[list.size()];
        boolean[] checked = new boolean[names.length];
        for (int i = 0; i < names.length; i++) {
            names[i] = list.get(i).name;
            checked[i] = indexOf(list.get(i)) >= 0;
        }
        return new AlertDialog.Builder(activity).setTitle(title)
                .setMultiChoiceItems(names, checked, (d, i, on) -> set(list.get(i), on))
                .setPositiveButton(R.string.done, null);
    }

    private void addOther() {
        if (google) {
            // Google TV không cho hỏi danh sách đã cài
            askId();
            return;
        }
        String[] items = {activity.getString(R.string.from_tv), activity.getString(R.string.enter_app_id)};
        new AlertDialog.Builder(activity).setTitle(R.string.other_app).setItems(items, (d, which) -> {
            if (which == 1) {
                askId();
            } else if (host.requestInstalled()) {
                waitingForTv = true;
                toast(R.string.tv_apps_loading);
                row.removeCallbacks(noReply);
                row.postDelayed(noReply, TV_REPLY_MS);
            } else {
                toast(R.string.not_connected);
            }
        }).show();
    }

    /** TV trả lời danh sách ứng dụng đã cài. */
    void onInstalled(List<AppShortcut> installed) {
        if (!waitingForTv) return;
        row.removeCallbacks(noReply);
        if (installed.isEmpty()) {
            showNoReply();
            return;
        }
        waitingForTv = false;
        List<AppShortcut> sorted = new ArrayList<>(installed);
        sorted.sort((a, b) -> a.name.compareToIgnoreCase(b.name));
        if (active()) checklist(R.string.tv_apps, sorted).show();
    }

    /** Một số đời TV không trả lời yêu cầu này. */
    private void showNoReply() {
        waitingForTv = false;
        if (!active()) return;
        new AlertDialog.Builder(activity).setTitle(R.string.tv_apps_none_title).setMessage(R.string.tv_apps_none)
                .setPositiveButton(R.string.enter_app_id, (d, w) -> askId())
                .setNegativeButton(R.string.close, null).show();
    }

    private void askId() {
        LinearLayout box = new LinearLayout(activity);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (20 * activity.getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad / 2, pad, 0);
        EditText name = field(R.string.app_name_hint);
        EditText id = field(google ? R.string.package_hint : R.string.app_id_hint);
        box.addView(name);
        box.addView(id);
        new AlertDialog.Builder(activity).setTitle(R.string.enter_app_id).setView(box)
                .setPositiveButton(R.string.add, (d, w) -> {
                    String n = name.getText().toString().trim();
                    String i = AppShortcut.fromPlayLink(id.getText().toString().trim());
                    if (n.isEmpty() || !AppShortcut.validId(i)) toast(R.string.bad_app_id);
                    else set(AppShortcut.of(n, i), true);
                }).setNegativeButton(R.string.cancel, null).show();
    }

    private EditText field(int hint) {
        EditText e = new EditText(activity);
        e.setHint(hint);
        e.setSingleLine();
        e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        return e;
    }

    private void toast(int text) {
        Toast.makeText(activity, text, Toast.LENGTH_LONG).show();
    }
}
