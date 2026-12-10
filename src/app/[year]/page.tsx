import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeView } from "@/components/HomeView";
import { EDITIONS } from "@/lib/data";

export function generateStaticParams() {
  return EDITIONS.map((y) => ({ year: String(y) }));
}

export async function generateMetadata(props: PageProps<"/[year]">): Promise<Metadata> {
  const { year } = await props.params;
  return { title: `${year} competitions · filmlab` };
}

export default async function YearPage(props: PageProps<"/[year]">) {
  const { year } = await props.params;
  const edition = Number(year);
  if (!EDITIONS.includes(edition)) notFound();
  return <HomeView edition={edition} />;
}
