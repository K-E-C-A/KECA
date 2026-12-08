import { getMembersForAdmin } from "@/lib/queries";
import MembersClient from "./MembersClient";

export default async function AdminMembersPage() {
  const members = await getMembersForAdmin();
  return <MembersClient members={members} />;
}
