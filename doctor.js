/* doctor.js — Tab 4 "Khám Bệnh Kênh & Giải Pháp" (dùng chung cho bản điện thoại và bản web).
   Không kết nối tài khoản YouTube: chỉ dùng số anh tự nhập + ảnh chụp anh tự gửi sang Claude.
   Cùng bộ quy tắc với doctor.py của bản máy tính. */
(function(){
function names(){
  let n=null; try{ n=JSON.parse(localStorage.getItem("joh_names")||"null"); }catch(e){}
  n = n || window.JOH_NAMES || {};
  return {niche1: n.niche1 || "Kênh 1", niche2: n.niche2 || "Kênh 2"};
}
const chLabels = () => { const n=names(); return {
  ch1: `${n.niche1} (Kinh doanh – ảnh bìa sáng washi)`,
  ch2: `${n.niche2} (Văn hóa/Giao thoa – nền sáng washi)` }; };
const TYPES = {long:"Video dài (10–16 phút)", short:"Shorts (< 60 giây)"};
const RULES_T = {
  ch1: [
    "__N1__: phim tài liệu lịch sử kinh doanh Nhật kiểu NHK, khán giả Nhật 55+ chiếm khoảng 75–92%, xem nhiều trên TV/PC buổi tối.",
    "Ảnh bìa BẮT BUỘC sáng nền washi #F5F0E6, chữ Mincho đậm; CẤM nền tối, CẤM hộp đen bên trái; KHÔNG chạy A/B (Test & Compare).",
    "Ảnh bìa anh đã tự thay thì giữ nguyên, không đề xuất thay lại trừ khi anh tự hỏi.",
    "Tiêu đề 24–30 ký tự (tuyệt đối ≤32), từ khóa chính (công ty/nhân vật/sự kiện) trong 15 ký tự đầu, không 【】 ở cuối.",
    "Video dài đăng 16:30 giờ VN (18:30 JST). Mục tiêu giữ chân ≥70% ở mốc 0:30; không chào kênh ở mở đầu; re-hook mỗi 2,5–3 phút.",
    "Không sửa tiêu đề/ảnh bìa trước 48 giờ; chỉ đổi bao bì khi đã ≥500 lượt hiển thị mà CTR vẫn thấp; mỗi lần chỉ đổi 1 thứ.",
    "Không tự xem/thích/bình luận từ IP Việt Nam."
  ],
  ch2: [
    "__N2__: lịch sử văn hóa, giao thoa Nhật Bản với thế giới/Việt Nam, kể theo góc nhìn người Nhật, khán giả Nhật 40–65+.",
    "Nhận diện sáng: nền washi #F5F0E6, mực #22201E, xanh chàm #2B4162, triện đỏ #B83B2A, font Mincho.",
    "Video dài ~10 phút, đăng 19:00 JST (17:00 giờ VN).",
    "Tiêu đề dưới 30 ký tự, từ khóa chính trong 15 ký tự đầu.",
    "Không sửa tiêu đề/ảnh bìa trước 48 giờ; không tự xem/thích/bình luận từ IP Việt Nam."
  ]
};
const rulesFor = ch => (RULES_T[ch]||[]).map(r=>r.replace("__N1__","Kênh "+names().niche1).replace("__N2__","Kênh "+names().niche2));
const LV = {green:"🟢 TỐT", yellow:"🟡 THEO DÕI", red:"🔴 CẦN SỬA"}; // dùng trong prompt copy sang Claude
const LVT = {green:"TỐT", yellow:"THEO DÕI", red:"CẦN SỬA"}; // nhãn trên giao diện
const IC = n => (typeof window!=="undefined" && window.ic) ? window.ic(n) : "";
const FIELDS = ["channel","content_type","video_title","hours","impressions","ctr","views","avd_min","avd_s","stayed_pct",
  "src_suggested","src_browse","src_search","dev_mobile","dev_tv","dev_pc","geo_jp","geo_vn"];

const f = x => (x===null || x===undefined || x==="" || isNaN(+x)) ? null : +x;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const vnNum = x => Math.round(x).toLocaleString("de-DE");
const fmtAvd = s => s==null ? "—" : `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;

function diagnose(d){
  const out=[], type=d.content_type||"long", hours=f(d.hours), imp=f(d.impressions), ctr=f(d.ctr), views=f(d.views),
    avd=f(d.avd_sec), stayed=f(d.stayed_pct), tv=f(d.dev_tv), pc=f(d.dev_pc), vn=f(d.geo_vn), avdMin = avd==null?null:avd/60;
  if(hours!=null && hours<48 && imp!=null && imp<200 && ctr!=null && ctr>=5 && avdMin!=null && avdMin>=5)
    out.push({level:"green", rule:"Quy tắc 1 · Giai đoạn dò tệp (<48h)", title:"Thuật toán đang dò đúng tệp khán giả xem lâu",
      advice:"TUYỆT ĐỐI KHÔNG SỬA tiêu đề hay ảnh bìa. Hãy đợi video đi qua khung giờ vàng buổi tối Nhật Bản (17:00–21:00 giờ VN / 19:00–23:00 giờ Nhật)."});
  if(imp!=null && imp>=500 && ctr!=null && ctr<3.5)
    out.push({level:"red", rule:"Quy tắc 2 · Bệnh đóng gói (CTR thấp)", title:`CTR ${ctr.toFixed(1)}% trên ${vnNum(imp)} lượt hiển thị: bệnh ở Ảnh bìa hoặc Tiêu đề`,
      advice:"Kiểm tra ngay: (1) Chữ trên ảnh bìa có bị nhỏ hoặc quá tối khi xem trên TV/điện thoại không? (2) Tiêu đề tiếng Nhật có dài quá 30 ký tự khiến từ khóa chính bị cắt mất không? Giữ đúng quy chuẩn ảnh bìa sáng washi của kênh, không quay lại nền tối, không chạy A/B; mỗi lần chỉ đổi 1 thứ rồi đo lại sau 48 giờ."});
  if(ctr!=null && ctr>=4.5){
    if(type==="long" && avdMin!=null && avdMin<2)
      out.push({level:"red", rule:"Quy tắc 3 · Bệnh nội dung (giữ chân kém)", title:`CTR tốt (${ctr.toFixed(1)}%) nhưng xem trung bình chỉ ${fmtAvd(avd)}`,
        advice:"Khán giả bị thu hút bởi ảnh bìa nhưng thoát sớm. Cần tối ưu lại 30 giây đầu tiên (Hook) và đặt các điểm khơi gợi tò mò (Re-hook) mỗi 2,5–3 phút."});
    if(type==="short" && stayed!=null && stayed<40)
      out.push({level:"red", rule:"Quy tắc 3 · Bệnh nội dung (giữ chân kém)", title:`Tỷ lệ ở lại xem chỉ ${stayed.toFixed(0)}%`,
        advice:"Khán giả lướt qua ngay. Cần tối ưu lại 1–2 giây đầu (Hook) của Short: câu sốc hoặc hình ảnh mạnh nhất phải xuất hiện ngay khung đầu."});
  }
  if(tv!=null || pc!=null){ const big=(tv||0)+(pc||0);
    if(big>30) out.push({level:"green", rule:"Quy tắc 4 · Chất lượng tệp khán giả Nhật 55+", title:`TV + Máy tính = ${big.toFixed(0)}%`,
      advice:"Tệp khán giả rất chất lượng (người Nhật lớn tuổi xem buổi tối, giữ chân cao, RPM tốt)."}); }
  if(vn!=null && vn>15)
    out.push({level:"red", rule:"Quy tắc 4 · Nhiễm IP Việt Nam", title:`${vn.toFixed(0)}% lượt xem đến từ Việt Nam`,
      advice:"Cảnh báo nhiễm IP Việt Nam! Dừng ngay việc mở xem hoặc bình luận từ Việt Nam để thuật toán không phân phối nhầm tệp."});
  if(type==="short" && hours!=null && hours<12 && views!=null && views===0)
    out.push({level:"yellow", rule:"Quy tắc 5 · Shorts 0 view dưới 12 giờ", title:"Đang kẹt hàng chờ phân phối (Queue delay)",
      advice:"Không xóa đăng lại; kiểm tra đã gắn 'Video liên quan' trỏ về video dài chưa và đưa từ khóa chính lên 15 ký tự đầu tiên."});
  if(imp!=null && imp<300 && ctr!=null && ctr>=10)
    out.push({level:"yellow", rule:"Lưu ý · Mẫu số nhỏ", title:`CTR ${ctr.toFixed(1)}% nhưng mới ${Math.round(imp)} lượt hiển thị`,
      advice:"CTR cao trên mẫu số nhỏ thường là ảo giác (vài người bấm là CTR nhảy vọt). Chưa kết luận, đo lại khi đủ khoảng 500–1.000 lượt hiển thị."});
  if(!out.length)
    out.push({level:"yellow", rule:"Chưa đủ dấu hiệu", title:"Chưa khớp quy tắc nào",
      advice:"Số liệu chưa chạm ngưỡng của 5 quy tắc, hoặc còn thiếu ô quan trọng (lượt hiển thị, CTR, thời lượng xem TB). Nhập đủ rồi chẩn đoán lại, hoặc dùng Phần 2 để Claude đọc ảnh chụp Studio."});
  const order={red:0,yellow:1,green:2};
  return out.sort((a,b)=>order[a.level]-order[b.level]);
}

const v = (x, suf="") => (x===null||x===undefined||x==="") ? "(chưa nhập)" : `${x}${suf}`;
function buildPrompt(d, cards, nImg){
  const ch=d.channel||"ch1";
  const diag=(cards||[]).map(c=>`- [${LV[c.level]}] ${c.rule}: ${c.title}`).join("\n") || "- (chưa chạy)";
  const img = nImg ? `Tôi gửi kèm ${nImg} ảnh chụp màn hình YouTube Studio của video này.` : "Tôi gửi kèm ảnh chụp màn hình YouTube Studio của video này (nếu có).";
  return `Bạn là chuyên gia phân tích YouTube cho kênh tiếng Nhật của tôi. Tôi là người Việt, KHÔNG đọc được tiếng Nhật: trả lời bằng tiếng Việt, mọi chữ tiếng Nhật phải kèm bản dịch nghĩa.
${img} Hãy đọc kỹ từng ảnh (Tổng quan, Phạm vi tiếp cận, Mức độ tương tác, Khán giả, biểu đồ giữ chân) rồi khám bệnh cho video.

KÊNH: ${chLabels()[ch]||ch}
QUY CHUẨN KÊNH (bắt buộc tôn trọng khi khuyên):
${rulesFor(ch).map(r=>"- "+r).join("\n")}

VIDEO: ${v(d.video_title)}
- Loại: ${TYPES[d.content_type||"long"]}
- Đã đăng: ${v(d.hours," giờ")}
- Lượt hiển thị: ${v(d.impressions)} · CTR: ${v(d.ctr,"%")}
- Lượt xem: ${v(d.views)} · Thời lượng xem TB: ${fmtAvd(f(d.avd_sec))}${d.content_type==="short" ? " · Tỷ lệ ở lại xem: "+v(d.stayed_pct,"%") : ""}
- Nguồn: Video đề xuất ${v(d.src_suggested,"%")} · Duyệt xem ${v(d.src_browse,"%")} · Tìm kiếm ${v(d.src_search,"%")}
- Thiết bị: Di động ${v(d.dev_mobile,"%")} · TV ${v(d.dev_tv,"%")} · Máy tính ${v(d.dev_pc,"%")}
- Khán giả Nhật: ${v(d.geo_jp,"%")} · Từ Việt Nam: ${v(d.geo_vn,"%")}

KẾT QUẢ BÁC SĨ QUY TẮC (tự động):
${diag}

YÊU CẦU:
1. Kiểm tra số trong ảnh có khớp số tôi nhập không; chỉ ra chỗ lệch.
2. Chẩn đoán bệnh chính (đóng gói / nội dung / phân phối / tệp khán giả), nói rõ bằng chứng là số nào trong ảnh.
3. Nếu lượt hiển thị còn dưới ~500, nói rõ số liệu chưa đủ tin cậy và KHÔNG khuyên sửa tiêu đề/ảnh bìa.
4. Đọc biểu đồ giữ chân (nếu có): chỉ ra mốc thời gian người xem rời nhiều nhất và lý do có thể.
5. Kê đơn tối đa 3 việc, xếp theo ưu tiên, mỗi việc nêu: làm gì, khi nào làm, đo lại bằng chỉ số nào sau bao lâu.
6. Không khuyên quay lại ảnh bìa nền tối, không khuyên chạy A/B, không khuyên mở xem/tương tác từ Việt Nam.`;
}

const DICT = `
<h4>1. Lượt hiển thị (Impressions) và CTR</h4>
<p><b>Lượt hiển thị</b> = số lần ảnh bìa thực sự hiện ra trước mắt người xem (trang chủ, cột đề xuất, kết quả tìm kiếm). <b>CTR</b> = trong số lần hiện đó, bao nhiêu % người bấm vào.</p>
<p><b>Ảo giác mẫu số nhỏ:</b> khi mới có 30–80 lượt hiển thị, chỉ cần 5–10 người bấm là CTR nhảy lên 15–33%. Con số này gần như không nói lên gì. YouTube thường thử video với nhóm nhỏ quen kênh trước nên CTR ban đầu hay cao rồi tụt dần khi lan ra người lạ, đó là bình thường.</p>
<p><b>Khi nào tin được:</b> từ khoảng <b>500 lượt hiển thị</b> mới bắt đầu đáng so sánh, <b>1.000+</b> mới chắc. Trước mốc đó không sửa tiêu đề/ảnh bìa. YouTube cho biết một nửa số kênh có CTR trong khoảng 2–10%; kênh tài liệu cho người lớn tuổi đạt 4–6% ở mức vài nghìn lượt hiển thị là tốt.</p>
<h4>2. Thời lượng xem trung bình (AVD) và Tỷ lệ giữ chân</h4>
<p><b>AVD</b> = trung bình mỗi người xem được bao lâu. <b>Giữ chân</b> = AVD chia cho độ dài video (video 12 phút, AVD 4 phút = giữ chân ~33%).</p>
<p>Với phim tài liệu 12–15 phút: AVD <b>4–6 phút (30–40%)</b> là ổn, <b>trên 6 phút</b> là tốt, <b>dưới 2 phút</b> là có vấn đề ở mở đầu.</p>
<p>Biểu đồ giữ chân: dốc mạnh ở 30 giây đầu = Hook yếu hoặc mở đầu không đúng lời hứa của ảnh bìa; dốc giữa video = đoạn đó dài dòng, thiếu re-hook; đoạn <b>đi ngang</b> = khán giả đang say mê. Mục tiêu giữ <b>≥70%</b> người xem ở giây 30.</p>
<h4>3. Ba nguồn lưu lượng chính</h4>
<p><b>Video đề xuất (Suggested):</b> video hiện ở cột bên cạnh/bên dưới video khác. Cao nghĩa là thuật toán đang <b>ghép kênh mình với kênh đối thủ cùng chủ đề</b>; xem chi tiết video nào kéo khách về, đó là đối thủ trực tiếp để học.</p>
<p><b>Tính năng duyệt xem (Browse):</b> video lên <b>trang chủ</b> người xem. Dấu hiệu YouTube đã tin video và đẩy cho người chưa từng tìm chủ đề này. Tăng = video đang "lên".</p>
<p><b>Tìm kiếm (Search):</b> người xem gõ từ khóa và thấy video. Nhỏ nhưng <b>bền</b>, kéo view đều nhiều tháng. Muốn tăng thì đưa từ khóa chính vào 15 ký tự đầu tiêu đề.</p>
<h4>4. Biểu đồ Loại thiết bị</h4>
<p>Khán giả Nhật 40–65+ xem nhiều trên <b>TV</b> phòng khách và <b>Máy tính</b> buổi tối: xem lâu, ít lướt, quảng cáo trên TV thường giá cao hơn, đây là <b>mỏ vàng</b> của kênh. TV + Máy tính <b>trên 30%</b> = đúng tệp. Gần 100% Di động = view chủ yếu từ Shorts hoặc người lướt nhanh. Ảnh bìa và phụ đề phải đọc rõ trên TV cách 2–3 mét.</p>
<h4>5. Địa lý khán giả</h4>
<p>Kênh Nhật cần <b>trên 80–90% khán giả Nhật</b>. Lượt xem từ <b>Việt Nam vượt 15%</b> có thể khiến thuật toán hiểu nhầm và đẩy sai tệp. Không tự xem/bình luận/chia sẻ video từ Việt Nam.</p>`;

/* ---------------- giao diện ---------------- */
const CSS = `
.dz .card{background:var(--card,#1E293B);border:1px solid var(--line,#334155);border-radius:16px;padding:14px;margin:10px 0}
.dz h2{font-size:16px;margin:20px 0 8px;display:flex;align-items:center;gap:8px}.dz h2 .ic{width:19px;height:19px;color:var(--acc,#F59E0B)}.dz .ic{width:18px;height:18px;flex:none;vertical-align:-3px}.dz h3{font-size:15px;margin:4px 0 8px}.dz h4{margin:14px 0 4px;font-size:15px}.dz p{margin:4px 0 8px;font-size:15px}
.dz label{display:block;font-size:13px;color:var(--mute,#94A3B8);margin:8px 0 3px}
.dz input,.dz select,.dz textarea{width:100%;font:16px inherit;color:var(--ink,#F8FAFC);background:var(--field,#0F172A);border:1px solid var(--line,#334155);border-radius:10px;padding:10px}
.dz .g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.dz .g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.dz .seg{display:flex;gap:6px;flex-wrap:wrap}.dz .seg button{flex:1 1 auto;min-height:44px;border-radius:12px;border:1px solid var(--line,#334155);background:var(--field,#1E293B);color:var(--mute,#94A3B8);font:600 14px inherit;padding:6px 10px;text-align:center}
.dz .seg button.on{border-color:var(--acc,#F59E0B);color:var(--acc,#F59E0B);background:var(--accbg,rgba(245,158,11,.12))}
.dz .big{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:56px;border-radius:14px;border:0;background:var(--acc,#F59E0B);color:#1C1203;font:800 17px inherit;margin-top:12px;cursor:pointer;box-shadow:0 4px 14px rgba(245,158,11,.25)}.dz .big:active{transform:scale(.98)}.dz .big .ic{width:21px;height:21px}
.dz .btn2{min-height:44px;border-radius:10px;border:1px solid var(--line,#334155);background:var(--btn,#273449);color:var(--ink,#F8FAFC);font:600 14px inherit;padding:8px 12px;cursor:pointer}
.dz .dx{border-radius:14px;padding:12px;margin:10px 0;border:1px solid}
.dz .dx.green{background:rgba(16,185,129,.09);border-color:rgba(16,185,129,.5);--lv:#10B981}.dz .dx.yellow{background:rgba(245,158,11,.09);border-color:rgba(245,158,11,.5);--lv:#F59E0B}.dz .dx.red{background:rgba(239,68,68,.10);border-color:rgba(239,68,68,.55);--lv:#EF4444}
.dz i.dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--lv,#94A3B8);margin:0 6px 1px 0}.dz i.dot.green{background:#10B981}.dz i.dot.yellow{background:#F59E0B}.dz i.dot.red{background:#EF4444}
.dz .dx b.lv{display:inline-flex;align-items:center;font-size:12.5px;letter-spacing:.03em;color:var(--lv);margin-bottom:4px}.dz .dx .t{font-weight:800;font-size:16px;margin:2px 0 4px}.dz .dx .a{font-size:15px}
.dz .note{font-size:13px;color:var(--mute,#94A3B8)}
.dz pre{white-space:pre-wrap;word-break:break-word;background:var(--pre,#0B1222);border:1px solid var(--line,#334155);border-radius:10px;padding:10px;font-size:13px;max-height:300px;overflow:auto}
.dz .thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:6px;margin-top:8px}.dz .thumbs img{width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:8px;border:1px solid var(--line,#334155)}
.dz table{width:100%;border-collapse:collapse;font-size:13.5px}.dz th,.dz td{padding:6px 4px;border-bottom:1px solid var(--line,#334155);text-align:right}.dz th:first-child,.dz td:first-child{text-align:left}
.dz .scroll{overflow-x:auto}.dz details summary{cursor:pointer;font-weight:700;padding:6px 0;min-height:44px;display:flex;align-items:center}
.dz .lg{display:flex;gap:12px;font-size:12px;color:var(--mute,#94A3B8);margin-top:4px;flex-wrap:wrap}.dz .lg i{display:inline-block;width:12px;height:3px;margin-right:4px;vertical-align:middle}
@media(min-width:760px){.dz .wide2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}}`;

function mount(root, store, toast){
  // store: {loadDraft(), saveDraft(d), listLogs() -> Promise<[]>, addLog(rec) -> Promise, delLog(id) -> Promise}
  if(!document.getElementById("dz-css")){ const s=document.createElement("style"); s.id="dz-css"; s.textContent=CSS; document.head.appendChild(s); }
  let d = Object.assign({channel:"ch1", content_type:"long"}, store.loadDraft()||{});
  let cards = null, imgs = [], logs = [], pickVid = "";
  const copy = async t => { try{ await navigator.clipboard.writeText(t); toast("Đã copy prompt"); }
    catch(e){ const ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select();
      try{ document.execCommand("copy"); toast("Đã copy prompt"); }catch(_){ toast("Không copy được, hãy giữ ngón tay chọn chữ trong khung"); } ta.remove(); } };
  const avdSec = () => { const m=f(d.avd_min), s=f(d.avd_s); return (m==null && s==null) ? null : (m||0)*60 + (s||0); };
  const data = () => ({...d, avd_sec: avdSec()});
  const num = (id, label, ph="", step="any") => `<div><label for="dz_${id}">${label}</label><input id="dz_${id}" data-f="${id}" type="number" inputmode="decimal" step="${step}" placeholder="${ph}" value="${esc(d[id]??"")}"></div>`;

  function chart(rows){
    if(rows.length<2) return `<div class="note">Cần ít nhất 2 lần kiểm tra của cùng video để vẽ biểu đồ.</div>`;
    const W=600,H=170,P=28, xs=rows.map(r=>+r.hours||0), x0=Math.min(...xs), x1=Math.max(...xs)||1;
    const X=h=>P+(W-2*P)*((h-x0)/((x1-x0)||1));
    const line=(key,color,div=1)=>{ const vals=rows.map(r=>r[key]==null?null:r[key]/div); const ok=vals.filter(x=>x!=null); if(!ok.length) return "";
      const mx=Math.max(...ok)||1, Y=val=>H-P-(H-2*P)*(val/mx);
      const pts=rows.map((r,i)=>vals[i]==null?null:[X(+r.hours||0),Y(vals[i])]).filter(Boolean);
      return `<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${pts.map(p=>p.join(",")).join(" ")}"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${color}"/>`).join(""); };
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Biểu đồ tiến triển">
      <line x1="${P}" y1="${H-P}" x2="${W-P}" y2="${H-P}" stroke="#334155"/>
      ${line("ctr","#F59E0B")}${line("avd_sec","#10B981",60)}${line("impressions","#6EA8FE")}
      ${rows.map(r=>`<text x="${X(+r.hours||0)}" y="${H-8}" font-size="12" fill="#94A3B8" text-anchor="middle">${esc(r.hours)}h</text>`).join("")}</svg>
      <div class="lg"><span><i style="background:#F59E0B"></i>CTR</span><span><i style="background:#10B981"></i>Xem TB</span><span><i style="background:#6EA8FE"></i>Lượt hiển thị</span><span>(mỗi đường tự co theo giá trị lớn nhất của nó)</span></div>`;
  }

  function historyHtml(){
    const vids=[...new Set(logs.map(l=>l.video_title||"(không tên)"))];
    if(!vids.length) return `<div class="note">Chưa có lần kiểm tra nào. Mỗi lần bấm Chẩn đoán sẽ tự lưu vào đây.</div>`;
    if(!vids.includes(pickVid)) pickVid = vids.includes(d.video_title) ? d.video_title : vids[0];
    const rows=logs.filter(l=>(l.video_title||"(không tên)")===pickVid).sort((a,b)=>(+a.hours||0)-(+b.hours||0));
    return `<label for="dz_pick">Chọn video</label><select id="dz_pick">${vids.map(x=>`<option ${x===pickVid?"selected":""}>${esc(x)}</option>`).join("")}</select>
      <div class="card">${chart(rows)}</div>
      <div class="scroll"><table><thead><tr><th>Mốc</th><th>Hiển thị</th><th>CTR</th><th>Xem</th><th>Xem TB</th><th>Kết quả</th><th></th></tr></thead><tbody>
      ${rows.map(r=>`<tr><td>${esc(r.hours)}h</td><td>${r.impressions==null?"—":vnNum(r.impressions)}</td><td>${r.ctr==null?"—":esc(r.ctr)+"%"}</td><td>${r.views==null?"—":vnNum(r.views)}</td><td>${fmtAvd(r.avd_sec)}</td>
        <td>${(r.levels||[]).map(l=>`<i class="dot ${l}"></i>`).join("")}</td><td><button class="btn2" data-dz="del" data-id="${esc(r.id)}" aria-label="Xóa">${IC("x")||"✕"}</button></td></tr>`).join("")}
      </tbody></table></div>`;
  }

  function render(){
    const isShort = d.content_type==="short";
    root.innerHTML = `<div class="dz">
    <h2>${IC("activity")}Phần 1 · Bác sĩ chẩn đoán nhanh</h2>
    <div class="note">Không đăng nhập tài khoản YouTube nào. Anh mở Studio, đọc số rồi nhập tay vào đây.</div>
    <div class="wide2">
    <div>
      <div class="card"><h3>Video</h3>
        <label>Kênh</label><div class="seg">${Object.entries(chLabels()).map(([k,l])=>`<button data-dz="set" data-k="channel" data-v="${k}" class="${d.channel===k?"on":""}">${esc(l)}</button>`).join("")}</div>
        <label>Loại nội dung</label><div class="seg">${Object.entries(TYPES).map(([k,l])=>`<button data-dz="set" data-k="content_type" data-v="${k}" class="${d.content_type===k?"on":""}">${esc(l)}</button>`).join("")}</div>
        <label for="dz_video_title">Tên video (để theo dõi lịch sử)</label><input id="dz_video_title" data-f="video_title" list="dz_titles" value="${esc(d.video_title||"")}" placeholder="ví dụ: JAL tập 5">
        <datalist id="dz_titles">${[...new Set(logs.map(l=>l.video_title).filter(Boolean))].map(t=>`<option value="${esc(t)}">`).join("")}</datalist>
        ${num("hours","Đã đăng được bao nhiêu giờ","12")}
      </div>
      <div class="card"><h3>Phạm vi tiếp cận</h3>
        <div class="g2">${num("impressions","Lượt hiển thị","")}${num("ctr","CTR (%)","")}</div>
        <div class="g2">${num("views","Tổng lượt xem","")}${isShort?num("stayed_pct","Ở lại xem (%)",""):"<div></div>"}</div>
        <label>Thời lượng xem trung bình</label><div class="g2">${num("avd_min","Phút","0","1")}${num("avd_s","Giây","0","1")}</div>
      </div>
    </div>
    <div>
      <div class="card"><h3>Nguồn lưu lượng (%)</h3><div class="g3">${num("src_suggested","Đề xuất")}${num("src_browse","Duyệt xem")}${num("src_search","Tìm kiếm")}</div></div>
      <div class="card"><h3>Thiết bị (%)</h3><div class="g3">${num("dev_mobile","Di động")}${num("dev_tv","TV")}${num("dev_pc","Máy tính")}</div></div>
      <div class="card"><h3>Địa lý (%)</h3><div class="g2">${num("geo_jp","Nhật Bản")}${num("geo_vn","Việt Nam")}</div></div>
    </div></div>
    <button class="big" data-dz="run">${IC("activity")}Chẩn Đoán &amp; Kê Đơn Ngay</button>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn2" data-dz="clear">Xóa số để nhập video khác</button></div>
    <div id="dz_cards">${cards?cards.map(c=>`<div class="dx ${c.level}"><b class="lv"><i class="dot"></i>${LVT[c.level]} · ${esc(c.rule)}</b><div class="t">${esc(c.title)}</div><div class="a">${esc(c.advice)}</div></div>`).join(""):""}</div>

    <h2>${IC("camera")}Phần 2 · Prompt khám bệnh chuyên sâu từ ảnh Studio</h2>
    <div class="card">
      <label for="dz_imgs">Chọn ảnh chụp màn hình YouTube Studio (chọn được nhiều ảnh)</label>
      <input id="dz_imgs" type="file" accept="image/*" multiple>
      <div class="thumbs">${imgs.map(u=>`<img src="${u}" alt="Ảnh Studio">`).join("")}</div>
      <div class="note" style="margin-top:6px">Ảnh chỉ để anh xem lại và đếm số ảnh, không gửi đi đâu. Sau khi copy prompt, anh mở app Claude, dán prompt và đính kèm chính các ảnh này.</div>
      <button class="big" data-dz="copy">${IC("copy")}Copy Prompt Khám Bệnh</button>
      <details><summary>Xem nội dung prompt</summary><pre id="dz_prompt">${esc(buildPrompt(data(), cards||diagnose(data()), imgs.length))}</pre></details>
    </div>

    <details class="card"><summary>${IC("book")}&nbsp;Từ Điển Đọc Hiểu Chỉ Số Cho Kênh Nhật 55+</summary>${DICT}</details>

    <h2>${IC("trend")}Lịch sử theo dõi tiến triển</h2>
    <div id="dz_hist">${historyHtml()}</div>
    </div>`;
  }

  root.addEventListener("input", e=>{ const k=e.target.dataset && e.target.dataset.f; if(!k) return; d[k]=e.target.value; store.saveDraft(d);
    const pr=root.querySelector("#dz_prompt"); if(pr) pr.textContent=buildPrompt(data(), cards||diagnose(data()), imgs.length); });
  root.addEventListener("change", e=>{
    if(e.target.id==="dz_imgs"){ imgs.forEach(u=>URL.revokeObjectURL(u)); imgs=[...e.target.files].map(fl=>URL.createObjectURL(fl)); render(); }
    if(e.target.id==="dz_pick"){ pickVid=e.target.value; root.querySelector("#dz_hist").innerHTML=historyHtml(); }
  });
  root.addEventListener("click", async e=>{
    const b=e.target.closest("[data-dz]"); if(!b) return; const a=b.dataset.dz;
    if(a==="set"){ d[b.dataset.k]=b.dataset.v; store.saveDraft(d); render(); }
    else if(a==="run"){
      cards=diagnose(data());
      const rec={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6), created_at:new Date().toISOString(), ...data(),
        levels:cards.map(c=>c.level), cards};
      FIELDS.forEach(k=>{ if(!["channel","content_type","video_title"].includes(k)) rec[k]=f(rec[k]); });
      rec.hours = rec.hours==null ? 0 : rec.hours;
      try{ await store.addLog(rec); logs = await store.listLogs(); pickVid=rec.video_title||"(không tên)"; toast("Đã chẩn đoán và lưu lịch sử"); }
      catch(err){ toast("Chẩn đoán xong, nhưng chưa lưu được lịch sử"); }
      render(); root.querySelector("#dz_cards").scrollIntoView({behavior:"smooth", block:"start"});
    }
    else if(a==="clear"){ const keep={channel:d.channel, content_type:d.content_type, video_title:d.video_title}; d=keep; cards=null; store.saveDraft(d); render(); }
    else if(a==="copy"){ copy(buildPrompt(data(), cards||diagnose(data()), imgs.length)); }
    else if(a==="del"){ try{ await store.delLog(b.dataset.id); logs=await store.listLogs(); }catch(err){ toast("Không xóa được"); } root.querySelector("#dz_hist").innerHTML=historyHtml(); }
  });
  render();
  Promise.resolve(store.listLogs()).then(l=>{ logs=l||[]; const h=root.querySelector("#dz_hist"); if(h){ render(); } }).catch(()=>{});
}

function localStore(prefix){
  const get=(k,dv)=>{ try{ const x=localStorage.getItem(prefix+k); return x?JSON.parse(x):dv; }catch(e){ return dv; } };
  const put=(k,v)=>{ try{ localStorage.setItem(prefix+k, JSON.stringify(v)); }catch(e){} };
  return {
    loadDraft:()=>get("dz_draft",{}), saveDraft:v=>put("dz_draft",v),
    listLogs:async()=>get("dz_logs",[]),
    addLog:async r=>{ const l=get("dz_logs",[]); l.push(r); put("dz_logs", l.slice(-500)); },
    delLog:async id=>{ put("dz_logs", get("dz_logs",[]).filter(x=>x.id!==id)); }
  };
}

window.Doctor = {mount, diagnose, buildPrompt, localStore};
})();
