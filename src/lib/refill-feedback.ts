// These labels describe recorded events. A submission attempt alone has no provider receipt.
export function refillFeedback(event: string | null | undefined) {
  if (event === "Follower drop reported") return "Sent for admin review";
  if (event === "Admin requested a provider refill." || event === "Provider refill requested.") return "Requested · awaiting provider confirmation";
  if (event === "Provider accepted the refill request." || /^Provider accepted refill request #.+\.$/.test(event ?? "")) return "Refill accepted by provider";
  if (event === "Provider declined the refill request.") return "Refill declined by provider";
  if (event === "Refill request did not receive provider confirmation.") return "Provider confirmation not received";
  return null;
}
