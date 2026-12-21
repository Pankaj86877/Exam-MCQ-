import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import TestClient from "./TestClient";

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const { id } = await params;

  // Fetch the test with its questions and options
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      exam: true,
      testQuestions: {
        orderBy: { order: 'asc' },
        include: {
          question: {
            include: {
              options: true,
            }
          }
        }
      }
    }
  });

  if (!test) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <h1 className="text-2xl font-bold">Test not found</h1>
      </div>
    );
  }

  // To prevent cheating, we should strip 'isCorrect' from the options before sending to client
  // But for this MVP local development, we will just pass it and ignore it on client.
  // In production, map over it and remove isCorrect.
  const secureTest = {
    ...test,
    testQuestions: test.testQuestions.map(tq => ({
      ...tq,
      question: {
        ...tq.question,
        options: tq.question.options.map(opt => ({
          id: opt.id,
          text: opt.text,
        }))
      }
    }))
  };

  return <TestClient test={secureTest as any} />;
}
