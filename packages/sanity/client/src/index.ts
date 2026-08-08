export interface SanityTocBlock {
  _key?: string;
  style?: string;
  level?: number;
  [key: string]: unknown;
}

export interface SanityTocItem<Title = unknown> {
  depth: number;
  title: Title;
  url: string;
}

export function renderToc<Title>(options: {
  toc: readonly SanityTocBlock[];
  render: (body: SanityTocBlock) => Title;
}): SanityTocItem<Title>[] {
  return options.toc.map((item) => ({
    depth: Number(item.level ?? 0),
    title: options.render({ ...item, style: undefined }),
    url: `#${item._key}`,
  }));
}
