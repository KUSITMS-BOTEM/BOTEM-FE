// OFL은 수정본(서브셋 포함)이 예약 글꼴 이름을 쓰지 못하게 해, name 테이블의 글꼴 이름을 바꾼다
import assert from "node:assert/strict";

import { setTable } from "./legacyKern.mjs";

// family, unique ID, full name, PostScript name, typographic family. 저작권(0)·상표(7) 고지는 그대로 둔다
const FONT_NAME_IDS = new Set([1, 3, 4, 6, 16]);
const HEADER_BYTES = 6;
const RECORD_BYTES = 12;
const MAC_PLATFORM = 1;

const decode = (bytes, platform) =>
  platform === MAC_PLATFORM
    ? bytes.toString("latin1")
    : Buffer.from(bytes).swap16().toString("utf16le");
const encode = (text, platform) =>
  platform === MAC_PLATFORM ? Buffer.from(text, "latin1") : Buffer.from(text, "utf16le").swap16();

function findTable(ttf, tag) {
  for (let index = 0; index < ttf.readUInt16BE(4); index += 1) {
    const record = 12 + index * 16;
    if (ttf.toString("latin1", record, record + 4) !== tag) continue;
    const offset = ttf.readUInt32BE(record + 8);
    return ttf.subarray(offset, offset + ttf.readUInt32BE(record + 12));
  }
  throw new Error(`${tag} 테이블이 없다`);
}

export function renameFont(ttf, from, to) {
  const table = findTable(ttf, "name");
  // format 1은 언어 태그 목록이 더 있어 지원하지 않는다
  assert.equal(table.readUInt16BE(0), 0, "name 테이블 format 0만 지원한다");
  const count = table.readUInt16BE(2);
  const storage = table.readUInt16BE(4);
  const header = Buffer.from(table.subarray(0, HEADER_BYTES + count * RECORD_BYTES));
  header.writeUInt16BE(header.length, 4);

  const strings = [];
  let offset = 0;
  for (let index = 0; index < count; index += 1) {
    const at = HEADER_BYTES + index * RECORD_BYTES;
    const platform = table.readUInt16BE(at);
    const start = storage + table.readUInt16BE(at + 10);
    let value = table.subarray(start, start + table.readUInt16BE(at + 8));
    if (FONT_NAME_IDS.has(table.readUInt16BE(at + 6))) {
      value = encode(decode(value, platform).replaceAll(from, to), platform);
    }
    header.writeUInt16BE(value.length, at + 8);
    header.writeUInt16BE(offset, at + 10);
    strings.push(value);
    offset += value.length;
  }
  return setTable(ttf, "name", Buffer.concat([header, ...strings]));
}
