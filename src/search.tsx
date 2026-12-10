import { Action, ActionPanel, Icon, LaunchProps, List } from "@raycast/api";
import { useCachedPromise, useCachedState } from "@raycast/utils";
import { useState } from "react";
import { openInHobba, search } from "./hobba";
import { TaskItem } from "./task-item";

export default function Command(props: LaunchProps) {
  const [text, setText] = useState(props.fallbackText ?? "");
  const [showDetail, setShowDetail] = useCachedState("show-detail", false);
  const { data, isLoading, revalidate } = useCachedPromise(
    (query: string) => (query.trim() ? search(query.trim()) : Promise.resolve({ aufgaben: [], projekte: [] })),
    [text],
    { keepPreviousData: true },
  );

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={showDetail && (data?.aufgaben.length ?? 0) > 0}
      searchText={text}
      onSearchTextChange={setText}
      throttle
      searchBarPlaceholder="Search Hobba"
    >
      {!text.trim() ? <List.EmptyView title="Type to search tasks and projects" /> : null}
      <List.Section title="Projects">
        {(data?.projekte ?? []).map((project) => (
          <List.Item
            key={project.id}
            title={project.name}
            icon={Icon.List}
            actions={
              <ActionPanel>
                <Action
                  title="Open in Hobba"
                  icon={Icon.AppWindow}
                  onAction={() => openInHobba(`project/${project.id}`)}
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
      <List.Section title="Tasks">
        {(data?.aufgaben ?? []).map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            showDetail={showDetail}
            onToggleDetail={() => setShowDetail(!showDetail)}
            onChange={revalidate}
          />
        ))}
      </List.Section>
    </List>
  );
}
