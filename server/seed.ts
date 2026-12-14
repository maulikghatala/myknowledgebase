import type { Location, Reference, TopicIcon } from '../shared/model.ts'
import type { LibraryStore } from './database.ts'

// Editable examples, inserted exactly once in a new library.
export function seed(store: LibraryStore) {
  function topic(title: string, icon: TopicIcon, description: string): Location {
    return { topicId: store.addTopic({ title, description, icon }), parentId: null }
  }
  function group(location: Location, kind: 'folder' | 'section', title: string): Location {
    return { ...location, parentId: store.addItem(location, { kind, title }) }
  }
  function note(location: Location, title: string, body: string, ...sources: Reference[]) {
    store.addItem(location, { kind: 'article', title, body: body.trim(), sources })
  }

  const context = topic('Context Engineering', 'layers', 'Designing how language models receive, organize, and use information.')
  const harness = topic('Agent Harness Engineering', 'harness', 'Tools, execution loops, and guardrails for reliable AI agents.')
  const systems = topic('Distributed Systems', 'network', 'Coordination, consistency, and fault tolerance across multiple machines.')
  const backend = topic('Backend Engineering', 'server', 'API design, data modeling, and the internals of backend services.')
  const infra = topic('Infrastructure', 'cloud', 'Cloud infrastructure, deployment pipelines, and observability.')

  const contextGuide = { title: 'Effective context engineering for AI agents', url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents' }
  const paper = { title: 'Lost in the Middle', url: 'https://arxiv.org/abs/2307.03172' }
  const foundations = group(context, 'section', 'Foundations')
  note(foundations, 'Designing a context window', `
A build fails just before a release. You have the full build log, a week of commits, and a line of output pointing to a missing configuration value. What would you give a model to help it diagnose the failure?

## Start with the decision

Write down the question the model needs to answer. In this case, the question is “Which change caused the configuration value to disappear?” That narrows the useful evidence to a few files and a small slice of the log.

A good first pass includes the failing command, the first error, and the part of the diff that touches configuration. Keep the full log available in case the first pass misses something.

## Set a context budget

Reserve space for the answer and for any observations that might arrive during the task. The remaining space is the budget for evidence.

$$
B_{evidence} = B_{total} - B_{instructions} - B_{output}
$$

With a hypothetical 16,000-token window, the allocation might look like this.

| Material | Tokens | Purpose |
| --- | ---: | --- |
| Instructions | 2,000 | Goal and constraints |
| Evidence | 10,000 | Logs, code, and diffs |
| Output | 4,000 | Diagnosis and next steps |

### Select the evidence

Start with candidates ordered by relevance. Keep a source path beside every excerpt. The path lets the reader check a conclusion against the original file.

~~~typescript
type Excerpt = { path: string; text: string; tokens: number }

function select(excerpts: Excerpt[], budget: number) {
  return excerpts.filter(excerpt => {
    if (excerpt.tokens > budget) return false
    budget -= excerpt.tokens
    return true
  })
}
~~~

This simple rule can skip an important file if it is too large. Splitting at function boundaries gives the selector smaller, coherent pieces to work with.

## Retrieve on demand

If the first error mentions a missing variable, look up where that name is set. A targeted second read can be more useful than sending every line of a long build.

~~~mermaid
flowchart LR
  Q[Question] --> S[Select evidence]
  S --> R[Review]
  R -->|Missing detail| S
  R -->|Enough evidence| A[Answer]
~~~

## Check the result

Try three versions of the same task. Put the relevant excerpt near the start, in the middle, and near the end of the evidence. Keep the question and excerpt unchanged.

Check whether each answer names the same change, points to the correct file, and explains why the build failed. Save these examples as a small test set for the next change to the selection rule.
`, contextGuide, paper)
  note(foundations, 'What belongs in a working summary?', `
A useful summary is a small handoff. Someone picking up the task should know the goal, what changed, and which observation to make next.

## Preserve decisions

Record the choice and the evidence behind it together. “The failing job reads the staging config, as shown in line 43 of the build log” is easier to act on than a transcript of three searches.

## Leave a trail

Include paths to files, a command that reproduces the failure, and one open question. Keep a link to the full output so the next reader can recover details.

## Test the handoff

Open a fresh session with only the summary. Can the reader reproduce the failure without guessing a filename or asking for missing context?
`, contextGuide)
  const experiments = group(context, 'folder', 'Retrieval experiments')
  note(experiments, 'Choosing a chunk boundary', `
When a search result starts halfway through an example, the missing setup often matters more than the lines that matched.

## Compare two approaches

Split a short guide into equal lengths. Then split the same guide at its section headings, keeping each code block beside the paragraph that introduces it.

## Evaluate the results

Write five questions that have known answers in the guide. For each question, record whether the first result contains the setup and the answer together. Keep examples where the two methods disagree.
`, paper)
  store.addItem(experiments, { kind: 'link', ...paper })

  const harnessGuide = { title: 'Effective harnesses for long-running agents', url: 'https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents' }
  note(harness, 'Anatomy of an agent loop', `
A small agent loop needs a goal, a set of available actions, and a way to decide when the work is complete.

## A single step

Read the current task and the most recent observation. Choose an action, validate its arguments, run it, and record the result. Keep the result with the action that produced it.

~~~mermaid
flowchart LR
  Plan --> Action --> Observation
  Observation --> Check
  Check -->|Continue| Plan
  Check -->|Done| Stop
~~~

## Stop conditions

For a local exercise, give the loop five steps to fix a failing test. Stop early when the test passes. If the same error appears twice without a change, return the command and the error for review.
`, harnessGuide)
  note(harness, 'Resuming work after an interruption', `
Imagine a task that stops halfway through a refactor. A new session needs to separate changes that are complete from changes that have only been attempted.

## Record a checkpoint

- Describe the smallest completed change.
- List the files that changed.
- Include the last test command and its result.
- Name the next incomplete step.

## Verify before continuing

Read the current diff and rerun the relevant test. If the result disagrees with the checkpoint, investigate the difference before editing another file.
`, harnessGuide)

  const retries = { title: 'Timeouts, retries, and backoff with jitter', url: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/' }
  const reliability = group(systems, 'section', 'Reliability')
  note(reliability, 'Retries and exponential backoff', `
When a shared service becomes slow, a wave of simultaneous retries can add work at exactly the wrong moment.

## Spread the attempts

Let each client wait for a random delay up to a ceiling. Double the ceiling with each attempt until it reaches a cap.

~~~typescript
function delayMs(attempt: number) {
  const ceiling = Math.min(5000, 100 * 2 ** attempt)
  return Math.floor(Math.random() * ceiling)
}
~~~

## Bound the whole operation

With a two-second deadline, account for time already spent waiting on earlier attempts. A retry that finishes after the caller gives up has used capacity without helping that caller. Check that the operation is safe to repeat.
`, retries)
  note(reliability, 'A timeout leaves an open question', `
A client sends an order and never receives the response. Did the request fail before it reached the server, or did the response get lost on the way back?

## Model both outcomes

Draw two timelines. In the first, the server never sees the order. In the second, it commits the order just before the connection drops. The client has the same evidence in both timelines.

## Design a recovery path

Assign one request identifier to the intended order. Allow a client to look up that identifier before deciding to try again. Test both timelines and check the final number of orders.
`, retries)
  note(systems, 'Reading from a replica', `
Consider a profile page that sends an updated name to a primary database and immediately reads it back from a replica.

## Trace a stale read

1. The primary commits the new name.
2. The client requests the profile from the replica.
3. The replica returns the old name.
4. The update arrives at the replica.

## Define the user expectation

For a short exercise, route the editor’s next read to the primary. Compare how quickly an editor and a second visitor see the new name. Which part of the interface needs the stronger guarantee?
`)

  const http = { title: 'HTTP Semantics', url: 'https://www.rfc-editor.org/rfc/rfc9110.html' }
  note(backend, 'Designing a resource URL', `
A title can change many times over the life of a note. Give the note a stable identifier so a bookmark survives a rename.

## Resource and representation

A request for a particular article can return its current title, body, and references together. A list view only needs identifiers and titles.

| Request | Response |
| --- | --- |
| GET /articles | Article summaries |
| GET /articles/42 | One complete article |
| PUT /articles/42 | Result of saving the replacement |

## Test a rename

Bookmark the article, change its title, and open the bookmark in a fresh tab. It should show the same article with its new title.
`, http)
  note(backend, 'Keyset pagination with a tie-breaker', `
Two notes can share a creation time. A second sort field makes the order predictable when that happens.

## Use a pair of values

Sort by creation time and then by a unique identifier. Save both values from the last row as the next cursor.

~~~sql
SELECT id, title, created_at
FROM notes
WHERE (created_at, id) < (?, ?)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~

## Check the boundary

Create 21 notes with identical timestamps. Read two pages and verify that all 21 identifiers appear exactly once.
`)
  note(infra, 'Readiness and liveness probes', `
An application can still be starting up when its process is already running. Separating startup, readiness, and liveness gives the platform a clearer signal for each decision.

## Which question is being asked?

| Probe | Question |
| --- | --- |
| Startup | Has initialization finished? |
| Readiness | Can this instance accept traffic? |
| Liveness | Can the process still make progress? |

## Rehearse a slow start

For a test deployment, delay loading a local index. Observe when the container starts, when the startup check succeeds, and when requests first reach the instance. A slow startup gives you a chance to check the timing of each probe.
`, { title: 'Kubernetes container probes', url: 'https://kubernetes.io/docs/concepts/workloads/pods/probes/' })
}
