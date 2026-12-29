/** Documents a customer has uploaded, out of the number that are required. */
export function docsCount(u: any) {
  const needPrev = u.claimedPrevious !== "no";
  const have = [
    u.rcFileUrl,
    needPrev ? u.previousPolicyUrl : null,
    u.aadhaarFrontUrl,
    u.aadhaarBackUrl,
    u.panUrl,
  ].filter(Boolean).length;
  return { have, need: needPrev ? 5 : 4 };
}

export const ACTION_LABELS: Record<string, string> = {
  USER_CREATED: "User created",
  USER_UPDATED: "User updated",
  USER_DELETED: "User deleted",
  USER_BLOCKED: "User blocked",
  USER_UNBLOCKED: "User unblocked",
  POLICY_UPLOADED: "Policy uploaded",
  POLICY_DELETED: "Policy deleted",
  SCRATCH_CARD_ISSUED: "Reward issued",
  SCRATCH_CARD_REDEEMED: "Reward scratched",
  ADMIN_LOGIN: "Admin login",
  ADMIN_LOGIN_LOCKED: "Admin locked",
  OTP_SENT: "OTP sent",
  OTP_VERIFIED: "OTP verified",
  BANNER_CREATED: "Banner created",
  BANNER_UPDATED: "Banner updated",
  BANNER_DELETED: "Banner deleted",
  BANNER_TOGGLED: "Banner toggled",
  REFERRAL_APPLIED: "Referral applied",
  SMS_SENT: "SMS sent",
  SMS_FAILED: "SMS failed",
  BANK_DETAILS_SAVED: "Bank details saved",
  BANK_DETAILS_VIEWED: "Bank details viewed",
  PAYOUT_MARKED_PAID: "Payout marked paid",
  PAYOUT_MARKED_PENDING: "Payout marked pending",
};
export const actionLabel = (a: string) => ACTION_LABELS[a] || a || "-";
