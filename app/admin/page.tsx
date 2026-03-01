"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Wallpaper = {
  id: string;
  image_url: string;
};

export default function AdminPage() {
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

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
            image_url: data.publicUrl,
            category: "Uncategorized",
          },
        ]);
      }

      setMessage("Upload successful!");
      fetchWallpapers();
    } catch (err) {
      setMessage("Upload failed.");
    } finally {
      setUploading(false);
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

        // Extract file path safely
        const url = new URL(wallpaper.image_url);
        const pathParts = url.pathname.split("/");
        const fileName = pathParts[pathParts.length - 1];

        // Remove from storage
        const { error: storageError } = await supabase.storage
          .from("wallpapers")
          .remove([fileName]);

        if (storageError) {
          console.error("Storage delete failed:", storageError);
        }

        // Remove from database
        const { error: dbError } = await supabase
          .from("wallpapers")
          .delete()
          .eq("id", id);

        if (dbError) {
          console.error("DB delete failed:", dbError);
        }
      }

      setSelected([]);
      await fetchWallpapers();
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

          <input type="file" name="files" accept="image/*" multiple required />

          <button
            type="submit"
            disabled={uploading}
            className="bg-white text-black px-4 py-2 rounded-lg"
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

          <div className="grid grid-cols-3 gap-4">
            {wallpapers.map((wall) => (
              <div
                key={wall.id}
                className="relative border border-gray-700 rounded-lg p-2"
              >
                <input
                  type="checkbox"
                  className="absolute top-2 left-2"
                  checked={selected.includes(wall.id)}
                  onChange={() => {
                    setSelected((prev) => {
                      if (prev.includes(wall.id)) {
                        return prev.filter((id) => id !== wall.id);
                      } else {
                        return [...prev, wall.id];
                      }
                    });
                  }}
                />

                <img
                  src={wall.image_url}
                  className="w-full h-32 object-cover rounded"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
