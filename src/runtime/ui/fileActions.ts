interface SaveFileHandle {
  createWritable(): Promise<{
    write(data: Blob): Promise<void>;
    close(): Promise<void>;
  }>;
}

interface SavePickerOptions {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}

type WindowWithSavePicker = Window & {
  showSaveFilePicker?: (options: SavePickerOptions) => Promise<SaveFileHandle>;
};

export async function selectSaveDestination(filename: string, type: string, extension: string) {
  const picker = (window as WindowWithSavePicker).showSaveFilePicker;
  if (!picker) return undefined;
  return picker.call(window, {
    suggestedName: filename,
    types: [
      { description: `${extension.toUpperCase()} file`, accept: { [type]: [`.${extension}`] } },
    ],
  });
}

export async function saveBlob(blob: Blob, filename: string, handle?: SaveFileHandle) {
  if (handle) {
    const writer = await handle.createWritable();
    await writer.write(blob);
    await writer.close();
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function selectFile(accept: string): Promise<File | undefined> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.hidden = true;
    document.body.appendChild(input);
    let settled = false;
    const finish = (file?: File) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('focus', onFocus);
      input.remove();
      resolve(file);
    };
    const onFocus = () => {
      setTimeout(() => finish(input.files?.[0]), 500);
    };
    window.addEventListener('focus', onFocus, { once: true });
    input.addEventListener('change', () => finish(input.files?.[0]), { once: true });
    input.addEventListener('cancel', () => finish(), { once: true });
    input.click();
  });
}
