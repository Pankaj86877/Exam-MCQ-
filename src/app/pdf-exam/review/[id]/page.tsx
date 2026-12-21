import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import ReviewClient from "./ReviewClient";

export default async function PdfReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const { id } = await params;

  const pdfDoc = await prisma.pdfDocument.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { questionNumber: 'asc' }
      }
    }
  });

  if (!pdfDoc || pdfDoc.userId !== session.user.id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <h1 className="text-2xl font-bold">Document not found</h1>
      </div>
    );
  }

  return <ReviewClient document={pdfDoc} />;
}
