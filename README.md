# @sjha2048/pi-chess-extension

A chess game extension for [pi](https://github.com/badlogic/pi-mono) - play chess against the LLM. You play White, the LLM plays Black.

## Features

- **Human vs LLM**: You play as White, the LLM plays as Black
- **Simple widget UI**: Board displayed above the editor (like snake/space-invaders)
- **Text input**: Just type your move (e.g., `e4`, `Nf3`, `O-O`) and press Enter
- **Legal move validation**: Powered by [chess.js](https://github.com/jhlywa/chess.js)
- **Move history**: Displayed in standard algebraic notation
- **State persistence**: Games survive session restarts
- **Custom FEN support**: Start from any position

## Installation

### From npm (when published)

Add to your pi settings (`~/.pi/agent/settings.json`):

```json
{
  "packages": ["@sjha2048/pi-chess-extension@^1.0.0"]
}
```

### Local Development

```bash
git clone https://github.com/sjha2048/pi-chess-extension.git
cd pi-chess-extension
npm install
npm run build
```

Then add to settings (`~/.pi/agent/settings.json`):
```json
{
  "extensions": ["/path/to/to/pi-chess-extension/dist/index.js"]
}
```

Or for project-local use, add to `.pi/extensions/`:
```bash
ln -s /path/to/pi-chess-extension/dist/index.js .pi/extensions/chess.js
```

## Usage

### Start a new game
```
/chess
```

### Start from a specific position (FEN)
```
/chess r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1
```

### Stop the current game
```
/chess-stop
```

### Making Moves
1. Look at the board widget above the editor
2. Type your move in algebraic notation (e.g., `e4`, `Nf3`, `O-O`, `exd5`)
3. Press Enter
4. The board updates and the LLM responds with their move

## Game Flow

1. **Start**: Run `/chess` - the board appears above the editor
2. **Your turn**: Type your move and press Enter
3. **LLM turn**: The LLM automatically receives the position and uses the `make_chess_move` tool
4. **Continue**: Back to step 2 until game ends

## The `make_chess_move` Tool

The LLM uses this tool to play as Black.

Parameters:
- `move`: Move in algebraic notation (e.g., "e5", "Nf6", "O-O", "exd4")

## Development

### Building
```bash
npm install
npm run build
```

### Type Checking
```bash
npm run check
```

### Publishing
```bash
npm publish --access public
```

Note: This extension has a peer dependency on `@mariozechner/pi-coding-agent` which is provided by the pi environment at runtime. For local development, types are stubbed in `src/types.d.ts`.

## License

MIT
