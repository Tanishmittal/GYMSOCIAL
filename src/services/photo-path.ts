export function thumbnailPath(path: string) {
    return path.replace(/-paired\.webp(?=\?|$)/, '-thumb.webp');
}
