import { List } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { snapshot } from "./hobba";
import { TaskItem } from "./task-item";

export default function Command() {
  const { data, isLoading, revalidate, error } = useCachedPromise(snapshot, [], { keepPreviousData: true });
  const names = new Map((data?.projekte ?? []).map((p) => [p.id, p.name]));
  const today = (data?.listen.heute ?? []).filter((t) => !t.erledigt);
  const morning = today.filter((t) => !t.abends);
  const evening = today.filter((t) => t.abends);

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter Today">
      {error && !data ? <List.EmptyView title="Hobba isn't answering" description={error.message} /> : null}
      {!error && data && today.length === 0 ? <List.EmptyView title="Nothing left for today" /> : null}
      <List.Section title="Today" subtitle={String(morning.length)}>
        {morning.map((task) => (
          <TaskItem key={task.id} task={task} projectName={names.get(task.projekt_id ?? "")} onChange={revalidate} />
        ))}
      </List.Section>
      <List.Section title="This Evening" subtitle={evening.length ? String(evening.length) : undefined}>
        {evening.map((task) => (
          <TaskItem key={task.id} task={task} projectName={names.get(task.projekt_id ?? "")} onChange={revalidate} />
        ))}
      </List.Section>
    </List>
  );
}
