"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRef } from "react";
function getThumb(url: string, height: number) {
  return (
    url.replace(
      "/storage/v1/object/public/",
      "/storage/v1/render/image/public/"
    ) + `?height=${height}&quality=90&resize=contain`
  );
}

type Wallpaper = {
  id: string;
  image_url: string;
  created_at: string;
  title?: string;
  category?: string;
};

export default function Home() {
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [featured, setFeatured] = useState<Wallpaper | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Wallpaper | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [user, setUser] = useState<any>(null);
  const isAdmin = user?.email === "slaunda014@gmail.com";
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  async function handleDownload(url: string, title?: string) {
    try {
      const response = await fetch(url);
      const blob = await response.blob();

      const blobUrl = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = title ? `${title}.jpg` : "wallpaper.jpg";
      document.body.appendChild(a);
      a.click();
      a.remove();

      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Download failed:", error);
    }
  }

  useEffect(() => {
    fetchWallpapers(0);
  }, []);
  useEffect(() => {
    if (page === 0) return;

    fetchWallpapers(page);
  }, [page]);
  useEffect(() => {
    let animationFrame: number;

    const scroll = () => {
      if (!scrollRef.current || isPaused) {
        animationFrame = requestAnimationFrame(scroll);
        return;
      }

      scrollRef.current.scrollLeft += 0.5;

      // reset for infinite loop
      if (scrollRef.current.scrollLeft >= scrollRef.current.scrollWidth / 2) {
        scrollRef.current.scrollLeft = 0;
      }

      animationFrame = requestAnimationFrame(scroll);
    };

    animationFrame = requestAnimationFrame(scroll);

    return () => cancelAnimationFrame(animationFrame);
  }, [isPaused]);
  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
    };

    getUser();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  async function fetchWallpapers(pageNumber = 0) {
    const pageSize = 9;
    const from = pageNumber * pageSize;
    const to = from + pageSize - 1;

    // 1️⃣ Fetch Daily Drop ONLY once
    if (pageNumber === 0) {
      const { data: dailyDrop } = await supabase
        .from("wallpapers")
        .select("*")
        .eq("is_daily_drop", true)
        .maybeSingle();

      if (dailyDrop) {
        setFeatured(dailyDrop);
      } else {
        setFeatured(null);
      }
    }

    // 2️⃣ Fetch Grid Wallpapers (NOT daily drop)
    const { data } = await supabase
      .from("wallpapers")
      .select("*")
      .eq("is_daily_drop", false)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (!data || data.length === 0) {
      setHasMore(false);
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    if (pageNumber === 0) {
      setWallpapers(data);
    } else {
      setWallpapers((prev) => [...prev, ...data]);
    }

    if (data.length < pageSize) {
      setHasMore(false);
    }

    setLoading(false);
    setLoadingMore(false);
  }
  useEffect(() => {
    const handleScroll = () => {
      const nav = document.getElementById("navbar");
      if (!nav) return;

      if (window.scrollY > 50) {
        nav.classList.add("bg-white/80", "shadow-md");
      } else {
        nav.classList.remove("bg-white/80", "shadow-md");
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleInfiniteScroll = () => {
      if (loadingMore || !hasMore) return;

      if (
        window.innerHeight + window.scrollY >=
        document.body.offsetHeight - 300
      ) {
        setLoadingMore(true);
        setPage((prev) => prev + 1);
      }
    };

    window.addEventListener("scroll", handleInfiniteScroll);
    return () => window.removeEventListener("scroll", handleInfiniteScroll);
  }, [loadingMore, hasMore]);

  const filteredWallpapers =
    activeCategory === "All"
      ? wallpapers
      : wallpapers.filter((w) => w.category === activeCategory);

  return (
    <main className="min-h-screen bg-[#0b0f19] text-white relative">
      {/* Glass Navbar */}
      <div
        id="navbar"
        className="fixed top-0 left-0 right-0 backdrop-blur-xl bg-black/40 border-b border-white/10 z-40 transition-all duration-500"
      >
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="font-semibold text-lg tracking-tight">VibeWalls</h1>
          {user ? (
            <div className="flex items-center gap-4">
              <img
                src={user.user_metadata?.avatar_url}
                alt="User Avatar"
                className="w-8 h-8 rounded-full"
              />
              {isAdmin && (
                <a
                  href="/admin"
                  className=" button-press button-hover text-sm text-gray-600 hover:text-black transition"
                >
                  Admin
                </a>
              )}
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                }}
                className="text-sm text-gray-600 hover:text-black transition"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={async () => {
                await supabase.auth.signInWithOAuth({
                  provider: "google",
                });
              }}
              className="button-press button-hover bg-black text-white px-5 py-2 rounded-full text-sm hover:bg-gray-800 transition"
            >
              Sign in with Google
            </button>
          )}
          <span className="text-sm text-gray-400">Minimal Wallpapers</span>
        </div>
      </div>
      {/* Hero */}

      {/* Grid */}
      {/* DAILY DROP */}
      {/* Immersive Hero Wallpaper */}
      {featured && (
        <section className="max-w-6xl mx-auto px-4 pt-24 pb-10">
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            🔥 Daily Drop
          </h2>

          <div
            onClick={() => setSelected(featured)}
            className="group cursor-pointer"
          >
            <div className="flex items-center gap-5 bg-zinc-900/80 backdrop-blur-xl border border-white/10 rounded-3xl p-4 shadow-xl hover:shadow-2xl transition duration-300">
              {/* Left Image */}
              <div className="relative w-28 sm:w-32 aspect-[9/16] rounded-2xl overflow-hidden flex-shrink-0">
                <Image
                  src={featured.image_url}
                  alt="Daily Drop"
                  fill
                  sizes="150px"
                  className="object-cover group-hover:scale-105 transition duration-500"
                  unoptimized
                />

                <div className="absolute top-2 left-2 px-3 py-1 rounded-full bg-emerald-400 text-black text-xs font-semibold">
                  🔥 DROP
                </div>
              </div>

              {/* Right Content */}
              <div className="flex-1 min-w-0">
                <h3 className="text-lg sm:text-xl font-semibold truncate">
                  {featured.title || "Daily Wallpaper"}
                </h3>

                <p className="text-sm text-gray-400 mt-1">
                  {featured.category || "Uncategorized"}
                </p>

                <p className="text-xs text-gray-500 mt-1">1920x1080</p>
              </div>

              {/* Like Placeholder */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setLiked((prev) => !prev);
                  setLikeCount((prev) => (liked ? prev - 1 : prev + 1));
                }}
                className="flex items-center gap-1 group"
              >
                <span
                  className={`
      text-xl transition-all duration-300
      ${liked ? "scale-125 text-pink-500" : "text-gray-400"}
      group-active:scale-90
    `}
                >
                  {liked ? "♥" : "♡"}
                </span>

                <span
                  className={`
      text-sm transition-all duration-300
      ${liked ? "text-white" : "text-gray-400"}
    `}
                >
                  {likeCount}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}
      {/* AUTO SCROLL LATEST DROPS */}
      <section className="max-w-7xl mx-auto px-4 pb-16 overflow-hidden">
        <div className="mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-gray-400">
            Latest Drops
          </h2>
        </div>

        <div
          ref={scrollRef}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="flex gap-3 overflow-hidden"
        >
          {[...wallpapers, ...wallpapers].map((wall, index) => (
            <div
              key={index}
              onClick={() => setSelected(wall)}
              className="flex-shrink-0 w-[110px] sm:w-[140px] md:w-[170px] group cursor-pointer"
            >
              <div className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden bg-zinc-900 hover:scale-[1.03] transition duration-300">
                <Image
                  src={getThumb(wall.image_url, 1000)}
                  alt="Wallpaper"
                  fill
                  sizes="(max-width: 768px) 110px, 170px"
                  className="object-cover group-hover:scale-110 transition duration-500"
                  unoptimized
                />
              </div>
            </div>
          ))}
        </div>
      </section>
      <section id="collection" className="max-w-7xl mx-auto px-4 pb-20">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h3 className="text-2xl md:text-4xl font-semibold tracking-tight text-white">
            Featured Collection
          </h3>
          <p className="mt-3 text-gray-400 text-sm md:text-lg max-w-xl mx-auto">
            A growing library of minimal, high-resolution wallpapers.
          </p>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="aspect-[9/16] rounded-2xl bg-zinc-800 animate-pulse"
              />
            ))}
          </div>
        ) : filteredWallpapers.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 rounded-2xl bg-zinc-800 flex items-center justify-center mb-6" />
            <h4 className="text-lg font-semibold text-white">
              Your collection starts here.
            </h4>
            <p className="mt-3 text-gray-400 text-sm max-w-sm">
              Upload your first wallpaper and begin building your premium visual
              library.
            </p>
          </div>
        ) : (
          <>
            {/* Pinterest Dense Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {filteredWallpapers.map((wall) => (
                <div
                  key={wall.id}
                  onClick={() => setSelected(wall)}
                  className="cursor-pointer group relative rounded-2xl overflow-hidden bg-zinc-900 hover:scale-[1.03] transition duration-300"
                >
                  <div className="relative w-full aspect-[9/16]">
                    <Image
                      src={getThumb(wall.image_url, 900)}
                      alt="Wallpaper"
                      fill
                      sizes="(max-width: 768px) 33vw, 16vw"
                      className="object-cover transition duration-500 group-hover:scale-110"
                      unoptimized
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Infinite Scroll Loader */}
            {loadingMore && (
              <div className="text-center py-8 text-gray-500 text-sm">
                Loading more wallpapers...
              </div>
            )}
          </>
        )}
      </section>
      {/* Fullscreen Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center">
          {/* Phone Frame Wrapper */}
          <div className="relative w-[90vw] max-w-[380px]">
            {/* 9:16 Strict Container */}
            <div className="relative w-full aspect-[9/16] rounded-3xl overflow-hidden shadow-2xl">
              <Image
                src={selected.image_url}
                alt="Preview"
                fill
                sizes="380px"
                className="object-cover"
                unoptimized
              />

              {/* Back Glass Pill */}
              <button
                onClick={() => setSelected(null)}
                className="
  button-press button-hover
  absolute top-3 left-3
  px-4 py-1.5
  rounded-full
  bg-black/50
  backdrop-blur-md
  border border-white/20
  text-white text-xs
  shadow-md
  hover:bg-black/70
"
              >
                ← Back
              </button>

              {/* Download Glass Pill */}
              <button
                onClick={() =>
                  handleDownload(selected.image_url, selected.title)
                }
                className="
  button-press button-hover
  absolute bottom-4 left-1/2 -translate-x-1/2
  px-6 py-2
  rounded-full
  bg-white text-black
  text-sm font-medium
  shadow-lg
  hover:shadow-xl
  active:shadow-md
"
              >
                Download
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
