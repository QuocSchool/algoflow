# ALGOFLOW — Ứng dụng Web trực quan hóa và so sánh thuật toán

## Cách chạy trên Windows
1. Giải nén file ZIP (hoặc mở thư mục dự án `AlgorithmVisualizer`).
2. Mở thư mục `Frontend`.
3. Nhấp đúp `index.html` để mở trực tiếp bằng Google Chrome hoặc Microsoft Edge.
4. Chọn nhóm thuật toán, giải thuật và nhấn **CHẠY MÔ PHỎNG** (`Space`) hoặc **Tiến một bước** (`→`).

Không cần cài đặt máy chủ hay cơ sở dữ liệu để chạy giao diện Web. (Tùy chọn: nếu muốn tái lập bộ số liệu thực nghiệm quy mô lớn của Chương 3 bằng Node.js, chạy lệnh `node Backend/benchmark.mjs` từ thư mục gốc `AlgorithmVisualizer`.)

## Cấu trúc thư mục dự án
- **`Frontend/`** — Tầng giao diện người dùng (UI, trực quan hóa & hoạt ảnh):
  - `index.html`: Bố cục HUD 3 cột toàn màn hình, thanh điều khiển và hộp thoại Benchmark.
  - `style.css`: Hệ thống Design Tokens 2 giao diện Tối/Sáng (Dark Cyberpunk & Light Clean Lab), kính mờ và kiểu dáng cánh tay robot.
  - `app.js`: Điều khiển mô phỏng, kết xuất biểu đồ cột, hoạt ảnh cánh tay robot 6 pha (WAAPI), Live Code Tracer, Variable Inspector, giao diện Quiz Mode, nhập/xuất tệp và chia sẻ URL.
- **`Backend/`** — Tầng xử lý lõi thuật toán & thực nghiệm (logic thuần, tách biệt hoàn toàn khỏi DOM):
  - `algorithms.js`: Cài đặt 6 thuật toán cốt lõi, bộ phân tích dữ liệu đầu vào, bộ sinh khung hình mô phỏng bất biến (`frames[]`), nhân đo hiệu năng vi giây thuần (`runSortKernel`, `runSearchKernel`, `measureSortRuntime`) và động cơ sinh/chấm câu hỏi Trắc nghiệm tại chỗ (`buildQuizCheckpoints`).
  - `benchmark.mjs`: Kịch bản Node.js chạy thực nghiệm có kiểm soát (PRNG Mulberry32 cố định hạt giống) trên nhiều kích thước mảng và 3 phân bố dữ liệu, xuất kết quả ra `BaoCao/data/`.
- **`BaoCao/`** — Báo cáo đồ án hoàn chỉnh (`.docx`, `.pdf`), biểu đồ, ảnh chụp giao diện (`figures/`) và số liệu thực nghiệm (`data/`).

## Các chức năng chính
- **6 thuật toán cốt lõi:**
  - Sắp xếp: Bubble Sort, Selection Sort, Insertion Sort, Quick Sort.
  - Tìm kiếm: Linear Search, Binary Search (tự động sắp xếp tăng dần trước khi tìm; hỗ trợ nhấp trực tiếp lên cột dữ liệu để chọn giá trị cần tìm; **hỗ trợ tìm và tô sáng đồng thời tất cả các vị trí trùng khớp** khi giá trị cần tìm xuất hiện nhiều lần trong mảng).
- **Thiết kế 2 giao diện Tối / Sáng (Dark Mode Cyberpunk & Light Mode):** Chuyển đổi nhanh bằng nút trên thanh trên cùng hoặc phím `T`:
  - Xanh Teal (`#00F2FE`): Đang so sánh giá trị.
  - Vàng Amber (`#F09819`): Điểm chốt Pivot / vị trí giữa Mid / ứng viên Min.
  - Cam Neon (`#FF512F`): Đang hoán đổi hoặc dịch chuyển vị trí (kèm hoạt ảnh cánh tay robot giàn đôi 6 pha).
  - Xanh Ngọc (`#00FFA3`): Đã cố định hoặc đã tìm thấy mục tiêu.
- **Trắc nghiệm tương tác tại chỗ (Quiz Mode):** Bật bằng nút **Trắc nghiệm** hoặc phím `Q` — mô phỏng tự tạm dừng tại các mốc quyết định của cả 6 thuật toán để người học nhấp chọn trực tiếp lên cột dữ liệu, xem gợi ý, bỏ qua và theo dõi Đúng / Sai / Chuỗi.
- **Bộ sinh ma trận dữ liệu & Nhập/Xuất file:** Nhập mảng tùy chỉnh (tối đa 60 số nguyên), chỉnh số lượng phần tử mẫu, tạo mảng **Ngẫu nhiên**, **Đảo ngược**, **Gần chuẩn**; hỗ trợ nhập dữ liệu từ file `.txt`/`.csv` (chọn file hoặc kéo thả) và xuất mảng kết quả đã sắp xếp ra file `.csv`.
- **Chia sẻ cấu hình qua URL:** Lưu và sao chép nhanh đường dẫn kèm nhóm, thuật toán, mảng dữ liệu, giá trị tìm kiếm và tốc độ mô phỏng để mở lại đúng trạng thái.
- **Điều khiển mô phỏng & Timeline Scrubber:** Chạy/tạm dừng, tiến/lùi từng bước, thanh tua tiến trình trực tiếp, đặt lại và chọn tốc độ `0.5×`, `1×`, `2×`, `4×`.
- **Phím tắt hỗ trợ:** `Space` (Chạy/Tạm dừng), `←` / `→` (Lùi/Tiến từng bước), `R` (Đặt lại), `Q` (Bật/Tắt Trắc nghiệm), `T` (Đổi giao diện Sáng/Tối), `Esc` (Đóng hộp thoại So sánh nhanh).
- **Live Code Tracer & Variable Inspector:** Highlight dòng code thực thi theo thời gian thực cùng bảng theo dõi biến và thống kê số bước, số phép so sánh, số hoán đổi/dịch chuyển.
- **So sánh nhanh (Benchmark Modal):** Chạy thử và đối chiếu hiệu năng 4 thuật toán sắp xếp trên cùng một mảng dữ liệu (hiển thị theo đơn vị micro-giây `µs`).
