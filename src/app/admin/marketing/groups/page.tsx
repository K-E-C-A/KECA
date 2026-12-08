import { getMarketingGroups, getAllPrograms } from "@/lib/queries";
import GroupsClient from "./GroupsClient";

export default async function GroupsPage() {
  const groups = await getMarketingGroups();
  const programs = await getAllPrograms();
  return <GroupsClient groups={groups} programs={programs} />;
}
