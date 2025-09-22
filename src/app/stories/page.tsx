"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";

export default function StoriesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyCaption, setStoryCaption] = useState("");
  const [stories, setStories] = useState<
    Array<{
      id: number;
      restaurant_id: number;
      media_url: string;
      caption: string;
      created_at: string;
      expires_at: string;
      is_active: boolean;
    }>
  >([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }
    load();
  }, [router]);

  async function load() {
    try {
      const st = await api.listMyStories();
      setStories(Array.isArray(st.data) ? st.data : []);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || "Failed to load stories");
      setLoading(false);
    }
  }

  async function uploadToLocalApi(file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) throw new Error(await res.text());
    const json = await res.json();
    const url = json.url as string;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return url.startsWith("http") ? url : `${origin}${url}`;
  }

  async function createStory(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (!storyFile) return;
      const media_url = await uploadToLocalApi(storyFile);
      const expires_at = new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ).toISOString();
      await api.createStory({ media_url, caption: storyCaption, expires_at });
      setStoryFile(null);
      setStoryCaption("");
      await load();
    } catch (err: any) {
      alert(err.message || "Failed to create story");
    }
  }

  function isVideo(url: string): boolean {
    return /(\.mp4|\.webm|\.ogg)$/i.test(url);
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Stories</h1>

      {/* Circular story strip */}
      {stories.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="flex gap-4 overflow-x-auto py-1">
              {stories.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setPreviewUrl(s.media_url)}
                  className="shrink-0 text-center"
                  title={s.caption}
                >
                  <div className="p-[2px] rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500">
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-200">
                      {isVideo(s.media_url) ? (
                        <div className="w-full h-full grid place-items-center bg-black/60 text-white">
                          ▶
                        </div>
                      ) : (
                        <img
                          src={s.media_url}
                          alt={s.caption}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  </div>
                  <div className="mt-1 w-16 text-xs text-slate-600 truncate">
                    {s.caption}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <h2 className="card-title mb-3">Create Story</h2>
          <form
            onSubmit={createStory}
            className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4"
          >
            <input
              type="file"
              accept="image/*,video/*"
              className="input"
              onChange={(e) => setStoryFile(e.target.files?.[0] ?? null)}
              required
            />
            <input
              placeholder="Caption"
              className="input"
              value={storyCaption}
              onChange={(e) => setStoryCaption(e.target.value)}
              required
            />
            <div>
              <button className="btn btn-primary w-full">Create Story</button>
            </div>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stories.map((s) => (
              <div
                key={s.id}
                className="card overflow-hidden cursor-pointer"
                onClick={() => setPreviewUrl(s.media_url)}
              >
                <div className="card-body">
                  <p className="font-medium">{s.caption}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Created: {new Date(s.created_at).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500">
                    Active: {s.is_active ? "Yes" : "No"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="max-w-3xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            {isVideo(previewUrl) ? (
              <video src={previewUrl} controls className="w-full rounded-md" />
            ) : (
              <img
                src={previewUrl}
                alt="Preview"
                className="w-full rounded-md"
              />
            )}
            <div className="mt-3 text-right">
              <button
                className="btn btn-outline"
                onClick={() => setPreviewUrl(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
