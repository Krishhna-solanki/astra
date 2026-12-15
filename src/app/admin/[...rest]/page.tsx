import { notFound } from "next/navigation";

/** Unknown /admin/... URLs → admin 404 (params are not read, so the 404 status is real). */
export default function AdminCatchAll() {
  notFound();
}
