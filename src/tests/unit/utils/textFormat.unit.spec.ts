import { describe, expect, it } from 'vitest';
import type { TextFormat } from '@/types';
import { decodeText, encodeText } from '@/utils/textFormat';

const bytes = (...values: number[]) => Uint8Array.from(values);

describe('reading and writing a text', () => {
  it.each<[string, Uint8Array, TextFormat, string]>([
    [
      'plain UTF-8',
      new TextEncoder().encode('città\nfine'),
      { encoding: 'utf-8', lineEnding: 'lf' },
      'città\nfine',
    ],
    [
      'UTF-8 with a mark and Windows lines',
      bytes(0xef, 0xbb, 0xbf, 0x61, 0x0d, 0x0a, 0x62),
      { encoding: 'utf-8-bom', lineEnding: 'crlf' },
      'a\nb',
    ],
    [
      'UTF-16 little endian',
      bytes(0xff, 0xfe, 0xe8, 0x00, 0x0a, 0x00),
      { encoding: 'utf-16le', lineEnding: 'lf' },
      'è\n',
    ],
    [
      'UTF-16 big endian',
      bytes(0xfe, 0xff, 0x00, 0xe8, 0x00, 0x0d),
      { encoding: 'utf-16be', lineEnding: 'cr' },
      'è\n',
    ],
    [
      'Windows-1252',
      bytes(0x70, 0x65, 0x72, 0xf2, 0x20, 0x80),
      { encoding: 'windows-1252', lineEnding: 'lf' },
      'però €',
    ],
    ['an empty file', bytes(), { encoding: 'utf-8', lineEnding: 'lf' }, ''],
  ])('gives back the same bytes for %s', (_, file, format, text) => {
    expect(decodeText(file)).toEqual({ text, ...format });
    expect(Array.from(encodeText(text, format)!)).toEqual(Array.from(file));
  });

  it('keeps every byte of a file in Windows-1252', () => {
    const file = Uint8Array.from({ length: 256 }, (_, byte) => byte).filter(
      (byte) => byte !== 0 && byte !== 0x0d,
    );
    const { text, ...format } = decodeText(file)!;
    expect(format.encoding).toBe('windows-1252');
    expect(Array.from(encodeText(text, format)!)).toEqual(Array.from(file));
  });

  it('refuses a file that is not text', () => {
    expect(decodeText(bytes(0x7f, 0x45, 0x4c, 0x46, 0x00, 0x01))).toBeNull();
    expect(decodeText(bytes(0xff, 0xfe, 0x61))).toBeNull();
  });

  it('takes the line ending most lines use', () => {
    const read = (text: string) => decodeText(new TextEncoder().encode(text))?.lineEnding;
    expect(read('a\r\nb\r\nc\n')).toBe('crlf');
    expect(read('a\r\nb\nc\n')).toBe('lf');
  });

  it('tells when the encoding lacks a character', () => {
    expect(encodeText('→', { encoding: 'windows-1252', lineEnding: 'lf' })).toBeNull();
  });
});
