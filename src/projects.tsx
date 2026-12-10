import { Action, ActionPanel, Icon, Keyboard, List } from "@raycast/api";
import { useCachedPromise, useCachedState } from "@raycast/utils";
import { openInHobba, Project, snapshot } from "./hobba";
import { TaskItem } from "./task-item";
import { AddTaskForm } from "./add-task";

function ProjectTasks(props: { project: Project }) {
  const [showDetail, setShowDetail] = useCachedState("show-detail", false);
  const { data, isLoading, revalidate } = useCachedPromise(snapshot, [], { keepPreviousData: true });
  const project = data?.projekte.find((p) => p.id === props.project.id) ?? props.project;
  const open = (project.aufgaben ?? []).filter((t) => !t.erledigt);
  // Sections in the project's own order; tasks outside any section first.
  const sections: [string, typeof open][] = [
    ["", open.filter((t) => !t.abschnitt_id || !project.abschnitte?.some((a) => a.id === t.abschnitt_id))],
    ...(project.abschnitte ?? []).map((a): [string, typeof open] => [
      a.name,
      open.filter((t) => t.abschnitt_id === a.id),
    ]),
  ];
  const addAction = (
    <Action.Push
      title="Add Task to Project"
      icon={Icon.Plus}
      shortcut={Keyboard.Shortcut.Common.New}
      target={<AddTaskForm projectId={project.id} onAdded={revalidate} />}
    />
  );

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={showDetail && open.length > 0}
      navigationTitle={project.name}
      searchBarPlaceholder={`Filter ${project.name}`}
    >
      <List.EmptyView title="No open tasks" actions={<ActionPanel>{addAction}</ActionPanel>} />
      {sections
        .filter(([, tasks]) => tasks.length)
        .map(([name, tasks]) => (
          <List.Section key={name || "-"} title={name || undefined}>
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                projectName={project.name}
                addTo={project.id}
                knownTags={data?.tags}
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

export default function Command() {
  const { data, isLoading, revalidate } = useCachedPromise(snapshot, [], { keepPreviousData: true });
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
          <Action.Push
            title="Add Task to Project"
            icon={Icon.Plus}
            shortcut={Keyboard.Shortcut.Common.New}
            target={<AddTaskForm projectId={project.id} onAdded={revalidate} />}
          />
          <Action
            title="Open in Hobba"
            icon={Icon.AppWindow}
            shortcut={Keyboard.Shortcut.Common.Open}
            onAction={() => openInHobba(`project/${project.id}`)}
          />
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
