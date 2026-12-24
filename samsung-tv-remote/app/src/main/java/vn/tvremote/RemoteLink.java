package vn.tvremote;

/** Kênh điều khiển tới một TV. Mọi hàm gọi và callback đều ở main thread. */
interface RemoteLink {
    TvConnection.State state();

    void connect(TvInfo tv);

    void close();

    /** Gửi phím theo tên của Samsung (KEY_...), hoặc ngay sau khi kết nối xong. */
    void sendKey(String key);

    /** Điền chữ vào ô nhập đang mở trên TV. */
    void sendText(String text);

    /** Hỏi TV danh sách ứng dụng đã cài, false nếu không hỏi được. */
    boolean requestApps();
}
