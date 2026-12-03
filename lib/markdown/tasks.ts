const TASK_LINE = /^(\s*[-*]\s+)\[([ xX])\](\s*)(.*)$/;

export type TaskItem = {
  id: string;
  checked: boolean;
  text: string;
};

/** Session-local, never persisted — see `createBlockId` in `blocks.ts`. */
let taskIdSeq = 0;

function createTaskId() {
  taskIdSeq += 1;
  return `t${taskIdSeq}`;
}

/**
 * Task tally for list rows. Deliberately avoids building `TaskItem`s — still
 * the right call now that ids are cheap, since the objects themselves are pure
 * waste when all you want is a count.
 */
export function countTasks(content: string) {
  let total = 0;
  let done = 0;

  for (const line of content.split('\n')) {
    const match = line.match(TASK_LINE);
    if (!match) continue;
    total += 1;
    if (match[2].toLowerCase() === 'x') done += 1;
  }

  return { total, done };
}

export function mergeParsedTasks(previous: TaskItem[], parsed: TaskItem[]) {
  return parsed.map((task, index) => ({
    ...task,
    id: previous[index]?.id ?? createTaskId(),
  }));
}

export function toggleTaskInList(tasks: TaskItem[], index: number) {
  return tasks.map((task, i) =>
    i === index ? { ...task, checked: !task.checked } : task,
  );
}

export function updateTaskText(tasks: TaskItem[], index: number, text: string) {
  return tasks.map((task, i) => (i === index ? { ...task, text } : task));
}

export function addEmptyTask(tasks: TaskItem[]) {
  const created: TaskItem = { id: createTaskId(), checked: false, text: '' };
  return { tasks: [...tasks, created], newTaskId: created.id };
}

/**
 * Splits the task at `index` on the newline the user just typed: everything
 * before it stays put, everything after moves into a fresh task below.
 *
 * Returns the new task's id so the caller can focus it — deriving that from the
 * pre-split array was how focus used to land on the wrong row.
 */
export function splitTaskText(tasks: TaskItem[], index: number, text: string) {
  const current = tasks[index];
  if (!current) return null;

  const newlineAt = text.indexOf('\n');
  const head = newlineAt >= 0 ? text.slice(0, newlineAt) : text;
  const tail = newlineAt >= 0 ? text.slice(newlineAt + 1).replace(/\n/g, '') : '';

  const created: TaskItem = { id: createTaskId(), checked: false, text: tail };
  const next = [...tasks];
  next[index] = { ...current, text: head };
  next.splice(index + 1, 0, created);

  return { tasks: next, newTaskId: created.id };
}

export function removeTask(tasks: TaskItem[], index: number) {
  return tasks.filter((_, i) => i !== index);
}
