export interface Translations {
  controls: string;
  preview: string;
  preset: string;
  reset: string;
}

const keys = ["controls", "preview", "preset", "reset"] as const;

export function storyTranslations(): { keys: readonly (keyof Translations)[] } {
  return { keys };
}
