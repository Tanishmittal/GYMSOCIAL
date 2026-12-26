import { preparePhoto } from './photo';
import { thumbnailPath } from './photo-path';
import { supabase } from './client';

function dataURItoArrayBuffer(dataURI: string): ArrayBuffer {
    try {
        const base64 = dataURI.split(',')[1];
        const binaryString = typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('binary');
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
    } catch {
        return new ArrayBuffer(0);
    }
}

function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
    if (typeof blob.arrayBuffer === 'function') {
        return blob.arrayBuffer();
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (reader.result instanceof ArrayBuffer && reader.result.byteLength > 0) {
                resolve(reader.result);
            } else {
                reject(new Error('Could not read selected media.'));
            }
        };
        reader.onerror = () => reject(new Error('Could not read selected media.'));
        reader.readAsArrayBuffer(blob);
    });
}

function readUriAsArrayBufferXHR(uri: string, responseType: 'arraybuffer' | 'blob' = 'arraybuffer'): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.onload = async () => {
            try {
                if (responseType === 'blob' && xhr.response) {
                    const buf = await readBlobAsArrayBuffer(xhr.response as Blob);
                    if (buf.byteLength > 0) {
                        resolve(buf);
                        return;
                    }
                } else if (xhr.response && xhr.response.byteLength > 0) {
                    resolve(xhr.response);
                    return;
                }
                reject(new Error('Could not read selected media.'));
            } catch {
                reject(new Error('Could not read selected media.'));
            }
        };
        xhr.onerror = () => {
            reject(new Error('Could not read selected media.'));
        };
        xhr.responseType = responseType;
        xhr.open('GET', uri, true);
        xhr.send(null);
    });
}

async function readLocalUriAsArrayBuffer(uri: string): Promise<ArrayBuffer> {
    try {
        return await readUriAsArrayBufferXHR(uri, 'arraybuffer');
    } catch {
        return await readUriAsArrayBufferXHR(uri, 'blob');
    }
}

export const StorageService = {
    async uploadImage(bucket: string, path: string, fileUri: string) {
        try {
            if (!fileUri) return { error: new Error('No image URI provided') };

            // Already a remote HTTPS public URL
            if (fileUri.startsWith('http://') || fileUri.startsWith('https://')) {
                return { data: fileUri, error: null };
            }

            const fileName = fileUri.split('/').pop() || 'image.jpg';
            const rawExt = fileUri.startsWith('data:image/jpeg;base64,')
                ? 'jpg'
                : fileName.split('.').pop()?.toLowerCase().split('?')[0] || 'jpg';
            const fileExt = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'mp4', 'mov'].includes(rawExt) ? rawExt : 'jpg';
            const normalizedUri = fileUri.startsWith('/') ? `file://${fileUri}` : fileUri;
            const key = `${path}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
            const storage = supabase.storage.from(bucket);
            const cacheControl = bucket === 'chat-media' ? '0' : '31536000';
            if (!['gif', 'mp4', 'mov'].includes(fileExt)) {
                const { full, thumb } = await preparePhoto(bucket, path, normalizedUri);
                const options = { contentType: 'image/webp', cacheControl, upsert: false };
                const preview = key + '-thumb.webp';
                const paired = thumb && await storage.upload(preview, thumb, options)
                    .then(result => !result.error, () => false);
                const name = key + (paired ? '-paired.webp' : '.webp');
                try {
                    const { error } = await storage.upload(name, full, options);
                    if (error) throw error;
                } catch (error) {
                    if (paired) await storage.remove([preview]).catch(() => {});
                    throw error;
                }
                return { data: bucket === 'chat-media' ? name : storage.getPublicUrl(name).data.publicUrl, error: null };
            }

            const fullPath = key + '.' + fileExt;
            const contentType = fileExt === 'mp4' ? 'video/mp4'
                : fileExt === 'mov' ? 'video/quicktime'
                : ['png', 'gif', 'webp'].includes(fileExt) ? `image/${fileExt}` : 'image/jpeg';

            let fileBody: ArrayBuffer | FormData;

            if (normalizedUri.startsWith('data:')) {
                fileBody = dataURItoArrayBuffer(normalizedUri);
                if (!fileBody.byteLength) throw new Error('Selected media is empty.');
            } else {
                const isLocalUri = /^(file|content|blob|ph|assets-library):/i.test(normalizedUri);
                try {
                    const response = await fetch(normalizedUri);
                    // Native file and content URIs may return bytes with status 0 or undefined.
                    const hasValidLocalStatus = isLocalUri && (response.status === 0 || response.status == null);
                    if (!response.ok && !hasValidLocalStatus) {
                        throw new Error('Could not read selected media.');
                    }
                    if (typeof response.arrayBuffer === 'function') {
                        fileBody = await response.arrayBuffer();
                    } else if (typeof response.blob === 'function') {
                        fileBody = await readBlobAsArrayBuffer(await response.blob());
                    } else {
                        fileBody = await readLocalUriAsArrayBuffer(normalizedUri);
                    }
                    if (!fileBody.byteLength) throw new Error('Selected media is empty.');
                } catch {
                    if (!isLocalUri) {
                        throw new Error('Could not read selected media.');
                    }
                    try {
                        fileBody = await readLocalUriAsArrayBuffer(normalizedUri);
                        if (!fileBody.byteLength) throw new Error('Selected media is empty.');
                    } catch {
                        // In React Native, FormData lets the native networking layer stream file:// and content:// URIs directly.
                        if (/^(file|content):/i.test(normalizedUri) && typeof FormData !== 'undefined') {
                            const formData = new FormData();
                            formData.append('file', {
                                uri: normalizedUri,
                                name: `${Date.now()}.${fileExt}`,
                                type: contentType,
                            } as unknown as Blob);
                            fileBody = formData;
                        } else {
                            throw new Error('Could not read selected media.');
                        }
                    }
                }
            }

            const { error } = await supabase.storage
                .from(bucket)
                .upload(fullPath, fileBody, {
                    contentType,
                    upsert: false
                });

            if (error) {
                console.error('Supabase Storage Upload Error:', error);
                return { error };
            }

            if (bucket === 'chat-media') return { data: fullPath, error: null };

            const { data: { publicUrl } } = supabase.storage
                .from(bucket)
                .getPublicUrl(fullPath);

            return { data: publicUrl, error: null };
        } catch (err: any) {
            console.error('StorageService.uploadImage catch error:', err);
            return { error: err };
        }
    },

    async deleteFile(bucket: string, fullPathOrUrl: string) {
        try {
            if (!fullPathOrUrl) return { error: null };
            let path = fullPathOrUrl;
            if (path.includes(`/storage/v1/object/public/${bucket}/`)) {
                path = path.split(`/storage/v1/object/public/${bucket}/`)[1];
            } else if (path.startsWith('http://') || path.startsWith('https://')) {
                // If it is an external URL not on this bucket, skip
                return { error: null };
            }
            if (!path) return { error: null };

            const { error } = await supabase.storage
                .from(bucket)
                .remove(Array.from(new Set([path, thumbnailPath(path)])));

            return { error };
        } catch (err: any) {
            console.error('StorageService.deleteFile catch error:', err);
            return { error: err };
        }
    }
};
