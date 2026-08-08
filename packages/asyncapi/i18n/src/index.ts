export interface Translations {
  bindings: string;
  channel: string;
  correlationId: string;
  messages: string;
  payload: string;
  receive: string;
  reply: string;
  send: string;
  server: string;
}

export interface AsyncApiTranslationExtension {
  readonly keys: readonly (keyof Translations)[];
}

const keys = [
  "bindings",
  "channel",
  "correlationId",
  "messages",
  "payload",
  "receive",
  "reply",
  "send",
  "server",
] as const satisfies readonly (keyof Translations)[];

/** Translation-key extension consumed by ngxdocs language providers. */
export function asyncapiTranslations(): AsyncApiTranslationExtension {
  return { keys };
}
