import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Sarkari Exam Practice | Neepank",
    template: "%s | Neepank",
  },
  description:
    "Apna question paper upload karo (PDF, DOC, DOCX ya image) aur asli exam jaisa online test do — timer, random sawal, negative marking aur result review ke saath.",
  icons: {
    icon: "/neepank-icon.png",
    apple: "/neepank-icon.png",
  },
};

const themeInitScript = `
(function(){
  try {
    var saved = localStorage.getItem('nk-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col overflow-x-hidden bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
