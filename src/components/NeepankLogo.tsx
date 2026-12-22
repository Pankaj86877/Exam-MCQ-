import Image from "next/image";

export default function NeepankLogo({
  size = "md",
  showToolName = false,
}: {
  size?: "sm" | "md" | "lg";
  showToolName?: boolean;
}) {
  const iconPx = size === "sm" ? 26 : size === "lg" ? 40 : 32;
  const textClass =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-2xl"
      : "text-lg sm:text-xl";

  return (
    <span className="inline-flex items-center gap-2 select-none whitespace-nowrap shrink-0">
      <Image
        src="/neepank-icon.png"
        alt="Neepank"
        width={iconPx}
        height={iconPx}
        className="object-contain shrink-0"
        priority
      />
      <span className={`font-bold tracking-tight text-foreground ${textClass}`}>
        Neepank
      </span>
      {showToolName && (
        <span className="hidden sm:inline-block text-xs font-medium text-muted-foreground pl-2 border-l border-border">
          Exam Practice
        </span>
      )}
    </span>
  );
}
