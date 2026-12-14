# My Personal Knowledge Graph

A single-user library for technical notes, articles, and external links. One Node.js process serves a React app, a local API, and uploaded images. SQLite stores the library on disk. The server listens on the loopback interface, so the library stays on this computer.

## Start the library

Use Node.js 22.13 or newer with built-in SQLite and npm. Development and browser tests ran on Node.js 23.11.0. This runtime prints an experimental warning for `node:sqlite` when the server starts.

Run these commands in the project folder for a fresh checkout.

```sh
npm ci
npm run build
npm start
```

Open [the homepage](http://127.0.0.1:4173) or go straight to [the library](http://127.0.0.1:4173/library). For subsequent sessions, run `npm start` from this folder. Stop the server with **Control+C**. To use another port, run `PORT=4300 npm start`.

The first launch creates five editable topics and eleven articles. Try **Context Engineering → Foundations → Designing a context window** for a working example with an outline, references, a table, math, TypeScript, and a diagram. Deleting a starter entry removes it permanently. The server seeds the database only when it creates it.

To start a separate empty collection while keeping the original, choose a new data folder.

```sh
DATA_DIR=./data/personal EMPTY_LIBRARY=1 npm start
```

Use `DATA_DIR=./data/personal npm start` each time you want that collection.

## Write and organize

- On **Home**, choose **Add photo** or tap the camera beside your name. Preview the round portrait and choose **Save photo**. Select the portrait to replace or remove it. Your profile photo stays in the local uploads folder and is independent of article images.
- Choose **Add Topic** to create a topic. Use its **…** menu to rename it, change its description or icon, or delete it.
- Open a topic and choose **Add content**. A folder or section has a **+** menu for adding items inside it. Folders and sections can both contain other folders, sections, links, and articles.
- Choose **… → Move** to change an item's topic, destination, or position. Moving a folder moves its contents with it. A saved article keeps its URL.
- Choose **New article** for either a short note or a longer article. The toolbar inserts Markdown for headings, links, code, math, diagrams, and images. The heading level determines the outline indentation.
- Use **Add reference** once per source. Enter a full HTTP or HTTPS URL, or choose a saved topic link from the URL field suggestions. The title is optional. Each article stores its own copy of the reference.
- Switch between **Write** and **Preview**. Save with **Save article** or **Command+S** / **Ctrl+S** while editing. Edits are committed on save. Leaving the editor with changes prompts you to discard or keep writing.
- On smaller screens, open **Outline** or **References** below the header. On desktop, both sidebars stay visible as you scroll.

### Markdown examples

Use pipe tables, task lists, and inline math such as `$x^2$`. Add a language name after an opening code fence for highlighting. A `mermaid` fence renders a diagram.

~~~~markdown
## Round trip

$$
T = T_{request} + T_{response}
$$

```typescript
const roundTrip = requestMs + responseMs
```

```mermaid
sequenceDiagram
    Client->>Server: Request
    Server-->>Client: Response
```
~~~~

## Back up and restore

1. Save any open article, then stop the server.
2. Copy the entire `data/` directory to your backup location. If you configured `DATA_DIR`, copy that folder instead.
3. To restore, keep a copy of the current folder, put the backed-up directory in its place, and restart the server.

`library.sqlite` holds saved content and references. `uploads/` holds PNG, JPEG, GIF, and WebP images up to 10 MB each. Uploading places the file on disk immediately. Removing a Markdown image or deleting an article leaves the file in place because another article might share its URL. Remote images and linked websites remain external. Theme preference is stored in the browser. The default data directory is excluded from Git.

## Development

```sh
npm run dev
```

Open [the development server](http://127.0.0.1:5173). Vite runs inside the same Express process. Development and production use the same default database. Use a separate `DATA_DIR` to experiment.

| Command | Purpose |
| --- | --- |
| `npm run check` | Check TypeScript across client, server, and tests |
| `npm test` | Run the API and storage tests on temporary data |
| `npm run build` | Check types and build the production frontend in `dist/` |

## Project structure

| Path | Responsibility |
| --- | --- |
| `src/pages/` | Personal homepage, library, topic, reader, and editor screens |
| `src/components/` | Forms, menus, navigation, and writing tools |
| `src/markdown/` | Shared Markdown rendering, heading IDs, and diagrams |
| `src/styles/tokens.css` | Theme colors, type, spacing, and shared layout values |
| `src/api.ts` and `src/data.ts` | HTTP client and route loaders |
| `shared/model.ts` | Shared types and hierarchy helpers |
| `server/app.ts` and `server/validation.ts` | API endpoints, image handling, and validation |
| `server/database.ts` | SQLite schema, queries, and transactions |
| `server/seed.ts` | Editable examples for a new database |
| `tests/` | Reopening a library, moving items, validating inputs, and serving images |

The introduction and profile links live in `src/pages/Home.tsx`. The library and topic lists use titles and metadata. Full Markdown loads when you open an article or edit it. The app bundles fonts locally and loads Mermaid on demand when a diagram is present.
