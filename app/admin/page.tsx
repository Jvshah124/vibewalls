"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Wallpaper = {
  id: string;
  image_url: string;
  is_daily_drop?: boolean;
};

export default function AdminPage() {
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [description, setDescription] = useState("");
  const router = useRouter();

  // 🔐 Admin protection
  useEffect(() => {
    const checkAdmin = async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;

      if (!user || user.email !== "slaunda014@gmail.com") {
        router.push("/");
      }
    };

    checkAdmin();
    fetchWallpapers();
  }, [router]);

  async function fetchWallpapers() {
    setSelected([]);
    const { data } = await supabase
      .from("wallpapers")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) setWallpapers(data);
  }

  // 📤 Batch upload
  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      setMessage("Select at least one image.");
      return;
    }

    if (files.length > 10) {
      setMessage("Max 10 images per upload.");
      return;
    }

    try {
      setUploading(true);
      setMessage("Uploading...");

      for (const file of files) {
        const filePath = `${Date.now()}-${file.name}`;

        const { error: uploadError } = await supabase.storage
          .from("wallpapers")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("wallpapers")
          .getPublicUrl(filePath);

        await supabase.from("wallpapers").insert([
          {
            title: file.name,
            image_url: data.publicUrl,
            category: "Uncategorized",
            description: description || null,
            is_daily_drop: false,
          },
        ]);
      }

      setMessage("Upload successful!");
      setDescription("");
      fetchWallpapers();
    } catch (err) {
      setMessage("Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  // ⭐ Set Daily Drop
  async function setDailyDrop(id: string) {
    console.log("Setting daily drop:", id);
    try {
      // Reset all
      await supabase
        .from("wallpapers")
        .update({ is_daily_drop: false })
        .neq("id", "0");

      // Set selected
      await supabase
        .from("wallpapers")
        .update({ is_daily_drop: true })
        .eq("id", id);

      fetchWallpapers();
    } catch (err) {
      console.error("Daily drop update failed:", err);
    }
  }

  // 🗑 Delete selected
  async function deleteSelected() {
    if (selected.length === 0) return;

    if (!confirm("Are you sure you want to delete selected wallpapers?"))
      return;

    setDeleting(true);

    try {
      for (const id of selected) {
        const wallpaper = wallpapers.find((w) => w.id === id);
        if (!wallpaper) continue;

        const url = new URL(wallpaper.image_url);
        const fileName = url.pathname.split("/").pop();

        await supabase.storage.from("wallpapers").remove([fileName!]);

        await supabase.from("wallpapers").delete().eq("id", id);
      }

      setSelected([]);
      fetchWallpapers();
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setDeleting(false);
    }
  }

  // 🧨 Delete all
  async function deleteAll() {
    for (const wallpaper of wallpapers) {
      const fileName = wallpaper.image_url.split("/").pop();
      await supabase.storage.from("wallpapers").remove([fileName!]);
    }

    await supabase.from("wallpapers").delete().neq("id", "0");

    setSelected([]);
    fetchWallpapers();
  }

  return (
    <main className="min-h-screen bg-black text-white p-10">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Upload Section */}
        <form
          onSubmit={handleUpload}
          className="bg-zinc-900 p-6 rounded-2xl space-y-4"
        >
          <h1 className="text-xl font-bold">Batch Upload (Max 10)</h1>

          <input
            type="file"
            name="files"
            accept="image/*"
            multiple
            required
            className="w-full text-sm"
          />

          <textarea
            placeholder="Optional description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 rounded-lg bg-zinc-800 text-sm"
          />

          <button
            type="submit"
            disabled={uploading}
            className="bg-white text-black px-4 py-2 rounded-lg hover:opacity-80 transition"
          >
            {uploading ? "Uploading..." : "Upload"}
          </button>

          {message && <p className="text-sm text-gray-400">{message}</p>}
        </form>

        {/* Management Section */}
        <div className="space-y-4">
          <div className="flex gap-4">
            <button
              onClick={deleteSelected}
              disabled={deleting}
              className="bg-red-600 px-4 py-2 rounded-lg"
            >
              {deleting ? "Deleting..." : "Delete Selected"}
            </button>

            <button
              onClick={deleteAll}
              className="bg-red-800 px-4 py-2 rounded-lg"
            >
              Delete All
            </button>
          </div>

          {/* Updated Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {wallpapers.map((wall) => {
              const isSelected = selected.includes(wall.id);

              return (
                <div
                  key={wall.id}
                  onClick={() =>
                    setSelected((prev) =>
                      prev.includes(wall.id)
                        ? prev.filter((id) => id !== wall.id)
                        : [...prev, wall.id]
                    )
                  }
                  className={`relative group cursor-pointer rounded-lg overflow-hidden border transition
                  ${isSelected ? "border-blue-500" : "border-gray-700"}
                  ${wall.is_daily_drop ? "ring-2 ring-green-500" : ""}`}
                >
                  <img
                    src={wall.image_url}
                    className="w-full h-32 object-cover"
                  />

                  {/* Desktop Hover Button */}
                  <div className="hidden sm:flex absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition items-center justify-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDailyDrop(wall.id);
                      }}
                      className="bg-white text-black px-4 py-1 rounded-full text-xs hover:scale-105 transition"
                    >
                      Set Daily Drop
                    </button>
                  </div>

                  {/* Mobile Button */}
                  <div className="sm:hidden absolute bottom-2 left-1/2 -translate-x-1/2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDailyDrop(wall.id);
                      }}
                      className="bg-white/90 text-black px-3 py-1 rounded-full text-xs shadow"
                    >
                      Daily Drop
                    </button>
                  </div>

                  {/* Selected Badge */}
                  {isSelected && (
                    <div className="absolute top-2 right-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                      Selected
                    </div>
                  )}

                  {/* Daily Badge */}
                  {wall.is_daily_drop && (
                    <div className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                      Daily
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
