import {
   ActionRowBuilder,
   MessageFlags,
   type ButtonBuilder,
   type EmbedBuilder,
   type Guild,
   type GuildBasedChannel,
   type Message,
   type MessageActionRowComponentBuilder,
   type RestOrArray,
} from 'discord.js';
import type { ToscheClient } from '../client.js';

export const MAX_MESSAGE_LENGTH = 2000;

/** Spread into a reply to make it visible to the clicker only. */
export const ephemeral = { flags: MessageFlags.Ephemeral } as const;

/** Whether a message is one only its recipient sees. */
export function isEphemeralMessage(message: Message): boolean {
   return message.flags.has(MessageFlags.Ephemeral);
}

export type ComponentRow = ActionRowBuilder<MessageActionRowComponentBuilder>;

/** A panel message: embeds and their component rows, spread into reply/update/editReply. */
export interface PanelView {
   content?: string;
   embeds: EmbedBuilder[];
   components: ComponentRow[];
}

export function actionRow(...components: RestOrArray<MessageActionRowComponentBuilder>): ComponentRow {
   return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(...components);
}

/** Lays buttons out in rows of five, Discord's limit per row. */
export function buttonRows(buttons: readonly ButtonBuilder[]): ComponentRow[] {
   const rows: ComponentRow[] = [];
   for (let i = 0; i < buttons.length; i += 5)
      rows.push(actionRow(...buttons.slice(i, i + 5)));

   return rows;
}

/**
 * The bot's client, typed. Prefix commands are deliberately message-first
 * (`execute(message, args)` — most never need the client), so the rare one
 * that does (e.g. `h!help` reading the registries) goes through this single
 * widening cast instead of casting inline. Safe: this app only ever
 * constructs one client, and it's a ToscheClient.
 */
export function botClient(message: Message): ToscheClient {
   return message.client as ToscheClient;
}

/**
 * Finds a guild channel by id or by name. A reference that is all digits (17–20
 * of them) is treated as an id (rename-proof); anything else as a name. Lets
 * settings use whichever is handier per channel.
 */
export function resolveGuildChannel(guild: Guild, idOrName: string): GuildBasedChannel | undefined {
   if (/^\d{17,20}$/.test(idOrName))
      return guild.channels.cache.get(idOrName);

   return guild.channels.cache.find((channel) => channel.name === idOrName);
}

/**
 * Resolves the "who/what" a fun command targets from its args: empty or "me"/"i"
 * means the author (returned as a mention), otherwise the joined free text.
 */
export function targetFromArgs(message: Message, args: string[]): string {
   const text = args.join(' ').trim();

   if (!text || text.toLowerCase() === 'me' || text.toLowerCase() === 'i')
      return message.author.toString();

   return text;
}

/**
 * Splits text into Discord-sized chunks, preferring to break on line
 * boundaries and only hard-splitting a single line that is itself too long.
 * The old bot's naive `.send()` threw on > 2000 chars; this never does.
 */
export function chunkMessage(content: string, maxLength = MAX_MESSAGE_LENGTH): string[] {
   if (content.length <= maxLength)
      return [content];

   const chunks: string[] = [];
   let current = '';

   const flush = (): void => {
      if (current) {
         chunks.push(current);
         current = '';
      }
   };

   for (const line of content.split('\n')) {
      if (line.length > maxLength) {
         flush();
         for (let i = 0; i < line.length; i += maxLength)
            chunks.push(line.slice(i, i + maxLength));
         continue;
      }

      const candidate = current ? `${current}\n${line}` : line;

      if (candidate.length > maxLength) {
         flush();
         current = line;
      } else {current = candidate;}
   }

   flush();
   return chunks;
}

/** Who a bot reply may ping. 'users' lets a fun command ping the person it
 *  names; 'none' is for text the bot did not write itself (the AI persona).
 *  Neither ever pings @everyone, @here or a role, whatever the text says. */
export type ReplyMentions = 'users' | 'none';

/**
 * Replies with `content`, transparently splitting overlong output across
 * multiple messages (first as a reply, the rest as channel sends).
 */
export async function replyChunked(message: Message, content: string, mentions: ReplyMentions = 'users'): Promise<void> {
   if (!content)
      return;

   const allowedMentions = { parse: mentions === 'users' ? ['users' as const] : [], repliedUser: true };
   const [first, ...rest] = chunkMessage(content);
   await message.reply({ content: first, allowedMentions });

   for (const chunk of rest)
      if (message.channel.isSendable())
         await message.channel.send({ content: chunk, allowedMentions });
}
