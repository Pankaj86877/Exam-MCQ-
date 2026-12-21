import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import ConfigureClient from "./ConfigureClient";

export default async function ConfigureExamPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const { id } = await params;

  // The id here is the Test ID
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      testQuestions: true
    }
  });

  if (!test) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <h1 className="text-2xl font-bold">Exam not found</h1>
      </div>
    );
  }

  return <ConfigureClient test={test} />;
}
