import { notFound } from "next/navigation";
import { MenuView } from "@/components/MenuView";
import { MENUS, menuById } from "@/lib/menus";

type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => MENUS.map((m) => ({ id: m.id }));
export const generateMetadata = async ({ params }: P) => ({ title: menuById((await params).id)?.name });
export default async function Page({ params }: P) {
  const menu = menuById((await params).id);
  if (!menu) notFound();
  return <MenuView id={menu.id} />;
}
