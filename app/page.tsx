"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRef } from "react";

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

    const { data } = await supabase
      .from("wallpapers")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (!data || data.length === 0) {
      setHasMore(false);
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    if (pageNumber === 0) {
      setFeatured(data[0]);
      setWallpapers(data.slice(1));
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
                  className="text-sm text-gray-600 hover:text-black transition"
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
              className="bg-black text-white px-5 py-2 rounded-full text-sm hover:bg-gray-800 transition"
            >
              Sign in with Google
            </button>
          )}
          <span className="text-sm text-gray-400">Minimal Wallpapers</span>
        </div>
      </div>

      {/* Hero */}
      <section className="pt-32 pb-24 text-center px-6 relative overflow-hidden">
        {/* Soft Glow Background */}
        <div className="absolute inset-0 -z-10 flex justify-center">
          <div className="w-150 h-150 bg-blue-200/30 blur-[120px] rounded-full"></div>
        </div>
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-white via-[#f5f5f7] to-[#ececec]" />

        <h2 className="text-6xl md:text-7xl font-semibold tracking-tight bg-linear-to-r from-gray-900 to-gray-500 bg-clip-text text-transparent">
          Beautiful wallpapers.
        </h2>

        <p className="mt-8 text-xl text-gray-500 max-w-2xl mx-auto leading-relaxed">
          Minimal. High-resolution. Carefully curated.
        </p>

        <div className="mt-10 flex justify-center gap-4">
          <button
            onClick={() => {
              document
                .getElementById("collection")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
            className="bg-black text-white px-8 py-3 rounded-full text-sm hover:bg-gray-800 transition"
          >
            Explore Collection
          </button>

          <button className="border border-gray-300 px-8 py-3 rounded-full text-sm hover:bg-gray-100 transition">
            Learn More
          </button>
        </div>
      </section>

      {/* Grid */}

      {/* DAILY DROP */}
      {featured && (
        <section className="max-w-6xl mx-auto px-6 pb-20">
          <div className="mb-6 flex items-center gap-2 text-orange-400">
            <span>🔥</span>
            <h2 className="text-sm font-semibold tracking-widest uppercase">
              Daily Drop
            </h2>
          </div>

          <div
            onClick={() => setSelected(featured)}
            className="group cursor-pointer"
          >
            <div className="relative w-65 mx-auto">
              {/* 9:16 Container */}
              <div className="relative w-full aspect-9/16 rounded-3xl overflow-hidden border border-white/10 shadow-xl">
                <Image
                  src={featured.image_url}
                  alt="Daily Drop"
                  fill
                  sizes="260px"
                  className="object-cover group-hover:scale-105 transition duration-700 ease-out"
                  unoptimized
                />

                {/* Overlay */}
                <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />

                {/* Title */}
                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="text-lg font-semibold">
                    {featured.title || "Daily Wallpaper"}
                  </h3>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
      {/* AUTO SCROLL LATEST DROPS */}
      <section className="max-w-7xl mx-auto px-6 pb-24 overflow-hidden">
        <div className="mb-6">
          <h2 className="text-sm font-semibold tracking-widest uppercase text-gray-400">
            Latest Drops
          </h2>
        </div>

        <div
          ref={scrollRef}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="flex gap-6 overflow-hidden"
        >
          {[...wallpapers, ...wallpapers].map((wall, index) => (
            <div
              key={index}
              onClick={() => setSelected(wall)}
              className="flex-shrink-0 w-[200px] group cursor-pointer"
            >
              <div className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden border border-white/10 shadow-lg">
                <Image
                  src={wall.image_url}
                  alt="Wallpaper"
                  fill
                  sizes="200px"
                  className="object-cover group-hover:scale-105 transition duration-700 ease-out"
                  unoptimized
                />
              </div>
            </div>
          ))}
        </div>
      </section>
      <section id="collection" className="max-w-6xl mx-auto px-6 pb-36">
        {/* Section Header */}
        <div className="text-center mb-20">
          <h3 className="text-4xl md:text-5xl font-semibold tracking-tight">
            Featured Collection
          </h3>
          <p className="mt-5 text-gray-500 text-lg max-w-2xl mx-auto">
            A growing library of minimal, high-resolution wallpapers.
          </p>
        </div>

        {/* Category Tabs */}
        <div className="sticky top-20 z-30 bg-white/70 backdrop-blur-xl py-6 mb-16 border-b border-gray-200">
          <div className="flex justify-center flex-wrap gap-4">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                  activeCategory === cat
                    ? "bg-black text-white scale-105 shadow-md"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300 hover:scale-105"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-10">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="rounded-3xl bg-white shadow-md h-105 animate-pulse"
              />
            ))}
          </div>
        ) : filteredWallpapers.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-36 text-center">
            <div className="w-28 h-28 rounded-3xl bg-white shadow-xl flex items-center justify-center mb-10">
              <div className="w-12 h-12 bg-linear-to-br from-gray-300 to-gray-400 rounded-xl"></div>
            </div>

            <h4 className="text-2xl font-semibold tracking-tight">
              Your collection starts here.
            </h4>

            <p className="mt-4 text-gray-500 max-w-md text-lg leading-relaxed">
              Upload your first wallpaper and begin building your premium visual
              library.
            </p>
          </div>
        ) : (
          <>
            {/* Wallpaper Grid */}
            <div className="columns-1 sm:columns-2 md:columns-3 gap-8 space-y-8">
              {filteredWallpapers.map((wall) => (
                <div
                  key={wall.id}
                  onClick={() => setSelected(wall)}
                  className="mb-8 break-inside-avoid cursor-pointer group relative rounded-3xl overflow-hidden bg-white shadow-md hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
                >
                  <div className="absolute inset-0 bg-linear-to-br from-white/40 via-transparent to-white/20 opacity-0 group-hover:opacity-100 transition duration-500 pointer-events-none"></div>

                  <div className="relative w-full">
                    <Image
                      src={wall.image_url}
                      alt="Wallpaper"
                      width={800}
                      height={1200}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="w-full h-auto object-cover group-hover:scale-110 transition duration-700 ease-out"
                      unoptimized
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Infinite Scroll Loader */}
            {loadingMore && (
              <div className="text-center py-10 text-gray-400">
                Loading more wallpapers...
              </div>
            )}
          </>
        )}
      </section>

      {/* Fullscreen Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-6">
          <div className="relative max-w-5xl w-full animate-fadeIn">
            <button
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 bg-white/80 backdrop-blur-md rounded-full px-4 py-2 text-sm shadow-md hover:bg-white transition"
            >
              Close
            </button>

            <div className="relative w-full max-h-[80vh] h-[80vh]">
              <Image
                src={selected.image_url}
                alt="Preview"
                fill
                sizes="100vw"
                className="object-contain rounded-3xl shadow-2xl"
                unoptimized
              />
            </div>

            <div className="mt-6 flex justify-center">
              <a
                href={selected.image_url}
                download
                className="bg-black text-white px-6 py-3 rounded-full text-sm hover:bg-gray-800 transition"
              >
                Download Wallpaper
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
