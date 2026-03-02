"use client";

import { useEffect, useState } from "react";

export default function CreatorPill() {
  const [visible, setVisible] = useState(true);
  const [lastScroll, setLastScroll] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScroll = window.scrollY;

      if (currentScroll > lastScroll && currentScroll > 100) {
        // scrolling down
        setVisible(false);
      } else {
        // scrolling up
        setVisible(true);
      }

      setLastScroll(currentScroll);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScroll]);

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-500 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
      }`}
    >
      <div
        className="flex items-center gap-4 px-5 py-3 rounded-full 
      bg-white/10 backdrop-blur-xl border border-white/20 shadow-xl"
      >
        {/* Desktop Text */}
        <span className="hidden md:block text-sm text-white font-medium">
          Built by Shah ❤️
        </span>

        {/* X */}
        <a
          href="https://x.com/ai_with_shah"
          target="_blank"
          rel="noopener noreferrer"
          className="text-white hover:scale-110 transition"
        >
          X
        </a>

        {/* Coffee */}
        <a
          href="https://buymeacoffee.com/ai_with_shah"
          target="_blank"
          rel="noopener noreferrer"
          className="text-white hover:scale-110 transition"
        >
          ☕
        </a>
      </div>
    </div>
  );
}
