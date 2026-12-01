// Listing every file in a user's storage folder, for purge-accounts (#102).
// Kept free of Deno/npm imports so web/tests/purge.test.mjs can run it in Node.

/** One entry of Supabase Storage's list(): files have an id, folders have id null. */
export type Entry = { name: string; id: string | null };

/** Lists one folder level, a page at a time. */
export type ListPage = (folder: string, offset: number) => Promise<Entry[]>;

export const PAGE = 100;

/** All file paths under `folder` (all levels deep), e.g. "<user>/<analysis>/side.jpg". */
export async function collectPaths(list: ListPage, folder: string): Promise<string[]> {
  const files: string[] = [];
  const folders = [folder];
  while (folders.length) {
    const dir = folders.pop()!;
    for (let offset = 0; ; offset += PAGE) {
      const page = await list(dir, offset);
      for (const e of page) {
        if (e.id === null) folders.push(`${dir}/${e.name}`);
        else files.push(`${dir}/${e.name}`);
      }
      if (page.length < PAGE) break;
    }
  }
  return files;
}

/** Split into batches (Storage removes at most 1000 paths per call; 100 keeps requests small). */
export function chunks<T>(items: T[], size = PAGE): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
