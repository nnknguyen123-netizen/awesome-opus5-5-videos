package vn.tvremote;

import android.content.res.ColorStateList;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Outline;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.RippleDrawable;

/** Mặt nút vẽ theo kiểu đã chọn: nổi, bong bóng, kính hoặc phẳng. */
final class KeySurface extends Drawable {
    private final Look.Style style;
    private final int color;
    private final float radius;
    private final float dp;

    private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint glow = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint gloss = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint rim = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF box = new RectF();
    private final RectF glossBox = new RectF();
    private float r;
    private int opacity = 255;

    KeySurface(Look.Style style, int color, float radiusDp, float density) {
        this.style = style;
        this.color = color;
        this.dp = density;
        this.radius = radiusDp * density;
        rim.setStyle(Paint.Style.STROKE);
    }

    /** Mặt nút kèm hiệu ứng gợn sáng khi bấm. */
    static Drawable pressable(Look.Style style, int color, float radiusDp, float density) {
        return new RippleDrawable(ColorStateList.valueOf(0x55FFFFFF),
                new KeySurface(style, color, radiusDp, density),
                new KeySurface(Look.Style.FLAT, Color.WHITE, radiusDp, density));
    }

    /** Làm trong phần mặt, viền giữ nguyên để còn thấy ranh giới. */
    KeySurface clear(int percent) {
        opacity = 255 - 255 * percent / 100;
        return this;
    }

    @Override
    protected void onBoundsChange(Rect b) {
        rim.setStrokeWidth(style == Look.Style.BUBBLE ? 1.5f * dp : dp);
        float inset = !hasRim() ? 0 : rim.getStrokeWidth() / 2;
        box.set(b);
        box.inset(inset, inset);
        r = Math.min(radius, Math.min(box.width(), box.height()) / 2);
        fill.setShader(null);
        fill.setColor(color);
        rim.setColor(0x40FFFFFF);
        switch (style) {
            case RAISED:
                fill.setShader(vertical(box, mix(color, Color.WHITE, 0.1f), mix(color, Color.BLACK, 0.28f)));
                rim.setColor(0x1FFFFFFF);
                break;
            case GLASS:
                fill.setShader(vertical(box, alpha(color, 0x52), alpha(color, 0x1F)));
                rim.setColor(0x59FFFFFF);
                break;
            case BUBBLE:
                fill.setShader(vertical(box, mix(color, Color.WHITE, 0.12f), mix(color, Color.BLACK, 0.3f)));
                // Ánh sáng hắt lên từ đáy tạo cảm giác hình cầu
                glow.setShader(new RadialGradient(box.centerX(), box.bottom, Math.max(1, box.width() * 0.55f),
                        alpha(mix(color, Color.WHITE, 0.55f), 0xB0), alpha(color, 0), Shader.TileMode.CLAMP));
                if (round()) {
                    // Nút tròn: vệt sáng hình bầu dục nằm gọn trong hình tròn
                    float d = box.height();
                    glossBox.set(box.left + d * 0.2f, box.top + d * 0.04f, box.right - d * 0.2f, box.top + d * 0.42f);
                } else {
                    float side = Math.max(4 * dp, r * 0.3f);
                    float height = Math.min(box.height() * 0.4f, 34 * dp);
                    glossBox.set(box.left + side, box.top + 2.5f * dp, box.right - side, box.top + 2.5f * dp + height);
                }
                // Mặt lớn thì vệt sáng dịu hơn
                gloss.setShader(vertical(glossBox, box.height() > 120 * dp ? 0x4DFFFFFF : 0xA6FFFFFF, 0x05FFFFFF));
                rim.setColor(alpha(mix(color, Color.WHITE, 0.5f), 0xA0));
                break;
            default:
        }
    }

    /** Kiểu phẳng chỉ cần viền khi mặt đã trong suốt. */
    private boolean hasRim() {
        return style != Look.Style.FLAT || opacity < 255;
    }

    private boolean round() {
        return r > 0.45f * Math.max(box.width(), box.height());
    }

    private static Shader vertical(RectF b, int top, int bottom) {
        return new LinearGradient(0, b.top, 0, b.bottom, top, bottom, Shader.TileMode.CLAMP);
    }

    private static int alpha(int c, int a) {
        return (c & 0x00FFFFFF) | (a << 24);
    }

    static int mix(int a, int b, float t) {
        return Color.rgb((int) (Color.red(a) + (Color.red(b) - Color.red(a)) * t),
                (int) (Color.green(a) + (Color.green(b) - Color.green(a)) * t),
                (int) (Color.blue(a) + (Color.blue(b) - Color.blue(a)) * t));
    }

    @Override
    public void draw(Canvas canvas) {
        int layer = opacity == 255 ? -1 : canvas.saveLayerAlpha(box, opacity);
        canvas.drawRoundRect(box, r, r, fill);
        if (style == Look.Style.BUBBLE) {
            canvas.drawRoundRect(box, r, r, glow);
            if (round()) {
                canvas.drawOval(glossBox, gloss);
            } else {
                float g = Math.min(r, glossBox.height() / 2);
                canvas.drawRoundRect(glossBox, g, g, gloss);
            }
        }
        if (layer >= 0) canvas.restoreToCount(layer);
        if (hasRim()) canvas.drawRoundRect(box, r, r, rim);
    }

    @Override
    public void getOutline(Outline outline) {
        outline.setRoundRect(getBounds(), r);
        outline.setAlpha(0);
    }

    @Override
    public void setAlpha(int alpha) {
    }

    @Override
    public void setColorFilter(ColorFilter filter) {
    }

    @Override
    public int getOpacity() {
        return PixelFormat.TRANSLUCENT;
    }
}
