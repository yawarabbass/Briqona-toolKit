import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  isNativePlatform: vi.fn(),
  writeFile: vi.fn(),
  appendFile: vi.fn(),
  getUri: vi.fn(),
  rmdir: vi.fn(),
  share: vi.fn()
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: mocks.isNativePlatform }
}));
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Filesystem: {
    writeFile: mocks.writeFile,
    appendFile: mocks.appendFile,
    getUri: mocks.getUri,
    rmdir: mocks.rmdir
  }
}));
vi.mock('@capacitor/share', () => ({ Share: { share: mocks.share } }));

import { downloadBlob } from './download';

describe('downloadBlob', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isNativePlatform.mockReturnValue(false);
    mocks.writeFile.mockResolvedValue({ uri: 'file://cache/export' });
    mocks.appendFile.mockResolvedValue(undefined);
    mocks.getUri.mockResolvedValue({ uri: 'file://cache/export/report.pdf' });
    mocks.rmdir.mockResolvedValue(undefined);
    mocks.share.mockResolvedValue({ activityType: 'android' });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('keeps browser Blob downloads and revokes their URL after the click', async () => {
    vi.useFakeTimers();
    const createObjectUrl = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:briqona-download');
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL');
    const clickedNames: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clickedNames.push(this.download);
    });
    const blob = new Blob(['text output'], { type: 'text/plain' });

    await downloadBlob(blob, 'notes.txt');

    expect(createObjectUrl).toHaveBeenCalledWith(blob);
    expect(clickedNames).toEqual(['notes.txt']);
    expect(revokeObjectUrl).not.toHaveBeenCalled();
    expect(mocks.writeFile).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1000);
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:briqona-download');
  });

  it('streams Android Blob exports in bounded chunks and removes the cache after sharing', async () => {
    mocks.isNativePlatform.mockReturnValue(true);
    const original = Uint8Array.from(
      { length: 300 * 1024 },
      (_, index) => index % 251
    );
    const blob = new Blob([original], { type: 'application/pdf' });

    await downloadBlob(blob, 'report.pdf');

    expect(mocks.writeFile).toHaveBeenCalledWith(
      expect.objectContaining({
        data: '',
        directory: 'CACHE',
        recursive: true
      })
    );
    expect(mocks.appendFile).toHaveBeenCalledTimes(2);
    const parts = mocks.appendFile.mock.calls.map(([options]) => {
      const binary = atob(options.data);
      return Uint8Array.from(binary, (character) => character.charCodeAt(0));
    });
    const restored = new Uint8Array(
      parts.reduce((sum, part) => sum + part.length, 0)
    );
    let offset = 0;
    for (const part of parts) {
      restored.set(part, offset);
      offset += part.length;
    }
    expect(restored).toEqual(original);
    expect(mocks.getUri).toHaveBeenCalledWith(
      expect.objectContaining({ directory: 'CACHE' })
    );
    expect(mocks.share).toHaveBeenCalledWith(
      expect.objectContaining({
        files: ['file://cache/export/report.pdf'],
        title: 'report.pdf',
        dialogTitle: 'report.pdf'
      })
    );

    const writtenPath = mocks.writeFile.mock.calls.at(0)?.[0]?.path;
    expect(writtenPath).toBeDefined();
    if (typeof writtenPath !== 'string') {
      throw new Error('Expected the native export to be written to cache.');
    }
    expect(mocks.rmdir).toHaveBeenCalledWith({
      path: writtenPath.slice(0, writtenPath.lastIndexOf('/')),
      directory: 'CACHE',
      recursive: true
    });
  });

  it('removes temporary Android export files when Share fails', async () => {
    mocks.isNativePlatform.mockReturnValue(true);
    mocks.share.mockRejectedValue(new Error('Share was dismissed'));
    vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await downloadBlob(
      new Blob(['export'], { type: 'text/plain' }),
      'notes.txt'
    );

    const writtenPath = mocks.writeFile.mock.calls.at(0)?.[0]?.path;
    expect(writtenPath).toBeDefined();
    if (typeof writtenPath !== 'string') {
      throw new Error('Expected the native export to be written to cache.');
    }
    expect(mocks.rmdir).toHaveBeenCalledWith({
      path: writtenPath.slice(0, writtenPath.lastIndexOf('/')),
      directory: 'CACHE',
      recursive: true
    });
  });

  it.each([
    { fileName: 'report.pdf', mimeType: 'application/pdf' },
    { fileName: 'diagram.png', mimeType: 'image/png' },
    { fileName: 'photo.jpg', mimeType: 'image/jpeg' },
    { fileName: 'photo.jpeg', mimeType: 'image/jpeg' },
    { fileName: 'archive.zip', mimeType: 'application/zip' },
    { fileName: 'notes.txt', mimeType: 'text/plain' },
    { fileName: 'rows.csv', mimeType: 'text/csv' },
    { fileName: 'settings.json', mimeType: 'application/json' },
    { fileName: 'graphic.webp', mimeType: 'image/webp' },
    { fileName: 'animation.gif', mimeType: 'image/gif' },
    { fileName: 'page.html', mimeType: 'text/html' }
  ])(
    'preserves the Android Share Sheet filename for $fileName exports',
    async ({ fileName, mimeType }) => {
      mocks.isNativePlatform.mockReturnValue(true);
      mocks.getUri.mockImplementation(async ({ path }: { path: string }) => ({
        uri: `file://cache/${path}`
      }));

      await downloadBlob(new Blob(['export'], { type: mimeType }), fileName);

      const writtenPath = mocks.writeFile.mock.calls.at(0)?.[0]?.path;
      expect(writtenPath).toBeDefined();
      if (typeof writtenPath !== 'string') {
        throw new Error('Expected the native export to be written to cache.');
      }
      expect(writtenPath.endsWith(`/${fileName}`)).toBe(true);
      expect(mocks.share).toHaveBeenCalledWith(
        expect.objectContaining({ files: [`file://cache/${writtenPath}`] })
      );
    }
  );
});
