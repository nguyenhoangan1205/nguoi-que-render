# nguoi-que-render

Máy render cho [nguoi-que-video](https://github.com/nguyenhoangan1205/nguoi-que-video) và [lam-phim-ve-tay](https://github.com/nguyenhoangan1205/lam-phim-ve-tay) (phim vẽ tay, xem mục cuối).

1. Ở `nguoi-que-video`, nhánh nào push file `phim/<ten>.json` mới hoặc đã sửa thì workflow **Gửi sang render** tự đóng gói thành phiếu `jobs/<ten>.json` và đẩy sang repo này.
2. Repo này thấy phiếu mới thì tự render (lấy engine, nhân vật, giọng nói đúng commit đã gửi).
3. Xong, video MP4 và bảng phân cảnh PNG nằm ở **Releases**, mỗi lần render một bản (`<ten>-<số>`).

Mọi phim đều được đóng logo **Sống Vui** mờ 30% ở góc trên bên phải (file logo ở [`logo/`](logo)). Phim của `nguoi-que-video` được đóng logo ở bước **ghep**; phim vẽ tay đã có logo sẵn từ app `lam-phim-ve-tay`.

## Phim 3D: render song song

Phim 3D (file phim có `"engine": "3d"`) vẽ bằng CPU nên chậm, khoảng 2,5 giây một khung. Workflow chia phim thành **8 đoạn**, mỗi đoạn render trên một máy riêng cùng lúc. Job **ghep** nối các đoạn với tiếng rồi đăng lên Releases. Cảnh 43 giây mất khoảng 10 phút thay vì gần 1 giờ.

- Đổi số máy: **Actions → Render → Run workflow**, ô "Số máy render song song" (tối đa 20 máy cùng lúc với tài khoản miễn phí).
- Phim 2D nhanh nên vẫn render trọn trên một máy.
- Phiếu gửi từ commit cũ (trước khi `nguoi-que-video` hỗ trợ chia đoạn) tự render trọn trên một máy.

## Phiếu render

```json
{
  "ten": "kinh-kha",
  "nguon": { "repo": "nguyenhoangan1205/nguoi-que-video", "nhanh": "main", "commit": "<sha>" },
  "phim": { "...": "nội dung phim/kinh-kha.json" }
}
```

## Tự gửi phim bằng tay trên GitHub

Có sẵn phiếu mẫu [`mau/demo.json`](mau/demo.json): phim demo "Một ngày đi dạo", khoảng 30 giây, có giọng nói. Phiếu lấy engine ở commit `6cc86b5`, nhánh `claude/upbeat-davinci-i8q4v1` của `nguoi-que-video`. Tải file này về máy để làm thử.

**Bước 0: kiểm tra token.** Vào **Settings → Secrets and variables → Actions** của repo này, xem đã có `RENDER_TOKEN` chưa (cách tạo ở mục "Cài đặt" bên dưới). Thiếu token thì lần chạy báo đỏ "Thiếu secret RENDER_TOKEN".

**Bước 1: tải phiếu lên.**
1. Mở thư mục [`jobs/`](jobs).
2. Bấm **Add file → Upload files**, kéo file phiếu (ví dụ `demo.json`) vào.
3. Bấm **Commit changes**.

**Bước 2: theo dõi.** Tab **Actions** sẽ có lần chạy **Render** mới. Phim ngắn mất khoảng 3–5 phút, phim 3 phút lâu hơn.

**Bước 3: lấy video.** Khi có dấu ✅, mở [Releases](../../releases). Mỗi lần render có một bản `<ten>-<số>` (ví dụ `demo-1`), trong đó:
- `<ten>.mp4`: video, bấm vào là tải về.
- `<ten>-storyboard.png`: bảng phân cảnh.

**Render lại:** tab **Actions → Render → Run workflow**, nhập `jobs/<ten>.json`.

**Sửa phim:** mở `jobs/<ten>.json` trên GitHub, bấm ✏️, sửa trong phần `"phim"` (ví dụ lời thoại ở `"say"`), rồi **Commit changes**. Phim tự render lại.

**Phim mới:** sao chép một phiếu, đổi `"ten"` (cũng là tên file và tên video) và thay nội dung `"phim"`. `"nguon"` chỉ nhánh và commit của `nguoi-que-video` có đủ nhân vật, đạo cụ và file giọng mà phim dùng.

Lần chạy báo lỗi: bấm vào lần chạy đó → job **render** → xem bước có dấu ❌.

## Phim vẽ tay (lam-phim-ve-tay)

Workflow **Render phim vẽ tay** nhận phiếu trong `jobs-ve-tay/<id>.json`:

```json
{
  "ten": "2026-10-22-thu-09",
  "nguon": { "repo": "nguyenhoangan1205/lam-phim-ve-tay", "nhanh": "main", "commit": "<sha>" },
  "du_an": "2026-10-22-thu-09",
  "chay_thu": false,
  "phu_de": true
}
```

- `du_an`: thư mục dự án trong `phim-projects/` của lam-phim-ve-tay (có `project.json`, hình và file giọng `.mp3`).
- `chay_thu: true`: chỉ render 10% đầu (`chay-thu-10.mp4`) để xem thử.
- `phu_de: false`: không in phụ đề, đăng kèm file `.srt`.

Workflow lấy app ở đúng commit, đổi giọng `.mp3` sang `.wav` (`server/chuan_bi_render.py`), chạy server render của app,
thêm hiệu ứng âm thanh nếu dự án có `them_hieu_ung.py`, rồi đăng `<ten-phim>-<ngay>-<thang>.mp4` (ngày render, giờ Việt Nam) lên Releases (`<ten>-<số>`).

Gửi phiếu: ở lam-phim-ve-tay, commit file `phim-projects/<id>/render.json` (vd. `{"chay_thu": false, "phu_de": true}`)
rồi push, workflow **Gửi sang render** bên đó tự viết phiếu sang đây. Hoặc tự tải phiếu lên `jobs-ve-tay/` như phim người que.

## Phim thiên nhiên (thien-nhien-hung-vy)

Workflow **Render thiên nhiên** nhận phiếu trong `jobs-thien-nhien/<ten>.json`:

```json
{
  "ten": "thien-nhien-26-10-15",
  "nguon": { "repo": "nguyenhoangan1205/thien-nhien-hung-vy", "nhanh": "main", "commit": "<sha>" },
  "nguyen_lieu": "nguyen-lieu/thien-nhien-26-10-15",
  "phim": [ { "ten_phim": "mua-rung-26-10", "goi": "mua-rung-26-10.tar.gz", "tieu_de": "Mưa Rừng", "max_mb": 28, "intro_end": 5.0 } ]
}
```

- `thien-nhien-hung-vy` (workflow **Chuẩn bị & gửi render**) tìm cảnh quay, tạo tiếng và nhạc, dựng project Hyperframes,
  đóng mỗi phim thành một gói `.tar.gz`, đẩy các gói lên nhánh tạm `nguyen-lieu/<ten>` của repo này rồi viết phiếu.
- Ở đây, **mỗi phim render trên một máy riêng** cùng lúc, đóng logo Sống Vui (mờ 30%, góc trên phải; hiện sau khi
  tiêu đề mở đầu mờ đi), nén cho vừa `max_mb`, rồi đăng tất cả lên một bản Releases `<ten>-<số>`:
  `<ten-phim>-<ngay>-<thang>.mp4` kèm `<ten-phim>-<ngay>-<thang>-nguon.txt` (tác giả các clip).
- Đăng xong thì nhánh `nguyen-lieu/<ten>` tự bị xoá.
- Ba bước render, đóng logo và nén đều gọi [`tools/render-may.mjs`](tools/render-may.mjs) — đúng script An chạy trên máy,
  nên phim render ở đâu cũng ra như nhau. Bộ render mặc định là **seek2mp4** (nhanh hơn Hyperframes vài lần);
  nếu nó hỏng, workflow tự render lại bằng Hyperframes và ghi một dòng ⚠️ vào tóm tắt lần chạy.
  Muốn ép dùng Hyperframes: **Actions → Render thiên nhiên → Run workflow**, ô "Bộ render".

Caption đăng phim thiên nhiên ở [`caption-thien-nhien.md`](caption-thien-nhien.md) (đọc) và [`dang-bai.json`](dang-bai.json)
(app đăng bài quét; có phim thiên nhiên và phim người que đăng qua `jobs-video/`, mỗi mục trỏ link tải ở Releases; bài ảnh châm ngôn/trend lưu ở `hinh-facebook/` của repo
lam-phim-bang-hinh-anh, nhánh `main`). Mỗi phim có bản dài cho Facebook và bản ngắn cho TikTok / Instagram, giọng tĩnh tâm, sống nhẹ nhàng,
dừng lại để bước tiếp. Nhãn bản chỉ nằm trong ghi chú ẩn `<!-- ban-dai: facebook -->` / `<!-- ban-ngan: tiktok, instagram -->`
và trường `note`, `platforms` của JSON, không viết vào caption.

Để `thien-nhien-hung-vy` tự gửi phiếu, đặt secret `RENDER_TOKEN` ở repo đó (token có quyền Contents: Read and write
trên `nguoi-que-render`).

## Video dựng sẵn (jobs-video)

Video đã dựng xong ở nơi khác (cloud session, máy An) mà chỉ cần đăng lên Releases cho app quét: đẩy file mp4 (đã đóng logo)
lên một nhánh `nguyen-lieu/<ten>`, rồi thêm phiếu `jobs-video/<ten>.json` vào `main`:

```json
{ "ten": "ngay-van-hoa", "tieu_de": "Ngày Văn hóa", "nguyen_lieu": "nguyen-lieu/video-nguoi-que",
  "file": "ngay-van-hoa-26-11.mp4", "ghi_chu": "..." }
```

Workflow **Đăng video có sẵn** tạo bản Releases `<ten>-<số>` cho mỗi phiếu mới, rồi xoá nhánh nguyên liệu.

Muốn thay một video đã đăng (bản sửa), thêm `"thay_release": "<tag cũ>"` vào phiếu: workflow xoá Release cũ (kèm tag) rồi mới đăng bản mới, để app không hiện hai bản trùng tên.

## Render trên máy (tools/render-may.mjs)

Render ngay trên máy, ra đúng kết quả như workflow trên GitHub: render → đóng logo Sống Vui → nén cho vừa dung lượng
→ đặt tên `<ten>-<ngay>-<thang>.mp4` theo giờ Việt Nam. Dùng khi muốn xem thử nhanh, hoặc khi GitHub Actions đang bận.

```bash
node tools/render-may.mjs <thư-mục-project | trang.html> [tuỳ chọn]
```

Bộ render là [seek2mp4](https://github.com/TongDucThanhNam/seek2mp4): nó mở trang trong Chromium, điều khiển đồng hồ ảo
rồi đưa thẳng từng khung hình cho bộ mã hoá, không chụp màn hình từng tấm như cách cũ. Nó nhận thẳng project Hyperframes
(phim thiên nhiên) và bundle Remotion, không phải sửa trang.

**Cần có:** Node.js từ 22.12 và ffmpeg. Lần đầu chạy, script tự cài seek2mp4 vào `tools/.render/` (không đụng tới
phần còn lại của máy) và tải runtime Electron khoảng 160 MB. Kiểm tra máy đủ đồ chưa:

```bash
node tools/render-may.mjs --kiem-tra
```

Thiếu ffmpeg thì cài: Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Linux `sudo apt-get install -y ffmpeg`.

**Ví dụ.** Một phim thiên nhiên, logo hiện sau khi tiêu đề mở đầu mờ đi (giây 5), nén cho vừa 28 MB:

```bash
node tools/render-may.mjs du-an/mua-rung-26-10 --intro 5 --max-mb 28
```

Một trang HTML rời, không đóng logo:

```bash
node tools/render-may.mjs trang.html --rong 1080 --cao 1920 --giay 30 --khong-logo
```

Khung hình và độ dài tự đọc từ `data-width` / `data-height` / `data-duration` trong `index.html`, hoặc từ `render.json`
của gói nếu có; trang không có thì phải tự ghi `--rong --cao --giay`. Xem đủ tuỳ chọn bằng `node tools/render-may.mjs --giup`:
`--logo noi|mo30|khong` (kiểu logo thiên nhiên hay kiểu người que), `--tieng <file.mp3>` (giọng đọc nằm ở file rời),
`--motion-blur <n>` (nhoè chuyển động), `--bo-render hyperframes` (render bằng Hyperframes để so sánh).

**Tốc độ.** Đo trên máy cloud không có GPU (gần giống máy của GitHub Actions), cùng một project 1920x1080, 30 fps, 10 giây:
seek2mp4 **4,2 giây**, Hyperframes **22,9 giây**; hai bản hình gần như giống hệt (SSIM 0,995). Máy Windows có card NVIDIA
còn nhanh hơn nhiều vì khung hình không rời GPU; máy Mac và Linux đi đường CPU như số đo ở trên.

**Lưu ý.** seek2mp4 chạy Chromium **không có lớp cách ly (sandbox)**, tức là trang chạy gần như một chương trình trên máy.
Chỉ render phim của mình, đừng render trang lạ tải từ nơi khác về.

## Cài đặt (một lần)

Cần một token tên `RENDER_TOKEN` đặt ở **cả ba repo** (Settings → Secrets and variables → Actions → New repository secret). Tạo token tại GitHub → Settings → Developer settings → Fine-grained tokens, chọn các repo `nguoi-que-video`, `lam-phim-ve-tay` và `nguoi-que-render`, quyền **Contents: Read and write**.
