"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UploadCloud, FileText, X, CheckCircle2, Loader2, AlertCircle } from "lucide-react";

export default function PdfUploadClient({ userName }: { userName: string }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  
  // Processing state
  const [isUploading, setIsUploading] = useState(false);
  const [processingStage, setProcessingStage] = useState(0); 
  // 0 = none, 1 = uploading, 2 = reading, 3 = extracting text, 4 = detecting questions, 5 = done
  
  const MAX_FILE_SIZE_MB = 100;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".webp"];
  const ALLOWED_MIME_TYPES = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg",
    "image/webp",
  ];

  const validateAndSetFile = (selectedFile: File) => {
    setError("");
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
    // Reset so selecting the same file again still triggers onChange
    e.target.value = "";
  };

  const removeFile = () => {
    setFile(null);
    setError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setIsUploading(true);
    setProcessingStage(1); // Uploading
    
    const formData = new FormData();
    formData.append("pdf", file);
    
    try {
      // 1. Upload the PDF
      const uploadRes = await fetch("/api/pdf-exam/upload", {
        method: "POST",
        body: formData,
      });
      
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
        throw new Error(
          serverMessage || `Upload failed (HTTP ${uploadRes.status}).`
        );
      }
      
      const uploadData = await uploadRes.json();
      const documentId = uploadData.documentId;

      if (uploadData.processed) {
        setProcessingStage(5); // Upload API already extracted questions in memory
      } else {
        // 2. Fallback: trigger separate processing route if not already processed
        setProcessingStage(2);

        const processRes = await fetch(`/api/pdf-exam/process/${documentId}`, {
          method: "POST",
        });

        if (!processRes.ok) {
          const errData = await processRes.json().catch(() => ({}));
          throw new Error(errData.message || "Failed to process the document.");
        }

        setProcessingStage(5); // Done
      }
      
      // 3. Redirect to Review Screen
      setTimeout(() => {
        router.push(`/pdf-exam/review/${documentId}`);
      }, 1000);
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during processing.");
      setIsUploading(false);
      setProcessingStage(0);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <Link className="flex items-center justify-center" href="/">
          <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-slate-100">
            BankPrep<span className="text-blue-600 dark:text-blue-500">AI</span>
          </span>
        </Link>
        <div className="ml-auto flex gap-6 items-center">
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            Dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1 p-8">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Turn Any Question Paper Into a Real Exam</h1>
            <p className="text-lg text-slate-500 dark:text-slate-400 mt-4 max-w-2xl mx-auto">
              Upload a question-paper PDF, Word document (DOC / DOCX), or scanned image — BankPrepAI uses hybrid text extraction + Tesseract.js OCR to convert it into an interactive computer-based test.
            </p>
          </div>
          
          <Card className="border-2 shadow-sm">
            <CardHeader className="text-center pb-4">
              <CardTitle>Upload Question Paper</CardTitle>
              <CardDescription>Supported formats: PDF, DOC, DOCX, PNG, JPG, WebP (Max {MAX_FILE_SIZE_MB}MB) • Scanned papers use Tesseract.js OCR</CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-4 p-4 rounded-md bg-red-50 border border-red-200 flex items-start gap-3 text-red-700 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-sm font-medium">{error}</div>
                </div>
              )}
              
              {!isUploading ? (
                <div className="space-y-6">
                  <div 
                    className={`relative flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-xl transition-colors cursor-pointer ${
                      dragActive ? "border-blue-500 bg-blue-50 dark:bg-blue-900/10" : "border-slate-300 hover:border-slate-400 dark:border-slate-700"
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
                    <UploadCloud className="w-12 h-12 text-slate-400 mb-4" />
                    <div className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Drag & drop your PDF, DOC, DOCX, or image here
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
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
                    <div className="flex items-center justify-between p-4 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <FileText className="w-8 h-8 text-blue-600 shrink-0" />
                        <div className="truncate">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{file.name}</p>
                          <p className="text-xs text-slate-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={removeFile} className="text-slate-500 hover:text-red-600">
                        <X className="w-5 h-5" />
                      </Button>
                    </div>
                  )}

                  <Button 
                    onClick={handleUpload} 
                    className="w-full" 
                    size="lg"
                    disabled={!file}
                  >
                    Upload and Extract Questions
                  </Button>
                </div>
              ) : (
                <div className="py-12 px-6 flex flex-col items-center justify-center">
                  <h3 className="text-xl font-semibold mb-8">Processing your question paper...</h3>
                  
                  <div className="w-full max-w-sm space-y-4">
                    <ProcessingStep title="Document uploaded" active={processingStage >= 1} done={processingStage > 1} />
                    <ProcessingStep title="Reading document" active={processingStage >= 2} done={processingStage > 2} />
                    <ProcessingStep title="Extracting text & identifying options" active={processingStage >= 3} done={processingStage > 4} spinner={processingStage >= 2 && processingStage < 5} />
                    <ProcessingStep title="Validating extraction" active={processingStage >= 5} done={processingStage >= 5} />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function ProcessingStep({ title, active, done, spinner }: { title: string, active: boolean, done: boolean, spinner?: boolean }) {
  return (
    <div className={`flex items-center gap-3 ${active ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-600"}`}>
      {done ? (
        <CheckCircle2 className="w-5 h-5 text-green-500" />
      ) : spinner ? (
        <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
      ) : (
        <div className="w-5 h-5 rounded-full border-2 border-current" />
      )}
      <span className={`font-medium ${active && !done ? "animate-pulse" : ""}`}>{title}</span>
    </div>
  );
}
