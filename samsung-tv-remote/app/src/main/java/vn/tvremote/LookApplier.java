package vn.tvremote;

import android.content.res.ColorStateList;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.TextView;

/** Áp giao diện lên cây view của layout main, dùng cho cả remote lẫn khung xem trước. */
final class LookApplier {
    private LookApplier() {
    }

    static void apply(View root, Look look) {
        float dp = root.getResources().getDisplayMetrics().density;

        View power = root.findViewById(R.id.power);
        int powerColor = look.color(Look.Group.POWER);
        surface(power, look, powerColor, 100, dp);
        if (powerColor == Look.SURFACE) ink(power, 0xFFFF6B6B);

        int pad = look.color(Look.Group.PAD);
        for (int id : new int[]{R.id.touchpad, R.id.numbers}) {
            pad(root.findViewById(id), look, pad, 32, dp);
        }
        pad(root.findViewById(R.id.dpad), look, pad, 200, dp);
        ((TouchpadView) root.findViewById(R.id.touchpad)).setInk(look.padInk());
        surface(root.findViewById(R.id.ok), look, look.color(Look.Group.OK), 100, dp);

        ViewGroup nav = root.findViewById(R.id.nav);
        for (int i = 0; i < nav.getChildCount(); i++) {
            if (nav.getChildAt(i) instanceof ImageView) {
                surface(nav.getChildAt(i), look, look.color(Look.Group.NAV), 36, dp);
            }
        }
        panel(root.findViewById(R.id.volume), look, look.color(Look.Group.VOLUME), 36, dp);
        panel(root.findViewById(R.id.channel), look, look.color(Look.Group.CHANNEL), 36, dp);
        panel(root.findViewById(R.id.media), look, look.color(Look.Group.MEDIA), 36, dp);

        int quiet = look.photo == 0 && look.backdrop == 0 ? 0xFFA5AEBD : 0xFFE9ECF2;
        ColorStateList tool = new ColorStateList(new int[][]{{android.R.attr.state_selected}, {}},
                new int[]{0xFF8FB2FF, quiet});
        tint(root.findViewById(R.id.tools), tool);
        for (int id : new int[]{R.id.edit_apps, R.id.appearance, R.id.tv_status}) {
            tint(root.findViewById(id), ColorStateList.valueOf(quiet));
        }
        arrange(root, look, dp);
    }

    private static void arrange(View root, Look look, float dp) {
        ViewGroup content = root.findViewById(R.id.content);
        for (int i = 0; i < look.order.size(); i++) {
            Look.Block block = look.order.get(i);
            View v = root.findViewById(viewId(block));
            v.setVisibility(look.hidden.contains(block) ? View.GONE : View.VISIBLE);
            if (block != Look.Block.CENTER && block != Look.Block.TOOLS) {
                v.getLayoutParams().height = Math.round(look.rowHeight * dp);
            }
            // Vị trí 0 là tiêu đề
            if (content.indexOfChild(v) != i + 1) {
                content.removeView(v);
                content.addView(v, i + 1);
            }
        }
        content.requestLayout();
    }

    private static int viewId(Look.Block block) {
        switch (block) {
            case TOOLS: return R.id.tools;
            case CENTER: return R.id.center;
            case NAV: return R.id.nav;
            case VOLUME: return R.id.volume_row;
            case MEDIA: return R.id.media_row;
            default: return R.id.apps_row;
        }
    }

    static void surface(View v, Look look, int color, int radius, float dp) {
        v.setBackground(KeySurface.pressable(look.style, color, radius, dp));
        ink(v, look.ink(color));
    }

    /** Nền chung của một cụm, phím bên trong tự có hiệu ứng bấm. */
    private static void panel(View v, Look look, int color, int radius, float dp) {
        v.setBackground(new KeySurface(look.style, color, radius, dp));
        ink(v, look.ink(color));
    }

    /** Vùng giữa có thể trong suốt. Nút OK bên trong có màu riêng, được tô sau. */
    private static void pad(View v, Look look, int color, int radius, float dp) {
        v.setBackground(new KeySurface(look.style, color, radius, dp).clear(look.padClear()));
        ink(v, look.padInk());
    }

    private static void ink(View v, int color) {
        tint(v, ColorStateList.valueOf(color));
    }

    private static void tint(View v, ColorStateList color) {
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) tint(g.getChildAt(i), color);
        } else if (v instanceof ImageView) {
            ((ImageView) v).setImageTintList(color);
        } else if (v instanceof TextView) {
            ((TextView) v).setTextColor(color);
        }
    }
}
