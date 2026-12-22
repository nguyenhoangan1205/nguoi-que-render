#!/usr/bin/env node
// Render phim trên máy An (Windows, macOS hoặc Linux) bằng seek2mp4, ra đúng kết quả như workflow trên GitHub:
// render -> đóng logo Sống Vui -> nén cho vừa dung lượng -> đặt tên <ten>-<ngay>-<thang>.mp4 (giờ Việt Nam).
//
//   node tools/render-may.mjs <thư-mục-project | trang.html> [tuỳ chọn]
//
// Chỉ cần Node.js 22.12 trở lên và ffmpeg. Lần đầu chạy, script tự cài seek2mp4 vào tools/.render/
// và tải runtime Electron (khoảng 160 MB, một lần). Xem đủ tuỳ chọn: node tools/render-may.mjs --giup

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";

const THU_MUC_SCRIPT = dirname(fileURLToPath(import.meta.url));
const GOC_REPO = resolve(THU_MUC_SCRIPT, "..");
const THU_MUC_CAI = join(THU_MUC_SCRIPT, ".render");
const BAN_SEEK2MP4 = "seek2mp4@^0.2";
const LA_WINDOWS = process.platform === "win32";

// ---------------------------------------------------------------- tiện ích

const mau = { do: "\x1b[31m", vang: "\x1b[33m", xanh: "\x1b[32m", mo: "\x1b[2m", het: "\x1b[0m" };
const noi = (s) => console.log(s);
const buoc = (s) => console.log(`\n${mau.xanh}==>${mau.het} ${s}`);
const nhe = (s) => console.log(`${mau.mo}    ${s}${mau.het}`);
const canhBao = (s) => console.log(`${mau.vang}    Lưu ý:${mau.het} ${s}`);

function thoat(thongBao, goiY) {
  console.error(`\n${mau.do}Lỗi:${mau.het} ${thongBao}`);
  if (goiY) console.error(`${mau.mo}${goiY}${mau.het}`);
  process.exit(1);
}

// Chạy một lệnh, in thẳng ra màn hình. Không qua shell nên đường dẫn có dấu cách vẫn chạy đúng trên Windows.
function chay(lenh, thamSo, { imLang = false, batLoi = true, thuMuc } = {}) {
  const kq = spawnSync(lenh, thamSo, {
    stdio: imLang ? ["ignore", "pipe", "pipe"] : "inherit",
    cwd: thuMuc,
    encoding: "utf8",
  });
  if (kq.error && kq.error.code === "ENOENT") {
    if (!batLoi) return { ma: 127, ra: "" };
    thoat(`không tìm thấy lệnh "${lenh}" trên máy này.`);
  }
  if (batLoi && kq.status !== 0) {
    if (imLang) console.error((kq.stdout || "") + (kq.stderr || ""));
    thoat(`lệnh "${lenh}" dừng với mã ${kq.status}.`);
  }
  return {
    ma: kq.status,
    ra: (kq.stdout || "") + (kq.stderr || ""),
    raChuan: kq.stdout || "",
    raLoi: kq.stderr || "",
  };
}

function giay(t0) {
  return `${((Date.now() - t0) / 1000).toFixed(1)}s`;
}

function soMb(duongDan) {
  return statSync(duongDan).size / 1048576;
}

// Ngày tháng theo giờ Việt Nam, dạng "26-11" — giống workflow đặt tên phim.
function ngayThangVN() {
  const p = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
  }).formatToParts(new Date());
  const lay = (t) => p.find((x) => x.type === t).value;
  return `${lay("day")}-${lay("month")}`;
}

// ---------------------------------------------------------------- đọc tham số

function docThamSo(argv) {
  const t = {
    nguon: null,
    ten: null,
    ra: null,
    fps: null,
    rong: null,
    cao: null,
    giay: null,
    maxMb: null,
    logo: "noi", // noi | mo30 | khong
    intro: 0,
    crf: 20,
    motionBlur: 1,
    boRender: "seek2mp4", // seek2mp4 | hyperframes
    themNgay: true,
    tieng: "auto", // auto | none | <đường dẫn file tiếng>
    setupLai: false,
    chiKiemTra: false,
  };
  const so = (v, ten) => {
    const n = Number(v);
    if (!Number.isFinite(n)) thoat(`${ten} phải là số, nhận được "${v}".`);
    return n;
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const tiep = () => {
      const v = argv[++i];
      if (v === undefined) thoat(`thiếu giá trị sau ${a}.`);
      return v;
    };
    switch (a) {
      case "--giup": case "-h": case "--help": inHuongDan(); process.exit(0); break;
      case "--ten": t.ten = tiep(); break;
      case "--ra": t.ra = tiep(); break;
      case "--fps": t.fps = so(tiep(), "--fps"); break;
      case "--rong": t.rong = so(tiep(), "--rong"); break;
      case "--cao": t.cao = so(tiep(), "--cao"); break;
      case "--giay": t.giay = so(tiep(), "--giay"); break;
      case "--max-mb": t.maxMb = so(tiep(), "--max-mb"); break;
      case "--logo": t.logo = tiep(); break;
      case "--khong-logo": t.logo = "khong"; break;
      case "--intro": t.intro = so(tiep(), "--intro"); break;
      case "--crf": t.crf = so(tiep(), "--crf"); break;
      case "--motion-blur": t.motionBlur = so(tiep(), "--motion-blur"); break;
      case "--bo-render": t.boRender = tiep(); break;
      case "--tieng": t.tieng = tiep(); break;
      case "--khong-ngay": t.themNgay = false; break;
      case "--setup-lai": t.setupLai = true; break;
      case "--kiem-tra": t.chiKiemTra = true; break;
      default:
        if (a.startsWith("-")) thoat(`không hiểu tuỳ chọn "${a}".`, "Xem: node tools/render-may.mjs --giup");
        if (t.nguon) thoat(`chỉ nhận một nguồn, đã có "${t.nguon}" rồi lại gặp "${a}".`);
        t.nguon = a;
    }
  }
  if (!["noi", "mo30", "khong"].includes(t.logo)) thoat(`--logo chỉ nhận noi, mo30 hoặc khong (nhận "${t.logo}").`);
  if (!["seek2mp4", "hyperframes"].includes(t.boRender)) thoat(`--bo-render chỉ nhận seek2mp4 hoặc hyperframes.`);
  return t;
}

function inHuongDan() {
  noi(`
Render phim trên máy, ra đúng kết quả như workflow trên GitHub.

  node tools/render-may.mjs <thư-mục-project | trang.html> [tuỳ chọn]

Nguồn:
  Thư mục project Hyperframes (có index.html), hoặc thẳng một file .html có window.seek(t).

Tuỳ chọn:
  --ten <ten>         Tên phim, cũng là tên file (mặc định: tên thư mục nguồn)
  --ra <thư mục>      Nơi lưu phim (mặc định: ./ra-phim)
  --rong --cao --giay Ghi đè khung hình và độ dài (mặc định đọc từ data-* trong index.html)
  --fps <n>           Số khung một giây (mặc định: đọc render.json, không có thì 30)
  --max-mb <n>        Nén cho vừa dung lượng này (như phiếu thiên nhiên)
  --logo noi|mo30|khong  Kiểu logo Sống Vui (mặc định noi = như phim thiên nhiên)
                      noi: 85% kèm bóng mờ   mo30: mờ 30% như phim người que
  --intro <giây>      Logo hiện dần sau giây này, để không đè tiêu đề mở đầu (chỉ với --logo noi)
  --tieng auto|none|<file>  Tiếng cho phim: auto lấy tiếng trong trang, hoặc chỉ đường dẫn .mp3/.wav
  --motion-blur <n>   Số mẫu nhoè chuyển động mỗi khung, 1-16 (mặc định 1 = tắt)
  --crf <n>           Mức nén khi render, nhỏ hơn thì nét hơn (mặc định 20)
  --bo-render <ten>   seek2mp4 (mặc định) hoặc hyperframes để so sánh
  --khong-ngay        Không thêm -<ngay>-<thang> vào tên file
  --kiem-tra          Chỉ kiểm tra máy đã đủ đồ chưa rồi thoát
  --setup-lai         Chạy lại bước kiểm tra của seek2mp4

Ví dụ:
  node tools/render-may.mjs du-an/mua-rung-26-10 --max-mb 28 --intro 5
  node tools/render-may.mjs trang.html --rong 1080 --cao 1920 --giay 30 --khong-logo
`);
}

// ---------------------------------------------------------------- kiểm tra máy

function kiemTraNode() {
  const [chinh, phu] = process.versions.node.split(".").map(Number);
  if (chinh < 22 || (chinh === 22 && phu < 12)) {
    thoat(
      `seek2mp4 cần Node.js 22.12 trở lên, máy này đang dùng ${process.versions.node}.`,
      "Tải bản mới ở https://nodejs.org (chọn bản LTS)."
    );
  }
  nhe(`Node.js ${process.versions.node}`);
}

function kiemTraFfmpeg() {
  const kq = chay("ffmpeg", ["-version"], { imLang: true, batLoi: false });
  if (kq.ma !== 0) {
    thoat(
      "không gọi được ffmpeg.",
      LA_WINDOWS
        ? 'Cài bằng: winget install Gyan.FFmpeg  (mở lại cửa sổ dòng lệnh sau khi cài).'
        : process.platform === "darwin"
          ? "Cài bằng: brew install ffmpeg"
          : "Cài bằng: sudo apt-get install -y ffmpeg"
    );
  }
  nhe(kq.ra.split("\n")[0].replace("ffmpeg version ", "ffmpeg "));
}

// Cài seek2mp4 vào tools/.render/ (không đụng tới máy), rồi trả về đường dẫn file cli.js.
function chuanBiSeek2mp4(setupLai) {
  const cli = join(THU_MUC_CAI, "node_modules", "seek2mp4", "dist", "cli.js");
  if (!existsSync(cli)) {
    buoc("Cài seek2mp4 (lần đầu)");
    mkdirSync(THU_MUC_CAI, { recursive: true });
    const pkg = join(THU_MUC_CAI, "package.json");
    if (!existsSync(pkg)) writeFileSync(pkg, JSON.stringify({ name: "render-may", private: true }, null, 2) + "\n");
    chay(LA_WINDOWS ? "npm.cmd" : "npm", ["install", BAN_SEEK2MP4, "--no-audit", "--no-fund"], { thuMuc: THU_MUC_CAI });
    if (!existsSync(cli)) thoat("cài seek2mp4 xong mà không thấy file cli.js.");
  }
  const dauSetup = join(THU_MUC_CAI, ".setup-xong");
  if (setupLai || !existsSync(dauSetup)) {
    buoc("Kiểm tra máy bằng seek2mp4 setup (lần đầu tải runtime Electron, khoảng 160 MB)");
    const kq = chay(process.execPath, [cli, "setup", "--json"], { imLang: true, batLoi: false });
    // seek2mp4 in tiến trình tải ra luồng lỗi, chỉ luồng chuẩn mới là JSON.
    const dau = kq.raChuan.indexOf("{");
    const cuoi = kq.raChuan.lastIndexOf("}");
    let bao;
    try {
      bao = JSON.parse(kq.raChuan.slice(dau, cuoi + 1));
    } catch {
      console.error(kq.ra);
      thoat("seek2mp4 setup không chạy xong.");
    }
    for (const c of bao.checks || []) {
      const dau = c.status === "ok" ? "  ok  " : c.status === "warn" ? " lưu ý" : " hỏng ";
      nhe(`[${dau}] ${c.id}: ${c.summary}`);
      if (c.status !== "ok" && c.detail) nhe(`         ${c.detail.split("\n")[0]}`);
    }
    if (!bao.ok) thoat("máy chưa render được, xem các dòng hỏng ở trên.");
    writeFileSync(dauSetup, new Date().toISOString() + "\n");
  }
  return cli;
}

// ---------------------------------------------------------------- đọc thông số phim

// Lấy data-width / data-height / data-duration ở thẻ gốc của composition Hyperframes.
function docThongSoTrang(duongDanHtml) {
  const html = readFileSync(duongDanHtml, "utf8");
  const lay = (ten) => {
    const m = html.match(new RegExp(`data-${ten}\\s*=\\s*["']([^"']+)["']`, "i"));
    return m ? Number(m[1]) : null;
  };
  return { rong: lay("width"), cao: lay("height"), giay: lay("duration") };
}

// render.json của gói thiên nhiên có thể ghi fps / kích thước — đọc được thì dùng, không có thì thôi.
function docRenderJson(thuMuc) {
  const p = join(thuMuc, "render.json");
  if (!existsSync(p)) return {};
  try {
    const j = JSON.parse(readFileSync(p, "utf8"));
    return {
      fps: Number(j.fps ?? j.frameRate ?? j.khung_hinh) || null,
      rong: Number(j.width ?? j.rong) || null,
      cao: Number(j.height ?? j.cao) || null,
      giay: Number(j.duration ?? j.giay) || null,
    };
  } catch {
    canhBao(`đọc không được ${p}, bỏ qua.`);
    return {};
  }
}

// ---------------------------------------------------------------- các bước render

function render(cli, t, vao, raTam) {
  const thamSo = [
    cli, "render", vao,
    "-o", raTam,
    "--width", String(t.rong),
    "--height", String(t.cao),
    "--fps", String(t.fps),
    "--duration", String(t.giay),
    "--crf", String(t.crf),
  ];
  if (t.motionBlur > 1) thamSo.push("--subframes", String(t.motionBlur));
  if (t.tieng !== "none") thamSo.push("--audio", t.tieng);
  chay(process.execPath, thamSo);
}

function renderHyperframes(thuMucProject, raTam, crf) {
  chay(LA_WINDOWS ? "npx.cmd" : "npx", ["-y", "hyperframes", "render", thuMucProject, "-o", raTam, "-q", "delivery", "--crf", String(crf)]);
}

function khungHinh(duongDan) {
  const kq = chay("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", duongDan], { imLang: true });
  const [w, h] = kq.ra.trim().split(",").map(Number);
  return { w, h };
}

function doDai(duongDan) {
  const kq = chay("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", duongDan], { imLang: true });
  return Number(kq.ra.trim());
}

// Đóng logo Sống Vui đúng như workflow: góc trên phải, rộng 1/5 cạnh ngắn, cách mép 1/25.
function dongLogo(vao, ra, kieu, intro) {
  const logo = join(GOC_REPO, "logo", "logo-song-vui.png");
  if (!existsSync(logo)) thoat(`không thấy file logo ${logo}.`, "Chạy script này từ bản sao repo nguoi-que-render.");
  const { w, h } = khungHinh(vao);
  const m = Math.min(w, h);
  const lw = Math.floor(m / 5 / 2) * 2;
  const pad = Math.floor(m / 25);
  let loc;
  // --loop 1 biến ảnh thành luồng vô tận: chỉ dùng được với bộ lọc có shortest=1, nếu không ffmpeg chạy mãi.
  const lapLogo = kieu !== "mo30";
  if (kieu === "mo30") {
    // Phim người que: logo mờ 30%, không bóng.
    loc = `[1:v]scale=${lw}:-1,format=rgba,colorchannelmixer=aa=0.3[l];[0:v][l]overlay=x=W-w-${pad}:y=${pad}[v]`;
  } else {
    // Phim thiên nhiên: logo rõ 85% kèm bóng mờ để nổi trên nền sáng, hiện dần sau giây `intro`.
    const off = Math.floor(m / 360) + 1;
    const sh = Math.floor(m / 300) + 1;
    loc =
      `[1:v]scale=${lw}:-1,format=rgba,fade=t=in:st=${intro}:d=0.8:alpha=1,split[a][b];` +
      `[a]colorchannelmixer=rr=0:gg=0:bb=0:aa=0.55,gblur=sigma=${sh}[s];` +
      `[b]colorchannelmixer=aa=0.85[l];` +
      `[0:v][s]overlay=x=W-w-${pad}+${off}:y=${pad}+${off}:shortest=1[t];` +
      `[t][l]overlay=x=W-w-${pad}:y=${pad}:shortest=1,format=yuv420p[v]`;
  }
  chay("ffmpeg", [
    "-y", "-v", "error", "-i", vao, ...(lapLogo ? ["-loop", "1"] : []), "-i", logo,
    "-filter_complex", loc,
    "-map", "[v]", "-map", "0:a?",
    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
    "-c:a", "copy", "-movflags", "+faststart", ra,
  ]);
}

// Nén hai lượt cho vừa dung lượng, đúng cách workflow làm (chỉ áp -pass cho luồng hình).
function nenVuaDungLuong(vao, ra, maxMb, thuMucTam) {
  const dai = doDai(vao);
  const kbps = Math.floor((maxMb * 8 * 1024 * 0.96) / dai - 128);
  if (kbps <= 0) thoat(`phim dài ${dai.toFixed(1)}s không thể nén xuống ${maxMb} MB.`);
  nhe(`nén xuống ${maxMb} MB (hình ${kbps} kbps)`);
  const nhatKy = join(thuMucTam, "pass");
  const rong = LA_WINDOWS ? "NUL" : "/dev/null";
  chay("ffmpeg", ["-y", "-v", "error", "-i", vao, "-c:v", "libx264", "-preset", "slow", "-b:v", `${kbps}k`,
    "-pass:v", "1", "-passlogfile:v", nhatKy, "-an", "-f", "mp4", rong]);
  chay("ffmpeg", ["-y", "-v", "error", "-i", vao, "-c:v", "libx264", "-preset", "slow", "-b:v", `${kbps}k`,
    "-pass:v", "2", "-passlogfile:v", nhatKy, "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
    "-movflags", "+faststart", ra]);
  for (const f of [`${nhatKy}-0.log`, `${nhatKy}-0.log.mbtree`]) rmSync(f, { force: true });
}

// ---------------------------------------------------------------- chạy

function main() {
  const t = docThamSo(process.argv);

  buoc("Kiểm tra máy");
  kiemTraNode();
  kiemTraFfmpeg();
  const cli = t.boRender === "seek2mp4" ? chuanBiSeek2mp4(t.setupLai) : null;
  if (t.chiKiemTra) {
    noi(`\n${mau.xanh}Máy đủ đồ để render.${mau.het}`);
    return;
  }

  if (!t.nguon) thoat("thiếu nguồn: thư mục project hoặc file .html.", "Xem: node tools/render-may.mjs --giup");
  const nguon = resolve(t.nguon);
  if (!existsSync(nguon)) thoat(`không thấy "${nguon}".`);
  const laThuMuc = statSync(nguon).isDirectory();
  const vao = laThuMuc ? join(nguon, "index.html") : nguon;
  if (!existsSync(vao)) thoat(`không thấy index.html trong "${nguon}".`);
  const thuMucProject = laThuMuc ? nguon : dirname(nguon);

  // Thông số: tuỳ chọn trên dòng lệnh > render.json > data-* trong index.html > mặc định.
  const tuJson = laThuMuc ? docRenderJson(nguon) : {};
  const tuTrang = docThongSoTrang(vao);
  t.rong ??= tuJson.rong ?? tuTrang.rong;
  t.cao ??= tuJson.cao ?? tuTrang.cao;
  t.giay ??= tuJson.giay ?? tuTrang.giay;
  t.fps ??= tuJson.fps ?? 30;
  for (const [ten, giaTri, co] of [["--rong", t.rong, "chiều rộng"], ["--cao", t.cao, "chiều cao"], ["--giay", t.giay, "độ dài"]]) {
    if (!giaTri) thoat(`không đọc được ${co} của phim.`, `Trang không có data-* nên phải tự ghi, ví dụ ${ten} 1080.`);
  }
  t.ten ??= laThuMuc ? basename(nguon) : basename(nguon, extname(nguon));

  const thuMucRa = resolve(t.ra ?? join(process.cwd(), "ra-phim"));
  mkdirSync(thuMucRa, { recursive: true });
  const tenFile = t.themNgay ? `${t.ten}-${ngayThangVN()}.mp4` : `${t.ten}.mp4`;
  const ketQua = join(thuMucRa, tenFile);
  const tam = join(thuMucRa, `.tam-${t.ten}`);
  mkdirSync(tam, { recursive: true });

  noi("");
  nhe(`phim    ${t.ten}`);
  nhe(`nguồn   ${vao}`);
  nhe(`khung   ${t.rong}x${t.cao} · ${t.fps} fps · ${t.giay}s${t.motionBlur > 1 ? ` · nhoè ${t.motionBlur} mẫu` : ""}`);
  nhe(`logo    ${t.logo === "khong" ? "không đóng" : t.logo === "mo30" ? "mờ 30% (người que)" : `rõ kèm bóng, hiện từ giây ${t.intro}`}`);
  nhe(`ra      ${ketQua}`);

  const t0 = Date.now();
  const thoFile = join(tam, "tho.mp4");

  buoc(`Render bằng ${t.boRender}`);
  const t1 = Date.now();
  if (t.boRender === "seek2mp4") render(cli, t, vao, thoFile);
  else renderHyperframes(thuMucProject, thoFile, t.crf);
  nhe(`xong trong ${giay(t1)} (${(t.giay * t.fps / ((Date.now() - t1) / 1000)).toFixed(1)} khung/giây)`);

  let hienTai = thoFile;
  if (t.logo !== "khong") {
    buoc("Đóng logo Sống Vui");
    const t2 = Date.now();
    const coLogo = join(tam, "logo.mp4");
    dongLogo(hienTai, coLogo, t.logo, t.intro);
    hienTai = coLogo;
    nhe(`xong trong ${giay(t2)}`);
  }

  if (t.maxMb) {
    buoc("Nén cho vừa dung lượng");
    if (soMb(hienTai) <= t.maxMb) {
      nhe(`đang ${soMb(hienTai).toFixed(1)} MB, đã vừa ${t.maxMb} MB rồi, không nén.`);
    } else {
      const t3 = Date.now();
      const nho = join(tam, "nho.mp4");
      nenVuaDungLuong(hienTai, nho, t.maxMb, tam);
      hienTai = nho;
      nhe(`xong trong ${giay(t3)}`);
    }
  }

  renameSync(hienTai, ketQua);
  rmSync(tam, { recursive: true, force: true });

  const coTieng = chay("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_name", "-of", "csv=p=0", ketQua], { imLang: true }).ra.trim();
  noi(`\n${mau.xanh}Xong sau ${giay(t0)}${mau.het}`);
  noi(`  ${ketQua}`);
  noi(`  ${soMb(ketQua).toFixed(1)} MB · ${doDai(ketQua).toFixed(1)}s · ${coTieng ? `tiếng ${coTieng}` : `${mau.vang}không có tiếng${mau.het}`}`);
  if (!coTieng && t.tieng === "auto") {
    canhBao("phim không có tiếng. Nếu giọng đọc nằm ở file rời, thêm: --tieng <đường dẫn .mp3>");
  }
}

main();
