export { useLocaleSignal } from "./lib/locale";
export {
  DocsLayoutShell,
  DocsPageShell,
  HomeLayoutShell,
  NotFoundPage,
  redirectDocsRoot,
} from "./lib/docs-layout";
export {
  DocFeedback,
  DocFooter,
  DocTopActions,
} from "./lib/components/doc-footer";
export { EnhanceCode } from "./lib/components/enhance-code";
export { Footer } from "./lib/components/footer";
export { Header } from "./lib/components/header";
export { LocalePicker } from "./lib/components/locale-picker";
export { Search } from "./lib/components/search";
export { Sidebar } from "./lib/components/sidebar";
export { SidebarDrawer } from "./lib/components/sidebar-drawer";
export {
  ThemeService,
  ThemeToggle,
  type DocsTheme,
} from "./lib/components/theme-toggle";
export {
  Toc,
  extractHeadings,
  type Heading as TocHeading,
} from "./lib/components/toc";
export { RuntimeIntegrations } from "./lib/components/integrations";
export {
  AutoTypeTable,
  Badge,
  Changelog,
  ChangelogEntry,
  ColorSwatch,
  ColorSwatches,
  Column,
  Columns,
  Diff,
  DiffLine,
  Expandable,
  Mermaid,
  Panel,
  Prompt,
  Tile,
  Tiles,
  Tooltip,
  Visibility,
  YouTube,
  createDiffLines,
  parsePatchLines,
  parseYouTubeId,
  type BadgeShape,
  type BadgeSize,
  type BadgeVariant,
  type GeneratedDiffLine,
  type DiffLineType,
  type PromptAction,
  type PromptActions,
  type VisibilityAudience,
} from "./lib/components/authoring";
export {
  Accordion,
  Banner,
  Callout,
  Card,
  Cards,
  CodeBlock,
  FileEntry,
  Files,
  Step,
  Steps,
  Tab,
  Tabs,
  TypeTable,
  type CalloutType,
  type TypeTableEntry,
} from "./lib/components/primitives";
export {
  Button,
  Collapsible,
  DynamicCodeBlock,
  GitHubInfo,
  Heading,
  ImageZoom,
  InlineToc,
  NavigationMenu,
  PageActions,
  Popover,
  ScrollArea,
  UI_COMPONENT_INVENTORY,
  themeNames,
  type InlineTocItem,
  type NavigationMenuItem,
  type NgxdocsTheme,
  type UiComponentName,
} from "./lib/components/advanced";
export * from "./lib/compat";
