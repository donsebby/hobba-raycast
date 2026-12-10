import { Action, ActionPanel, Icon, List } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { openInHobba, Project, snapshot } from "./hobba";
import { TaskItem } from "./task-item";

function ProjectTasks(props: { project: Project }) {
  const { data, isLoading, revalidate } = useCachedPromise(snapshot, [], { keepPreviousData: true });
  const project = data?.projekte.find((p) => p.id === props.project.id) ?? props.project;
  const open = (project.aufgaben ?? []).filter((t) => !t.erledigt);
  return (
    <List isLoading={isLoading} navigationTitle={project.name} searchBarPlaceholder={`Filter ${project.name}`}>
      {open.length === 0 ? <List.EmptyView title="No open tasks" /> : null}
      {open.map((task) => (
        <TaskItem key={task.id} task={task} onChange={revalidate} />
      ))}
    </List>
  );
}

export default function Command() {
  const { data, isLoading } = useCachedPromise(snapshot, [], { keepPreviousData: true });
  const projects = (data?.projekte ?? []).filter((p) => !p.erledigt);
  const favorites = projects.filter((p) => p.favorit);
  const areas = new Map<string, Project[]>();
  for (const p of projects.filter((p) => !p.favorit)) {
    const key = p.bereich ?? "";
    areas.set(key, [...(areas.get(key) ?? []), p]);
  }

  const item = (project: Project) => (
    <List.Item
      key={project.id}
      title={project.name}
      icon={project.favorit ? Icon.Star : Icon.List}
      accessories={[{ text: String((project.aufgaben ?? []).filter((t) => !t.erledigt).length) }]}
      actions={
        <ActionPanel>
          <Action.Push title="Show Tasks" icon={Icon.List} target={<ProjectTasks project={project} />} />
          <Action title="Open in Hobba" icon={Icon.AppWindow} onAction={() => openInHobba(`project/${project.id}`)} />
        </ActionPanel>
      }
    />
  );

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter projects">
      <List.Section title="Favorites">{favorites.map(item)}</List.Section>
      {[...areas.entries()].map(([area, list]) => (
        <List.Section key={area || "-"} title={area || "Projects"}>
          {list.map(item)}
        </List.Section>
      ))}
    </List>
  );
}
