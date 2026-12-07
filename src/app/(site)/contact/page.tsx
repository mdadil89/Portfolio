import type { Metadata } from "next";
import { getSettings } from "@/lib/settings.ts";
import { Contact } from "@/components/site/contact";

export const metadata: Metadata = {
  title: "Contact",
  description: "Projects, collaborations or business inquiries — send a message and get a reply with ideas, timeline and next steps.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <Contact settings={getSettings()} page />;
}
