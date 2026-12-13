import { describe, expect, it, vi } from 'vitest';
import { postcardPng } from '../postcard';

describe('postcardPng', () => {
  it('uses one PNG for the preview and the file, preserving binary bytes', async () => {
    const src = 'data:image/png;base64,iVBORw0KGgo=';
    const toDataURL = vi.fn(() => src);
    const result = postcardPng({ toDataURL });
    expect(toDataURL).toHaveBeenCalledExactlyOnceWith('image/png');
    expect(result.src).toBe(src);
    expect(result.file.name).toBe('where2meet.png');
    expect(result.file.type).toBe('image/png');
    expect([...new Uint8Array(await result.file.arrayBuffer())]).toEqual([
      137, 80, 78, 71, 13, 10, 26, 10,
    ]);
  });

  it('rejects an empty canvas export', () => {
    expect(() => postcardPng({ toDataURL: () => 'data:,' })).toThrow('No PNG');
  });
});
