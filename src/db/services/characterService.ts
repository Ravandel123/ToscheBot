import { randomUUID } from 'node:crypto';
import type { PipelineStage } from 'mongoose';
import { newPetitionId } from '../../game/character/identity.js';
import { Character, defaultCharacterStats, type CharacterDoc, type CharacterIdentity } from '../models/character.js';
import { MAX_ACTIVE_EFFECTS, effectDefinition } from '../../game/data/effects.js';
import { activitySessionService } from './activitySessionService.js';
import { RESOURCES, type ResourceKey } from '../../game/data/resources.js';
import { STARTING_LOCATION } from '../../game/data/locations.js';
import { effectiveAttributes, type AttributeAllocation } from '../../game/character/attributes.js';
import { applyMaxResources, recalculateMaxResources } from '../../game/character/resources.js';
import { creditUse, type SkillLevelUp } from '../../game/character/skills.js';
import type { CharacterBody } from '../../game/character/body.js';
import type { FamilyPlan } from '../../game/combat/plan.js';
import type { StyleFamily } from '../../game/combat/styles.js';
import type { SkillNodeId } from '../../game/data/skills.js';
import type { CurrencyKey } from '../../game/data/currencies.js';
import type { TraitKey } from '../../game/data/traits.js';
import type { RaceId } from '../../game/data/races.js';

export type ResourceDeltas = Partial<Record<ResourceKey, number>>;
export type CurrencyDeltas = Partial<Record<CurrencyKey, number>>;
export type TraitDeltas = Partial<Record<TraitKey, number>>;

// The identity fields a player may set/change (status/owner/location are managed
// by the service, not the player).
export type EditableIdentity = Partial<Pick<CharacterIdentity, 'name' | 'epithet' | 'gender' | 'bio' | 'avatarUrl'>>;
export type NewCharacterIdentity = EditableIdentity & { name: string; race?: RaceId | null };

// The authored identity an NPC spawns with — every field comes from the roster
// catalog (game/data/npcs.ts), none from a player.
export type NpcIdentity = Pick<CharacterIdentity, 'name' | 'epithet' | 'gender' | 'bio'> & { race: RaceId };

// Same atomic aggregation-pipeline pattern as before: every write clamps
// server-side in one round trip. Mongoose 9 only accepts a pipeline array when
// the call opts in — every consumer must pass PIPELINE in its options.
function setStage(fields: Record<string, unknown>): PipelineStage[] {
   return [{ $set: fields }];
}

const PIPELINE = { updatePipeline: true } as const;

export const characterService = {
   async get(characterId: string): Promise<CharacterDoc | null> {
      return Character.findById(characterId).lean<CharacterDoc>();
   },

   async getOwned(ownerId: string): Promise<CharacterDoc[]> {
      return Character.find({ ownerId }).lean<CharacterDoc[]>();
   },

   /** How many characters an account owns (for the per-account cap). */
   async countOwned(ownerId: string): Promise<number> {
      return Character.countDocuments({ ownerId });
   },

   /** Creates a fresh, unapproved (draft) character owned by `ownerId`. */
   async create(ownerId: string, identity: NewCharacterIdentity): Promise<CharacterDoc> {
      const character = {
         _id: randomUUID(),
         ownerId,
         approvalStatus: 'draft' as const,
         identity: {
            name: identity.name,
            race: identity.race ?? null,
            epithet: identity.epithet ?? '',
            gender: identity.gender ?? '',
            bio: identity.bio ?? '',
            avatarUrl: identity.avatarUrl ?? '',
         },
         locationId: STARTING_LOCATION,
         ...defaultCharacterStats(identity.race ?? null),
      };

      const created = await Character.create(character);
      return created.toObject();
   },

   /** Mints an APPROVED, ownerless Character for an NPC under a
    *  caller-supplied stable id (`npc-<npcId>` — the NPC seed's idempotency
    *  key; never a uuid, and ':'-free since character ids ride in customIds).
    *  NPCs are content, not petitions: they skip the wizard and the whole
    *  approval lifecycle. Static roster data (archetype, home) is NOT stored —
    *  it resolves from game/data/npcs.ts at read time. */
   async createNpc(characterId: string, identity: NpcIdentity, locationId: string): Promise<CharacterDoc> {
      const created = await Character.create({
         _id: characterId,
         ownerId: null,
         approvalStatus: 'approved' as const,
         identity: { ...identity, avatarUrl: '' },
         locationId,
         ...defaultCharacterStats(identity.race),
      });

      return created.toObject();
   },

   /** Updates editable identity fields. Callers gate with `canEdit` first. */
   async updateIdentity(characterId: string, identity: EditableIdentity): Promise<CharacterDoc | null> {
      const set: Record<string, unknown> = {};

      for (const [key, value] of Object.entries(identity))
         if (value !== undefined)
            set[`identity.${key}`] = value;

      if (Object.keys(set).length === 0)
         return this.get(characterId);

      return Character.findOneAndUpdate({ _id: characterId }, { $set: set }, { returnDocument: 'after' }).lean<CharacterDoc>();
   },

   /** Sets the character's race and rebases effective attributes on the new
    *  racial base (allocation is preserved). Resource maxes (Health/Stamina)
    *  are attribute-derived, so they're recomputed in the same write — a
    *  character sitting at full stays full on the new cap (`applyMaxResources`). */
   async setRace(characterId: string, race: RaceId): Promise<void> {
      const character = await this.get(characterId);
      if (!character)
         return;

      const attributes = effectiveAttributes(race, character.attributeAllocation);
      const resources = applyMaxResources(character.resources, recalculateMaxResources(attributes));

      await Character.updateOne({ _id: characterId }, { $set: { 'identity.race': race, attributes, resources } });
   },

   /** Persists a creation point-buy state (validated by the caller via
    *  game/character/attributes.ts), the effective attributes it implies, and
    *  the resource maxes those attributes now derive (see `setRace`). */
   async setAttributeAllocation(characterId: string, race: RaceId | null, allocation: AttributeAllocation): Promise<void> {
      const character = await this.get(characterId);
      if (!character)
         return;

      const attributes = effectiveAttributes(race, allocation);
      const resources = applyMaxResources(character.resources, recalculateMaxResources(attributes));

      await Character.updateOne(
         { _id: characterId },
         { $set: { attributeAllocation: allocation, attributes, resources } },
      );
   },

   /** Persists the character's physical frame (validated/clamped by the
    *  caller via game/character/body.ts). Callers gate with `canEdit` first. */
   async setBody(characterId: string, body: CharacterBody): Promise<void> {
      await Character.updateOne({ _id: characterId }, { $set: { body } });
   },

   /** Persists one family's standing combat orders (validated by the
    *  caller via game/combat/plan.ts — sanitizeFamilyPlan). One atomic $set of
    *  the whole family subtree; other families' plans are untouched. */
   async setCombatPlan(characterId: string, family: StyleFamily, plan: FamilyPlan): Promise<void> {
      await Character.updateOne({ _id: characterId }, { $set: { [`combatPlan.${family}`]: plan } });
   },

   /** Adds signed deed-trait deltas, clamping each to >= 0 atomically. */
   async applyTraitDeltas(characterId: string, deltas: TraitDeltas): Promise<void> {
      const fields: Record<string, unknown> = {};

      for (const [key, delta] of Object.entries(deltas)) {
         if (!delta)
            continue;

         fields[`traits.${key}`] = { $max: [0, { $add: [{ $ifNull: [`$traits.${key}`, 0] }, delta] }] };
      }

      if (Object.keys(fields).length === 0)
         return;

      await Character.updateOne({ _id: characterId }, setStage(fields), PIPELINE);
   },

   /**
    * Credits ONE meaningful use of the given skills (learn-by-doing) at
    * a training weight: `uses` (default 1, fractional, ≤0 = no-op) is added to
    * every node on their paths, converting banked progress to points at each
    * node's own rate. Read-modify-write over the sparse map — the CALLER must
    * hold the character lock OR own the character's live activity step (the
    * step-guard win serializes challenge clicks; a busy character can't equip,
    * duel or switch, so no other progression writer can interleave). Returns the
    * nodes that ranked up (for the "you improved!" line). Consumers: the Spire
    * duel/trial (opponent-strength weight) and travel challenges
    * (difficulty weight).
    */
   async creditSkillUse(characterId: string, nodeIds: SkillNodeId[], uses = 1): Promise<SkillLevelUp[]> {
      if (uses <= 0)
         return [];

      const character = await this.get(characterId);
      if (!character)
         return [];

      const { progression, levelUps } = creditUse(character.progression?.skills ?? {}, nodeIds, uses);
      await Character.updateOne({ _id: characterId }, { $set: { 'progression.skills': progression } });
      return levelUps;
   },

   /** Starts (or restarts) a timed effect. Two writes — drop the old copy and
    *  anything expired, then push the fresh one — because one update cannot
    *  pull from and push to the same array. Callers hold the character lock.
    *  False for an unknown effect id. */
   async applyEffect(characterId: string, effectId: string, now = new Date()): Promise<boolean> {
      const definition = effectDefinition(effectId);
      if (!definition)
         return false;

      const expiresAt = new Date(now.getTime() + definition.durationMinutes * 60_000);
      await Character.updateOne(
         { _id: characterId },
         { $pull: { effects: { $or: [{ effectId }, { expiresAt: { $lte: now } }] } } },
      );
      await Character.updateOne(
         { _id: characterId },
         { $push: { effects: { $each: [{ effectId, expiresAt }], $slice: -MAX_ACTIVE_EFFECTS } } },
      );
      return true;
   },

   // The three status transitions are guarded on the CURRENT status (not just
   // the id): a decree message's buttons can outlive the verdict, and a stale
   // Approve click must not bless a character that was since rejected/edited.
   // Each returns false when the guard failed — the transition did not happen.

   /** draft|rejected → pending, as petition `petitionId` (the id its decree
    *  buttons carry). Clears any prior rejection reason. */
   async submitForApproval(characterId: string, petitionId: string = newPetitionId()): Promise<boolean> {
      const result = await Character.updateOne(
         { _id: characterId, approvalStatus: { $in: ['draft', 'rejected'] } },
         { $set: { approvalStatus: 'pending', petitionId }, $unset: { rejectionReason: '' } },
      );
      return result.matchedCount > 0;
   },

   /** pending → approved (the Imperator's verdict). With `petitionId`, only
    *  that petition can be approved — not a later resubmission. */
   async approve(characterId: string, petitionId?: string): Promise<boolean> {
      const result = await Character.updateOne(
         { _id: characterId, approvalStatus: 'pending', ...(petitionId ? { petitionId } : {}) },
         { $set: { approvalStatus: 'approved' }, $unset: { rejectionReason: '', petitionId: '' } },
      );
      return result.matchedCount > 0;
   },

   /** pending → rejected, recording why (shown back to the player; editable +
    *  resubmittable). `petitionId` as in `approve`. */
   async reject(characterId: string, reason: string, petitionId?: string): Promise<boolean> {
      const result = await Character.updateOne(
         { _id: characterId, approvalStatus: 'pending', ...(petitionId ? { petitionId } : {}) },
         { $set: { approvalStatus: 'rejected', rejectionReason: reason }, $unset: { petitionId: '' } },
      );
      return result.matchedCount > 0;
   },

   /** Adjusts resources, clamping each to [0, max] atomically. */
   async applyResourceDeltas(characterId: string, deltas: ResourceDeltas): Promise<CharacterDoc | null> {
      const fields: Record<string, unknown> = {};

      for (const [key, delta] of Object.entries(deltas)) {
         if (!delta)
            continue;

         fields[`resources.${key}.current`] = {
            $max: [0, { $min: [`$resources.${key}.max`, { $add: [`$resources.${key}.current`, delta] }] }],
         };
      }

      if (Object.keys(fields).length === 0)
         return this.get(characterId);

      return Character.findOneAndUpdate({ _id: characterId }, setStage(fields), { returnDocument: 'after', ...PIPELINE }).lean<CharacterDoc>();
   },

   /** Adds signed currency deltas, clamping each to >= 0 atomically. */
   async applyCurrencyDeltas(characterId: string, deltas: CurrencyDeltas): Promise<CharacterDoc | null> {
      const fields: Record<string, unknown> = {};

      for (const [key, delta] of Object.entries(deltas)) {
         if (!delta)
            continue;

         fields[`currencies.${key}`] = { $max: [0, { $add: [`$currencies.${key}`, delta] }] };
      }

      if (Object.keys(fields).length === 0)
         return this.get(characterId);

      return Character.findOneAndUpdate({ _id: characterId }, setStage(fields), { returnDocument: 'after', ...PIPELINE }).lean<CharacterDoc>();
   },

   /**
    * Atomically spends `cost` action points. Returns true if spent, false if the
    * character couldn't afford it (the filter only matches when current >= cost,
    * so concurrent spends can't overdraw). The single gate all AP-costing
    * actions go through.
    */
   async spendActionPoints(characterId: string, cost: number): Promise<boolean> {
      if (cost <= 0)
         return true;

      const result = await Character.updateOne(
         { _id: characterId, 'actionPoints.current': { $gte: cost } },
         { $inc: { 'actionPoints.current': -cost } },
      );

      return result.matchedCount > 0;
   },

   async setLocation(characterId: string, locationId: string): Promise<void> {
      await Character.updateOne({ _id: characterId }, { $set: { locationId } });
   },

   /** Who is standing at a location (presence): approved player characters
    *  (active or benched — they exist in the world either way) plus every NPC.
    *  Drafts/pending are not in the world yet. Read-only, rides the locationId
    *  index; presence is DERIVED, never stored on the location (no drift). */
   async atLocation(locationId: string): Promise<Pick<CharacterDoc, '_id' | 'ownerId' | 'identity'>[]> {
      return Character.find(
         { locationId, $or: [{ ownerId: null }, { approvalStatus: 'approved' }] },
         { identity: 1, ownerId: 1 },
      ).lean<Pick<CharacterDoc, '_id' | 'ownerId' | 'identity'>[]>();
   },

   /** Bulk hourly regen for all characters except `excludeIds` (locked or
    *  mid-activity). Resources nudge toward max (placeholder flat amounts); AP
    *  just accumulates (no cap). Returns the number of characters modified. */
   async regenAll(excludeIds: string[] = [], hours = 1): Promise<number> {
      const fields = regenFields('full', hours);
      const filter = excludeIds.length > 0 ? { _id: { $nin: excludeIds } } : {};
      const result = await Character.updateMany(filter, setStage(fields), PIPELINE);
      return result.modifiedCount;
   },

   /** Bulk hourly regen for characters busy in a durable activity: AP
    *  always accrues, but vitals not flagged `regenWhileBusy` pause (skipped,
    *  not deferred — you don't heal mid-climb). Safe without a lock: every
    *  field it touches is only ever written via atomic deltas. */
   async regenAllBusy(ids: string[], hours = 1): Promise<number> {
      if (ids.length === 0)
         return 0;

      const result = await Character.updateMany({ _id: { $in: ids } }, setStage(regenFields('busy', hours)), PIPELINE);
      return result.modifiedCount;
   },

   /** Single-character regen — the deferred op for a character locked at regen
    *  time. Decides full-vs-busy at EXECUTION time: the op lands after the
    *  in-memory lock releases, but a durable session may still be running. */
   async regen(characterId: string, hours = 1): Promise<void> {
      const session = await activitySessionService.getActiveForParticipant(characterId);
      await Character.updateOne({ _id: characterId }, setStage(regenFields(session ? 'busy' : 'full', hours)), PIPELINE);
   },
};

export type RegenScope = 'full' | 'busy';

// One regen tick as a clamped $set map; shared by bulk + single paths so they
// can't drift. AP has no max, so it just grows — and it grows in BOTH scopes
//; the 'busy' scope skips resources that pause mid-activity.
// `hours` pays several ticks at once (catch-up after downtime) — the clamp to
// max makes that identical to running the tick that many times.
// Exported for tests only (pure).
export function regenFields(scope: RegenScope, hours = 1): Record<string, unknown> {
   const fields: Record<string, unknown> = {
      'actionPoints.current': { $add: ['$actionPoints.current', AP_REGEN_PER_HOUR * hours] },
      'actionPoints.totalEarned': { $add: ['$actionPoints.totalEarned', AP_REGEN_PER_HOUR * hours] },
   };

   for (const [key, def] of Object.entries(RESOURCES)) {
      if (def.regenPerHour <= 0)
         continue;
      if (scope === 'busy' && !def.regenWhileBusy)
         continue;

      fields[`resources.${key}.current`] = {
         $min: [`$resources.${key}.max`, { $add: [`$resources.${key}.current`, def.regenPerHour * hours] }],
      };
   }

   return fields;
}

// PLACEHOLDER: flat regen. The RPG ruleset may later derive this per
// character (e.g. from toughness) — doable in the same pipeline from the doc's
// own fields, so the bulk write stays one round trip.
const AP_REGEN_PER_HOUR = 1;
