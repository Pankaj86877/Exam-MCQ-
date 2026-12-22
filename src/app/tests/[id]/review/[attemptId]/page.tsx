import { redirect } from "next/navigation";

export default async function TestReviewRedirectPage({
  params,
}: {
  params: Promise<{ id: string; attemptId: string }>;
}) {
  const { id, attemptId } = await params;
  redirect(`/tests/${id}/results/${attemptId}`);
}
