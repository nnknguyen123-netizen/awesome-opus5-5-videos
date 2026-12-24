package vn.tvremote;

import android.annotation.SuppressLint;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;

import java.io.ByteArrayOutputStream;
import java.util.Arrays;

/** Thu tiếng nói đúng định dạng Google TV cần: PCM 16 bit, một kênh, 8000 Hz. Tự dừng khi nói xong. */
final class VoiceRecorder {
    /** Mọi callback ở luồng thu âm. */
    interface Sink {
        void onAudio(byte[] chunk);

        /** Độ lớn từ 0 đến 100, để vẽ. */
        void onLevel(int level);

        /** Luôn được gọi đúng một lần, sau mẩu âm thanh cuối. */
        void onEnd(boolean ok);
    }

    /** Box không nhận mẩu nhỏ hơn 8 KB, mỗi mẩu là nửa giây. */
    static final int CHUNK = 8 * 1024;
    private static final int RATE = 8000;
    /** 100 ms. */
    private static final int FRAME = RATE / 10 * 2;

    private volatile boolean stopped;

    /** Chỉ gọi khi đã có quyền ghi âm. */
    void start(Sink sink) {
        new Thread(() -> sink.onEnd(record(sink)), "voice").start();
    }

    void stop() {
        stopped = true;
    }

    @SuppressLint("MissingPermission")
    private boolean record(Sink sink) {
        AudioRecord mic = null;
        try {
            int buffer = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT);
            mic = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE, AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT, Math.max(buffer, FRAME * 10));
            if (mic.getState() != AudioRecord.STATE_INITIALIZED) return false;
            mic.startRecording();
            ByteArrayOutputStream pending = new ByteArrayOutputStream();
            SpeechEnd end = new SpeechEnd();
            byte[] frame = new byte[FRAME];
            boolean done = false;
            while (!stopped && !done) {
                int n = mic.read(frame, 0, FRAME);
                if (n <= 0) return false;
                int volume = volume(frame, n);
                sink.onLevel(Math.min(100, volume / 40));
                done = end.add(volume);
                pending.write(frame, 0, n);
                if (pending.size() >= CHUNK) {
                    byte[] all = pending.toByteArray();
                    sink.onAudio(Arrays.copyOf(all, CHUNK));
                    pending.reset();
                    pending.write(all, CHUNK, all.length - CHUNK);
                }
            }
            // copyOf thêm khoảng lặng cho đủ mẩu
            if (pending.size() > 0) sink.onAudio(Arrays.copyOf(pending.toByteArray(), CHUNK));
            return true;
        } catch (RuntimeException e) {
            // Máy không hỗ trợ hoặc ứng dụng khác đang giữ micro
            return false;
        } finally {
            if (mic != null) mic.release();
        }
    }

    private static int volume(byte[] pcm, int length) {
        double sum = 0;
        for (int i = 0; i + 1 < length; i += 2) {
            int v = pcm[i] & 0xFF | pcm[i + 1] << 8;
            sum += (double) v * v;
        }
        return (int) Math.sqrt(sum / Math.max(1, length / 2));
    }

    /** Nhận ra lúc người dùng nói xong, so với tiếng ồn nền. Mỗi lần gọi là 100 ms. */
    static final class SpeechEnd {
        private static final int QUIET_AFTER_SPEECH = 15;
        private static final int NOTHING_SAID = 60;
        private static final int LONGEST = 150;

        private double noise = -1;
        private int frames;
        private int spoken;
        private int quiet;

        /** Trả về true khi nên dừng. */
        boolean add(int volume) {
            frames++;
            // Nền hạ ngay theo chỗ im nhất và chỉ tăng chậm, nên lời nói không bị coi là nền
            noise = noise < 0 || volume < noise ? volume : noise * 1.01;
            if (volume > Math.max(150, noise * 2.5)) {
                spoken++;
                quiet = 0;
            } else {
                quiet++;
            }
            boolean said = spoken >= 3;
            return frames >= LONGEST || (said ? quiet >= QUIET_AFTER_SPEECH : frames >= NOTHING_SAID);
        }
    }
}
