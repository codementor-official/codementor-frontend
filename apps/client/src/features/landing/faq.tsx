import { PlusIcon } from "@phosphor-icons/react/ssr";
import { Reveal } from "@/components/motion/reveal";
import s from "./landing.module.css";

/** Every answer restates product behaviour that exists today (see PRODUCT.md). */
const FAQ = [
  {
    q: "Mình chưa biết gì về lập trình, bắt đầu từ đâu?",
    a: "Bắt đầu với một khóa miễn phí ở trình độ Chưa có nền, như Nhập môn lập trình với C (CS50x). Muốn học theo thứ tự, xem lộ trình Nhập môn Lập trình. Bài học, editor và trình chấm đều chạy ngay trên trình duyệt, không cần cài đặt gì.",
  },
  {
    q: "CodeMentor có miễn phí không?",
    a: "Tạo tài khoản miễn phí, và nhiều khóa học trong danh mục là miễn phí. Khóa trả phí ghi rõ giá và mua một lần. Nhóm học có gói Free; các gói trả phí nới rộng giới hạn của nhóm.",
  },
  {
    q: "Codey có làm bài hộ không?",
    a: "Không. Codey đọc code trong editor và kết quả lần chạy gần nhất để chỉ ra chỗ cần xem lại. Nó không viết lời giải hoàn chỉnh và không nhìn thấy test ẩn hay lời giải mẫu.",
  },
  {
    q: "Trình chấm hỗ trợ những ngôn ngữ nào?",
    a: "C, C++, Java, Python, JavaScript, TypeScript, Go và PHP. Mỗi lần chạy diễn ra trong một sandbox riêng, không có kết nối mạng.",
  },
  {
    q: "Trợ lý Tutor lấy câu trả lời từ đâu?",
    a: "Từ những tài liệu đã được duyệt trong nhóm học mà bạn chọn, và mỗi câu trả lời kèm trích dẫn để đối chiếu. Tài liệu được gửi tới OpenAI để xử lý; giao diện Trợ lý Tutor ghi rõ điều này.",
  },
  {
    q: "Thanh toán gói nhóm thế nào?",
    a: "Mỗi kỳ tháng hoặc năm thanh toán một lần qua VNPAY hoặc MoMo, bằng VND. Gói không tự gia hạn: bạn được nhắc trước ngày hết hạn và có thời gian ân hạn.",
  },
  {
    q: "Chứng chỉ có kiểm tra được không?",
    a: "Có. Mỗi chứng chỉ có một mã 10 ký tự; bất kỳ ai cũng xác minh được tại trang chứng chỉ công khai, kể cả khi chứng chỉ đã bị thu hồi.",
  },
  {
    q: "Tôi là giảng viên, đăng khóa học ở đâu?",
    a: "Trong kênh giảng viên: soạn khóa học, lộ trình, bài tập và bài viết, có Lecter hỗ trợ soạn nháp. Nội dung được quản trị viên duyệt trước khi công khai.",
  },
];

export function Faq() {
  return (
    <section id="hoi-dap" aria-labelledby="faq-title" className={s.section}>
      <div className={`${s.wrap} ${s.faq}`}>
        <Reveal as="h2" variant="mask" id="faq-title" className={s.h2}>
          Câu hỏi thường gặp.
        </Reveal>
        <Reveal variant="stagger" className={s.faqList}>
          {FAQ.map((item) => (
            <details key={item.q} name="landing-faq">
              <summary>
                {item.q}
                <PlusIcon aria-hidden className="size-4" />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
