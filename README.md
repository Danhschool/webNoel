# 🎄 Merry Christmas · Web Noel Đa Mật Khẩu

Trang web thiệp Giáng Sinh tương tác dạng **web tĩnh thuần (HTML5 + CSS3 + Vanilla JS)**, thiết kế theo kiến trúc **mỗi mật khẩu 4 số mở ra một thế giới Noel riêng** (khác chủ đề, hiệu ứng trình diễn, lời chúc và bộ ảnh). Không cần bước build, sẵn sàng triển khai lên **Vercel**.

---

## ✨ Trải Nghiệm Giao Diện Mẫu (Mã mặc định: `2512`)

1. **Màn hình khóa PIN (`Nhập pass nha`)**: Bàn phím số kính mờ trên nền bầu trời đêm tuyết rơi & đồi tuyết trắng, hỗ trợ chạm màn hình lẫn gõ bàn phím.
2. **Cây thông hạt ánh sáng & Bướm dạ quang**: Hàng nghìn hạt ánh sáng hội tụ thành cây thông Noel rực rỡ cùng ngôi sao đỉnh, quà tặng và đàn bướm phát sáng bay lượn.
3. **Thiệp lời chúc hiệu ứng gõ chữ**: Chạm vào cây thông để cây bung tan thành bụi sao, hiện bức thiệp kính xanh ngọc gõ chữ từng ký tự.
4. **Lưới ảnh xếp hình trái tim**: Bấm **Đóng** để hiện lưới ảnh trái tim sắc nét với ảnh trung tâm lớn cùng các ô ảnh phân bổ hài hòa từ `Image/2512/`.
5. **Trình xem ảnh phóng to (Lightbox)**: Chạm vào bất kỳ ảnh nào để xem toàn màn hình, hỗ trợ nút `←` / `→`, vuốt cảm ứng trên điện thoại và phím mũi tên.
6. **Nhạc nền Giáng Sinh Web Audio API**: Tự tổng hợp giai điệu *Jingle Bells* / *Silent Night* kèm hiệu ứng chuông nhẹ và nút bật/tắt âm thanh ở góc.

---

## 🧩 Cách Thêm Mật Khẩu & Giao Diện Mới

1. Tạo thư mục ảnh mới theo mã mật khẩu, ví dụ `Image/1225/` và bỏ ảnh vào đó.
2. Mở `js/profiles.js` và thêm 1 mục mới trong `window.NOEL_PROFILES`:
   ```js
   '1225': {
     id: 'family',
     theme: 'theme-midnight', // Có thể thêm theme CSS mới trong css/style.css
     scene: 'particleTree',   // Hoặc đăng ký scene mới trong window.NOEL_SCENES
     music: 'silentNight',    // 'jingleBells' | 'silentNight'
     treeHint: 'Chạm vào cây thông nhé 🎄',
     letter: {
       title: 'Gửi Gia Đình Thân Yêu',
       body: 'Lời chúc Giáng Sinh của bạn...',
       closeText: 'Đóng'
     },
     gallery: {
       layout: 'heart',
       centerPhoto: 'Image/1225/1.jpg',
       photos: ['Image/1225/1.jpg', 'Image/1225/2.jpg']
     }
   }
   ```
3. Push lên GitHub — Vercel sẽ tự động cập nhật!

---

## 📂 Cấu Trúc Thư Mục

```text
webNoel/
├── index.html                  # Khung HTML chính cho cả 5 giai đoạn
├── css/
│   └── style.css               # Style nền tuyết, bàn phím PIN, thiệp, trái tim ảnh & lightbox
├── js/
│   ├── profiles.js             # Cấu hình các mật khẩu (mặc định: 2512)
│   ├── audio.js                # Bộ tổng hợp nhạc Jingle Bells & Silent Night (Web Audio API)
│   ├── snow-bg.js              # Bầu trời sao, tuyết rơi đa tầng & bướm hạt phát sáng
│   ├── scenes/
│   │   └── particle-tree.js    # Hiệu ứng hạt hội tụ thành cây thông Noel & bung hạt
│   ├── gallery.js              # Lưới ảnh hình trái tim & trình xem Lightbox
│   └── app.js                  # Điều phối trạng thái & chuyển cảnh giữa các giai đoạn
├── Image/
│   └── 2512/                   # Bộ ảnh cho mật khẩu 2512 (1.jpg .. 6.jpg)
├── vercel.json                 # Cấu hình Vercel static + cache + bảo mật
└── README.md                   # Hướng dẫn sử dụng
```
