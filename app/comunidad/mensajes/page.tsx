import { redirect } from "next/navigation";

/** Dirección antigua: Mensajes es ahora un apartado propio. */
export default async function Page({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  redirect(c ? `/mensajes?c=${encodeURIComponent(c)}` : "/mensajes");
}
