import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentViewer, canAccessTest } from "@/lib/viewer";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const viewer = await getCurrentViewer();
    const { id } = await params;

    const test = await prisma.test.findUnique({ where: { id } });
    if (!test || !canAccessTest(test, viewer.userId)) {
      return NextResponse.json({ message: "Test not found" }, { status: 404 });
    }

    // Only owner can permanently update a private test's default settings
    if (!test.isPublic && test.ownerUserId !== viewer.userId) {
      return NextResponse.json({ message: "Not allowed" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const durationMinutes =
      typeof body.durationMinutes === "number" && body.durationMinutes > 0
        ? Math.min(300, Math.round(body.durationMinutes))
        : test.durationMinutes;
    const marksPerQuestion =
      typeof body.marksPerQuestion === "number" && body.marksPerQuestion > 0
        ? body.marksPerQuestion
        : test.marksPerQuestion;
    const negativeMarking =
      typeof body.negativeMarking === "number" && body.negativeMarking >= 0
        ? body.negativeMarking
        : test.negativeMarking;

    const updated = await prisma.test.update({
      where: { id },
      data: {
        durationMinutes,
        marksPerQuestion,
        negativeMarking,
      },
    });

    return NextResponse.json({ test: updated });
  } catch (error) {
    console.error("Update test settings error:", error);
    return NextResponse.json(
      { message: "Unable to save exam settings." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const viewer = await getCurrentViewer();
    const { id } = await params;

    if (!viewer.userId) {
      return NextResponse.json({ message: "Not authorized" }, { status: 403 });
    }

    const test = await prisma.test.findUnique({ where: { id } });
    if (!test) {
      return NextResponse.json({ message: "Test not found" }, { status: 404 });
    }

    if (test.isPublic || test.ownerUserId !== viewer.userId) {
      return NextResponse.json(
        { message: "You can only delete your own uploaded tests." },
        { status: 403 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.testAttempt.deleteMany({ where: { testId: id } });
      await tx.test.delete({ where: { id } });
      if (test.sourcePdfId) {
        const remaining = await tx.test.count({
          where: { sourcePdfId: test.sourcePdfId },
        });
        if (remaining === 0) {
          await tx.pdfDocument.delete({ where: { id: test.sourcePdfId } }).catch(() => {});
        }
      }
    });

    return NextResponse.json({ message: "Test deleted" }, { status: 200 });
  } catch (error) {
    console.error("Delete test error:", error);
    return NextResponse.json(
      { message: "Unable to delete this test right now." },
      { status: 500 }
    );
  }
}
