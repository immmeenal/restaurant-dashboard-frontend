export function Footer() {
  return (
    <footer className="bg-gray-100 border-t">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 text-sm text-gray-600 flex justify-between">
        <p>
          © {new Date().getFullYear()}{" "}
          {process.env.NEXT_PUBLIC_APP_NAME ?? "Resto Dashboard"}
        </p>
        <p>Made with Next.js + Tailwind</p>
      </div>
    </footer>
  );
}
