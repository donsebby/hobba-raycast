import { execFile } from "node:child_process";
import net from "node:net";
import { getPreferenceValues, launchCommand, LaunchType, open } from "@raycast/api";

/**
 * Talks to Hobba on this Mac over its direct line: one line of JSON to
 * 127.0.0.1, one line back. Hobba applies all its own rules (areas, trash,
 * Pro); this file is only the wire.
 */

type Target = { port: number; name: string };

export function target(): Target {
  const { app } = getPreferenceValues<{ app?: string }>();
  return app === "demo" ? { port: 47812, name: "HobbaDemo" } : { port: 47811, name: "Hobba" };
}

export class HobbaError extends Error {}

export type Subtask = { id: string; titel: string; erledigt?: boolean };

export type Task = {
  id: string;
  titel: string;
  notiz?: string;
  tag?: string;
  erinnerung?: string;
  deadline?: string;
  irgendwann?: boolean;
  abends?: boolean;
  erledigt?: boolean;
  tags?: string[];
  projekt_id?: string;
  projekt?: string;
  abschnitt_id?: string;
  wiederholung?: string;
  unteraufgaben?: Subtask[];
};

export type Project = {
  id: string;
  name: string;
  favorit?: boolean;
  einkaufsliste?: boolean;
  nur_lesen?: boolean;
  bereich?: string;
  notiz?: string;
  deadline?: string;
  erledigt?: boolean;
  abschnitte?: { id: string; name: string }[];
  aufgaben?: Task[];
};

export type Snapshot = {
  listen: { heute: Task[]; eingang: Task[]; demnaechst: Task[]; irgendwann: Task[] };
  projekte: Project[];
  bereiche?: { id: string; name: string }[];
  tags?: string[];
};

/** One request. `null` means nobody is listening (Hobba closed, too old, or the switch is off). */
function askOnce(port: number, command: object, timeoutMs = 20_000): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: "127.0.0.1", port });
    const chunks: Buffer[] = [];
    let connected = false;
    socket.setTimeout(timeoutMs);
    socket.on("connect", () => {
      connected = true;
      socket.write(JSON.stringify(command) + "\n");
    });
    socket.on("data", (chunk) => chunks.push(chunk));
    socket.on("end", () => resolve(Buffer.concat(chunks).toString("utf8").trim() || null));
    socket.on("timeout", () => {
      socket.destroy();
      reject(new HobbaError("Hobba took too long to answer."));
    });
    socket.on("error", (error: NodeJS.ErrnoException) => {
      if (!connected && (error.code === "ECONNREFUSED" || error.code === "ECONNRESET")) resolve(null);
      else reject(error);
    });
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function wake(appName: string): Promise<void> {
  return new Promise((resolve) => execFile("open", ["-g", "-a", appName], () => resolve()));
}

/**
 * Asks Hobba; wakes it in the background once if it is not running.
 * `wake: false` for background refreshes: a menu bar timer must never
 * relaunch an app the user just quit.
 */
export async function ask<T>(command: Record<string, unknown>, options: { wake?: boolean } = {}): Promise<T> {
  const { port, name } = target();
  let raw = await askOnce(port, command);
  if (raw === null && options.wake !== false) {
    await wake(name);
    for (let attempt = 0; attempt < 25 && raw === null; attempt++) {
      await sleep(400);
      raw = await askOnce(port, command);
    }
  }
  if (raw === null) {
    throw new HobbaError(
      `${name} isn't answering. Open ${name} and turn on Settings › Siri & Shortcuts › Connector for Claude › Direct access.`,
    );
  }
  const data = JSON.parse(raw);
  if (data.fehler) throw new HobbaError(data.fehler);
  return data as T;
}

export const snapshot = () => ask<Snapshot>({ befehl: "snapshot" });

/** Redraws "Today in Menu Bar" after a change; quietly does nothing if it isn't turned on. */
export async function refreshMenuBar() {
  try {
    await launchCommand({ name: "menu-bar", type: LaunchType.Background });
  } catch {
    // Menu bar command not enabled (or this is the menu bar command itself).
  }
}

/** For background refreshes: never starts Hobba. */
export const quietSnapshot = () => ask<Snapshot>({ befehl: "snapshot" }, { wake: false });

export const search = (text: string) => ask<{ aufgaben: Task[]; projekte: Project[] }>({ befehl: "suchen", text });

export const addTask = (text: string, projektId?: string, notiz?: string) =>
  ask<{ aufgabe: Task }>({
    befehl: "aufgabe_anlegen",
    text,
    ...(projektId ? { projekt_id: projektId } : {}),
    ...(notiz ? { notiz } : {}),
  });

export const completeTask = (id: string) => ask({ befehl: "aufgabe_erledigen", id });

export const scheduleTask = (id: string, tag: string) => ask({ befehl: "aufgabe_verschieben", id, tag });

export const somedayTask = (id: string) => ask({ befehl: "aufgabe_verschieben", id, irgendwann: true });

/** Reminder ("YYYY-MM-DD HH:MM", empty removes it), "This Evening", repeat. */
export const planTask = (
  id: string,
  fields: { tag?: string; erinnerung?: string; abends?: boolean; wiederholung?: string },
) => ask({ befehl: "aufgabe_planen", id, ...fields });

/** Only the fields given change. Title is taken literally; empty note/deadline clears it. */
export const editTask = (id: string, fields: { titel?: string; notiz?: string; deadline?: string; tags?: string[] }) =>
  ask<{ aufgabe: Task }>({ befehl: "aufgabe_aendern", id, ...fields });

export const setSubtask = (id: string, erledigt: boolean) => ask({ befehl: "unteraufgabe_erledigen", id, erledigt });

/** Hobba keeps tags as "@name"; shown here as "#name", like in the app. */
export function tagLabel(tag: string): string {
  return "#" + tag.replace(/^[@#]+/, "");
}

const pad = (n: number) => String(n).padStart(2, "0");

/** `YYYY-MM-DD` in local time. */
export function iso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM-DD HH:MM` in local time, as Hobba takes reminders. */
export function isoTime(date: Date): string {
  return `${iso(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** `YYYY-MM-DD` in local time, `days` from today. */
export function day(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return iso(date);
}

/** "Today", "Tomorrow", "Yesterday", else "Mon, Sep 1" (with year if not this year). */
export function pretty(date: string): string {
  if (date === day(0)) return "Today";
  if (date === day(1)) return "Tomorrow";
  if (date === day(-1)) return "Yesterday";
  const [y, m, d] = date.split("-").map(Number);
  const sameYear = y === new Date().getFullYear();
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/** Brings Hobba to the front (starts it if needed). */
export function openApp(): Promise<void> {
  return new Promise((resolve) => execFile("open", ["-a", target().name], () => resolve()));
}

export function openInHobba(path: string) {
  return open(`hobba://${path}`, target().name);
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
