import { Icon, launchCommand, LaunchType, MenuBarExtra, showHUD, Keyboard } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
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
  const { data, isLoading, error, revalidate } = useCachedPromise(quietSnapshot, [], {
    keepPreviousData: true,
    onError: () => undefined,
  });
  const today = day(0);
  const open = error ? [] : (data?.listen.heute ?? []).filter((t) => !t.erledigt);
  const overdue = open.filter((t) => t.tag && t.tag < today);
  const rest = open.filter((t) => !(t.tag && t.tag < today));
  const sections: [string, Task[]][] = [
    ["Overdue", overdue],
    ["Today", rest.filter((t) => !t.abends)],
    ["This Evening", rest.filter((t) => t.abends)],
  ];
  let shown = 0;

  async function complete(task: Task) {
    try {
      await completeTask(task.id);
      await showHUD(`Completed: ${task.titel}`);
      revalidate();
    } catch (err) {
      await showHUD(`Hobba: ${errorText(err)}`);
    }
  }

  return (
    <MenuBarExtra
      isLoading={isLoading}
      icon={open.length ? Icon.Circle : Icon.CheckCircle}
      title={open.length ? String(open.length) : undefined}
      tooltip={error ? "Hobba isn't running" : `${open.length} left for today`}
    >
      {error ? <MenuBarExtra.Item title="Hobba isn't running" /> : null}
      {!error && data && open.length === 0 ? <MenuBarExtra.Item title="Nothing left for today" /> : null}
      {sections
        .filter(([, tasks]) => tasks.length)
        .map(([title, tasks]) => (
          <MenuBarExtra.Section key={title} title={title}>
            {tasks.map((task) => {
              if (shown++ >= MAX_ITEMS) return null;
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
