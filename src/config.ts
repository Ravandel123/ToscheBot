import type { BotConfig } from './types/core.js';

// Set ENV_FILE to load an alternate env file (e.g. `.env.production` to run
// the live Tosche config locally instead of the default local/Tyril `.env`).
// A file named that way must load: falling back to whatever the shell or host
// happens to hold could point a script at the wrong bot or database.
const envFile = process.env.ENV_FILE;
try {
   process.loadEnvFile(envFile);
} catch (error) {
   if (envFile)
      throw new Error(`ENV_FILE is set to '${envFile}', but it could not be loaded.`, { cause: error });
   // No .env file — environment variables come from the host (e.g. the VPS service).
}

function requireEnv(name: string): string {
   const value = process.env[name];

   if (value)
      return value;

   throw new Error(`Missing required environment variable: ${name}`);
}

export const config: BotConfig = {
   token: requireEnv('BOT_TOKEN'),
   clientId: requireEnv('CLIENT_ID'),
   guildId: requireEnv('GUILD_ID'),
   ownerId: requireEnv('OWNER_ID'),
   mongodbUri: requireEnv('MONGODB_URI'),
   prefix: 'h!',
   // Optional: set OPENAI_API_KEY in .env to enable the AI persona.
   openaiApiKey: process.env.OPENAI_API_KEY || undefined,
   openaiModel: process.env.OPENAI_MODEL || 'gpt-6-luna',
   // Optional: comma-separated names the AI persona answers to, replacing the
   // defaults in settings.ts (the local test bot sets `tyril`).
   aiTriggerNames: process.env.AI_TRIGGER_NAMES?.split(',').map((name) => name.trim().toLowerCase()).filter(Boolean),
};
