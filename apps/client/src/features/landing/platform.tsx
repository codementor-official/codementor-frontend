import { Codey } from "@codementor/ui/icons";
import s from "./landing.module.css";

const STEPS = [
  { title: "Chọn lộ trình", text: "Lộ trình xếp khóa theo trình độ đầu vào, từ chưa có nền tới nâng cao." },
  { title: "Học từng bài", text: "Bài video, bài đọc và bài tập. Bài sau mở khi bạn xong bài trước." },
  { title: "Viết code và chạy", text: "Editor ngay trên trình duyệt. Chạy thử với test mẫu trước khi nộp." },
  { title: "Được chấm từng test", text: "Mỗi lần nộp chạy trong sandbox riêng và chấm cả test ẩn.", fail: true },
  { title: "Nhận gợi ý", text: "Codey đọc code và lần chạy gần nhất, rồi chỉ chỗ cần xem lại.", mark: true },
];

const LANGUAGES = ["C", "C++", "Java", "Python", "JavaScript", "TypeScript", "Go", "PHP"];
/** The judge's own verdict names (types/judge.ts); the one a learner most often meets is marked. */
const VERDICTS: { name: string; note: string; mark?: boolean }[] = [
  { name: "Đạt", note: "Tất cả test case đã đạt" },
  { name: "Có test chưa đúng", note: "Kết quả mong đợi đặt cạnh kết quả của bạn", mark: true },
  { name: "Lỗi biên dịch", note: "Kèm thông báo của trình biên dịch" },
  { name: "Lỗi khi chạy", note: "Kèm đầu ra lỗi của chương trình" },
  { name: "Quá thời gian · Quá bộ nhớ", note: "Theo giới hạn ghi trên từng bài" },
  { name: "Test ẩn", note: "Chỉ báo đạt hay chưa; Codey cũng không thấy nội dung" },
];

/**
 * The learning loop as a drawn track. Station 4 is where a test fails (the ×), station 5 is
 * Codey, and the one orange arc runs from Codey back to the editor: that loop is the product.
 * Station x positions match the five grid columns below (1200 wide, 24 gap).
 */
function LoopArt() {
  const xs = [4, 248.8, 493.6, 738.4, 983.2];
  return (
    <svg className={s.loopArt} viewBox="0 0 1200 100" fill="none" aria-hidden>
      <path d="M4 76H1196" stroke="currentColor" strokeWidth={1.5} />
      {xs.slice(0, 3).map((x) => (
        <rect key={x} x={x - 4.5} y={71.5} width={9} height={9} rx={2} fill="#0a0a0b" stroke="currentColor" strokeWidth={1.5} />
      ))}
      <rect x={xs[3] - 9} y={67} width={18} height={18} rx={4} fill="#1c120b" stroke="#fd6e01" strokeWidth={1.5} />
      <path d={`M${xs[3] - 3.5} 72.5l7 7m0-7-7 7`} stroke="#fd6e01" strokeWidth={1.75} strokeLinecap="round" />
      <Codey size={26} x={xs[4] - 13} y={63} style={{ color: "#f4f4f5" }} />
      <path d="M983.2 58C983.2 16 493.6 16 493.6 64" stroke="#fd6e01" strokeWidth={1.5} strokeLinecap="round" />
      <path d="M487.6 57.5 493.6 65l6-7.5" stroke="#fd6e01" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <text x={738.4} y={16} textAnchor="middle" fill="#a1a1aa" fontSize={14} fontFamily="inherit">
        viết lại tới khi đạt
      </text>
    </svg>
  );
}

export function PlatformLoop() {
  return (
    <section id="nen-tang" aria-labelledby="loop-title" className={`${s.section} ${s.raised}`}>
      <div className={s.wrap}>
        <div className={s.head}>
          <h2 id="loop-title" className={s.h2}>
            Một vòng học khép&nbsp;kín, <span>viết lại tới khi&nbsp;đạt.</span>
          </h2>
        </div>
        <div className={s.loop}>
          <LoopArt />
          <ol className={s.loopSteps}>
            {STEPS.map((step) => (
              <li key={step.title} data-mark={step.mark || undefined} data-fail={step.fail || undefined}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className={s.judge}>
          <header>
            Trình chấm <span>8 ngôn ngữ, sandbox riêng cho mỗi lần chạy</span>
          </header>
          <p className={`${s.langs} ${s.mono}`}>
            {LANGUAGES.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </p>
          <ul className={s.verdicts}>
            {VERDICTS.map((v) => (
              <li key={v.name} data-mark={v.mark || undefined}>
                <span>{v.name}</span>
                <span>{v.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
