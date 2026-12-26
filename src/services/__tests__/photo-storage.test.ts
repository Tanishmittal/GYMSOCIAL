import { StorageService } from '../storage.service';
import { preparePhoto } from '../photo';
import { supabase } from '../client';
import { thumbnailPath } from '../photo-path';

jest.mock('../photo', () => ({ preparePhoto: jest.fn() }));
jest.mock('../client', () => ({ supabase: { storage: { from: jest.fn() } } }));

const upload = jest.fn();
const remove = jest.fn();
const getPublicUrl = jest.fn((publicUrl: string) => ({ data: { publicUrl } }));
beforeEach(() => {
    jest.resetAllMocks();
    getPublicUrl.mockImplementation(publicUrl => ({ data: { publicUrl } }));
    (supabase.storage.from as jest.Mock).mockReturnValue({ upload, remove, getPublicUrl });
    upload.mockResolvedValue({ error: null });
    remove.mockResolvedValue({ error: null });
    (preparePhoto as jest.Mock).mockResolvedValue({ full: new ArrayBuffer(100), thumb: new ArrayBuffer(20) });
});

test('thumbnail name matches the paired public file and both are deleted', async () => {
    const result = await StorageService.uploadImage('posts', 'feed', 'file:///photo.jpg');
    expect(result.data).toMatch(/-paired\.webp$/);
    expect(thumbnailPath(result.data!)).toBe(upload.mock.calls[0][0]);
    await StorageService.deleteFile('posts', result.data!);
    expect(remove).toHaveBeenCalledWith([result.data, upload.mock.calls[0][0]]);
});

test('failed preview upload leaves a standalone photo', async () => {
    upload.mockResolvedValueOnce({ error: new Error('offline') });
    const result = await StorageService.uploadImage('avatars', 'profiles', 'file:///photo.png');
    expect(result.data).toMatch(/\.webp$/);
    expect(thumbnailPath(result.data!)).toBe(result.data);
});

test('private uploads return only the object path', async () => {
    (preparePhoto as jest.Mock).mockResolvedValue({ full: new ArrayBuffer(100), thumb: null });
    const result = await StorageService.uploadImage('chat-media', 'a/b', 'file:///photo.jpg');
    expect(result.data).toMatch(/^a\/b\/[^/]+\.webp$/);
    expect(getPublicUrl).not.toHaveBeenCalled();
    expect(upload).toHaveBeenCalledTimes(1);
});

test('existing remote files stay unchanged', async () => {
    const uri = 'https://example.com/old.jpg';
    expect((await StorageService.uploadImage('posts', 'feed', uri)).data).toBe(uri);
    expect(thumbnailPath(uri)).toBe(uri);
    expect(preparePhoto).not.toHaveBeenCalled();
});
