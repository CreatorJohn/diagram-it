# Diagram-It

An interactive graph and flow-network editor built with **React**, **TypeScript**, **Tailwind CSS v4**, and **`@xyflow/react`** for practicing graph algorithms such as **Ford-Fulkerson**, **Min-Cost Flow**, and the **Hungarian Algorithm**.

## Features

- **Directed & Undirected Graphs**: Switch between directed (`→`) and undirected (`—`) modes per board.
- **Vertices with Names, Roles & Weights**:
  - Display vertex names inside nodes and optional balance / dual-weight badges next to vertices.
  - Color-coded roles: `Normal`, `Source (s)`, `Sink (t)`, `Bipartite Left`, and `Bipartite Right`.
- **Numerical Edge Labels (`{lower}/{capacity}/{upper}`)**:
  - Optional numerical fields: **Lower Bound**, **Current Capacity**, **Upper Bound**, and **Price** (`· $<price>`).
  - Supports `\infty`, `∞`, `inf`, and `infinity` (including negative `-\infty` / `-∞`).
  - Built-in validation (`lowerBound <= upperBound`, `lowerBound <= currentCapacity <= upperBound` or `-1`) and an **`= Upper`** quick-fill button.
- **Highlight Path Mode**: Toggle highlight mode to click edges on/off when tracing augmenting or alternating paths; deactivating resets all highlights.
- **Swap Directions (Digraphs)**: Reverse selected edges (or edges between selected vertices), automatically flipping `price` sign and updating `currentCapacity` to `currentCapacity - lowerBound`.
- **Clone Selection**: Duplicate selected vertices and their connecting edges directly inside the current board (`Shift + drag` to box-select).
- **Import & Export**:
  - Import graphs from a plain-text edge list or restore a full exported board `.json`.
  - Export all open boards as `diagram-it-board-YYYY-MM-DD.json`.
- **Examples Menu**: Automatically loads `.json` example graphs from the `examples/` directory.
- **Automatic Persistence**: All boards and active tab state sync automatically to `localStorage`.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `V` | Open **Add Vertex** dialog (placed at viewport center) |
| `E` | Open **Add Edge** dialog |
| `H` | Toggle **Highlight Path** mode |
| `Shift + drag` | Box-select multiple vertices/edges |
| `Delete` / `Backspace` | Delete selected vertices or edges |

## Text Import Format

Paste one edge per line in the **Import** dialog (comments with `#` or `//` and arrows `->` / `--` are supported; `-` leaves an optional field unset):

```text
u v                         # unlabeled edge
u v cap                     # directed: 0/cap; undirected: price=cap
u v flow/cap                # e.g. 3/10 or -/10
u v lower/flow/upper        # e.g. 2/4/10 or 2/-/10
u v flow cap                # space-separated
u v lower flow upper        # space-separated
u v lower flow upper price  # full specification (supports \infty / inf)
```

## Adding Examples

Drop any `.json` graph file into `examples/` and it will appear in the **Examples ▾** menu automatically:

- `examples/ford-fulkerson-basic.json`
- `examples/min-cost-flow.json`
- `examples/hungarian-3x3.json`

## Getting Started

```sh
bun install
bun run dev
```

### Scripts

- `bun run dev` — Start the Vite development server
- `bun run build` — Type-check with `tsc -b` and build for production with Vite
- `bun run lint` — Run ESLint
- `bun run preview` — Preview the production build
