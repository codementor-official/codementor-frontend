"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { ProhibitIcon } from "@phosphor-icons/react/ssr";
import { Coach, Codey, Lecter, Tutor } from "@codementor/ui/icons";
import { Reveal } from "@/components/motion/reveal";
import s from "./landing.module.css";

const ASSISTANTS = [
  {
    id: "codey",
    name: "Codey",
    Icon: Codey,
    where: "Trong màn hình làm bài",
    job: "Đọc code trong editor và kết quả lần chạy gần nhất, rồi gợi ý chỗ cần xem lại.",
    never: "Không viết lời giải hoàn chỉnh, không thấy test ẩn hay lời giải mẫu.",
    shot: { src: "/landing/codey-reply.webp", width: 1046, height: 1180, alt: "Codey đọc kết quả chạy và code đang viết, giải thích vì sao hai test chưa đạt và gợi ý bước tiếp theo, không viết lời giải." },
    caption: "Codey đọc lần chạy gần nhất và code bạn đang viết trước khi trả lời.",
  },
  {
    id: "tutor",
    name: "Trợ lý Tutor",
    Icon: Tutor,
    where: "Trong nhóm học tập",
    job: "Trả lời từ tài liệu đã được duyệt trong nhóm, kèm trích dẫn để đối chiếu. Tóm tắt, gỡ rối khái niệm, lập kế hoạch ôn tập.",
    never: "Không trả lời ngoài tài liệu đã chọn; bài luyện tập nó soạn không kèm đáp án.",
    shot: { src: "/landing/tutor-start.webp", width: 1710, height: 770, alt: "Màn hình bắt đầu của Trợ lý Tutor: chọn tài liệu rồi hỏi, câu trả lời luôn kèm nguồn; lối tắt Tóm tắt tài liệu, Gỡ rối khái niệm, Lập kế hoạch ôn tập." },
    caption: "Màn hình bắt đầu của Trợ lý Tutor, trước khi chọn tài liệu.",
  },
  {
    id: "lecter",
    name: "Lecter",
    Icon: Lecter,
    where: "Trong kênh giảng viên và studio bài tập của nhóm",
    job: "Soạn nháp bài tập, khóa học, lộ trình và mẫu chứng chỉ; chạy lời giải mẫu để kiểm tra đề.",
    never: "Không tự đăng hay xóa gì: mỗi thay đổi chờ người soạn duyệt.",
    shot: null,
    caption: null,
  },
  {
    id: "coach",
    name: "AI Coach",
    Icon: Coach,
    where: "Trên trang Tổng quan",
    job: "Khi bạn yêu cầu, xem mục tiêu, nội dung đang học và hoạt động gần đây để đề xuất việc nên làm hôm nay.",
    never: "Chỉ chạy khi bạn bấm và không tự đánh dấu hoàn thành thay bạn.",
    shot: { src: "/landing/coach-card.webp", width: 1640, height: 280, alt: "Thẻ AI Coach trên trang Tổng quan: Riêng tư, chỉ chạy khi bạn yêu cầu; không tự tạo số liệu hay tự đánh dấu hoàn thành; nút Tạo phân tích." },
    caption: "Thẻ AI Coach trên trang Tổng quan.",
  },
] as const;

export function Assistants() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  // Roving tabindex: arrows move between assistants, Home/End jump to the ends.
  function onKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = ASSISTANTS.length - 1;
    const next =
      event.key === "ArrowDown" || event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowUp" || event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <section id="tro-ly" aria-labelledby="assist-title" className={s.section}>
      <div className={s.wrap}>
        <Reveal className={s.head}>
          <h2 id="assist-title" className={s.h2}>
            Trợ&nbsp;lý chỉ&nbsp;hướng. <span>Phần viết&nbsp;code vẫn là của&nbsp;bạn.</span>
          </h2>
          <p className={s.lede}>Mỗi trợ lý làm một việc, ở đúng một chỗ, với một giới hạn rõ ràng.</p>
        </Reveal>
        <div className={s.assist}>
          <Reveal variant="stagger" role="tablist" aria-orientation="vertical" aria-label="Trợ lý AI của CodeMentor" className={s.tabs}>
            {ASSISTANTS.map((a, i) => (
              <button
                key={a.id}
                ref={(el) => { tabs.current[i] = el; }}
                role="tab"
                id={`tab-${a.id}`}
                aria-selected={active === i}
                aria-controls={`panel-${a.id}`}
                aria-labelledby={`tab-name-${a.id}`}
                aria-describedby={`tab-where-${a.id}`}
                tabIndex={active === i ? 0 : -1}
                className={s.tab}
                onClick={() => setActive(i)}
                onKeyDown={(event) => onKey(event, i)}
              >
                <span className={s.tabName} id={`tab-name-${a.id}`}>
                  <a.Icon />
                  {a.name}
                </span>
                <span className={s.tabWhere} id={`tab-where-${a.id}`}>{a.where}</span>
                <span className={s.tabBody}>
                  <span className={s.tabBodyInner}>
                    <span>{a.job}</span>
                    <span className={s.never}>
                      <ProhibitIcon aria-hidden className="size-4" />
                      {a.never}
                    </span>
                  </span>
                </span>
              </button>
            ))}
          </Reveal>
          <Reveal variant="scale" delay={150} className={s.assistShot}>
            {ASSISTANTS.map((a, i) => (
              <figure
                key={a.id}
                id={`panel-${a.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${a.id}`}
                data-active={active === i || undefined}
                hidden={active !== i}
              >
                {a.shot ? (
                  <>
                    {/* Captures are 2x: half their pixel width is the size they were read at. */}
                    <div className={s.assistFrame}>
                      <div className={s.flatShot} data-tall={a.shot.height > a.shot.width || undefined} style={{ width: `min(100%, ${a.shot.width / 2}px)` }}>
                        <Image quality={90} src={a.shot.src} width={a.shot.width} height={a.shot.height} alt={a.shot.alt} sizes="(min-width: 1024px) 760px, 100vw" />
                      </div>
                    </div>
                    <figcaption className={s.meta}>{a.caption}</figcaption>
                  </>
                ) : (
                  <div className={s.lecterPanel}>
                    <Lecter aria-hidden className={s.lecterMark} />
                    <p>
                      Lecter làm việc trong <b>kênh giảng viên</b>: bạn mô tả ý tưởng, Lecter soạn nháp và chạy lời giải
                      mẫu; mỗi thay đổi hiện thành một thẻ để bạn <b>duyệt hoặc bỏ</b>. Nội dung mới lưu ở dạng nháp và
                      vẫn qua bước duyệt của quản trị viên trước khi công khai.
                    </p>
                    <ul className={s.meta}>
                      <li>Bài tập: đề, test case, lời giải mẫu</li>
                      <li>Khóa học: chương trình và nội dung bài</li>
                      <li>Lộ trình và mẫu chứng chỉ</li>
                    </ul>
                  </div>
                )}
              </figure>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
