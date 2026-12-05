export type ClaimStatus =
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "appealed"
  | "settled";
export type ClaimAction = "review" | "approve" | "reject" | "appeal" | "settle";
export const nextClaimStatus: Record<ClaimAction, ClaimStatus> = {
  review: "under_review",
  approve: "approved",
  reject: "rejected",
  appeal: "appealed",
  settle: "settled",
};
const transitions: Record<ClaimAction, ClaimStatus[]> = {
  review: ["submitted", "appealed"],
  approve: ["under_review"],
  reject: ["under_review"],
  appeal: ["rejected"],
  settle: ["approved"],
};
export function canTransition(
  status: ClaimStatus,
  action: ClaimAction,
): boolean {
  return transitions[action].includes(status);
}
export function assertTransition(
  status: ClaimStatus,
  action: ClaimAction,
): ClaimStatus {
  if (!canTransition(status, action))
    throw new Error(`Cannot ${action} a ${status} claim`);
  return nextClaimStatus[action];
}
