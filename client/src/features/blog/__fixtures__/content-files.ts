import { readFileSync, readdirSync } from 'node:fs';
import type * as FsPromises from 'node:fs/promises';
import path from 'node:path';
import { stringify } from 'yaml';
import {
  KEYWORDS_FILE,
  PLACES_DIR,
  POSTS_DIR,
  TAXONOMY_FILE,
  type ContentFile,
} from '../lib/content-file';
import { catalogImages } from '../lib/catalog';
import { photoFileNames } from '../lib/photos';
import { parseCatalog, type RepoContent } from '../lib/parse';

export interface FixtureFile {
  path: string;
  text: string;
}

const FIXTURE_ROOT = path.join(__dirname, 'content');

export const FIXTURE_FILES: readonly FixtureFile[] = readdirSync(FIXTURE_ROOT, {
  recursive: true,
  encoding: 'utf8',
})
  .filter((name) => name.endsWith('.md'))
  .sort()
  .map((name) => ({ path: name, text: readFileSync(path.join(FIXTURE_ROOT, name), 'utf8') }));

export const REPO_TAXONOMY = readFileSync(path.join(process.cwd(), TAXONOMY_FILE), 'utf8');
export const REPO_KEYWORDS = readFileSync(path.join(process.cwd(), KEYWORDS_FILE), 'utf8');

export function fixtureContent(files: readonly FixtureFile[] = FIXTURE_FILES): RepoContent {
  const under = (dir: string): ContentFile[] =>
    files.flatMap((file) =>
      file.path.startsWith(`${dir}/`)
        ? [{ name: file.path.slice(dir.length + 1), text: file.text }]
        : []
    );
  return {
    taxonomyText: REPO_TAXONOMY,
    keywordsText: REPO_KEYWORDS,
    places: under(PLACES_DIR),
    posts: under(POSTS_DIR),
  };
}

export function markdownFile(
  name: string,
  frontMatter: Record<string, unknown>,
  body: string
): ContentFile {
  return { name, text: `---\n${stringify(frontMatter)}---\n${body}` };
}

/** The files `npm run blog-photos` writes for the fixtures, so route tests find their photos. */
export const FIXTURE_PHOTO_FILES: readonly FixtureFile[] = [
  ...catalogImages(parseCatalog(fixtureContent()).catalog).values(),
]
  .flatMap(photoFileNames)
  .map((name) => ({ path: `public/blog/images/${name}`, text: '' }));

/** Lists only the fixture files, so a test sees the same content whatever the repo publishes. */
export function withContentFiles(
  fs: typeof FsPromises,
  files: () => readonly FixtureFile[]
): typeof FsPromises {
  const absolute = (file: FixtureFile) => path.join(process.cwd(), file.path);
  const readdir = (async (target: string, options?: { recursive?: boolean }) =>
    files().flatMap((file) => {
      const name = path.relative(target, absolute(file));
      const inside = !name.startsWith('..') && !path.isAbsolute(name);
      return inside && (options?.recursive || !name.includes(path.sep)) ? [name] : [];
    })) as typeof fs.readdir;
  const readFile = (async (target: string, ...rest: [BufferEncoding]) => {
    const file = files().find((candidate) => absolute(candidate) === target);
    return file ? file.text : fs.readFile(target, ...rest);
  }) as typeof fs.readFile;
  return { ...fs, readdir, readFile };
}
