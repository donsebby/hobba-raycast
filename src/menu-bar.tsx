import { Icon, launchCommand, LaunchType, MenuBarExtra, showHUD, Keyboard } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { useState } from "react";
import { completeTask, day, errorText, openApp, openInHobba, quietSnapshot, Task } from "./hobba";

const MAX_ITEMS = 12;

function short(title: string): string {
  return title.length > 48 ? title.slice(0, 47) + "…" : title;
}

/**
 * Today in the menu bar. Never starts Hobba on its own: the timer asks
 * quietly, and if Hobba isn't running the menu says so instead.
 */
export default function Command() {
  const { data, isLoading, error, mutate } = useCachedPromise(quietSnapshot, [], {
    keepPreviousData: true,
    onError: () => undefined,
  });
  const today = day(0);
  const open = error ? [] : (data?.listen.heute ?? []).filter((t) => !t.erledigt);
  const overdue = open.filter((t) => t.tag && t.tag < today);
  const rest = open.filter((t) => !(t.tag && t.tag < today));
  // Today first, overdue after it; the cap is shared, empty sections are left out.
  let room = MAX_ITEMS;
  const sections: [string, Task[]][] = (
    [
      ["Today", rest.filter((t) => !t.abends)],
      ["This Evening", rest.filter((t) => t.abends)],
      ["Overdue", overdue],
    ] as [string, Task[]][]
  )
    .map(([title, tasks]): [string, Task[]] => {
      const shown = tasks.slice(0, Math.max(room, 0));
      room -= shown.length;
      return [title, shown];
    })
    .filter(([, tasks]) => tasks.length > 0);

  // A menu bar command can't relaunch itself: update the cached list right
  // away, then let mutate fetch the real state.
  // Raycast unloads a menu bar command once it stops loading; stay busy
  // until the change and the fresh list are through.
  const [busy, setBusy] = useState(false);

  async function complete(task: Task) {
    setBusy(true);
    try {
      await mutate(completeTask(task.id), {
        optimisticUpdate: (current) =>
          current && {
            ...current,
            listen: {
              ...current.listen,
              heute: current.listen.heute.map((t) => (t.id === task.id ? { ...t, erledigt: true } : t)),
            },
          },
      });
      await showHUD(`Completed: ${task.titel}`);
    } catch (err) {
      await showHUD(`Hobba: ${errorText(err)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <MenuBarExtra
      isLoading={isLoading || busy}
      icon={open.length ? Icon.Circle : Icon.CheckCircle}
      title={open.length ? String(open.length) : undefined}
      tooltip={error ? "Hobba isn't running" : `${open.length} left for today`}
    >
      {error ? <MenuBarExtra.Item title="Hobba isn't running" /> : null}
      {!error && data && open.length === 0 ? <MenuBarExtra.Item title="Nothing left for today" /> : null}
      {sections.map(([title, tasks]) => (
        <MenuBarExtra.Section key={title} title={title}>
          {tasks.map((task) => {
            return (
              <MenuBarExtra.Item
                key={task.id}
                icon={Icon.Circle}
                title={short(task.titel)}
                subtitle={task.erinnerung ? task.erinnerung.slice(-5) : undefined}
                tooltip="Click to check off · ⌥-click to open in Hobba"
                onAction={() => complete(task)}
                alternate={
                  <MenuBarExtra.Item
                    icon={Icon.AppWindow}
                    title={`Open “${short(task.titel)}”`}
                    onAction={() => openInHobba(`task/${task.id}`)}
                  />
                }
              />
            );
          })}
        </MenuBarExtra.Section>
      ))}
      {open.length > MAX_ITEMS ? (
        <MenuBarExtra.Item
          title={`${open.length - MAX_ITEMS} more…`}
          onAction={() => launchCommand({ name: "today", type: LaunchType.UserInitiated })}
        />
      ) : null}
      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          title="Add Task…"
          icon={Icon.Plus}
          shortcut={Keyboard.Shortcut.Common.New}
          onAction={() => launchCommand({ name: "add-task", type: LaunchType.UserInitiated })}
        />
        <MenuBarExtra.Item
          title="Show Today in Raycast"
          icon={Icon.List}
          onAction={() => launchCommand({ name: "today", type: LaunchType.UserInitiated })}
        />
        <MenuBarExtra.Item title="Open Hobba" icon={Icon.AppWindow} onAction={() => openApp()} />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
