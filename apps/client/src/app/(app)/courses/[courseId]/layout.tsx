import { notFound } from "next/navigation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Course URLs carry the UUID, never the slug. Anything else (a slug typed by hand, an old
 * link) used to reach the API, come back 400 and leave a blank page; it is a 404 instead.
 * A layout so the course page and every lesson under it are covered by one check.
 */
export default async function CourseLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  if (!UUID.test(courseId)) notFound();
  return children;
}
