"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleNotchIcon as Loader2, MapTrifoldIcon as MapIcon } from "@phosphor-icons/react/ssr";
import { Modal, StatStrip, formatVndPrice } from "@codementor/ui";
import { BreadcrumbTitle } from "@/components/app-breadcrumb";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SaveButton } from "@/features/saved/components/save-button";
import { ReportButton } from "@/features/reports/report-button";
import { CourseCard } from "@/components/course-card";
import { CertificateSection } from "@/features/certificates/certificate-section";
import { RecommendedRoadmaps } from "@/components/recommendation/recommended";
import { api } from "@/lib/api";
import { commerceApi } from "@/features/commerce/api";
import { summarizeRoadmapPricing } from "@/lib/catalogue/roadmap-pricing";
import type { CourseDetail, RoadmapCourseBlocker, RoadmapDetail, RoadmapProgress } from "@/types/catalogue";

const LEVEL_LABEL: Record<string, string> = {
  none: "Chưa có nền",
  basic: "Cơ bản",
  intermediate: "Trung cấp",
  experienced: "Nâng cao",
};

const FIELD_LABEL: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  fullstack: "Fullstack",
  mobile: "Mobile",
  data_ai: "Data & AI",
  foundation: "Nền tảng",
};

/** Khóa học viên định bỏ qua thứ tự để học, cùng các khóa bắt buộc phía trước chưa xong. */
interface SkipRequest {
  courseId: string;
  position: number;
  title: string;
  blockers: RoadmapCourseBlocker[];
}

export function RoadmapDetailView({ roadmapId }: { roadmapId: string }) {
  const router = useRouter();
  const [skip, setSkip] = useState<SkipRequest | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapDetail | null>(null);
  const [progress, setProgress] = useState<RoadmapProgress | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Chi tiết từng khóa — thumbnail, tác giả, mô tả — không nằm trong payload lộ trình
  // (`RoadmapDetail.courses` chỉ có id/vị trí/tiêu đề/thời lượng), nên tải thêm cho mỗi
  // khóa. `allSettled`: một khóa bị gỡ hay lỗi tải không được kéo sập cả danh sách.
  const [courseDetails, setCourseDetails] = useState<Map<string, CourseDetail>>(new Map());

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.roadmaps.detail(roadmapId), api.roadmaps.progress(roadmapId)])
      .then(([data, nextProgress]) => {
        if (!cancelled) {
          setRoadmap(data);
          setProgress(nextProgress);
        }
      })
      .catch((cause: unknown) =>
        !cancelled && setError(cause instanceof Error ? cause.message : "Không tải được lộ trình"),
      );
    return () => {
      cancelled = true;
    };
  }, [roadmapId]);

  useEffect(() => {
    if (!roadmap) return;
    let cancelled = false;
    // Giá không nằm trong `GET /courses/:id` — lấy từ offer như trang chi tiết khóa học.
    // Offer lỗi thì vẫn vẽ thẻ, chỉ thiếu giá.
    const withOffer = (id: string) =>
      Promise.all([api.courses.detail(id), commerceApi.offer(id).catch(() => null)]).then(
        ([detail, offer]): CourseDetail =>
          offer
            ? {
                ...detail,
                priceVnd: offer.priceVnd,
                listPriceVnd: offer.listPriceVnd,
                discountPercent: offer.discountPercent,
                promotion: offer.promotion,
                owned: offer.owned,
              }
            : detail,
      );
    Promise.allSettled(roadmap.courses.map((course) => withOffer(course.courseId))).then(
      (results) => {
        if (cancelled) return;
        const byId = new Map<string, CourseDetail>();
        results.forEach((result) => {
          if (result.status === "fulfilled") byId.set(result.value.id, result.value);
        });
        setCourseDetails(byId);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [roadmap]);

  if (error) {
    return (
      <Card className="border-dashed p-10 text-center">
        <p className="text-sm font-semibold text-navy">Không mở được lộ trình này</p>
        <p className="mt-1 text-xs text-text-muted">{error}</p>
        <Link href="/roadmaps" className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">
          Quay lại danh sách lộ trình
        </Link>
      </Card>
    );
  }

  if (!roadmap) {
    return (
      <div className="flex items-center gap-2 p-10 text-sm text-text-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải lộ trình...
      </div>
    );
  }

  // The service sends them ordered, but the order is the whole point of a roadmap —
  // rendering it wrong would teach the wrong sequence, so sort rather than assume.
  const courses = [...roadmap.courses].sort((a, b) => a.position - b.position);
  const progressByCourse = new Map(progress?.courses.map((course) => [course.courseId, course]));
  // Học phí: API tính sẵn tổng của lộ trình; backend cũ chưa có trường đó thì cộng từ giá
  // từng khóa đã tải — chỉ khi ĐỦ mọi khóa, cộng thiếu một khóa là con số sai.
  const loadedAll = courses.length > 0 && courses.every((course) => courseDetails.has(course.courseId));
  const pricing = roadmap.pricing ?? (loadedAll
    ? summarizeRoadmapPricing(courses.map((course) => courseDetails.get(course.courseId)!))
    : null);
  // Phần người xem còn phải trả: bỏ các khóa đã mua. Chỉ nói khi khác tổng.
  const remainingVnd = loadedAll
    ? courses.reduce((sum, course) => {
        const detail = courseDetails.get(course.courseId)!;
        return sum + (detail.owned ? 0 : (detail.priceVnd ?? 0));
      }, 0)
    : null;

  async function startRoadmap() {
    setEnrolling(true);
    setError(null);
    try {
      await api.roadmaps.enroll(roadmapId);
      setProgress(await api.roadmaps.progress(roadmapId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể bắt đầu lộ trình");
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <div>
      <BreadcrumbTitle slug={roadmapId} title={roadmap.title} />
      <PageHeader
        icon={MapIcon}
        title={roadmap.title}
        subtitle={roadmap.shortDescription ?? undefined}
        actions={<div className="flex items-center gap-2">
          <SaveButton compact targetType="ROADMAP" targetId={roadmap.id} />
          <ReportButton compact targetType="ROADMAP" targetId={roadmap.id} />
          {progress?.enrollment ? (
            <Badge tone={progress.enrollment.status === "completed" ? "success" : "navy"}>
              {progress.enrollment.status === "completed" ? "Đã hoàn thành" : `${Math.round(progress.enrollment.progressPercent)}% tiến độ`}
            </Badge>
          ) : (
            <Button onClick={() => void startRoadmap()} disabled={enrolling || courses.length === 0}>
              {enrolling ? "Đang bắt đầu..." : "Bắt đầu lộ trình"}
            </Button>
          )}
        </div>}
      />

      {roadmap.description && (
        <p className="mb-4 max-w-prose text-sm leading-relaxed text-text-muted">{roadmap.description}</p>
      )}

      <StatStrip
        className="mb-5"
        stats={[
          { label: "Lĩnh vực", value: FIELD_LABEL[roadmap.field] ?? roadmap.field },
          { label: "Trình độ", value: LEVEL_LABEL[roadmap.level] ?? roadmap.level },
          { label: "Khóa học", value: courses.length },
          { label: "Giờ học", value: roadmap.estimatedHours ?? "—" },
          ...(pricing
            ? [{
                label: "Học phí",
                value: remainingVnd !== null && remainingVnd !== pricing.totalVnd
                  ? `${formatVndPrice(pricing.totalVnd)} · bạn còn ${formatVndPrice(remainingVnd)}`
                  : formatVndPrice(pricing.totalVnd),
              }]
            : []),
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0">
          <h2 className="mb-1 text-base font-bold text-navy">Khóa học trong lộ trình</h2>
          <p className="mb-3 text-xs text-text-faint">
            Học theo thứ tự bên dưới — mỗi khóa dựa trên khóa trước nó.
          </p>
          {courses.length === 0 ? (
            <Card className="border-dashed p-8 text-center">
              <p className="text-sm font-semibold text-navy">Lộ trình chưa có khóa học nào</p>
              <p className="mt-1 text-xs text-text-faint">Giảng viên đang biên soạn nội dung.</p>
            </Card>
          ) : (
            <ul className="flex flex-col gap-3">
              {courses.map((course) => {
                const detail = courseDetails.get(course.courseId);
                const courseProgress = progressByCourse.get(course.courseId);
                // Thứ tự là khóa mềm (ADR 0005): khóa nào cũng mở, nhưng bắt đầu một khóa khi
                // còn khóa bắt buộc phía trước chưa xong thì hỏi lại một lần. Đã ghi danh rồi
                // thì không hỏi nữa — họ đã chọn, hỏi mỗi lần vào chỉ là phiền.
                const started = Boolean(courseProgress?.enrollmentStatus) && courseProgress?.enrollmentStatus !== "dropped";
                const blockers = started ? [] : (courseProgress?.blockedBy ?? []);
                return (
                  // Số thứ tự đứng NGOÀI thẻ, không đè lên thumbnail — layout ngang đặt
                  // thumbnail bên trái, thông tin bên phải, nên không còn chỗ nào để lồng số
                  // thứ tự vào ảnh bìa nữa.
                  //
                  // Đường nối dọc giữa các số cho thấy đây là một chuỗi, không phải năm thẻ
                  // ngang hàng; bước đã xong chuyển sang cam để nhìn ra mình đang ở đâu.
                  <li
                    key={course.courseId}
                    className="relative flex items-start gap-3 before:absolute before:top-9 before:-bottom-3 before:left-3.5 before:w-px before:bg-border last:before:hidden"
                  >
                    <span
                      className={`relative mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                        courseProgress?.enrollmentStatus === "completed"
                          ? "bg-primary text-on-ink"
                          : "bg-navy text-on-ink"
                      }`}
                    >
                      {course.position}
                    </span>
                    <div className="min-w-0 flex-1">
                      <CourseCard
                        layout="horizontal"
                        // Mô tả, tác giả, số chương/bài đến từ `courseDetails`, không từ
                        // payload lộ trình — `RoadmapDetail.courses` chỉ mang id/vị
                        // trí/tiêu đề/thời lượng.
                        course={{
                          ...detail,
                          id: course.courseId,
                          slug: course.slug,
                          title: course.title,
                          durationHours: course.durationHours,
                        }}
                        // Backend chỉ trả khoá đã rời `published` cho người còn quyền học nó
                        // (đã ghi danh/đã mua) — họ vẫn mở được, nhưng nên biết khoá đã ngừng phát hành.
                        tags={[
                          ...(course.isOptional ? ["Tự chọn"] : []),
                          ...(course.status !== "published" ? ["Đã ngừng phát hành"] : []),
                        ]}
                        state={courseProgress?.enrollmentStatus === "completed" ? "completed" : undefined}
                        note={
                          blockers.length > 0
                            ? `Nên học sau ${blockers.map((b) => `khóa ${b.position}`).join(", ")}`
                            : undefined
                        }
                        // Chưa bắt đầu lộ trình thì không có tiến độ để nói, 0% chỉ là nhiễu.
                        progressPercent={progress?.enrollment ? courseProgress?.progressPercent : undefined}
                        owned={detail?.owned}
                        // `via` để trang khóa học ghi danh kèm lộ trình — backend dựa vào đó ghi
                        // nhận lượt bỏ qua thứ tự cho báo cáo.
                        href={`/courses/${course.courseId}?via=${roadmapId}`}
                        onOpen={
                          blockers.length > 0
                            ? (event) => {
                                event.preventDefault();
                                setSkip({
                                  courseId: course.courseId,
                                  position: course.position,
                                  title: course.title,
                                  blockers,
                                });
                              }
                            : undefined
                        }
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          {roadmap.prerequisiteNote && (
            <Card className="p-4">
              <h2 className="mb-2 text-sm font-bold text-navy">Điều kiện tiên quyết</h2>
              <p className="text-xs leading-relaxed text-text-muted">{roadmap.prerequisiteNote}</p>
            </Card>
          )}
          <Card className="p-4">
            <h2 className="mb-2 text-sm font-bold text-navy">Bắt đầu từ đâu</h2>
            <p className="mb-3 text-xs leading-relaxed text-text-muted">
              {courses.length > 0
                ? `Khóa đầu tiên là “${courses[0].title}”.`
                : "Chưa có khóa học nào để bắt đầu."}
            </p>
            {courses.length > 0 && progress?.enrollment && (
              <Link href={`/courses/${progress.courses.find((course) => course.enrollmentStatus !== "completed")?.courseId ?? courses[0].courseId}?via=${roadmapId}`} className="block rounded-md bg-primary px-3.5 py-2.5 text-center text-sm font-semibold text-on-ink transition-colors hover:bg-primary-hover">
                Tiếp tục lộ trình
              </Link>
            )}
            {courses.length > 0 && !progress?.enrollment && (
              <Button className="w-full" onClick={() => void startRoadmap()} disabled={enrolling}>
                {enrolling ? "Đang bắt đầu..." : "Bắt đầu học"}
              </Button>
            )}
          </Card>
        </aside>
      </div>

      <CertificateSection subject="roadmap" subjectId={roadmap.id} />

      {skip && (
        <Modal
          open
          onClose={() => setSkip(null)}
          title="Bỏ qua thứ tự lộ trình?"
          width="sm"
          footer={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push(`/courses/${skip.blockers[0].courseId}?via=${roadmapId}`)}
              >
                Học khóa {skip.blockers[0].position}
              </Button>
              <Button size="sm" onClick={() => router.push(`/courses/${skip.courseId}?via=${roadmapId}`)}>
                Bỏ qua, học khóa {skip.position}
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-text">
            Bạn chưa hoàn thành{" "}
            {skip.blockers.map((b, i) => (
              <span key={b.courseId}>
                {i > 0 && ", "}
                khóa {b.position} <strong>“{b.title}”</strong>
              </span>
            ))}
            . Xác nhận bỏ qua để học khóa {skip.position} <strong>“{skip.title}”</strong>?
          </p>
          <p className="mt-2 text-xs text-text-muted">
            Lộ trình được sắp để mỗi khóa dựa trên khóa trước nó. Bạn vẫn có thể quay lại học các khóa
            đã bỏ qua bất cứ lúc nào.
          </p>
        </Modal>
      )}

      {/* `excludeId`: service chỉ loại lộ trình học viên ĐÃ ghi danh, nên trang chi tiết
          của một lộ trình chưa ghi danh sẽ tự đề xuất chính nó. */}
      <div className="mt-8">
        <RecommendedRoadmaps excludeId={roadmapId} title="Lộ trình liên quan" />
      </div>
    </div>
  );
}
