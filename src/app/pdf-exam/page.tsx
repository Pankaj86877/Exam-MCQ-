import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import PdfUploadClient from "./PdfUploadClient";

export default async function PdfExamPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return <PdfUploadClient userName={session.user?.name || "Student"} />;
}
