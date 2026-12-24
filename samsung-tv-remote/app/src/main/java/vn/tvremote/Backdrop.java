package vn.tvremote;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;

/** Nền chuyển màu, hoặc ảnh cắt vừa khung và phủ tối để chữ dễ đọc. */
final class Backdrop extends Drawable {
    private final int[] colors;
    private final Bitmap photo;
    private final int shade;
    private final Paint paint = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final RectF target = new RectF();

    Backdrop(Look look, Bitmap photo) {
        colors = Look.BACKDROPS[look.backdrop];
        this.photo = photo;
        shade = (look.dim * 255 / 100) << 24;
    }

    @Override
    protected void onBoundsChange(Rect b) {
        if (photo == null) {
            paint.setShader(new LinearGradient(0, b.top, 0, b.bottom, colors[0], colors[1], Shader.TileMode.CLAMP));
            return;
        }
        float scale = Math.max(b.width() / (float) photo.getWidth(), b.height() / (float) photo.getHeight());
        float w = photo.getWidth() * scale / 2;
        float h = photo.getHeight() * scale / 2;
        target.set(b.exactCenterX() - w, b.exactCenterY() - h, b.exactCenterX() + w, b.exactCenterY() + h);
    }

    @Override
    public void draw(Canvas canvas) {
        if (photo == null) {
            canvas.drawRect(getBounds(), paint);
            return;
        }
        canvas.save();
        canvas.clipRect(getBounds());
        canvas.drawBitmap(photo, null, target, paint);
        canvas.drawColor(shade);
        canvas.restore();
    }

    @Override
    public void setAlpha(int alpha) {
    }

    @Override
    public void setColorFilter(ColorFilter filter) {
    }

    @Override
    public int getOpacity() {
        return PixelFormat.OPAQUE;
    }
}
