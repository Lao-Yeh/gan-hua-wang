import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { gameRooms, InsertUser, users } from "../drizzle/schema";
import { ENV } from "./_core/env";
import type { GameState } from "@shared/types";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  values.lastSignedIn = user.lastSignedIn ?? new Date();
  updateSet.lastSignedIn = values.lastSignedIn;
  if (user.role !== undefined || user.openId === ENV.ownerOpenId) {
    values.role = user.role ?? "admin";
    updateSet.role = values.role;
  }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function createGameRoom(state: GameState) {
  const db = await getDb();
  if (!db) throw new Error("資料庫目前無法連線");
  await db.insert(gameRooms).values({
    code: state.code,
    hostPlayerId: state.hostPlayerId,
    state: JSON.stringify(state),
  });
  return state;
}

export async function getGameRoom(code: string): Promise<GameState | undefined> {
  const db = await getDb();
  if (!db) throw new Error("資料庫目前無法連線");
  const rows = await db.select().from(gameRooms).where(eq(gameRooms.code, code)).limit(1);
  if (!rows[0]) return undefined;
  return JSON.parse(rows[0].state) as GameState;
}

export async function updateGameRoom(state: GameState) {
  const db = await getDb();
  if (!db) throw new Error("資料庫目前無法連線");
  await db.update(gameRooms).set({ hostPlayerId: state.hostPlayerId, state: JSON.stringify(state) }).where(eq(gameRooms.code, state.code));
  return state;
}
