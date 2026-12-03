# 📜 History Pop Quiz 12th Grade

Ứng dụng web tĩnh **100% HTML + CSS + JavaScript thuần (vanilla)** giúp học sinh ôn tập và luyện đề từ **Đề cương ôn tập Lịch sử 12 – Học kỳ 1, năm học 2026–2027 (PTNK)** theo chuẩn chương trình **GDPT 2018** và cấu trúc thi tốt nghiệp **THPT 2025**.

- **GitHub Repository:** https://github.com/benisperfect/History_Pop_Quiz_12th_grade
- **Vercel Production:** Chưa tự động deploy từ môi trường hiện tại (xem hướng dẫn 2 lệnh deploy bên dưới).

---

## ✨ Tính năng nổi bật

1. **Đầy đủ 103 câu hỏi nguyên văn + đáp án & giải thích SGK 2018:**
   - **Phần I – Trắc nghiệm 4 đáp án:** 90 câu (`Câu 1` → `Câu 90`).
   - **Phần II – Trắc nghiệm Đúng/Sai:** 13 câu (`Câu 1` → `Câu 13`), mỗi câu gồm đoạn tư liệu kèm nguồn trích dẫn và 4 nhận định `a, b, c, d`.
2. **Trộn đề thông minh theo Mã đề (Seed):**
   - Số lượng câu cố định (`90 TN` + `13 Đ/S`), trộn ngẫu nhiên thứ tự câu hỏi bằng thuật toán **Fisher–Yates**.
   - Trộn ngẫu nhiên 4 lựa chọn `A/B/C/D` của từng câu trắc nghiệm và gán nhãn lại từ `A`–`D` mà vẫn chấm chính xác theo đáp án gốc.
   - Giữ nguyên thứ tự `a, b, c, d` trong từng câu Đúng/Sai để đảm bảo mạch đọc tư liệu.
   - Kèm badge **Câu gốc #n** và nút **Trộn đề mới** / **Sao chép mã đề** để làm lại đúng một đề bất kỳ.
3. **5 chế độ chơi & luyện thi (phong cách TanStack/Chakra UI + Blooket):**
   - **Classic:** Chơi 1 câu toàn màn hình kiểu Blooket, tính điểm cơ bản + thưởng tốc độ + chuỗi streak 🔥 (`x2`, `x3`...), phím tắt `1–4` / `A–D`.
   - **Gold Quest:** Trả lời đúng được mở 1 trong 3 rương báu ngẫu nhiên (`+vàng`, `x2`, `x3`, bẫy mất vàng...).
   - **Tower of Doom / Survival:** Có 3 mạng ❤️❤️❤️, trả lời sai hoặc hết giờ mất 1 mạng.
   - **Luyện tập:** Không giới hạn thời gian, xem giải thích ngay lập tức; hỗ trợ chuyển qua lại giữa **Danh sách 2 Tab** và **Thẻ Blooket từng câu**.
   - **Thi thử THPT 2025:** Chia 2 Tab riêng (*Phần I – Trắc nghiệm*, *Phần II – Đúng/Sai*), thanh tiến độ riêng, bảng số câu bên phải (hoặc Drawer trên mobile), đánh dấu xem lại, đồng hồ đếm giờ, chấm điểm đúng chuẩn THPT 2025:
     - Phần I: `0,25 điểm / câu` (tối đa `22,50 điểm`).
     - Phần II: đúng `1 ý = 0,1` • `2 ý = 0,25` • `3 ý = 0,5` • `4 ý = 1,0 điểm` (tối đa `13,00 điểm`).
4. **Trang tra cứu & in ấn (`answers.html`):**
   - Liệt kê đủ 103 câu theo đúng thứ tự gốc, có tìm kiếm từ khóa (hỗ trợ cả có dấu và không dấu), bảng đáp án rút gọn bấm để nhảy tới câu, và nút **In đáp án** (`@media print`).
5. **Trải nghiệm hoàn thiện:**
   - Dark mode mặc định kiểu TanStack, nút chuyển Sáng/Tối lưu vào `localStorage`.
   - Lưu tiến độ làm bài và **Bảng xếp hạng Top 10** cục bộ vào `localStorage`.
   - Âm thanh phản hồi tổng hợp bằng **Web Audio API** (có nút tắt tiếng) và pháo hoa **Canvas Confetti**.

---

## 🚀 Cách chạy trực tiếp (Không cần cài đặt)

Vì ứng dụng dùng 100% HTML/CSS/JS thuần và nhúng dữ liệu qua biến toàn cục `window.QUIZ_DATA` trong `data/questions.js`:

1. Tải hoặc clone repo về máy:
   ```bash
   git clone https://github.com/benisperfect/History_Pop_Quiz_12th_grade.git
   cd History_Pop_Quiz_12th_grade
   ```
2. **Mở trực tiếp file `index.html`** bằng trình duyệt (Chrome, Firefox, Edge, Safari) qua giao thức `file://` — chạy ngay lập tức, không cần `npm install` hay build step.

---

## 🌐 Cách deploy lên GitHub Pages & Vercel

### Deploy lên GitHub Pages
1. Vào **Settings → Pages** của repo `History_Pop_Quiz_12th_grade` trên GitHub.
2. Ở mục **Build and deployment → Source**, chọn **Deploy from a branch**.
3. Chọn nhánh `main`, thư mục `/ (root)` rồi bấm **Save**.

### Deploy lên Vercel (Static Site)
Repo đã có sẵn `vercel.json` (`{ "cleanUrls": true }`), không cần build command, output là thư mục gốc:
```bash
npm i -g vercel
vercel login
vercel link --yes --project history-pop-quiz-12th-grade
vercel deploy --prod --yes
vercel git connect
```

---

## 📁 Cấu trúc thư mục

```text
History_Pop_Quiz_12th_grade/
├── vercel.json         # Cấu hình cleanUrls cho Vercel static hosting
├── index.html          # Trang chủ: chọn Blook, bộ câu hỏi, seed & 5 chế độ chơi
├── quiz.html           # Trang làm bài (2 Tab danh sách & màn hình game Blooket)
├── answers.html        # Trang tra cứu & in toàn bộ 103 đáp án theo thứ tự gốc
├── css/
│   └── style.css       # Design system Chakra UI + TanStack + Blooket + @media print
├── js/
│   ├── theme.js        # Quản lý Dark/Light mode (mặc định Dark)
│   └── app.js          # Logic trộn đề, Blooket engine, chấm điểm THPT 2025, SFX, Confetti
├── data/
│   └── questions.js    # Toàn bộ 90 câu Trắc nghiệm + 13 câu Đúng/Sai + đáp án + giải thích
└── README.md
```

---

## ✏️ Cách thêm hoặc sửa câu hỏi trong `data/questions.js`

Mở file `data/questions.js` và chỉnh sửa trực tiếp đối tượng `window.QUIZ_DATA`:

- **Thêm câu Trắc nghiệm vào mảng `multipleChoice`:**
  ```js
  {
    id: "mc-91",
    number: 91,
    question: "Nội dung câu hỏi...",
    options: {
      A: "Lựa chọn A",
      B: "Lựa chọn B",
      C: "Lựa chọn C",
      D: "Lựa chọn D"
    },
    answer: "A",
    explanation: "Giải thích ngắn gọn theo SGK Lịch sử 12."
  }
  ```
- **Thêm câu Đúng/Sai vào mảng `trueFalse`:**
  ```js
  {
    id: "tf-14",
    number: 14,
    intro: "Đọc đoạn tư liệu sau đây:",
    passage: "Nội dung đoạn tư liệu...",
    source: "(Nguồn trích dẫn)",
    statements: [
      { key: "a", text: "Nhận định a...", answer: true, explanation: "Giải thích ý a..." },
      { key: "b", text: "Nhận định b...", answer: false, explanation: "Giải thích ý b..." },
      { key: "c", text: "Nhận định c...", answer: true, explanation: "Giải thích ý c..." },
      { key: "d", text: "Nhận định d...", answer: false, explanation: "Giải thích ý d..." }
    ]
  }
  ```
- Lưu file và tải lại trình duyệt để áp dụng ngay.
