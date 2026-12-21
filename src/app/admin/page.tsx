import prisma from "@/lib/prisma";
import AdminClient from "./AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const exams = await prisma.exam.findMany({
    include: {
      stages: true
    }
  });

  return <AdminClient exams={exams} />;
}
