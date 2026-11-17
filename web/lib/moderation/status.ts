import { getCommunityQuality } from "@/lib/quality/community";

/** Ids of questions currently out of rotation (open reports from enough different people). Public, cached. */
export async function getWithdrawnIds(): Promise<Set<string>> {
  return (await getCommunityQuality()).withdrawn;
}
