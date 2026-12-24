package vn.tvremote;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.util.AttributeSet;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;

/**
 * Vùng cảm ứng thay cho phím mũi tên: vuốt để di chuyển, chạm để chọn OK.
 * Vuốt dài thì đi nhiều ô, vuốt rồi giữ yên ngón tay thì đi tiếp cùng hướng.
 */
public final class TouchpadView extends View {
    interface Listener {
        /** repeat = true khi phím do giữ ngón tay sinh ra. */
        void onKey(String key, boolean repeat);
    }

    private static final int HOLD_DELAY_MS = 500;
    private static final int HOLD_REPEAT_MS = 150;

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final float density = getResources().getDisplayMetrics().density;
    private final float step = 40 * density;
    private final int slop = ViewConfiguration.get(getContext()).getScaledTouchSlop();

    private Listener listener;
    private int ink = 0xFFFFFFFF;
    private float originX, originY, x, y;
    private boolean touching;
    private boolean cancelled;
    private String lastKey;

    private final Runnable hold = new Runnable() {
        @Override
        public void run() {
            listener.onKey(lastKey, true);
            postDelayed(this, HOLD_REPEAT_MS);
        }
    };

    public TouchpadView(Context context, AttributeSet attrs) {
        super(context, attrs);
        setClickable(true);
    }

    /** Màu chữ gợi ý và mũi tên. */
    void setInk(int color) {
        ink = color;
        invalidate();
    }

    void setListener(Listener listener) {
        this.listener = listener;
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                // Không cho màn hình cuộn khi đang vuốt trên vùng cảm ứng
                getParent().requestDisallowInterceptTouchEvent(true);
                touching = true;
                cancelled = false;
                lastKey = null;
                originX = x = e.getX();
                originY = y = e.getY();
                break;
            case MotionEvent.ACTION_MOVE:
                if (cancelled) return true;
                x = e.getX();
                y = e.getY();
                move();
                break;
            case MotionEvent.ACTION_POINTER_DOWN:
            case MotionEvent.ACTION_CANCEL:
                stop();
                cancelled = true;
                break;
            case MotionEvent.ACTION_UP:
                boolean finished = !cancelled;
                stop();
                if (finished && lastKey == null) {
                    if (distance() > slop) emit(direction());
                    else performClick();
                }
                break;
            default:
        }
        invalidate();
        return true;
    }

    @Override
    public boolean performClick() {
        super.performClick();
        emit("KEY_ENTER");
        return true;
    }

    private void move() {
        while (distance() >= step) {
            String key = direction();
            switch (key) {
                case "KEY_LEFT": originX -= step; originY = y; break;
                case "KEY_RIGHT": originX += step; originY = y; break;
                case "KEY_UP": originY -= step; originX = x; break;
                default: originY += step; originX = x;
            }
            lastKey = key;
            emit(key);
            removeCallbacks(hold);
            postDelayed(hold, HOLD_DELAY_MS);
        }
    }

    private float distance() {
        return Math.max(Math.abs(x - originX), Math.abs(y - originY));
    }

    private String direction() {
        float dx = x - originX;
        float dy = y - originY;
        if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "KEY_LEFT" : "KEY_RIGHT";
        return dy < 0 ? "KEY_UP" : "KEY_DOWN";
    }

    private void emit(String key) {
        performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        listener.onKey(key, false);
    }

    private void stop() {
        touching = false;
        removeCallbacks(hold);
    }

    @Override
    protected void onVisibilityChanged(View changed, int visibility) {
        super.onVisibilityChanged(changed, visibility);
        // Hàm này có thể chạy trong constructor của View, khi hold chưa được tạo
        if (visibility != VISIBLE && hold != null) stop();
    }

    @Override
    protected void onDetachedFromWindow() {
        stop();
        super.onDetachedFromWindow();
    }

    /** Bốn mũi tên mờ ở mép gợi ý hướng vuốt. */
    private void drawArrows(Canvas canvas) {
        paint.setColor((ink & 0x00FFFFFF) | 0x59000000);
        paint.setStrokeWidth(2 * density);
        paint.setStrokeCap(Paint.Cap.ROUND);
        float cx = getWidth() / 2f;
        float cy = getHeight() / 2f;
        float w = 9 * density;
        float h = 5 * density;
        for (int i = 0; i < 4; i++) {
            float edge = (i % 2 == 0 ? cy : cx) - 22 * density;
            canvas.save();
            canvas.rotate(90 * i, cx, cy);
            canvas.drawLine(cx - w, cy - edge + h, cx, cy - edge, paint);
            canvas.drawLine(cx, cy - edge, cx + w, cy - edge + h, paint);
            canvas.restore();
        }
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        if (touching) {
            paint.setColor((ink & 0x00FFFFFF) | 0x40000000);
            canvas.drawCircle(x, y, 36 * density, paint);
            return;
        }
        drawArrows(canvas);
        paint.setColor((ink & 0x00FFFFFF) | 0xB3000000);
        paint.setTextAlign(Paint.Align.CENTER);
        paint.setTextSize(getResources().getDimension(R.dimen.touch_hint));
        String hint = getContext().getString(R.string.touch_hint);
        // Thu nhỏ chữ nếu cỡ chữ hệ thống lớn làm nó chạm mép
        float scale = (getWidth() - 88 * density) / paint.measureText(hint);
        if (scale < 1) paint.setTextSize(paint.getTextSize() * scale);
        canvas.drawText(hint, getWidth() / 2f, getHeight() / 2f, paint);
    }
}
