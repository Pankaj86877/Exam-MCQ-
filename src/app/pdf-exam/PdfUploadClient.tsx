"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import DeleteTestButton from "@/components/DeleteTestButton";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UploadCloud, FileText, X, CheckCircle2, Loader2, AlertCircle, AlertTriangle } from "lucide-react";

interface OwnedTestSummary {
  id: string;
  title: string;
  questionCount: number;
  createdAt: string;
}

interface DuplicateNotice {
  message: string;
  existingDocumentId: string;
  existingTestId: string | null;
  existingTitle: string;
}

export default function PdfUploadClient({
  isAuthenticated,
  userName,
  myTests,
}: {
  isAuthenticated: boolean;
  userName: string;
  myTests: OwnedTestSummary[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState<DuplicateNotice | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [processingStage, setProcessingStage] = useState(0);

  const MAX_FILE_SIZE_MB = 100;

  const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".webp"];
  const ALLOWED_MIME_TYPES = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg",
    "image/webp",
  ];

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    setError("");
    setDuplicate(null);
    const lowerName = selectedFile.name.toLowerCase();
    const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasAllowedMime = ALLOWED_MIME_TYPES.includes(selectedFile.type);
    if (!hasAllowedExt && !hasAllowedMime) {
      setError("Please upload a valid PDF, DOC, DOCX, PNG, JPG, or WebP file.");
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File size exceeds the ${MAX_FILE_SIZE_MB}MB limit.`);
      return;
    }
    setFile(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
    e.target.value = "";
  };

  const removeFile = () => {
    setFile(null);
    setError("");
    setDuplicate(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async (force = false) => {
    if (!file) return;

    setError("");
    setDuplicate(null);
    setIsUploading(true);
    setProcessingStage(1);

    const formData = new FormData();
    formData.append("pdf", file);

    try {
      const uploadUrl = force ? "/api/pdf-exam/upload?force=true" : "/api/pdf-exam/upload";
      const uploadRes = await fetch(uploadUrl, {
        method: "POST",
        body: formData,
      });

      if (uploadRes.status === 409) {
        const dupData = await uploadRes.json().catch(() => ({}));
        if (dupData?.duplicate) {
          setDuplicate(dupData);
          setIsUploading(false);
          setProcessingStage(0);
          return;
        }
      }

      if (!uploadRes.ok) {
        if (uploadRes.status === 413) {
          throw new Error(
            "File is too large for Vercel's 4.5 MB serverless upload limit. Use a smaller file or upload on localhost."
          );
        }
        const rawText = await uploadRes.text().catch(() => "");
        let serverMessage = "";
        try {
          serverMessage = JSON.parse(rawText).message || "";
        } catch {
          serverMessage = rawText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
        }
        throw new Error(serverMessage || `Upload failed (HTTP ${uploadRes.status}).`);
      }

      const uploadData = await uploadRes.json();
      const documentId = uploadData.documentId;

      if (uploadData.processed) {
        setProcessingStage(5);
      } else {
        setProcessingStage(2);
        const processRes = await fetch(`/api/pdf-exam/process/${documentId}`, {
          method: "POST",
        });
        if (!processRes.ok) {
          const errData = await processRes.json().catch(() => ({}));
          throw new Error(errData.message || "Failed to process the document.");
        }
        setProcessingStage(5);
      }

      setTimeout(() => {
        router.push(`/pdf-exam/review/${documentId}`);
      }, 600);
    } catch (err: unknown) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during processing."
      );
      setIsUploading(false);
      setProcessingStage(0);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-hidden">
      <SiteHeader isAuthenticated={isAuthenticated} userName={userName} />

      <main className="flex-1 px-4 py-8 sm:py-12">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-3">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Apna paper upload karo,{" "}
              <span className="nk-gradient-text">exam banao</span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
              PDF, DOC, DOCX ya photo paper daalo — do-column papers, answer key aur scanned images bhi support karta hai.
            </p>
          </div>

          <Card className="nk-card border shadow-sm">
            <CardHeader className="text-center pb-4">
              <CardTitle>Question Paper Upload</CardTitle>
              <CardDescription>
                PDF, DOC, DOCX, PNG, JPG, WebP (Max {MAX_FILE_SIZE_MB}MB) • Aapka paper private rahega
              </CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-4 p-4 rounded-md bg-red-50 border border-red-200 flex items-start gap-3 text-red-700 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-sm font-medium break-words">{error}</div>
                </div>
              )}

              {duplicate && (
                <div className="mb-4 p-4 rounded-md bg-amber-50 border border-amber-300 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 space-y-3">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
                    <div className="text-sm">
                      <p className="font-semibold">Duplicate paper detected</p>
                      <p>{duplicate.message} Would you like to open the existing one instead?</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {duplicate.existingTestId ? (
                      <Link
                        href={`/pdf-exam/configure/${duplicate.existingTestId}`}
                        className={buttonVariants({ size: "sm" })}
                      >
                        Open Existing Exam
                      </Link>
                    ) : (
                      <Link
                        href={`/pdf-exam/review/${duplicate.existingDocumentId}`}
                        className={buttonVariants({ size: "sm" })}
                      >
                        Open Existing Review
                      </Link>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleUpload(true)}
                    >
                      Upload Again Anyway
                    </Button>
                  </div>
                </div>
              )}

              {!isUploading ? (
                <div className="space-y-6">
                  <div
                    className={`relative flex flex-col items-center justify-center p-8 sm:p-12 border-2 border-dashed rounded-xl transition-colors cursor-pointer text-center ${
                      dragActive
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/10"
                        : "border-slate-300 hover:border-slate-400 dark:border-slate-700"
                    }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                  >
                    <input
                      id="question-paper-file"
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp"
                      onChange={handleChange}
                      className="sr-only"
                    />
                    <UploadCloud className="w-10 h-10 sm:w-12 sm:h-12 text-slate-400 mb-3" />
                    <div className="text-base sm:text-lg font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Drag &amp; drop your PDF, DOC, DOCX, or image here
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-4">
                      or click below to choose a file from your device
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      Browse Files
                    </Button>
                  </div>

                  {file && (
                    <div className="flex items-center justify-between p-4 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 gap-2">
                      <div className="flex items-center gap-3 overflow-hidden min-w-0">
                        <FileText className="w-7 h-7 text-blue-600 shrink-0" />
                        <div className="truncate">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {file.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {(file.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={removeFile}
                        className="text-slate-500 hover:text-red-600 shrink-0"
                      >
                        <X className="w-5 h-5" />
                      </Button>
                    </div>
                  )}

                  <Button
                    onClick={() => handleUpload(false)}
                    className="w-full"
                    size="lg"
                    disabled={!file}
                  >
                    PDF upload karo &amp; sawal nikalo
                  </Button>
                </div>
              ) : (
                <div className="py-10 px-4 flex flex-col items-center justify-center">
                  <h3 className="text-lg sm:text-xl font-semibold mb-6">
                    Paper read ho raha hai...
                  </h3>
                  <div className="w-full max-w-sm space-y-4">
                    <ProcessingStep title="File upload ho gayi" active={processingStage >= 1} done={processingStage > 1} />
                    <ProcessingStep title="Columns aur layout padh rahe hain" active={processingStage >= 2} done={processingStage > 2} />
                    <ProcessingStep
                      title="Sawal aur answer key nikaal rahe hain"
                      active={processingStage >= 1}
                      done={processingStage >= 5}
                      spinner={processingStage >= 1 && processingStage < 5}
                    />
                    <ProcessingStep title="Review ke liye ready" active={processingStage >= 5} done={processingStage >= 5} />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Private Uploaded Papers for this browser / account */}
          {myTests.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold">Mere Uploaded Papers</h2>
                {!isAuthenticated && (
                  <Link href="/signup" className="text-xs font-medium text-primary hover:underline whitespace-nowrap">
                    Account banao aur save rakho
                  </Link>
                )}
              </div>
              <div className="space-y-3">
                {myTests.map((t) => (
                  <div
                    key={t.id}
                    className="nk-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold truncate">{t.title}</h3>
                      <p className="text-xs text-muted-foreground">
                        {t.questionCount} sawal • Sirf aapke liye private
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Link
                        href={`/pdf-exam/configure/${t.id}`}
                        className={buttonVariants({ size: "sm" })}
                      >
                        Test shuru karo
                      </Link>
                      <DeleteTestButton testId={t.id} title={t.title} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function ProcessingStep({
  title,
  active,
  done,
  spinner,
}: {
  title: string;
  active: boolean;
  done: boolean;
  spinner?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 ${
        active ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-600"
      }`}
    >
      {done ? (
        <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
      ) : spinner ? (
        <Loader2 className="w-5 h-5 text-blue-500 animate-spin shrink-0" />
      ) : (
        <div className="w-5 h-5 rounded-full border-2 border-current shrink-0" />
      )}
      <span className={`text-sm font-medium ${active && !done ? "animate-pulse" : ""}`}>
        {title}
      </span>
    </div>
  );
}
