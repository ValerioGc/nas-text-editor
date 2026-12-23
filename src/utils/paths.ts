/** Last segment of a logical path */
export function nameOf(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

/** Logical path of the folder that holds a file */
export function folderOf(path: string): string {
  return path.slice(0, path.lastIndexOf('/')) || '/';
}

/** Folder shown to the user, without the disk, which is only an identifier */
export function folderLabel(folder: string): string {
  return folder.split('/').filter(Boolean).slice(1).join(' / ');
}

export function joinPath(folder: string, name: string): string {
  let end = folder.length;
  while (end > 0 && folder[end - 1] === '/') {
    end -= 1;
  }
  return `${folder.slice(0, end)}/${name}`;
}

/** Whether a name is one a file can have */
export function isFileName(name: string): boolean {
  return (
    name !== '' && name !== '.' && name !== '..' && name.length <= 255 && !/[\\/\0]/.test(name)
  );
}
