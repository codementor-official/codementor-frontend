import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { Document, Group, Practice, Report, Tutor } from "@codementor/ui/icons";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import s from "./landing.module.css";

const CAPABILITIES = [
  { Icon: Practice, title: "Giao bài có hạn nộp", text: "Lấy bài từ ngân hàng công khai hoặc soạn riêng cho nhóm, và thấy ngay bao nhiêu người đã hoàn thành." },
  { Icon: Document, title: "Tài liệu được duyệt trước khi dùng", text: "Thành viên gửi tài liệu; người có quyền duyệt, yêu cầu sửa hoặc ẩn." },
  { Icon: Report, title: "Theo dõi tiến độ", text: "Tiến độ của từng thành viên. Gói trả phí có xu hướng 14 ngày và xuất CSV." },
  { Icon: Tutor, title: "Trợ lý Tutor trên tài liệu nhóm", text: "Câu trả lời trích dẫn đúng đoạn trong tài liệu đã duyệt." },
  { Icon: Group, title: "Vào nhóm bằng mã mời", text: "Nhóm công khai hoặc riêng tư, quyền chi tiết cho từng vai trò, và chat ngay trong nhóm." },
];

export function Groups() {
  return (
    <section id="nhom-hoc" aria-labelledby="groups-title" className={s.section}>
      <div className={s.wrap}>
        <div className={s.head}>
          <Reveal as="h2" variant="mask" id="groups-title" className={s.h2}>
            Nhóm học&nbsp;tập vận&nbsp;hành như một&nbsp;lớp.
          </Reveal>
          <p className={s.lede}>Chủ nhóm giao bài, duyệt tài liệu và theo dõi tiến độ của cả nhóm.</p>
        </div>
        <div className={s.groups}>
          <Reveal as="figure" variant="fade">
            <Parallax distance={40}>
              <div className={`${s.flatShot} ${s.groupShot}`}>
                <Image
                  quality={90}
                  src="/landing/group-rows.webp"
                  width={1310}
                  height={1350}
                  sizes="(min-width: 1024px) 560px, 100vw"
                  alt="Tab Bài tập của một nhóm học tập: danh sách bài với độ khó, số người đã hoàn thành và hạn nộp."
                />
              </div>
              <figcaption className={s.meta}>Tab Bài tập của một nhóm công khai trên CodeMentor.</figcaption>
            </Parallax>
          </Reveal>
          <div>
            <Reveal as="ul" variant="stagger-x" delay={150} className={s.groupList}>
              {CAPABILITIES.map(({ Icon, title, text }) => (
                <li key={title}>
                  <Icon aria-hidden />
                  <div>
                    <b>{title}</b>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </Reveal>
            <Link href="/workspace" className={s.arrowLink}>
              Tạo nhóm miễn phí <ArrowRightIcon aria-hidden className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
