import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "mammoth", "word-extractor", "tesseract.js"],
  /* config options here */
};

export default nextConfig;
