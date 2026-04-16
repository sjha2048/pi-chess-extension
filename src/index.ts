import type { ExtensionAPI, ExtensionContext, ExtensionCommandContext } from "@mariozechner/pi-coding-agent";
import type { Component, TUI } from "@mariozechner/pi-tui";
import { Type } from "@sinclair/typebox";
import { Chess, type Square } from "chess.js";

const CHESS_SAVE_TYPE = "chess-save";

interface GameState {
  fen: string;
  moveHistory: string[];
}

const PIECES: Record<string, string> = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

const FILES = "abcdefgh";
const RANKS = "12345678";

class ChessGame {
  chess: Chess;
  moveHistory: string[] = [];

  constructor(fen?: string) {
    this.chess = new Chess(fen);
  }

  getFen(): string { return this.chess.fen(); }
  getTurn(): "w" | "b" { return this.chess.turn(); }
  isGameOver(): boolean { return this.chess.isGameOver(); }

  getStatus(): string {
    if (this.chess.isCheckmate()) return "Checkmate!";
    if (this.chess.isStalemate()) return "Stalemate!";
    if (this.chess.isDraw()) return "Draw!";
    if (this.chess.isCheck()) return "Check!";
    return this.chess.turn() === "w" ? "White to move" : "Black to move";
  }

  getResult(): string | undefined {
    if (this.chess.isCheckmate()) return this.chess.turn() === "w" ? "0-1" : "1-0";
    if (this.chess.isDraw()) return "1/2-1/2";
    return undefined;
  }

  makeMove(moveInput: string): { from: string; to: string; san: string } | null {
    try {
      const move = this.chess.move(moveInput);
      if (!move) return null;
      this.moveHistory.push(move.san);
      return { from: move.from, to: move.to, san: move.san };
    } catch {
      return null;
    }
  }

  getPieceAt(file: number, rank: number): string | null {
    const square = FILES[file] + RANKS[rank] as Square;
    const piece = this.chess.get(square);
    if (!piece) return null;
    const key = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
    return PIECES[key] || null;
  }

  getLegalMoves(square: string): string[] {
    try {
      const moves = this.chess.moves({ square: square as Square, verbose: true });
      return moves.map(m => m.to);
    } catch {
      return [];
    }
  }

  getState(): GameState {
    return { fen: this.chess.fen(), moveHistory: this.moveHistory };
  }

  static fromState(state: GameState): ChessGame {
    const game = new ChessGame(state.fen);
    game.moveHistory = state.moveHistory;
    return game;
  }
}

class ChessComponent implements Component {
  private game: ChessGame;
  private tui: TUI;
  private onClose: () => void;
  private onMove: (move: string) => void;
  private inputBuffer = "";
  private lastError = "";
  private cursorFile = 4; // e-file
  private cursorRank = 1; // rank 2 (for white pawn)
  private selectedSquare: string | null = null;
  private legalMoves: string[] = [];

  constructor(
    tui: TUI,
    game: ChessGame,
    onClose: () => void,
    onMove: (move: string) => void
  ) {
    this.tui = tui;
    this.game = game;
    this.onClose = onClose;
    this.onMove = onMove;
  }

  handleInput(data: string): void {
    // Q to quit
    if (data === "q" || data === "Q") {
      this.onClose();
      return;
    }

    // Only handle on white's turn
    if (this.game.getTurn() !== "w") return;

    // Tab to toggle text/cursor mode
    if (data === "\t" || data === "tab") {
      this.selectedSquare = null;
      this.legalMoves = [];
      this.inputBuffer = this.inputBuffer ? "" : "text";
      this.lastError = "";
      this.tui.requestRender();
      return;
    }

    // Text mode
    if (this.inputBuffer) {
      if (data === "\n" || data === "\r" || data === "return") {
        if (this.inputBuffer.trim() && this.inputBuffer !== "text") {
          this.onMove(this.inputBuffer.trim());
          this.inputBuffer = "";
          this.lastError = "";
        }
        return;
      }
      if (data === "\x1b" || data === "escape") {
        this.inputBuffer = "";
        this.lastError = "";
        this.tui.requestRender();
        return;
      }
      if (data === "\x7f" || data === "backspace") {
        this.inputBuffer = this.inputBuffer.slice(0, -1);
        this.tui.requestRender();
        return;
      }
      if (data.length === 1 && data >= " " && data <= "~") {
        this.inputBuffer += data;
        this.tui.requestRender();
      }
      return;
    }

    // Cursor mode
    if (data === "\x1b[A" || data === "up") {
      this.cursorRank = Math.min(this.cursorRank + 1, 7);
      this.tui.requestRender();
      return;
    }
    if (data === "\x1b[B" || data === "down") {
      this.cursorRank = Math.max(this.cursorRank - 1, 0);
      this.tui.requestRender();
      return;
    }
    if (data === "\x1b[D" || data === "left") {
      this.cursorFile = Math.max(this.cursorFile - 1, 0);
      this.tui.requestRender();
      return;
    }
    if (data === "\x1b[C" || data === "right") {
      this.cursorFile = Math.min(this.cursorFile + 1, 7);
      this.tui.requestRender();
      return;
    }

    // Enter to select or move
    if (data === "\n" || data === "\r" || data === "return") {
      const square = FILES[this.cursorFile] + RANKS[this.cursorRank];

      if (this.selectedSquare) {
        // Make move
        const moveStr = this.selectedSquare + square;
        this.onMove(moveStr);
        this.selectedSquare = null;
        this.legalMoves = [];
      } else {
        // Select piece
        const piece = this.game.getPieceAt(this.cursorFile, this.cursorRank);
        if (piece) {
          this.selectedSquare = square;
          this.legalMoves = this.game.getLegalMoves(square);
        }
      }
      this.tui.requestRender();
      return;
    }

    // Escape to cancel selection
    if (data === "\x1b" || data === "escape") {
      this.selectedSquare = null;
      this.legalMoves = [];
      this.tui.requestRender();
      return;
    }
  }

  render(width: number): string[] {
    const lines: string[] = [];
    const inTextMode = this.inputBuffer && this.inputBuffer !== "text";

    // Title
    lines.push(this.center("♟ CHESS - You(White) vs LLM(Black)", width));
    lines.push("");

    // Mode
    if (inTextMode) {
      lines.push(this.center("[TEXT MODE - Type move, Enter=submit, Tab=cursor, ESC=clear]", width));
    } else {
      lines.push(this.center("[CURSOR MODE - Arrows=move, Enter=select, Tab=text]", width));
    }
    lines.push("");

    // Board - render rank 8 to 1 (top to bottom)
    // Each square is 3 chars wide to align with file labels
    lines.push(this.center("     a   b   c   d   e   f   g   h", width));
    for (let rank = 7; rank >= 0; rank--) {
      let row = `  ${RANKS[rank]} `;
      for (let file = 0; file < 8; file++) {
        const piece = this.game.getPieceAt(file, rank) || ".";
        const square = FILES[file] + RANKS[rank];

        const isSelected = this.selectedSquare === square;
        const isLegal = this.legalMoves.includes(square);
        const isCursor = !inTextMode && this.cursorFile === file && this.cursorRank === rank;

        if (isSelected) {
          row += `[${piece}]`;
        } else if (isLegal) {
          row += `*${piece}*`;
        } else if (isCursor) {
          row += `>${piece}<`;
        } else {
          row += ` ${piece} `;
        }
      }
      row += ` ${RANKS[rank]}`;
      lines.push(this.center(row, width));
    }
    lines.push(this.center("     a   b   c   d   e   f   g   h", width));
    lines.push("");

    // Status
    lines.push(this.center(`Status: ${this.game.getStatus()}`, width));
    const moves = this.game.moveHistory.join(" ") || "none";
    lines.push(this.center(`Moves: ${moves}`, width));
    lines.push("");

    // Turn info
    if (this.game.getTurn() === "w") {
      if (inTextMode) {
        lines.push(this.center(`Type: ${this.inputBuffer}_`, width));
      } else if (this.selectedSquare) {
        lines.push(this.center(`Selected: ${this.selectedSquare}`, width));
        lines.push(this.center(`Legal moves: ${this.legalMoves.join(", ") || "none"}`, width));
      } else {
        lines.push(this.center("><> cursor | [] selected | * legal move", width));
      }
      if (this.lastError) {
        lines.push(this.center(`! ${this.lastError}`, width));
      }
    } else {
      lines.push(this.center("LLM thinking...", width));
    }
    lines.push(this.center("Q = quit", width));

    return lines;
  }

  private center(text: string, width: number): string {
    const clean = text.replace(/\x1b\[[0-9;]*m/g, "");
    const padding = Math.max(0, width - clean.length);
    const left = Math.floor(padding / 2);
    return " ".repeat(left) + text;
  }

  invalidate(): void {
    // No-op - we don't cache
  }

  setError(msg: string): void {
    this.lastError = msg;
    this.tui.requestRender();
  }

  reset(): void {
    this.cursorFile = 4;
    this.cursorRank = 1;
    this.selectedSquare = null;
    this.legalMoves = [];
    this.inputBuffer = "";
    this.lastError = "";
  }

  dispose(): void {}
}

export default function (pi: ExtensionAPI) {
  let currentGame: ChessGame | null = null;
  let activeComponent: ChessComponent | null = null;

  pi.on("session_start", async (_event, ctx) => {
    const entries = ctx.sessionManager.getEntries();
    for (const entry of entries) {
      if (entry.type === "custom" && entry.customType === CHESS_SAVE_TYPE) {
        const savedState = entry.data as GameState;
        currentGame = ChessGame.fromState(savedState);
        if (!currentGame.isGameOver() && currentGame.getTurn() === "b") {
          const fen = currentGame.getFen();
          const history = currentGame.moveHistory.join(" ");
          pi.sendUserMessage(
            `Resumed. Your turn as Black.\nFEN: ${fen}\nMoves: ${history || "none"}\n\nUse make_chess_move.`,
            { deliverAs: "followUp" }
          );
        }
        break;
      }
    }
  });

  pi.registerCommand("chess", {
    description: "Start chess game vs LLM",
    handler: async (args: string, ctx: ExtensionCommandContext) => {
      if (!ctx.hasUI) {
        ctx.ui.notify("Chess requires interactive mode", "error");
        return;
      }

      if (currentGame && !currentGame.isGameOver()) {
        const choice = await ctx.ui.select(
          "Game in progress:",
          ["Resume", "New game"]
        );
        if (choice === "Resume") {
          await showOverlay(ctx);
          return;
        }
      }

      let fen: string | undefined;
      if (args?.trim()) {
        try {
          const test = new Chess(args.trim());
          fen = test.fen();
        } catch {
          ctx.ui.notify("Invalid FEN. Starting from initial position.", "warning");
        }
      }

      currentGame = new ChessGame(fen);
      saveState();
      await showOverlay(ctx);
    }
  });

  pi.registerCommand("chess-resume", {
    description: "Resume chess game",
    handler: async (_args, ctx: ExtensionCommandContext) => {
      if (!currentGame) {
        ctx.ui.notify("No game. Start with /chess", "warning");
        return;
      }
      if (currentGame.isGameOver()) {
        ctx.ui.notify("Game over. Start new with /chess", "warning");
        return;
      }
      await showOverlay(ctx);
    }
  });

  pi.registerTool({
    name: "make_chess_move",
    label: "Chess Move",
    description: "Make move as Black",
    parameters: Type.Object({
      move: Type.String({ description: "Algebraic notation (e5, Nf6, O-O)" })
    }),

    async execute(_id, params, _signal, _update, _ctx) {
      if (!currentGame || currentGame.getTurn() !== "b") {
        return { isError: true, content: [{ type: "text", text: "Not your turn" }] };
      }

      const result = currentGame.makeMove(params.move);
      if (!result) {
        return { isError: true, content: [{ type: "text", text: `Invalid: ${params.move}` }] };
      }

      saveState();
      activeComponent?.reset();

      if (currentGame.isGameOver()) {
        const res = currentGame.getResult();
        return { content: [{ type: "text", text: `${result.san}. Game over! ${res || "Draw"}` }] };
      }

      return { content: [{ type: "text", text: `${result.san}. Your turn as White.` }] };
    }
  });

  function saveState() {
    if (currentGame) pi.appendEntry(CHESS_SAVE_TYPE, currentGame.getState());
  }

  async function handleHumanMove(move: string, ctx: ExtensionContext, tui: TUI) {
    if (!currentGame || currentGame.getTurn() !== "w") return;

    const result = currentGame.makeMove(move);
    if (!result) {
      activeComponent?.setError(`Invalid: ${move}`);
      return;
    }

    saveState();
    activeComponent?.reset();

    if (currentGame.isGameOver()) {
      ctx.ui.notify(`Game over! ${currentGame.getResult() || "Draw"}`, "info");
      return;
    }

    const fen = currentGame.getFen();
    const history = currentGame.moveHistory.join(" ");
    pi.sendUserMessage(
      `${result.san}. Your turn as Black.\nFEN: ${fen}\nMoves: ${history}\n\nUse make_chess_move.`,
      { deliverAs: "followUp" }
    );
  }

  async function showOverlay(ctx: ExtensionCommandContext) {
    await ctx.ui.custom(
      (tui, _theme, _keybindings, done) => {
        activeComponent = new ChessComponent(
          tui,
          currentGame!,
          () => { activeComponent = null; done(undefined); },
          (move) => handleHumanMove(move, ctx, tui)
        );
        return activeComponent;
      },
      {
        overlay: true,
        overlayOptions: { width: "50%", maxHeight: "90%", anchor: "center", margin: { top: 1 } }
      }
    );
  }
}
