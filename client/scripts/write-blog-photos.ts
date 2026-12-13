// `server-only` throws unless the react-server condition is set, as Next and package.json do.
import { writePhotoFiles, writePhotoSizes } from '../src/features/blog/lib/photo-files';
import { loadCatalog } from '../src/features/blog/lib/source';

loadCatalog()
  .then(async (catalog) => {
    const { written, fetched } = await writePhotoFiles(catalog);
    const resized = await writePhotoSizes(catalog);
    process.stdout.write(
      `[blog] Wrote ${written} photos to public/blog/images, ${fetched} from Wikimedia, ${resized} new WebP sizes\n`
    );
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
