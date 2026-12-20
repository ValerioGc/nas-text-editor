import type { DecodedText, LineEnding, TextEncoding, TextFormat } from '@/types';

const MARKS: { encoding: TextEncoding; bytes: number[] }[] = [
  { encoding: 'utf-8-bom', bytes: [0xef, 0xbb, 0xbf] },
  { encoding: 'utf-16le', bytes: [0xff, 0xfe] },
  { encoding: 'utf-16be', bytes: [0xfe, 0xff] },
];

const BREAKS: Record<LineEnding, string> = { lf: '\n', crlf: '\r\n', cr: '\r' };

export const NEW_FORMAT: TextFormat = { encoding: 'utf-8', lineEnding: 'lf' };

function decode(bytes: Uint8Array, label: string): string | null {
  try {
    return new TextDecoder(label, { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** The line ending most lines use */
function lineEndingOf(text: string): LineEnding {
  const crlf = text.match(/\r\n/g)?.length ?? 0;
  const cr = (text.match(/\r/g)?.length ?? 0) - crlf;
  const lf = (text.match(/\n/g)?.length ?? 0) - crlf;

  if (crlf > 0 && crlf >= cr && crlf >= lf) {
    return 'crlf';
  }
  return cr > lf ? 'cr' : 'lf';
}

/** Reads the bytes of a file as text, or returns null when they are not text. */
export function decodeText(bytes: Uint8Array): DecodedText | null {
  const mark = MARKS.find((item) => item.bytes.every((byte, index) => bytes[index] === byte));
  let encoding: TextEncoding = mark?.encoding ?? 'utf-8';
  let content = decode(bytes, encoding === 'utf-8-bom' ? 'utf-8' : encoding);

  if (content === null && !mark) {
    encoding = 'windows-1252';
    content = decode(bytes, encoding);
  }
  if (content === null || content.includes('\0')) {
    return null;
  }

  return {
    text: content.replace(/\r\n?/g, '\n'),
    encoding,
    lineEnding: lineEndingOf(content),
  };
}

function encodeUtf16(text: string, littleEndian: boolean): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(text.length * 2 + 2);
  const view = new DataView(bytes.buffer);
  view.setUint16(0, 0xfeff, littleEndian);
  for (let index = 0; index < text.length; index += 1) {
    view.setUint16(index * 2 + 2, text.charCodeAt(index), littleEndian);
  }
  return bytes;
}

function encodeWindows1252(text: string): Uint8Array<ArrayBuffer> | null {
  const characters = new TextDecoder('windows-1252').decode(
    Uint8Array.from({ length: 256 }, (_, byte) => byte),
  );
  const codes = new Map(Array.from(characters, (character, byte) => [character, byte]));
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) {
    const byte = codes.get(text.charAt(index));
    if (byte === undefined) {
      return null;
    }
    bytes[index] = byte;
  }
  return bytes;
}

/** Writes a text in its format, or returns null when the encoding lacks one of its characters. */
export function encodeText(text: string, format: TextFormat): Uint8Array<ArrayBuffer> | null {
  const content = text.replaceAll('\n', BREAKS[format.lineEnding]);
  switch (format.encoding) {
    case 'utf-16le':
      return encodeUtf16(content, true);
    case 'utf-16be':
      return encodeUtf16(content, false);
    case 'windows-1252':
      return encodeWindows1252(content);
    case 'utf-8-bom':
      return new TextEncoder().encode(`\uFEFF${content}`);
    default:
      return new TextEncoder().encode(content);
  }
}
