import { describe, expect, it } from 'vitest';
import { PENDING_CHALLENGE_TTL_MS, PendingChallenges, isChallengeExpired } from './pendingChallenges.js';

describe('PendingChallenges', () => {
   it('blocks a second challenge to the same character until it is answered', () => {
      const pending = new PendingChallenges();
      expect(pending.waitingOn('bruna')).toBeNull();

      expect(pending.reserve('bruna', 'kelric-id', 'Kelric', 1000)).toBeNull();
      expect(pending.waitingOn('bruna', 2000)).toBe('Kelric');
      expect(pending.waitingOn('someone-else', 2000)).toBeNull();

      // A second challenger is refused and told who came first.
      expect(pending.reserve('bruna', 'orin-id', 'Orin', 2000)).toBe('Kelric');

      pending.clear('bruna', 'kelric-id');
      expect(pending.waitingOn('bruna', 3000)).toBeNull();
   });

   it('leaves a newer challenge alone when an older card is answered', () => {
      const pending = new PendingChallenges();
      pending.reserve('bruna', 'orin-id', 'Orin', 0);

      // Kelric's old card (from before the reservation expired) is answered.
      pending.clear('bruna', 'kelric-id');
      expect(pending.waitingOn('bruna', 1000)).toBe('Orin');
   });

   it('stops blocking once the unanswered card is old', () => {
      const pending = new PendingChallenges();
      pending.reserve('bruna', 'kelric-id', 'Kelric', 0);

      expect(pending.waitingOn('bruna', PENDING_CHALLENGE_TTL_MS - 1)).toBe('Kelric');
      expect(pending.waitingOn('bruna', PENDING_CHALLENGE_TTL_MS)).toBeNull();
   });

   it('treats a card that old as no longer answerable', () => {
      expect(isChallengeExpired(0, PENDING_CHALLENGE_TTL_MS - 1)).toBe(false);
      expect(isChallengeExpired(0, PENDING_CHALLENGE_TTL_MS)).toBe(true);
   });
});
