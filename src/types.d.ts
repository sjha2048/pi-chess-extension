// Type declarations for pi coding agent - these would normally come from @mariozechner/pi-coding-agent
// This is a minimal stub for building the extension

declare module "@mariozechner/pi-coding-agent" {
  import type { Static } from "@sinclair/typebox";
  import type { TSchema } from "@sinclair/typebox";

  export interface ExtensionAPI {
    on<E extends keyof ExtensionEvents>(
      event: E,
      handler: (event: ExtensionEvents[E], ctx: ExtensionContext) => Promise<any>
    ): void;
    registerTool<T extends TSchema>(definition: ToolDefinition<T>): void;
    registerCommand(name: string, options: CommandOptions): void;
    registerShortcut(key: string, options: ShortcutOptions): void;
    registerFlag(name: string, options: FlagOptions): void;
    registerMessageRenderer(customType: string, renderer: MessageRenderer): void;
    sendMessage(message: CustomMessage, options?: SendMessageOptions): void;
    sendUserMessage(content: string | ContentItem[], options?: SendUserMessageOptions): void;
    appendEntry(customType: string, data: unknown): void;
    setSessionName(name: string): void;
    getSessionName(): string | undefined;
    setLabel(entryId: string, label: string | undefined): void;
    getActiveTools(): ToolInfo[];
    getAllTools(): ToolInfo[];
    setActiveTools(names: string[]): void;
    exec(command: string, args: string[], options?: ExecOptions): Promise<ExecResult>;
    setModel(model: ModelInfo): Promise<boolean>;
    getThinkingLevel(): ThinkingLevel;
    setThinkingLevel(level: ThinkingLevel): void;
    events: EventBus;
    registerProvider(name: string, config: ProviderConfig): void;
    unregisterProvider(name: string): void;
    getFlag(name: string): any;
    getCommands(): CommandInfo[];
  }

  export interface ExtensionContext {
    ui: UIInterface;
    hasUI: boolean;
    cwd: string;
    sessionManager: SessionManager;
    modelRegistry: ModelRegistry;
    model: ModelInfo | undefined;
    signal: AbortSignal | undefined;
    isIdle(): boolean;
    abort(): void;
    hasPendingMessages(): boolean;
    shutdown(): void;
    getContextUsage(): ContextUsage | undefined;
    compact(options: CompactOptions): void;
    getSystemPrompt(): string;
  }

  export interface ExtensionCommandContext extends ExtensionContext {
    waitForIdle(): Promise<void>;
    newSession(options?: NewSessionOptions): Promise<SessionResult>;
    fork(entryId: string): Promise<SessionResult>;
    navigateTree(targetId: string, options?: NavigateOptions): Promise<SessionResult>;
    switchSession(sessionPath: string): Promise<SessionResult>;
    reload(): Promise<void>;
  }

  export type TerminalInputHandler = (data: string) => { consume?: boolean; data?: string } | undefined;

  export interface UIInterface {
    notify(message: string, type?: "info" | "warning" | "error"): void;
    setStatus(key: string, text: string | undefined): void;
    setWorkingMessage(message?: string): void;
    setHiddenThinkingLabel(label?: string): void;
    setWidget(key: string, content: string[] | undefined, options?: { placement?: "aboveEditor" | "belowEditor" }): void;
    setTitle(title: string): void;
    setEditorText(text: string): void;
    getEditorText(): string;
    pasteToEditor(text: string): void;
    confirm(title: string, message: string, opts?: { signal?: AbortSignal; timeout?: number }): Promise<boolean>;
    select(title: string, options: string[], opts?: { signal?: AbortSignal; timeout?: number }): Promise<string | undefined>;
    input(title: string, placeholder?: string, opts?: { signal?: AbortSignal; timeout?: number }): Promise<string | undefined>;
    editor(title: string, prefill?: string): Promise<string | undefined>;
    custom<T>(factory: (tui: any, theme: any, keybindings: any, done: (result: T) => void) => (any & { dispose?(): void }) | Promise<any & { dispose?(): void }>, options?: { overlay?: boolean; overlayOptions?: any; onHandle?: (handle: any) => void }): Promise<T>;
    readonly theme: any;
    getAllThemes(): { name: string; path: string }[];
    onTerminalInput(handler: TerminalInputHandler): () => void;
  }

  export interface SelectItem<T> {
    value: T;
    label: string;
    description?: string;
  }

  export interface CustomUIOptions {
    title: string;
    lines: string[];
    shortcuts?: ShortcutDef[];
    onInput?: (input: string) => Promise<void>;
  }

  export interface ShortcutDef {
    key: string;
    description: string;
    handler: () => Promise<void>;
  }

  export interface SessionManager {
    getEntries(): SessionEntry[];
    getBranch(): SessionEntry[];
    getLeafId(): string;
    getSessionFile(): string | undefined;
    getLabel(entryId: string): string | undefined;
  }

  export type SessionEntry =
    | { type: "message"; message: any }
    | { type: "custom"; customType: string; data: unknown };

  export interface ModelRegistry {
    find(provider: string, id: string): ModelInfo | undefined;
  }

  export interface ModelInfo {
    provider: string;
    id: string;
    name: string;
  }

  export interface ContextUsage {
    tokens: number;
    maxTokens: number;
  }

  export interface ToolDefinition<T extends TSchema> {
    name: string;
    label: string;
    description: string;
    promptSnippet?: string;
    promptGuidelines?: string[];
    parameters: T;
    prepareArguments?: (args: unknown) => unknown;
    execute: (
      toolCallId: string,
      params: Static<T>,
      signal: AbortSignal | undefined,
      onUpdate: ((result: Partial<ToolResult>) => void) | undefined,
      ctx: ExtensionContext
    ) => Promise<ToolResult>;
    renderCall?: (args: unknown, theme: any, context: any) => any;
    renderResult?: (result: ToolResult, options: any, theme: any, context: any) => any;
  }

  export interface ToolResult {
    content: ContentItem[];
    details?: unknown;
    isError?: boolean;
  }

  export type ContentItem =
    | { type: "text"; text: string }
    | { type: "image"; source: ImageSource };

  export type ImageSource =
    | { type: "base64"; mediaType: string; data: string }
    | { type: "url"; url: string };

  export interface CommandOptions {
    description: string;
    getArgumentCompletions?: (prefix: string) => AutocompleteItem[] | null;
    handler: (args: string, ctx: ExtensionCommandContext) => Promise<void>;
  }

  export interface AutocompleteItem {
    value: string;
    label: string;
  }

  export interface ShortcutOptions {
    description: string;
    handler: (ctx: ExtensionContext) => Promise<void>;
  }

  export interface FlagOptions {
    description: string;
    type: "boolean" | "string" | "number";
    default?: any;
  }

  export interface MessageRenderer {
    render: (message: any, theme: any, context: any) => any;
  }

  export interface CustomMessage {
    customType: string;
    content: string;
    display?: boolean;
    details?: unknown;
  }

  export interface SendMessageOptions {
    triggerTurn?: boolean;
    deliverAs?: "steer" | "followUp" | "nextTurn";
  }

  export interface SendUserMessageOptions {
    deliverAs?: "steer" | "followUp";
  }

  export interface ToolInfo {
    name: string;
    description: string;
    parameters: unknown;
    sourceInfo: SourceInfo;
  }

  export interface SourceInfo {
    path: string;
    source: string;
    scope: string;
    origin: string;
  }

  export interface ExecOptions {
    signal?: AbortSignal;
    timeout?: number;
    cwd?: string;
  }

  export interface ExecResult {
    stdout: string;
    stderr: string;
    code: number;
    killed: boolean;
  }

  export type ThinkingLevel = "off" | "minimal" | "low" | "medium" | "high" | "xhigh";

  export interface EventBus {
    on(event: string, handler: (data: any) => void): void;
    emit(event: string, data: any): void;
  }

  export interface ProviderConfig {
    baseUrl?: string;
    apiKey?: string;
    api?: string;
    headers?: Record<string, string>;
    authHeader?: boolean;
    models?: ModelDefinition[];
    oauth?: OAuthConfig;
    streamSimple?: any;
  }

  export interface ModelDefinition {
    id: string;
    name: string;
    reasoning: boolean;
    input: string[];
    cost: { input: number; output: number; cacheRead?: number; cacheWrite?: number };
    contextWindow: number;
    maxTokens: number;
  }

  export interface OAuthConfig {
    name: string;
    login(callbacks: OAuthCallbacks): Promise<OAuthCredentials>;
    refreshToken(credentials: OAuthCredentials): Promise<OAuthCredentials>;
    getApiKey(credentials: OAuthCredentials): string;
  }

  export interface OAuthCallbacks {
    onAuth(params: { url: string }): void;
    onPrompt(params: { message: string }): Promise<string>;
  }

  export interface OAuthCredentials {
    refresh: string;
    access: string;
    expires: number;
  }

  export interface NewSessionOptions {
    parentSession?: string;
    setup?: (sm: SessionManager) => Promise<void>;
  }

  export interface SessionResult {
    cancelled?: boolean;
  }

  export interface NavigateOptions {
    summarize?: boolean;
    customInstructions?: string;
    replaceInstructions?: boolean;
    label?: string;
  }

  export interface CompactOptions {
    customInstructions?: string;
    onComplete?: (result: any) => void;
    onError?: (error: Error) => void;
  }

  export interface CommandInfo {
    name: string;
    description?: string;
    source: "extension" | "prompt" | "skill";
    sourceInfo: SourceInfo;
  }

  export interface ExtensionEvents {
    session_start: { reason: "startup" | "reload" | "new" | "resume" | "fork"; previousSessionFile?: string };
    resources_discover: { cwd: string; reason: "startup" | "reload" };
    session_before_switch: { reason: "new" | "resume"; targetSessionFile?: string };
    session_shutdown: {};
    session_before_fork: { entryId: string };
    session_before_compact: any;
    session_compact: any;
    session_before_tree: any;
    session_tree: any;
    input: { text: string; images?: any[]; source: "interactive" | "rpc" | "extension" };
    before_agent_start: { prompt: string; images?: any[]; systemPrompt: string };
    agent_start: {};
    agent_end: { messages: any[] };
    turn_start: { turnIndex: number; timestamp: number };
    turn_end: { turnIndex: number; message: any; toolResults: any[] };
    message_start: { message: any };
    message_update: { message: any; assistantMessageEvent?: any };
    message_end: { message: any };
    tool_execution_start: { toolCallId: string; toolName: string; args: any };
    tool_execution_update: { toolCallId: string; toolName: string; args: any; partialResult: any };
    tool_execution_end: { toolCallId: string; toolName: string; result: any; isError: boolean };
    tool_call: { toolName: string; toolCallId: string; input: any };
    tool_result: { toolName: string; toolCallId: string; input: any; content: ContentItem[]; details?: unknown; isError?: boolean };
    context: { messages: any[] };
    before_provider_request: { payload: any };
    model_select: { model: ModelInfo; previousModel?: ModelInfo; source: "set" | "cycle" | "restore" };
    user_bash: { command: string; excludeFromContext: boolean; cwd: string };
  }

  export function isToolCallEventType<T extends string, U>(
    toolName: T,
    event: ExtensionEvents["tool_call"]
  ): event is { toolName: T; toolCallId: string; input: U };

  export function isBashToolResult(
    event: ExtensionEvents["tool_result"]
  ): event is { toolName: "bash"; toolCallId: string; input: any; content: ContentItem[]; details: any; isError?: boolean };

  export function withFileMutationQueue<T>(path: string, fn: () => Promise<T>): Promise<T>;

  export function createLocalBashOperations(): any;

  export class SessionManager {
    static list(cwd: string): Promise<{ file: string }[]>;
    static listAll(): Promise<{ file: string; scope: string }[]>;
  }

  export interface Theme {
    fg(color: string, text: string): string;
  }
}
