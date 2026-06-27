---
description: "Use when tackling multi-step coding tasks, bug fixes, or feature implementation. Enforces creating a structured todo list and dispatching each task to a separate subagent for sequential execution."
applyTo: "**"
---

# Coding Workflow: Todo-Driven Subagent Execution

## Core Rule

**Every multi-step coding task MUST follow this workflow:**

1. **Plan** — Break the request into discrete, actionable todo items using `manage_todo_list`.
2. **Dispatch** — For each todo item, spawn a **separate subagent** via `runSubagent` to complete it.
3. **Execute Sequentially** — Complete one task at a time. Do NOT parallelize subagents. Wait for each subagent's result before spawning the next.
4. **Update** — Mark each todo as `completed` immediately after its subagent finishes. Move to the next.
5. **Summarize** — After all tasks are done, provide a brief summary of what was accomplished.

## Workflow Steps

### Step 1: Create the Todo List
```
manage_todo_list with ALL tasks listed (status: "not-started" for all, first one "in-progress")
```
- Each todo should be **concise** (3–7 words) and **actionable**.
- Include ALL planned work — do not add tasks silently later.
- Group related sub-steps under a single todo when they are tightly coupled.

### Step 2: Dispatch Subagents Sequentially
For each todo:
1. Mark it `in-progress`.
2. Call `runSubagent` with a **detailed prompt** that includes:
   - The exact file paths involved.
   - The specific change to make (what to add, modify, or remove).
   - Any relevant code context or conventions from the repo.
   - What the subagent should return (confirmation, file path, etc.).
3. Wait for the subagent result.
4. Mark the todo `completed`.
5. Proceed to the next.

### Step 3: Finalize
- Review all changes for consistency.
- Run `get_errors` on modified files if applicable.
- Provide the user a summary of all completed tasks.

## Subagent Prompt Template

```
Task: <concise task description>
Files to modify: <list of file paths>
Context: <relevant code snippets, conventions, or constraints>
Action: <exactly what to do — add, remove, rename, refactor>
Return: <what to report back — e.g., "confirm file updated", "list of changes made">
```

## Constraints
- **Never parallelize subagents** — always sequential, one at a time.
- **Never skip the todo list** — even for 2-step tasks, list them.
- **Never add tasks silently** — all work must be tracked in the todo list.
- **Each subagent handles exactly one todo item** — do not bundle multiple tasks.
