export type LineEnding = 'lf' | 'crlf' | 'cr';

export type TextEncoding = 'utf-8' | 'utf-8-bom' | 'utf-16le' | 'utf-16be' | 'windows-1252';

/** How a text is written on disk, kept as it was when the file is saved */
export interface TextFormat {
  encoding: TextEncoding;
  lineEnding: LineEnding;
}

export interface DecodedText extends TextFormat {
  text: string;
}

export type FileErrorCode =
  | 'changed'
  | 'exists'
  | 'failed'
  | 'forbidden'
  | 'missing'
  | 'not_text'
  | 'picker'
  | 'too_large'
  | 'unavailable';

export type Notice = 'converted' | 'recovered' | 'saved';

/** Content of a file with the tag of the version read */
export interface FileContent {
  bytes: Uint8Array;
  tag: string;
}

export interface Draft {
  path: string | null;
  tag: string;
  text: string;
  encoding: TextEncoding;
  lineEnding: LineEnding;
}

export interface CaretPosition {
  line: number;
  column: number;
}

export interface Folder {
  name: string;
  path: string;
}

/** A change of the text size, with no size when the limit is reached */
export interface SizeAction {
  id: string;
  label: string;
  icon: string;
  size: number | null;
}
