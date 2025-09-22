"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isAuthenticated, logoutClient } from "@/lib/auth";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function logout() {
    logoutClient();
    router.push("/login");
  }

  const authed = mounted && isAuthenticated();

  const linkClass = (path: string) =>
    `px-3 py-2 rounded-md text-sm font-medium relative transition-colors ${
      pathname === path
        ? "text-white after:absolute after:left-3 after:right-3 after:-bottom-1 after:h-0.5 after:bg-white"
        : "text-slate-200 hover:text-white"
    }`;

  return (
    <nav className="bg-gradient-to-r from-indigo-700 to-indigo-600 shadow">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-white font-semibold">
              {process.env.NEXT_PUBLIC_APP_NAME ?? "Resto Dashboard"}
            </Link>
            <div className="hidden md:flex items-center gap-1">
              <Link href="/dashboard" className={linkClass("/dashboard")}>
                Dashboard
              </Link>
              <Link href="/dishes" className={linkClass("/dishes")}>
                Dishes
              </Link>
              <Link href="/media" className={linkClass("/media")}>
                Media
              </Link>
              <Link href="/stories" className={linkClass("/stories")}>
                Stories
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!mounted ? (
              <div className="h-9 w-36" />
            ) : authed ? (
              <button
                onClick={logout}
                className="btn btn-primary !bg-red-600 hover:!bg-red-700"
              >
                Logout
              </button>
            ) : (
              <>
                <Link href="/login" className="btn btn-outline">
                  Login
                </Link>
                <Link href="/register" className="btn btn-primary">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
