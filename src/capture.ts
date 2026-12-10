import { getFrontmostApplication, getSelectedText, showHUD, showToast, Toast } from "@raycast/api";
import { runAppleScript } from "@raycast/utils";
import { addTask, errorText, refreshMenuBar } from "./hobba";

/** Browsers whose front tab AppleScript can read: Safari, and the Chromium family. */
const SAFARI = ["com.apple.Safari", "com.apple.SafariTechnologyPreview"];
const CHROMIUM = [
  "com.google.Chrome",
  "company.thebrowser.Browser",
  "com.brave.Browser",
  "com.microsoft.edgemac",
  "com.vivaldi.Vivaldi",
  "com.operasoftware.Opera",
];

type Tab = { title: string; url: string };

async function frontTab(bundleId?: string): Promise<Tab | null> {
  if (!bundleId) return null;
  let script: string | null = null;
  if (SAFARI.includes(bundleId)) {
    script = `tell application id "${bundleId}" to tell front document to return name & linefeed & URL`;
  } else if (CHROMIUM.includes(bundleId)) {
    script = `tell application id "${bundleId}" to tell active tab of front window to return title & linefeed & URL`;
  }
  if (!script) return null;
  try {
    const [title, url] = (await runAppleScript(script)).split("\n");
    return url?.startsWith("http") ? { title: title.trim() || url, url: url.trim() } : null;
  } catch {
    return null;
  }
}

async function selection(): Promise<string> {
  try {
    return (await getSelectedText()).trim();
  } catch {
    return "";
  }
}

/**
 * Selected text becomes the task (first line as title, all of it in the
 * note); in a browser the page comes along as a link. Without a selection,
 * the page itself becomes the task.
 */
export default async function Command() {
  const app = await getFrontmostApplication().catch(() => undefined);
  const [text, tab] = await Promise.all([selection(), frontTab(app?.bundleId)]);
  if (!text && !tab) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Nothing to add",
      message: "Select some text, or open a page in Safari, Chrome, Arc, Brave, Edge, Vivaldi or Opera.",
    });
    return;
  }

  const firstLine = text.split("\n")[0].trim();
  const title = firstLine ? (firstLine.length > 120 ? firstLine.slice(0, 119) + "…" : firstLine) : tab!.title;
  const note = [
    text && (text !== firstLine || firstLine.length > 120) ? text : "",
    tab && text ? tab.title : "",
    tab?.url ?? "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const task = await addTask(title, undefined, note || undefined);
    await showHUD(`Added to Hobba: ${task.aufgabe.titel}`);
    await refreshMenuBar();
  } catch (error) {
    await showToast({ style: Toast.Style.Failure, title: "Hobba", message: errorText(error) });
  }
}
