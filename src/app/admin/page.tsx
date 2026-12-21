import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import AdminClient from "./AdminClient";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  // TODO: Check if user is ADMIN. For MVP, we'll allow any logged-in user to see it 
  // or we can strictly enforce it if we update the user in DB.
  
  const exams = await prisma.exam.findMany({
    include: {
      stages: true
    }
  });

  return <AdminClient exams={exams} />;
}
