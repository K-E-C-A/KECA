import { getMarketingTemplates } from "@/lib/queries";
import TemplatesClient from "./TemplatesClient";

export default async function TemplatesPage() {
  const templates = await getMarketingTemplates();
  return <TemplatesClient templates={templates} />;
}
