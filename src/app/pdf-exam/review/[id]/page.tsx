import prisma from "@/lib/prisma";
import { getCurrentViewer } from "@/lib/viewer";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import ReviewClient from "./ReviewClient";

export const dynamic = "force-dynamic";

export default async function PdfReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await getCurrentViewer();
  const { id } = await params;

  const pdfDoc = await prisma.pdfDocument.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { questionNumber: "asc" },
      },
    },
  });

  if (!pdfDoc || !viewer.userId || pdfDoc.userId !== viewer.userId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 text-center gap-4">
        <h1 className="text-2xl font-bold">Document not found</h1>
        <p className="text-sm text-slate-500 max-w-md">
          This extracted paper does not exist or belongs to a different browser session or account.
        </p>
        <Link href="/pdf-exam" className={buttonVariants()}>
          Upload a Question Paper
        </Link>
      </div>
    );
  }

  return <ReviewClient document={pdfDoc} />;
}
