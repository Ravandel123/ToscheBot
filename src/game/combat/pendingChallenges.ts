// Duel-challenge spam guard. A challenge card pings its target in the
// Spire channel, so two limits keep it civil:
//   * a challenger waits CHALLENGE_COOLDOWN_SECONDS between challenges;
//   * a character with an unanswered challenge cannot be challenged again
//     until they answer it — or until the card is old enough to be ignored;
//   * a card that old can no longer be accepted either.
// In-memory like the locks (one process): a restart forgets the pending set,
// which only re-allows a challenge. 🟡 Both numbers are placeholders.

export const CHALLENGE_COOLDOWN_SECONDS = 30;

/** An unanswered card stops blocking new challenges after this long. */
export const PENDING_CHALLENGE_TTL_MS = 10 * 60 * 1000;

/** Whether a challenge card posted at `postedAt` is too old to be answered. */
export function isChallengeExpired(postedAt: number, now: number = Date.now()): boolean {
   return now - postedAt >= PENDING_CHALLENGE_TTL_MS;
}

export class PendingChallenges {
   // challenged character id → who is waiting on them, and since when
   private readonly pending = new Map<string, { challengerId: string; challengerName: string; postedAt: number }>();

   /** The challenger still waiting on this character's answer, or null. */
   waitingOn(opponentId: string, now: number = Date.now()): string | null {
      const entry = this.pending.get(opponentId);
      if (!entry)
         return null;

      if (isChallengeExpired(entry.postedAt, now)) {
         this.pending.delete(opponentId);
         return null;
      }

      return entry.challengerName;
   }

   /** Reserves the target for this challenger — call before posting the card,
    *  so two challengers racing each other cannot both get through. Returns the
    *  challenger already waiting instead, or null when the reservation is ours. */
   reserve(opponentId: string, challengerId: string, challengerName: string, now: number = Date.now()): string | null {
      const waiting = this.waitingOn(opponentId, now);
      if (waiting)
         return waiting;

      this.pending.set(opponentId, { challengerId, challengerName, postedAt: now });
      return null;
   }

   /** This challenger's challenge was answered (accepted, declined) or never
    *  posted. A newer challenge from someone else is left in place. */
   clear(opponentId: string, challengerId: string): void {
      if (this.pending.get(opponentId)?.challengerId === challengerId)
         this.pending.delete(opponentId);
   }
}

export const pendingChallenges = new PendingChallenges();
