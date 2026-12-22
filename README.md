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
  nên phim render ở đâu cũng ra như nhau. Script tự chọn bộ render (phim thiên nhiên là Hyperframes, xem mục
  "Render trên máy") và từ chối phim render ra đen gần hết. Muốn ép một bộ render để thử:
  **Actions → Render thiên nhiên → Run workflow**, ô "Bộ render".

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

**Cần có:** Node.js từ 22.12 và ffmpeg. Kiểm tra máy đủ đồ chưa:

```bash
node tools/render-may.mjs --kiem-tra
```

Thiếu ffmpeg thì cài: Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Linux `sudo apt-get install -y ffmpeg`.

**Ví dụ.** Một phim thiên nhiên, logo hiện sau khi tiêu đề mở đầu mờ đi (giây 5), nén cho vừa 48 MB:

```bash
node tools/render-may.mjs du-an/di-cham-qua-rung-gia-22-12 --intro 5 --max-mb 48
```

Một trang HTML rời, không đóng logo:

```bash
node tools/render-may.mjs trang.html --rong 1080 --cao 1920 --giay 30 --khong-logo
```

Khung hình, độ dài và fps tự đọc từ `data-width` / `data-height` / `data-duration` / `data-fps` ở thẻ mang
`data-composition-id`, hoặc từ `render.json` của gói nếu có; trang không có thì phải tự ghi `--rong --cao --giay --fps`.
Xem đủ tuỳ chọn bằng `node tools/render-may.mjs --giup`.

### Hai bộ render, script tự chọn

| Trang | Bộ render | Vì sao |
| --- | --- | --- |
| Project Hyperframes (phim thiên nhiên) | **Hyperframes** | Đúng bộ render phim được dựng cho |
| Bundle Remotion (phim người que) | **Remotion**, qua `render.yml` | seek2mp4 không mount được, xem dưới |
| Trang tự lo `window.seek(t)` | **seek2mp4** | Nhanh hơn nhiều, xem bảng dưới |

[seek2mp4](https://github.com/TongDucThanhNam/seek2mp4) mở trang trong Chromium, điều khiển đồng hồ ảo rồi đưa thẳng
từng khung hình cho bộ mã hoá, không chụp màn hình từng tấm. Trên trang tự lo `window.seek(t)` nó nhanh hơn hẳn:

| Bộ render | Project 1920x1080, 30 fps, 10 giây, không media |
| --- | --- |
| Hyperframes | 22,9 giây |
| seek2mp4 | 4,2 giây |

**Nhưng seek2mp4 chưa render được phim thiên nhiên.** Thử trên phim thật `di-cham-qua-rung-gia-22-12`: chữ, phông và
hiệu ứng GSAP lên đúng, nhưng thẻ `<video>` chứa footage thì không — phim ra **đen gần hết**, mà seek2mp4 vẫn báo xong.
Phần phát media của project Hyperframes do runtime của Hyperframes lo, seek2mp4 không điều khiển được. Vì vậy:

- Trang Hyperframes mặc định render bằng Hyperframes. Muốn thử seek2mp4 thì `--bo-render seek2mp4`.
- Render xong, script **đếm thời lượng đen**; đen từ 80% phim trở lên thì dừng và báo hỏng, không đăng.
  Phim vốn tối thật thì thêm `--cho-phep-den`.

**Và seek2mp4 cũng chưa render được phim người que.** Engine `nguoi-que-video` là Remotion 4.0.534 (phim 3D dựng
bằng Three.js), mà seek2mp4 có sẵn chế độ `--seek remotion` nên nhìn thì tưởng hợp — tiếng lại càng không lo, vì
`render-film.mjs` đã tách sẵn ra `out/<ten>.aac` rồi mới ghép. Nhưng đóng gói bundle Remotion rồi thử thì seek2mp4
**không mount nổi composition**, cả `Film` lẫn `Film3D`, đều dừng ở `did not mount within 30 s` (nới `--load-timeout`
cũng vô ích, mốc 30 giây này ghi cứng trong seek2mp4). Lý do: sau khi gọi `remotion_setBundleMode`, seek2mp4 chờ
`window.remotion_setFrame` bị thay bằng hàm khác mới coi là đã mount, mà ở Remotion 4.0.534 hàm đó giữ nguyên.
Bundle không sai — seek2mp4 nhận diện theo cách hợp với bản Remotion cũ hơn. Đừng lách bằng cách đụng vào nội bộ
Remotion; chờ seek2mp4 sửa thì hơn. Nên [`render.yml`](.github/workflows/render.yml) giữ nguyên Remotion, phim 3D
vẫn chia 8 máy song song (đo trên máy không GPU: khoảng 1,6 giây một khung).

Lần đầu chạy, script tự cài seek2mp4 vào `tools/.render/` (không đụng tới phần còn lại của máy) và tải runtime Electron
khoảng 160 MB — kể cả khi phim này render bằng Hyperframes. seek2mp4 chạy Chromium **không có lớp cách ly (sandbox)**,
nên chỉ render phim của mình, đừng render trang lạ tải từ nơi khác về.

Trên Windows, repo nằm trong thư mục có dấu cách hay dấu tiếng Việt đều được, nhưng **đừng để dấu `%` trong đường dẫn repo**:
seek2mp4 sẽ dừng ở bước dò GPU (`GPU probe timed out after 60s`) dù máy vẫn có GPU.

## Cài đặt (một lần)

Cần một token tên `RENDER_TOKEN` đặt ở **cả ba repo** (Settings → Secrets and variables → Actions → New repository secret). Tạo token tại GitHub → Settings → Developer settings → Fine-grained tokens, chọn các repo `nguoi-que-video`, `lam-phim-ve-tay` và `nguoi-que-render`, quyền **Contents: Read and write**.
