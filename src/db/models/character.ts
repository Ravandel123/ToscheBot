import { Schema, model, type Model } from 'mongoose';
import { RESOURCES, type ResourceKey } from '../../game/data/resources.js';
import { ATTRIBUTES, type AttributeKey } from '../../game/data/attributes.js';
import { CURRENCIES, type CurrencyKey } from '../../game/data/currencies.js';
import { TRAITS, type TraitKey } from '../../game/data/traits.js';
import { STARTING_LOCATION } from '../../game/data/locations.js';
import { effectiveAttributes, emptyAllocation, type AttributeAllocation } from '../../game/character/attributes.js';
import type { ActiveEffectState } from '../../game/data/effects.js';
import { recalculateMaxResources } from '../../game/character/resources.js';
import { emptyProgression, type CharacterProgression } from '../../game/character/skills.js';
import { defaultBody, type CharacterBody } from '../../game/character/body.js';
import type { CombatPlan } from '../../game/combat/plan.js';
import type { ItemInstance } from '../../game/character/inventory.js';
import type { RaceId } from '../../game/data/races.js';

// A Character is the in-game entity (player-controlled OR NPC). Replaces the old
// Profile: stats/resources live here, keyed by its own uuid (an account can own
// several; NPCs have no account).

export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export interface ResourceState {
   current: number;
   max: number;
}

export interface CharacterIdentity {
   name: string;
   race: RaceId | null; // chosen during creation
   epithet: string; // e.g. 'Imperator', 'the Tavern Keep'
   gender: string; // picked from a list (male/female) on the creation panel
   bio: string; // a short description (shown in an embed field, so ≤ ~1024 chars)
   avatarUrl: string; // optional image URL, shown as an embed thumbnail ('' = none)
}

export interface CharacterDoc {
   _id: string; // uuid
   ownerId: string | null; // Account._id, or null for an NPC
   approvalStatus: ApprovalStatus;
   rejectionReason?: string;
   // The petition now pending, named on its decree's buttons: a verdict from
   // an older decree (before a rejection and a resubmission) cannot decide it.
   petitionId?: string;
   identity: CharacterIdentity;
   locationId: string; // → LocationId (resolved with a fallback at read time)
   resources: Record<ResourceKey, ResourceState>;
   // Action points have NO cap: they accumulate via the hourly regen $inc.
   actionPoints: { current: number; totalEarned: number };
   // Effective attributes = racial base + creation allocation. Stored (not
   // derived on read) and recomputed by characterService whenever race or
   // allocation changes — checks/combat read this map directly.
   attributes: Record<AttributeKey, number>;
   // The creation point-buy: how many of the CREATION_ATTRIBUTE_POINTS
   // landed on each attribute. Kept separate from `attributes` so a race change
   // mid-wizard rebases cleanly instead of corrupting the player's spend.
   attributeAllocation: AttributeAllocation;
   // Physical frame: stored METRIC (kg/cm). Body-shape and move speed are
   // DERIVED from these (game/character/body.ts), never stored. Age is stored
   // but not yet wired to any stat curve (🟡).
   body: CharacterBody;
   // Deed traits (courage, cowardice…), grown by choices in encounters and
   // conversations. Rising meters from 0; dialogue options and encounters can
   // gate on them.
   traits: Record<TraitKey, number>;
   // Skill-tree progression: a SPARSE map of only the nodes the character
   // has trained (game/character/skills.ts). The tree shape lives in code
   // (game/data/skills.ts); the DB never stores relationships — adding a branch
   // or a tree is zero-migration. Stored as a plain object so the subdoc can
   // grow (talents/points) without a schema change.
   progression: CharacterProgression;
   // Currencies are per-character.
   currencies: Record<CurrencyKey, number>;
   // Owned item instances; static item data resolves from the catalog
   // (game/data/items.ts) by itemId at read time. Bounded by
   // INVENTORY_STACK_LIMIT (enforced in inventoryService, free-tier friendly).
   inventory: ItemInstance[];
   // Worn/wielded gear: equipment slot id → inventory instanceId. Plain object
   // (not a catalog-derived field map) so ADDING a slot needs no migration.
   equipment: Partial<Record<string, string>>;
   // Standing combat orders: per style-family default style + conditional
   // switches, read at fight time by combatProfile. Sparse plain object (an
   // absent family fights plain) — adding a family/trigger needs no migration;
   // reads sanitize via game/combat/plan.ts.
   combatPlan: CombatPlan;
   // Set once the starter kit has been issued (game/data/starterKit.ts).
   // Absent on older docs = not issued yet, so they receive it too.
   starterKitGranted?: boolean;
   // Running timed effects (game/data/effects.ts). Bounded by
   // MAX_ACTIVE_EFFECTS; expired entries are ignored on read and pruned when
   // the next effect is applied. Absent = none.
   effects?: ActiveEffectState[];
   createdAt: Date;
   updatedAt: Date;
}

// Schema field maps derived from the catalogs (single source of truth).
const fromKeys = <T>(keys: string[], value: T): Record<string, T> =>
   Object.fromEntries(keys.map((key) => [key, value]));

const itemInstanceSchema = new Schema({
   instanceId: { type: String, required: true },
   itemId: { type: String, required: true },
   quality: { type: String, required: true, default: 'common' },
   quantity: { type: Number, required: true, default: 1 },
   durability: { type: Number },
   acquiredAt: { type: Date, required: true },
   // Identification veil — optional, absent = identified (no migration).
   identified: { type: Boolean },
   apparentItemId: { type: String },
   descriptorId: { type: String },
}, { _id: false });

const characterSchema = new Schema({
   _id: { type: String, required: true },
   ownerId: { type: String, default: null, index: true },
   approvalStatus: { type: String, required: true, default: 'draft' },
   rejectionReason: { type: String },
   petitionId: { type: String },
   identity: {
      name: { type: String, required: true },
      race: { type: String, default: null },
      epithet: { type: String, default: '' },
      gender: { type: String, default: '' },
      bio: { type: String, default: '' },
      avatarUrl: { type: String, default: '' },
   },
   // Indexed: presence ("who is at the plaza?") is an indexed query over this
   // field — the single source of truth, never duplicated into location docs.
   locationId: { type: String, required: true, default: STARTING_LOCATION, index: true },
   resources: fromKeys(Object.keys(RESOURCES), { current: { type: Number, required: true }, max: { type: Number, required: true } }),
   actionPoints: {
      current: { type: Number, required: true, default: 0 },
      totalEarned: { type: Number, required: true, default: 0 },
   },
   attributes: fromKeys(Object.keys(ATTRIBUTES), { type: Number, required: true }),
   attributeAllocation: fromKeys(Object.keys(ATTRIBUTES), { type: Number, required: true, default: 0 }),
   body: {
      heightCm: { type: Number, required: true },
      weightKg: { type: Number, required: true },
      age: { type: Number, required: true },
   },
   traits: fromKeys(Object.keys(TRAITS), { type: Number, required: true, default: 0 }),
   // Sparse skill-tree map — a plain object keyed by node id, like
   // `equipment`; the tree/relationships live in code, never here.
   progression: { type: Schema.Types.Mixed, default: () => emptyProgression() },
   currencies: fromKeys(Object.keys(CURRENCIES), { type: Number, required: true }),
   inventory: { type: [itemInstanceSchema], default: [] },
   equipment: { type: Schema.Types.Mixed, default: {} },
   combatPlan: { type: Schema.Types.Mixed, default: {} },
   starterKitGranted: { type: Boolean },
   effects: { type: [{ _id: false, effectId: { type: String, required: true }, expiresAt: { type: Date, required: true } }], default: undefined },
}, { timestamps: true, minimize: false });

export const Character = model('Character', characterSchema) as unknown as Model<CharacterDoc>;

/** Catalog-derived stat block for a fresh character (identity/owner set by the caller).
 *  Attributes start at the racial base with an untouched allocation — the wizard's
 *  point-buy step (and any later race change) recomputes them via the service. */
export function defaultCharacterStats(race: RaceId | null = null): Pick<CharacterDoc, 'resources' | 'actionPoints' | 'attributes' | 'attributeAllocation' | 'body' | 'traits' | 'progression' | 'currencies' | 'inventory' | 'equipment' | 'combatPlan'> {
   const attributes = effectiveAttributes(race, emptyAllocation());
   const maxResources = recalculateMaxResources(attributes);

   return {
      resources: Object.fromEntries(
         Object.entries(maxResources).map(([key, max]) => [key, { current: max, max }]),
      ) as Record<ResourceKey, ResourceState>,
      actionPoints: { current: 0, totalEarned: 0 },
      attributes,
      attributeAllocation: emptyAllocation(),
      body: defaultBody(race),
      traits: Object.fromEntries(
         Object.keys(TRAITS).map((key) => [key, 0]),
      ) as Record<TraitKey, number>,
      // A fresh character has trained nothing — the sparse map starts empty.
      progression: emptyProgression(),
      currencies: Object.fromEntries(
         Object.keys(CURRENCIES).map((key) => [key, 0]),
      ) as Record<CurrencyKey, number>,
      inventory: [],
      equipment: {},
      combatPlan: {},
   };
}
