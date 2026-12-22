import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import AdminClient from "./AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch (err) {
    console.warn("Admin session check failed:", err);
  }
  if (!session?.user?.id) {
    redirect("/login");
  }

  const exams = await prisma.exam.findMany({
    include: {
      stages: true
    }
  });

  return <AdminClient exams={exams} />;
}
