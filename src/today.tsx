import { List } from "@raycast/api";
import { useCachedPromise, useCachedState } from "@raycast/utils";
import { useState } from "react";
import { day, pretty, snapshot, Task } from "./hobba";
import { TaskItem } from "./task-item";

type View = "today" | "inbox" | "upcoming" | "someday";

const TITLES: Record<View, string> = { today: "Today", inbox: "Inbox", upcoming: "Upcoming", someday: "Someday" };

/** Groups tasks into sections, keeping the order in which keys first appear. */
function group(tasks: Task[], key: (task: Task) => string): [string, Task[]][] {
  const out = new Map<string, Task[]>();
  for (const task of tasks) out.set(key(task), [...(out.get(key(task)) ?? []), task]);
  return [...out.entries()];
}

export default function Command() {
  const [view, setView] = useState<View>("today");
  const [showDetail, setShowDetail] = useCachedState("show-detail", false);
  const { data, isLoading, revalidate, error } = useCachedPromise(snapshot, [], { keepPreviousData: true });
  const names = new Map((data?.projekte ?? []).map((p) => [p.id, p.name]));
  const lists = data?.listen;
  const open = (tasks?: Task[]) => (tasks ?? []).filter((t) => !t.erledigt);
  const today = day(0);

  let sections: [string, Task[]][] = [];
  if (view === "today") {
    const all = open(lists?.heute);
    sections = [
      ["Overdue", all.filter((t) => t.tag && t.tag < today)],
      ["Today", all.filter((t) => !(t.tag && t.tag < today) && !t.abends)],
      ["This Evening", all.filter((t) => !(t.tag && t.tag < today) && t.abends)],
    ];
  } else if (view === "inbox") {
    sections = [["Inbox", open(lists?.eingang)]];
  } else if (view === "upcoming") {
    const upcoming = open(lists?.demnaechst).sort((a, b) => (a.tag ?? "").localeCompare(b.tag ?? ""));
    sections = group(upcoming, (t) => (t.tag ? pretty(t.tag) : "Later"));
  } else {
    sections = [["Someday", open(lists?.irgendwann)]];
  }
  const count = sections.reduce((n, [, tasks]) => n + tasks.length, 0);

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={showDetail && count > 0}
      navigationTitle={TITLES[view]}
      searchBarPlaceholder={`Filter ${TITLES[view]}`}
      searchBarAccessory={
        <List.Dropdown tooltip="List" value={view} onChange={(v) => setView(v as View)}>
          {(Object.keys(TITLES) as View[]).map((v) => (
            <List.Dropdown.Item key={v} value={v} title={TITLES[v]} />
          ))}
        </List.Dropdown>
      }
    >
      {error && !data ? <List.EmptyView title="Hobba isn't answering" description={error.message} /> : null}
      {!error && data && count === 0 ? <List.EmptyView title={`Nothing in ${TITLES[view]}`} /> : null}
      {sections.map(([title, tasks]) => (
        <List.Section key={title} title={title} subtitle={tasks.length ? String(tasks.length) : undefined}>
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              projectName={names.get(task.projekt_id ?? "")}
              knownTags={data?.tags}
              addTo=""
              showDetail={showDetail}
              onToggleDetail={() => setShowDetail(!showDetail)}
              onChange={revalidate}
            />
          ))}
        </List.Section>
      ))}
    </List>
  );
}
