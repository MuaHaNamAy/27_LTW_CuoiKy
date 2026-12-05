# 27_RIPT1306-20261-02_LTW_CuoiKy – Hệ thống thi trắc nghiệm trực tuyến

Bài tập lớn cuối kỳ môn Lập trình Web, lớp học phần RIPT1306-20261-02, nhóm 27.

Giảng viên soạn ngân hàng câu hỏi và tạo đề thi có giờ mở/đóng; thí sinh vào thi, làm bài có đồng hồ đếm ngược và xem kết quả ngay sau khi nộp; giảng viên xem bảng điểm và phổ điểm; admin quản lý tài khoản và môn học.

| Thành viên | Họ tên | MSSV | Phần việc |
|---|---|---|---|
| TV1 | Nguyễn Phú Quý | B25DCCC199 | Đăng ký, đăng nhập, phân quyền; ngân hàng câu hỏi, nhập CSV; lịch sử thi; giao diện chung |
| TV2 | Nguyễn Việt Hoàng | B25DCCC073 | Server; môn học, tài khoản; tạo đề thi; kỳ thi đang mở; bảng điểm, phổ điểm; dữ liệu mẫu (seed) |
| TV3 | Đặng Tuấn Hưng | B25DCCC103 | Vào thi, làm bài (Redux Toolkit), đồng hồ đếm ngược; nộp bài, chấm điểm; trang kết quả |

## Công nghệ

- **client/**: React 18, Vite, React Router 6, Redux Toolkit (phần làm bài), Context API (đăng nhập, giao diện sáng/tối).
- **server/**: Node.js, Express 5, MongoDB (Mongoose), JWT, bcryptjs.

## Cấu trúc thư mục

```
client/                 Giao diện React (Vite)
  src/api/              Hàm gọi API (tự gắn token)
  src/components/       Component dùng chung (Navbar, FormField, Pagination, ...)
  src/context/          AuthContext, ThemeContext
  src/features/         Thành phần theo chức năng (form, khung chọn câu hỏi, biểu đồ, ...)
  src/hooks/            useFetch, useDebounce, useLocalStorage, useCountdown
  src/pages/            Các trang
  src/store/            Redux Toolkit (attemptSlice)
  public/sample-questions.csv   File CSV mẫu để nhập câu hỏi
server/                 API Express
  src/config/           Kết nối MongoDB, đọc biến môi trường
  src/controllers/      Xử lý nghiệp vụ
  src/middlewares/      protect (xác thực JWT), requireRole (phân quyền), xử lý lỗi
  src/models/           User, Subject, Question, Exam, Attempt
  src/routes/           Khai báo route /api/...
  src/scripts/seed.js   Tạo dữ liệu mẫu
```

## Yêu cầu

- Node.js 20 trở lên và npm.
- Một cơ sở dữ liệu MongoDB: MongoDB Atlas (miễn phí) hoặc MongoDB cài trên máy.

## Cài đặt và chạy

### 1. Lấy mã nguồn

```bash
git clone https://github.com/MuaHaNamAy/27_RIPT1306-20261-02_LTW_CuoiKy.git
cd 27_RIPT1306-20261-02_LTW_CuoiKy
```

### 2. Server

```bash
cd server
npm install
cp .env.example .env      # Windows (cmd): copy .env.example .env
```

Mở `server/.env` và điền:

| Biến | Ý nghĩa | Ví dụ |
|---|---|---|
| `PORT` | Cổng chạy server | `5000` |
| `MONGODB_URI` | Chuỗi kết nối MongoDB (Atlas hoặc máy) | `mongodb://127.0.0.1:27017/ltw_thi` |
| `JWT_SECRET` | Chuỗi bí mật để ký token, đặt dài và ngẫu nhiên | `mot-chuoi-rat-dai-va-kho-doan` |
| `JWT_EXPIRES_IN` | Thời hạn token | `1d` |
| `CLIENT_URL` | Địa chỉ client (cho phép CORS) | `http://localhost:5173` |

Tạo dữ liệu mẫu rồi chạy server:

```bash
npm run seed     # chạy một lần để có tài khoản demo và dữ liệu mẫu
npm run dev      # chạy server, tự khởi động lại khi sửa code
```

Server chạy tại `http://localhost:5000`. Kiểm tra nhanh: mở `http://localhost:5000/api/health`, thấy `{"status":"ok"}` là được.

### 3. Client

Mở một terminal khác:

```bash
cd client
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

Khi chạy trên máy, Vite tự chuyển các request `/api` sang server ở cổng 5000 (cấu hình trong `vite.config.js`), nên **không cần** file `client/.env`. Chỉ khi client và server chạy ở hai địa chỉ khác nhau (ví dụ khi triển khai) mới cần tạo `client/.env` với `VITE_API_URL=<địa chỉ server>`.

## Script seed

```bash
cd server
npm run seed
```

Script tạo:

- 3 tài khoản demo (bảng bên dưới).
- 3 môn học: Lập trình Web (LTW), Cơ sở dữ liệu (CSDL), Mạng máy tính (MMT).
- Câu hỏi mẫu đủ 3 mức Dễ / Trung bình / Khó, có cả câu một đáp án và nhiều đáp án đúng.
- 4 đề thi mẫu với giờ mở/đóng tính theo lúc chạy seed, nên lúc nào cũng có đủ 3 trạng thái:

| Mã đề | Môn | Trạng thái sau khi seed |
|---|---|---|
| `DEMO-LTW-01` | Lập trình Web | Đang mở (30 ngày), tối đa 2 lần thi |
| `DEMO-CSDL-01` | Cơ sở dữ liệu | Đang mở (30 ngày) |
| `DEMO-MMT-01` | Mạng máy tính | Sắp mở (3 ngày sau) |
| `DEMO-LTW-00` | Lập trình Web | Đã đóng |

Seed **không xóa dữ liệu cũ** và chạy lại không tạo trùng (tài khoản, môn, câu hỏi, đề đã có thì bỏ qua), nên có thể chạy nhiều lần. Cuối cùng script in ra danh sách tài khoản demo.

## Tài khoản demo

| Vai trò | Email | Mật khẩu | Dùng để thử |
|---|---|---|---|
| Admin | `admin@example.com` | `Admin@123` | Quản lý tài khoản (tạo, đổi vai trò, khóa/mở, xóa) và môn học; xem, sửa mọi câu hỏi |
| Giảng viên | `gv@example.com` | `Lecturer@123` | Ngân hàng câu hỏi, nhập CSV; tạo đề (chọn tay / bốc ngẫu nhiên); xem bảng điểm, phổ điểm |
| Thí sinh | `sv@example.com` | `Student@123` | Xem kỳ thi đang mở, vào thi, làm bài, xem kết quả và lịch sử thi |

Thí sinh mới có thể tự đăng ký ở trang Đăng ký. Tài khoản giảng viên và admin do admin tạo.

## Luồng dùng thử nhanh

1. Đăng nhập **giảng viên** → **Đề thi** → **Tạo đề thi**: chọn môn, chọn tay hoặc nhập số câu Dễ / Trung bình / Khó để bốc ngẫu nhiên, đặt giờ mở/đóng.
2. Đăng nhập **thí sinh** → **Kỳ thi đang mở** → **Vào thi** → làm bài → **Nộp bài** → xem điểm và đáp án. Cũng có thể vào thi bằng mã đề tại `http://localhost:5173/join-exam` (ví dụ mã `DEMO-LTW-01`).
3. Đăng nhập lại **giảng viên** → **Đề thi** → **Kết quả** của đề vừa thi: điểm trung bình, phổ điểm, bảng điểm.
4. Đăng nhập **admin** → **Tài khoản**: khóa tài khoản thí sinh rồi thử đăng nhập lại để thấy bị chặn.

## Nhập câu hỏi từ CSV

Giảng viên vào **Ngân hàng câu hỏi** → **Nhập từ CSV**. File mẫu: `client/public/sample-questions.csv`.

```
content,subject,difficulty,optionA,optionB,optionC,optionD,correct
"Thẻ HTML nào tạo danh sách có thứ tự?","LTW","easy","<ol>","<ul>","<li>","<dl>","A"
```

- `subject`: mã môn (LTW, CSDL, MMT, ...).
- `difficulty`: `easy`, `medium` hoặc `hard`.
- `optionA` … `optionF`: từ 2 đến 6 đáp án.
- `correct`: chữ cái của đáp án đúng; nhiều đáp án đúng thì nối bằng `|`, ví dụ `A|C`.
- Tối đa 200 dòng mỗi lần; dòng lỗi được báo kèm lý do, các dòng hợp lệ vẫn được thêm.
