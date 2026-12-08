import { getMarketingStats } from "@/lib/queries";
import MarketingDashboardClient from "./MarketingDashboardClient";

export default async function MarketingDashboardPage() {
  const stats = await getMarketingStats();
  return <MarketingDashboardClient stats={stats} />;
}
