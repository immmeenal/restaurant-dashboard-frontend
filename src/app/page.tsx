import Link from "next/link";

export default function Home() {
  return (
    <div className="text-center py-16">
      <h1 className="text-3xl font-bold mb-4">
        Welcome to {process.env.NEXT_PUBLIC_APP_NAME ?? "Resto Dashboard"}
      </h1>
      <p className="text-gray-600 mb-2">
        Manage your restaurant, dishes, media, and stories.
      </p>
      <p className="text-sm text-gray-500">
        Use the navigation above to get started.
      </p>
    </div>
  );
}
