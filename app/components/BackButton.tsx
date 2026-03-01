"use client";

import { useRouter, usePathname } from "next/navigation";

export default function BackButton() {
  const router = useRouter();
  const pathname = usePathname();

  // Hide on homepage
  if (pathname === "/") return null;

  return (
    <button
      onClick={() => router.back()}
      className="
        fixed top-4 left-4 z-50
        px-4 py-2
        rounded-full
        backdrop-blur-xl
        bg-white/10
        border border-white/20
        text-white text-sm font-medium
        shadow-lg
        hover:bg-white/20
        active:scale-95
        transition-all duration-200
      "
    >
      ← Back
    </button>
  );
}
