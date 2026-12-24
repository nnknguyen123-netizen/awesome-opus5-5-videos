package vn.tvremote;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.graphics.drawable.GradientDrawable;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.BooleanSupplier;
import java.util.function.IntConsumer;

/** Màn hình chỉnh giao diện, phía trên là remote thu nhỏ cập nhật ngay khi đổi. */
public class LookActivity extends Activity {
    private static final int PICK_PHOTO = 1;
    private static final int MAX_PHOTO = 1600;
    private static final int PREVIEW_W = 360;
    private static final int PREVIEW_H = 700;
    private static final float PREVIEW_SCALE = 0.42f;

    private static final int[] SWATCHES = {
            Look.SURFACE, 0xFFE8475F, 0xFFF08A2C, 0xFFF2C53D, 0xFF35B56A, 0xFF16B0A0, 0xFF1FA8E0,
            Look.BLUE, 0xFF7C5CFF, 0xFFB04FE0, 0xFFFF5FA2, 0xFF8A6A54, 0xFFF1F3F7};
    private static final int[] GROUP_NAMES = {R.string.group_power, R.string.group_pad, R.string.group_ok,
            R.string.group_nav, R.string.group_volume, R.string.group_channel, R.string.group_media};
    private static final int[] BLOCK_NAMES = {R.string.block_tools, R.string.block_center, R.string.group_nav,
            R.string.block_volume, R.string.group_media, R.string.block_apps};

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    /** Cập nhật trạng thái chọn của các nút sau mỗi thay đổi. */
    private final List<Runnable> refreshers = new ArrayList<>();
    private Look look;
    private Bitmap photo;
    private View preview;
    private FrameLayout previewFrame;
    private AppsBar previewApps;
    private LinearLayout page;
    private LinearLayout blockList;
    private float dp;
    /** null là áp màu cho tất cả nhóm nút. */
    private Look.Group target;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setContentView(R.layout.look);
        dp = getResources().getDisplayMetrics().density;
        look = Look.load(this);
        photo = look.loadPhoto(this);
        page = findViewById(R.id.page);
        findViewById(R.id.close).setOnClickListener(v -> finish());
        findViewById(R.id.reset).setOnClickListener(v -> confirmReset());
        buildPreview();
        buildPage();
        changed();
    }

    @Override
    protected void onDestroy() {
        io.shutdown();
        super.onDestroy();
    }

    // ---- Xem trước ----

    private void buildPreview() {
        previewFrame = findViewById(R.id.preview);
        previewFrame.getLayoutParams().width = px(PREVIEW_W * PREVIEW_SCALE);
        previewFrame.getLayoutParams().height = px(PREVIEW_H * PREVIEW_SCALE);
        previewFrame.setClipToOutline(true);
        preview = getLayoutInflater().inflate(R.layout.main, previewFrame, false);
        preview.setFitsSystemWindows(false);
        preview.setPivotX(0);
        preview.setPivotY(0);
        preview.setScaleX(PREVIEW_SCALE);
        preview.setScaleY(PREVIEW_SCALE);
        preview.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        TvInfo tv = new TvStore(this).load();
        ((TextView) preview.findViewById(R.id.tv_name)).setText(tv == null ? "Samsung TV" : tv.title());
        ((TextView) preview.findViewById(R.id.tv_status)).setText(R.string.connected);
        preview.findViewById(R.id.dot).setBackgroundTintList(ColorStateList.valueOf(getColor(R.color.ok)));
        previewFrame.addView(preview, new FrameLayout.LayoutParams(px(PREVIEW_W), px(PREVIEW_H)));
        // Lớp phủ chặn thao tác, khung này chỉ để nhìn
        View shield = new View(this);
        shield.setClickable(true);
        shield.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        previewFrame.addView(shield, new FrameLayout.LayoutParams(-1, -1));
        previewApps = new AppsBar(this, preview, null);
        previewApps.setGoogle(tv != null && tv.google);
    }

    private void changed() {
        look.save(this);
        showPreview();
        for (Runnable r : refreshers) r.run();
    }

    private void showPreview() {
        LookApplier.apply(preview, look);
        previewApps.setLook(look);
        preview.setBackground(new Backdrop(look, photo));
    }

    // ---- Các mục chỉnh ----

    private void buildPage() {
        section(R.string.look_presets);
        LinearLayout presets = strip();
        int[] names = {R.string.preset_night, R.string.preset_candy, R.string.preset_ocean,
                R.string.preset_sunset, R.string.preset_glass};
        for (int i = 0; i < Look.PRESETS; i++) {
            int index = i;
            chip(presets, names[i], null, () -> {
                look.preset(index);
                photo = null;
                changed();
            });
        }

        section(R.string.look_style);
        LinearLayout styles = strip();
        int[] styleNames = {R.string.style_raised, R.string.style_bubble, R.string.style_glass, R.string.style_flat};
        for (Look.Style s : Look.Style.values()) {
            chip(styles, styleNames[s.ordinal()], () -> look.style == s, () -> {
                look.style = s;
                changed();
            });
        }

        section(R.string.look_colors);
        LinearLayout groups = strip();
        chip(groups, R.string.group_all, () -> target == null, () -> pickTarget(null));
        for (Look.Group g : Look.Group.values()) {
            chip(groups, GROUP_NAMES[g.ordinal()], () -> target == g, () -> pickTarget(g));
        }
        LinearLayout swatches = strip();
        for (int c : SWATCHES) {
            swatch(swatches, new int[]{c, c}, String.format("#%06X", c & 0xFFFFFF), () -> currentColor() == c, () -> {
                paint(c);
                changed();
            });
        }
        SeekBar hue = slider(R.string.look_hue, 359, v -> { });
        SeekBar light = slider(R.string.look_light, 100, v -> { });
        GradientDrawable rainbow = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{Color.RED, Color.YELLOW, Color.GREEN, Color.CYAN, Color.BLUE, Color.MAGENTA, Color.RED});
        rainbow.setCornerRadius(px(4));
        rainbow.setSize(-1, px(8));
        hue.setProgressDrawable(rainbow);
        IntConsumer mix = ignored -> {
            float l = light.getProgress() / 100f;
            // Nửa trái làm tối màu, nửa phải làm nhạt màu
            paint(Color.HSVToColor(new float[]{hue.getProgress(), Math.min(1, 2 - 2 * l) * 0.8f,
                    Math.min(1, 0.2f + l * 1.6f)}));
            showPreview();
        };
        listen(hue, mix);
        listen(light, mix);
        light.setProgress(45);

        section(R.string.look_backdrop);
        LinearLayout backs = strip();
        for (int i = 0; i < Look.BACKDROPS.length; i++) {
            int index = i;
            swatch(backs, Look.BACKDROPS[i], getString(R.string.backdrop_number, i + 1),
                    () -> look.photo == 0 && look.backdrop == index, () -> {
                        look.backdrop = index;
                        look.photo = 0;
                        photo = null;
                        changed();
                    });
        }
        LinearLayout photoRow = strip();
        chip(photoRow, R.string.pick_photo, () -> look.photo != 0, this::pickPhoto);
        Button match = chip(photoRow, R.string.match_photo, null, () -> {
            if (photo == null) return;
            look.paintFrom(photo);
            changed();
        });
        int first = page.getChildCount();
        SeekBar dim = slider(R.string.look_dim, 90, v -> {
            look.dim = v;
            showPreview();
        });
        View dimLabel = page.getChildAt(first);
        int second = page.getChildCount();
        SeekBar clear = slider(R.string.look_pad_clear, 100, v -> {
            look.padClear = v;
            showPreview();
        });
        View clearLabel = page.getChildAt(second);
        refreshers.add(() -> {
            int visible = look.photo != 0 ? View.VISIBLE : View.GONE;
            match.setVisibility(visible);
            dim.setVisibility(visible);
            dimLabel.setVisibility(visible);
            dim.setProgress(look.dim);
            clear.setVisibility(visible);
            clearLabel.setVisibility(visible);
            clear.setProgress(look.padClear);
        });

        section(R.string.look_layout);
        LinearLayout sizes = strip();
        int[] sizeNames = {R.string.size_small, R.string.size_medium, R.string.size_large};
        int[] heights = {48, 56, 66};
        for (int i = 0; i < heights.length; i++) {
            int h = heights[i];
            chip(sizes, sizeNames[i], () -> look.rowHeight == h, () -> {
                look.rowHeight = h;
                changed();
            });
        }
        blockList = new LinearLayout(this);
        blockList.setOrientation(LinearLayout.VERTICAL);
        page.addView(blockList);
        refreshers.add(this::showBlocks);
    }

    private void pickTarget(Look.Group g) {
        target = g;
        for (Runnable r : refreshers) r.run();
    }

    private int currentColor() {
        if (target != null) return look.color(target);
        for (int c : look.colors) if (c != look.colors[0]) return 0;
        return look.colors[0];
    }

    private void paint(int color) {
        if (target == null) look.paint(color);
        else look.color(target, color);
    }

    /** Danh sách hàng: đánh dấu để hiện, mũi tên để đổi chỗ. */
    private void showBlocks() {
        blockList.removeAllViews();
        for (int i = 0; i < look.order.size(); i++) {
            Look.Block b = look.order.get(i);
            String name = getString(BLOCK_NAMES[b.ordinal()]);
            LinearLayout row = new LinearLayout(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            CheckBox box = new CheckBox(this);
            box.setText(name);
            box.setTextColor(getColor(R.color.text));
            box.setChecked(!look.hidden.contains(b));
            box.setEnabled(b != Look.Block.CENTER);
            box.setOnCheckedChangeListener((v, on) -> {
                look.show(b, on);
                // Danh sách được dựng lại nên phải đợi sự kiện này xong
                v.post(this::changed);
            });
            row.addView(box, new LinearLayout.LayoutParams(0, px(48), 1));
            row.addView(mover(R.drawable.ic_up, getString(R.string.move_up, name), b, -1, i > 0));
            row.addView(mover(R.drawable.ic_down, getString(R.string.move_down, name), b, 1, i < look.order.size() - 1));
            blockList.addView(row);
        }
    }

    private View mover(int icon, String label, Look.Block b, int offset, boolean enabled) {
        ImageButton v = new ImageButton(this);
        v.setImageResource(icon);
        v.setBackgroundResource(R.drawable.key_flat);
        v.setContentDescription(label);
        v.setEnabled(enabled);
        v.setAlpha(enabled ? 1 : 0.25f);
        v.setOnClickListener(x -> {
            look.move(b, offset);
            changed();
        });
        v.setLayoutParams(new LinearLayout.LayoutParams(px(48), px(48)));
        return v;
    }

    private void confirmReset() {
        new AlertDialog.Builder(this).setMessage(R.string.reset_message)
                .setPositiveButton(R.string.reset, (d, w) -> {
                    look = new Look();
                    photo = null;
                    changed();
                }).setNegativeButton(R.string.cancel, null).show();
    }

    // ---- Ảnh nền ----

    private void pickPhoto() {
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
        try {
            startActivityForResult(pick, PICK_PHOTO);
        } catch (ActivityNotFoundException e) {
            toast(R.string.photo_failed);
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_PHOTO && result == RESULT_OK && data != null && data.getData() != null) {
            importPhoto(data.getData());
        }
    }

    /** Chép ảnh đã thu nhỏ vào bộ nhớ riêng, ảnh gốc bị xóa thì nền vẫn còn. */
    private void importPhoto(Uri uri) {
        File out = Look.photoFile(this);
        io.execute(() -> {
            Bitmap decoded;
            try {
                decoded = decode(uri);
                File temp = new File(out.getPath() + ".tmp");
                try (FileOutputStream stream = new FileOutputStream(temp)) {
                    decoded.compress(Bitmap.CompressFormat.JPEG, 90, stream);
                }
                if (!temp.renameTo(out)) throw new IOException("rename");
            } catch (IOException | RuntimeException e) {
                decoded = null;
            }
            Bitmap ready = decoded;
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                if (ready == null) {
                    toast(R.string.photo_failed);
                    return;
                }
                photo = ready;
                look.photo = Math.max(1, (int) (System.currentTimeMillis() / 1000));
                changed();
            });
        });
    }

    private Bitmap decode(Uri uri) throws IOException {
        if (Build.VERSION.SDK_INT >= 28) {
            return ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), uri), (d, info, src) -> {
                d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                int w = info.getSize().getWidth();
                int h = info.getSize().getHeight();
                float scale = MAX_PHOTO / (float) Math.max(w, h);
                if (scale < 1) d.setTargetSize(Math.max(1, (int) (w * scale)), Math.max(1, (int) (h * scale)));
            });
        }
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            BitmapFactory.decodeStream(in, null, o);
        }
        o.inSampleSize = Math.max(1, Integer.highestOneBit(Math.max(1, Math.max(o.outWidth, o.outHeight) / MAX_PHOTO)));
        o.inJustDecodeBounds = false;
        Bitmap b;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            b = BitmapFactory.decodeStream(in, null, o);
        }
        if (b == null) throw new IOException("Không đọc được ảnh");
        int turn;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            switch (new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, 0)) {
                case ExifInterface.ORIENTATION_ROTATE_90: turn = 90; break;
                case ExifInterface.ORIENTATION_ROTATE_180: turn = 180; break;
                case ExifInterface.ORIENTATION_ROTATE_270: turn = 270; break;
                default: turn = 0;
            }
        }
        if (turn == 0) return b;
        Matrix m = new Matrix();
        m.postRotate(turn);
        return Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
    }

    // ---- Dựng thành phần ----

    private void section(int title) {
        TextView t = label(title, 16, R.color.text);
        t.setPadding(0, px(22), 0, px(4));
        t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
    }

    private TextView label(int text, int sp, int color) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(getColor(color));
        page.addView(t);
        return t;
    }

    /** Hàng cuộn ngang. */
    private LinearLayout strip() {
        HorizontalScrollView scroll = new HorizontalScrollView(this);
        scroll.setHorizontalScrollBarEnabled(false);
        LinearLayout row = new LinearLayout(this);
        row.setPadding(0, px(6), 0, px(6));
        scroll.addView(row);
        page.addView(scroll);
        return row;
    }

    private Button chip(LinearLayout parent, int text, BooleanSupplier selected, Runnable action) {
        Button b = new Button(this, null, 0);
        b.setText(text);
        b.setGravity(Gravity.CENTER);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        b.setTextColor(getColor(R.color.text));
        b.setBackgroundResource(R.drawable.chip);
        b.setClickable(true);
        b.setFocusable(true);
        b.setPadding(px(16), 0, px(16), 0);
        b.setOnClickListener(v -> action.run());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, px(44));
        lp.setMarginEnd(px(8));
        parent.addView(b, lp);
        if (selected != null) refreshers.add(() -> b.setSelected(selected.getAsBoolean()));
        return b;
    }

    private void swatch(LinearLayout parent, int[] colors, String name, BooleanSupplier selected, Runnable action) {
        View v = new View(this);
        v.setContentDescription(name);
        v.setOnClickListener(x -> action.run());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(px(44), px(44));
        lp.setMarginEnd(px(8));
        parent.addView(v, lp);
        refreshers.add(() -> {
            boolean on = selected.getAsBoolean();
            GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, colors);
            d.setShape(GradientDrawable.OVAL);
            d.setStroke(px(on ? 3 : 1), on ? Color.WHITE : 0x40FFFFFF);
            v.setBackground(d);
            v.setSelected(on);
        });
    }

    private SeekBar slider(int name, int max, IntConsumer onMove) {
        label(name, 13, R.color.dim).setPadding(0, px(8), 0, 0);
        SeekBar s = new SeekBar(this);
        s.setMax(max);
        s.setContentDescription(getString(name));
        page.addView(s, new LinearLayout.LayoutParams(-1, px(40)));
        listen(s, onMove);
        return s;
    }

    /** Kéo thì chỉ vẽ lại khung xem trước, thả tay mới lưu. */
    private void listen(SeekBar s, IntConsumer onMove) {
        s.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            private boolean dragging;

            @Override
            public void onProgressChanged(SeekBar bar, int value, boolean fromUser) {
                if (!fromUser) return;
                onMove.accept(value);
                // Phím điều hướng và trình đọc màn hình không có sự kiện thả tay
                if (!dragging) changed();
            }

            @Override
            public void onStartTrackingTouch(SeekBar bar) {
                dragging = true;
            }

            @Override
            public void onStopTrackingTouch(SeekBar bar) {
                dragging = false;
                changed();
            }
        });
    }

    private int px(float value) {
        return Math.round(value * dp);
    }

    private void toast(int text) {
        Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }
}
