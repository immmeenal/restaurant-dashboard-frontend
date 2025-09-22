"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";

interface Dish {
  id: number;
  restaurant_id: number;
  name: string;
  description: string;
  price: number;
  avg_rating: number;
  total_reviews: number;
  photo_url: string;
  created_at: string;
  updated_at: string;
}

export default function DishesPage() {
  const router = useRouter();
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }
    load();
  }, [router]);

  async function load() {
    try {
      const { data } = await api.listMyDishes();
      setDishes(Array.isArray(data) ? data : []);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || "Failed to load dishes");
      setLoading(false);
    }
  }

  async function uploadToLocalApi(file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) throw new Error(await res.text());
    const json = await res.json();
    return json.url as string;
  }

  async function createDish(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (!photoFile) throw new Error("Please choose a photo");
      const uploadedUrl = await uploadToLocalApi(photoFile);
      await api.createDish({
        name: form.name,
        description: form.description,
        price: parseFloat(form.price || "0"),
        photo_url: uploadedUrl,
      });
      setForm({ name: "", description: "", price: "" });
      setPhotoFile(null);
      await load();
    } catch (err: any) {
      alert(err.message || "create failed");
    } finally {
      setSaving(false);
    }
  }

  async function updateDish(d: Dish) {
    const name = prompt("Name", d.name);
    if (name == null) return;
    const description = prompt("Description", d.description) ?? d.description;
    const priceStr = prompt("Price", String(d.price)) ?? String(d.price);
    const photo_url = prompt("Photo URL", d.photo_url) ?? d.photo_url;
    try {
      await api.updateDish(d.id, {
        name,
        description,
        price: parseFloat(priceStr),
        photo_url,
      });
      await load();
    } catch (err: any) {
      alert(err.message || "Failed to update dish");
    }
  }

  async function deleteDish(id: number) {
    if (!confirm("Delete this dish?")) return;
    try {
      await api.deleteDish(id);
      await load();
    } catch (err: any) {
      alert(err.message || "Failed to delete dish");
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  const dishList: Dish[] = Array.isArray(dishes) ? dishes : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dishes</h1>
      <div className="card">
        <div className="card-body">
          <h2 className="card-title mb-3">Create New Dish</h2>
          <form
            onSubmit={createDish}
            className="grid grid-cols-1 md:grid-cols-5 gap-3"
          >
            <input
              placeholder="Name"
              className="input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
            <input
              placeholder="Description"
              className="input"
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              required
            />
            <input
              placeholder="Price"
              className="input"
              value={form.price}
              onChange={(e) =>
                setForm((f) => ({ ...f, price: e.target.value }))
              }
              required
            />
            <input
              type="file"
              accept="image/*"
              className="input"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              required
            />
            <div className="md:col-span-5">
              <button disabled={saving} className="btn btn-primary">
                {saving ? "Saving..." : "Create Dish"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {dishList.map((d) => (
          <div key={d.id} className="card overflow-hidden">
            <img
              src={d.photo_url}
              alt={d.name}
              className="h-40 w-full object-cover"
            />
            <div className="card-body">
              <h3 className="font-medium">{d.name}</h3>
              <p className="muted">{d.description}</p>
              <p className="mt-2 font-semibold">₹ {d.price.toFixed(2)}</p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => updateDish(d)}
                  className="btn btn-outline"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteDish(d.id)}
                  className="btn btn-outline !border-red-300 !text-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
