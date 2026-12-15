import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-6xl font-bold text-flame-600">404</p>
      <h1 className="text-2xl font-bold text-navy-950">यह एडमिन पेज मौजूद नहीं है</h1>
      <p lang="en" className="text-silver-600">
        This admin page does not exist.
      </p>
      <Link href="/admin" className="font-semibold text-electric-600 underline">
        डैशबोर्ड पर जाएँ · <span lang="en">Go to dashboard</span>
      </Link>
    </div>
  );
}
