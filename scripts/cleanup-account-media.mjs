import { pathToFileURL } from 'node:url';
import { cleanBatch } from '../supabase/functions/account-media-cleanup/batch.mjs';
export { cleanBatch };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const total = await cleanBatch(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    console.log('Storage objects removed:', total);
}
