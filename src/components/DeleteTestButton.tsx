"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DeleteTestButton({
  testId,
  title,
}: {
  testId: string;
  title: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    const ok = window.confirm(`Delete "${title}"? This will remove all its attempts too.`);
    if (!ok) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/tests/${testId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.message || "Could not delete this test.");
        return;
      }
      router.refresh();
    } catch {
      alert("Network error while deleting test.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={deleting}
      onClick={handleDelete}
      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
    >
      <Trash2 className="w-4 h-4 mr-1" />
      {deleting ? "Deleting..." : "Delete"}
    </Button>
  );
}
