import { Account, accountSettings, type AccountDoc, type AccountSettings } from '../models/account.js';
import { characterService } from './characterService.js';
import { activitySessionService } from './activitySessionService.js';
import type { CharacterDoc } from '../models/character.js';
import type { CharacterLockManager } from '../../core/locks.js';

/** The lock id that serializes one account's character choices (creating a
 *  character, switching the active one) — two fast clicks must not create two
 *  characters or switch past each other. Lives beside character ids in the
 *  same lock manager; the prefix keeps it apart from them. */
export function accountLockId(userId: string): string {
   return `account:${userId}`;
}

export type SwitchResult =
   | { ok: true }
   | { ok: false; reason: 'not-owned' | 'current-busy' | 'target-busy' };

export const accountService = {
   /** Returns the account, creating a bare one on first contact (no characters —
    *  the first draft only exists once the player runs `/character create`).
    *  Always refreshes the cached username. */
   async getOrCreate(userId: string, username: string): Promise<AccountDoc> {
      return Account.findOneAndUpdate(
         { _id: userId },
         { $set: { username }, $setOnInsert: { activeCharacterId: null } },
         { upsert: true, returnDocument: 'after' },
      ).lean<AccountDoc>();
   },

   /** The character the user is currently controlling (null until they create one). */
   async getActiveCharacter(userId: string, username: string): Promise<CharacterDoc | null> {
      const account = await this.getOrCreate(userId, username);
      return account.activeCharacterId ? characterService.get(account.activeCharacterId) : null;
   },

   /** Read-only sibling of `getActiveCharacter` for viewing OTHER people
    *  (`/character view`): never creates an account as a side effect. */
   async peekActiveCharacter(userId: string): Promise<CharacterDoc | null> {
      const account = await Account.findById(userId).lean<AccountDoc>();
      return account?.activeCharacterId ? characterService.get(account.activeCharacterId) : null;
   },

   /** The player's account settings, with defaults for older docs / no account. */
   async getSettings(userId: string): Promise<AccountSettings> {
      const account = await Account.findById(userId).lean<AccountDoc>();
      return accountSettings(account);
   },

   /** Sets one account setting (any type — boolean toggle, unit system, country,
    *  timezone). Returns the updated settings (with defaults). The account is
    *  expected to exist already (the panel that surfaces these controls creates
    *  it first via getOrCreate). */
   async updateSetting<K extends keyof AccountSettings>(userId: string, key: K, value: AccountSettings[K]): Promise<AccountSettings> {
      const account = await Account.findOneAndUpdate(
         { _id: userId },
         { $set: { [`settings.${key}`]: value } },
         { returnDocument: 'after' },
      ).lean<AccountDoc>();

      return accountSettings(account);
   },

   /**
    * Switches the active character, enforcing the restrictions: you may
    * only activate your own character, and neither the current nor the target
    * character may be busy — in-memory locked (mid-fight) OR in a durable
    * activity session (mid-climb, survives restarts). This guard is
    * what enforces "one user, one live activity at a time". A 0-HP or
    * unapproved character CAN be made active (just can't act).
    *
    * The check and the write run holding both characters' locks: starting an
    * activity holds the character's lock too, so a switch can never slip
    * between "this character is free" and "this character is now the active
    * one". The caller must not hold either lock already.
    */
   async setActiveCharacter(userId: string, username: string, characterId: string, locks: CharacterLockManager): Promise<SwitchResult> {
      const target = await characterService.get(characterId);
      if (target?.ownerId !== userId)
         return { ok: false, reason: 'not-owned' };

      const account = await this.getOrCreate(userId, username);
      const currentId = account.activeCharacterId;

      // A held lock is a short action already running (a fight can narrate for
      // most of a minute) — refuse rather than wait behind it.
      if (currentId && locks.isLocked(currentId))
         return { ok: false, reason: 'current-busy' };
      if (locks.isLocked(characterId))
         return { ok: false, reason: 'target-busy' };

      return locks.runExclusive(currentId ? [currentId, characterId] : [characterId], async () => {
         // The active character may have changed while waiting for the locks.
         const now = await Account.findById(userId).lean<AccountDoc>();
         if ((now?.activeCharacterId ?? null) !== currentId)
            return { ok: false, reason: 'current-busy' };

         if (currentId && currentId !== characterId && await activitySessionService.getActiveForParticipant(currentId))
            return { ok: false, reason: 'current-busy' };
         if (await activitySessionService.getActiveForParticipant(characterId))
            return { ok: false, reason: 'target-busy' };

         await Account.updateOne({ _id: userId }, { $set: { activeCharacterId: characterId } });
         return { ok: true };
      });
   },

   /** The id of the character the user controls now, without creating anything. */
   async activeCharacterId(userId: string): Promise<string | null> {
      const account = await Account.findById(userId).lean<AccountDoc>();
      return account?.activeCharacterId ?? null;
   },
};
