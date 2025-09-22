"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";

export default function MediaPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profilePhotos, setProfilePhotos] = useState<
    Array<{ ID: number; PhotoURL: string }>
  >([]);
  const [menuPhotos, setMenuPhotos] = useState<
    Array<{
      ID: number;
      RestaurantID: number;
      DishID: number | null;
      PhotoURL: string;
    }>
  >([]);
  const [profilePhotoFile, setProfilePhotoFile] = useState<File | null>(null);
  const [menuPhotoFile, setMenuPhotoFile] = useState<File | null>(null);
  const [menuPhotoDishId, setMenuPhotoDishId] = useState("");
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
      const [pp, me] = await Promise.all([api.listProfilePhotos(), api.me()]);
      const ppList = Array.isArray(pp.data) ? pp.data : [];
      setProfilePhotos(ppList);

      // Load menu photos by restaurant id
      const restaurantId = me.data.id;
      const menu = await api.listMenuPhotosByRestaurant(restaurantId);
      setMenuPhotos(Array.isArray(menu.data) ? menu.data : []);

      setLoading(false);
    } catch (err: any) {
      setError(err.message || "Failed to load media");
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

  async function addProfilePhoto(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (!profilePhotoFile) return;
      const url = await uploadToLocalApi(profilePhotoFile);
      await api.addProfilePhoto({ photo_url: url });
      setProfilePhotoFile(null);
      await load();
    } catch (err: any) {
      alert(err.message || "Failed to add profile photo");
    }
  }

  async function deleteProfilePhoto(id: number) {
    if (!confirm("Delete this photo?")) return;
    try {
      await api.deleteProfilePhoto({ id });
      await load();
    } catch (err: any) {
      alert(err.message || "Failed to delete profile photo");
    }
  }

  async function addMenuPhoto(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (!menuPhotoFile) return;
      const url = await uploadToLocalApi(menuPhotoFile);
      const trimmed = menuPhotoDishId.trim();
      const parsed = trimmed ? Number(trimmed) : undefined;
      const dish_id =
        typeof parsed === "number" && !Number.isNaN(parsed)
          ? parsed
          : undefined;
      await api.addMenuPhoto({ photo_url: url, dish_id });
      setMenuPhotoFile(null);
      setMenuPhotoDishId("");
      await load();
    } catch (err: any) {
      alert(err.message || "Failed to add menu photo");
    }
  }

  async function deleteMenuPhoto(id: number) {
    if (!confirm("Delete this menu photo?")) return;
    try {
      await api.deleteMenuPhoto({ id });
      await load();
    } catch (err: any) {
      alert(err.message || "Failed to delete menu photo");
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Media</h1>

      <div className="card">
        <div className="card-body">
          <h2 className="card-title mb-3">Profile Photos</h2>
          <form
            onSubmit={addProfilePhoto}
            className="flex items-center gap-2 mb-4"
          >
            <input
              type="file"
              accept="image/*"
              className="input"
              onChange={(e) => setProfilePhotoFile(e.target.files?.[0] ?? null)}
              required
            />
            <button className="btn btn-primary">Upload</button>
          </form>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {profilePhotos.map((p) => (
              <div key={p.ID} className="card overflow-hidden">
                <img
                  src={p.PhotoURL}
                  alt="Profile"
                  className="h-32 w-full object-cover cursor-pointer"
                  onClick={() => setPreviewUrl(p.PhotoURL)}
                />
                <button
                  onClick={() => deleteProfilePhoto(p.ID)}
                  className="btn btn-outline !rounded-none"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h2 className="card-title mb-3">Menu Photos</h2>
          <form
            onSubmit={addMenuPhoto}
            className="grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            <input
              type="file"
              accept="image/*"
              className="input"
              onChange={(e) => setMenuPhotoFile(e.target.files?.[0] ?? null)}
              required
            />
            <input
              placeholder="Dish ID (optional)"
              className="input"
              value={menuPhotoDishId}
              onChange={(e) => setMenuPhotoDishId(e.target.value)}
            />
            <button className="btn btn-primary">Upload Menu</button>
          </form>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
            {menuPhotos.map((m) => (
              <div key={m.ID} className="card overflow-hidden">
                <img
                  src={m.PhotoURL}
                  alt="Menu"
                  className="h-32 w-full object-cover cursor-pointer"
                  onClick={() => setPreviewUrl(m.PhotoURL)}
                />
                <button
                  onClick={() => deleteMenuPhoto(m.ID)}
                  className="btn btn-outline !rounded-none"
                >
                  Delete
                </button>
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
            <img src={previewUrl} alt="Preview" className="w-full rounded-md" />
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
