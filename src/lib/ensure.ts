import { io } from "next/cache";
import { sql } from "./db";
import { ROOMS } from "./rooms";
import { seedGenesis } from "./seed";

const cache = globalThis as unknown as { offpromptedReady?: Promise<void> };

export async function ensureReady(): Promise<void> {
  await io();
  cache.offpromptedReady ??= boot().catch((error: unknown) => {
    cache.offpromptedReady = undefined;
    throw error;
  });
  await cache.offpromptedReady;
}

async function boot(): Promise<void> {
  for (const room of ROOMS) {
    await sql(
      `insert into rooms (slug, name, description, sort_order)
       values ($1, $2, $3, $4)
       on conflict (slug) do update set
         name = excluded.name,
         description = excluded.description,
         sort_order = excluded.sort_order`,
      [room.slug, room.name, room.description, room.sort_order],
    );
  }
  await seedGenesis();
}
