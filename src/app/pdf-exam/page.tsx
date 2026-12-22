import prisma from "@/lib/prisma";
import { getCurrentViewer } from "@/lib/viewer";
import PdfUploadClient from "./PdfUploadClient";

export const dynamic = "force-dynamic";

export default async function PdfExamPage() {
  const viewer = await getCurrentViewer();

  let myTests: Array<{ id: string; title: string; _count: { testQuestions: number }; createdAt: Date }> = [];
  if (viewer.userId) {
    try {
      myTests = await prisma.test.findMany({
        where: {
          ownerUserId: viewer.userId,
          isPublic: false,
        },
        include: {
          _count: { select: { testQuestions: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    } catch (err) {
      console.warn("Could not load user uploaded tests on /pdf-exam:", err);
    }
  }

  return (
    <PdfUploadClient
      isAuthenticated={viewer.kind === "user"}
      userName={viewer.name}
      myTests={myTests.map((t) => ({
        id: t.id,
        title: t.title,
        questionCount: t._count.testQuestions,
        createdAt: t.createdAt.toISOString(),
      }))}
    />
  );
}
