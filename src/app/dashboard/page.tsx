"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import { Doughnut } from "react-chartjs-2";
import { Chart, ArcElement, Tooltip, Legend } from "chart.js";

Chart.register(ArcElement, Tooltip, Legend);

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [ratings, setRatings] = useState<{
    avg_rating: number;
    total_reviews: number;
  } | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    country: "",
    cuisine_type: "",
    latitude: "",
    longitude: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }
    (async () => {
      try {
        const [me, rating] = await Promise.all([
          api.me(),
          api.myRestaurantRatings().catch(() => ({
            data: { avg_rating: 0, total_reviews: 0 },
            status: 200,
          })),
        ]);
        setProfile(me.data);
        setRatings(rating.data);
        // preload form
        setForm({
          name: me.data.name ?? "",
          address: me.data.address ?? "",
          city: me.data.city ?? "",
          state: me.data.state ?? "",
          country: me.data.country ?? "",
          cuisine_type: me.data.cuisine_type ?? "",
          latitude: String(me.data.latitude ?? ""),
          longitude: String(me.data.longitude ?? ""),
        });
        setLoading(false);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (err: any) {
        setError(err.message || "Failed to load dashboard");
        setLoading(false);
      }
    })();
  }, [router]);

  async function submitUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateMe({
        name: form.name,
        address: form.address,
        city: form.city,
        state: form.state,
        country: form.country,
        cuisine_type: form.cuisine_type,
        latitude: parseFloat(form.latitude || "0"),
        longitude: parseFloat(form.longitude || "0"),
      });
      const me = await api.me();
      setProfile(me.data);
      setEditing(false);
    } catch (err: any) {
      alert(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  const avg = ratings?.avg_rating ?? 0;
  const total = ratings?.total_reviews ?? 0;
  const positive = Math.round((avg / 5) * total);
  const other = Math.max(total - positive, 0);

  const ratingData = {
    labels: ["Avg", "Remaining"],
    datasets: [
      {
        data: [avg, Math.max(5 - avg, 0)],
        backgroundColor: ["#6366F1", "#E5E7EB"],
        borderWidth: 0,
      },
    ],
  };

  const reviewsData = {
    labels: ["Positive (est)", "Others"],
    datasets: [
      {
        data: [positive, other],
        backgroundColor: ["#22C55E", "#F59E0B"],
        borderWidth: 0,
      },
    ],
  };

  const options = { plugins: { legend: { display: false } } } as const;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card md:col-span-1">
          <div className="card-body">
            <h2 className="card-title mb-2">Profile</h2>
            {!editing ? (
              <>
                <p className="muted">{profile.name}</p>
                <p className="muted">{profile.email}</p>
                <p className="muted">{profile.cuisine_type}</p>
                <p className="muted">
                  {profile.address}, {profile.city}, {profile.state},{" "}
                  {profile.country}
                </p>
                <button
                  className="btn btn-outline mt-3"
                  onClick={() => setEditing(true)}
                >
                  Edit Profile
                </button>
              </>
            ) : (
              <form
                onSubmit={submitUpdate}
                className="grid grid-cols-1 gap-2 mt-2"
              >
                <input
                  className="input"
                  placeholder="Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
                <input
                  className="input"
                  placeholder="Cuisine Type"
                  value={form.cuisine_type}
                  onChange={(e) =>
                    setForm({ ...form, cuisine_type: e.target.value })
                  }
                  required
                />
                <input
                  className="input"
                  placeholder="Address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  required
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    className="input"
                    placeholder="City"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    required
                  />
                  <input
                    className="input"
                    placeholder="State"
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value })
                    }
                    required
                  />
                  <input
                    className="input"
                    placeholder="Country"
                    value={form.country}
                    onChange={(e) =>
                      setForm({ ...form, country: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <input
                    className="input"
                    placeholder="Latitude"
                    value={form.latitude}
                    onChange={(e) =>
                      setForm({ ...form, latitude: e.target.value })
                    }
                    required
                  />
                  <input
                    className="input"
                    placeholder="Longitude"
                    value={form.longitude}
                    onChange={(e) =>
                      setForm({ ...form, longitude: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="flex gap-2 mt-1">
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn btn-primary"
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <h2 className="card-title mb-2">Average Rating</h2>
            <div className="grid grid-cols-2 items-center gap-4">
              <Doughnut data={ratingData} options={options} />
              <div>
                <p className="text-3xl font-bold">{avg.toFixed(1)}</p>
                <p className="muted">out of 5</p>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <h2 className="card-title mb-2">Reviews</h2>
            <div className="grid grid-cols-2 items-center gap-4">
              <Doughnut data={reviewsData} options={options} />
              <div>
                <p className="text-3xl font-bold">{total}</p>
                <p className="muted">total reviews</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <h2 className="card-title mb-2">Quick Actions</h2>
          <a href="/dishes" className="text-indigo-600 hover:underline">
            Manage Dishes
          </a>
          <br />
          <a href="/media" className="text-indigo-600 hover:underline">
            Manage Media
          </a>
        </div>
      </div>
    </div>
  );
}
