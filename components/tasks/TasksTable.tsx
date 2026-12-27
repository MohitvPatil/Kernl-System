"use client";

import { useEffect, useState } from "react";
import Table from "@/components/ui/Table";

interface TaskRow {
  id: string;
  title: string;
  priority: string;
  status: string;
  dueDate: string | null;
  project?: { id: string; title: string } | null;
}

const dateText = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(value))
    : "No date";

export default function TasksTable() {
  const [tasks, setTasks] = useState<TaskRow[]>([]);

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setTasks(Array.isArray(data) ? data : []))
      .catch(() => setTasks([]));
  }, []);

  const taskData = tasks.map((task) => ({
    task: task.title,
    project: task.project?.title ?? "—",
    priority: task.priority,
    status: task.status.replace("_", " "),
    due: dateText(task.dueDate),
  }));

  return (
    <Table
      headers={["Task", "Project", "Priority", "Status", "Due"]}
      data={taskData}
    />
  );
}
