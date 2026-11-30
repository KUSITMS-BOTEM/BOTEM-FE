// subset-font(harfbuzz)은 구식 kern 테이블을 버린다. 원본의 글자 간격 보정을 서브셋의 새 글리프 번호로 다시 써넣는다
import * as fontkit from "fontkit";

const KERN_HEADER_BYTES = 4;
const SUBTABLE_HEADER_BYTES = 14;
const PAIR_BYTES = 6;
const CHECKSUM_MAGIC = 0xb1b0afba;

/** 서브셋에 두 글리프가 모두 남은 간격 보정 쌍을, 서브셋의 글리프 번호로 바꿔 돌려준다 */
export function remapKernPairs(source, subset) {
  const subsetIds = new Map(
    subset.characterSet.map(codePoint => [
      source.glyphForCodePoint(codePoint).id,
      subset.glyphForCodePoint(codePoint).id,
    ]),
  );
  return source.kern.tables
    .flatMap(({ subtable }) => subtable.pairs)
    .filter(({ left, right }) => subsetIds.has(left) && subsetIds.has(right))
    .map(({ left, right, value }) => ({
      left: subsetIds.get(left),
      right: subsetIds.get(right),
      value,
    }))
    .sort((a, b) => a.left - b.left || a.right - b.right);
}

// 가로쓰기용 format 0 테이블 하나
function buildKernTable(pairs) {
  const length = SUBTABLE_HEADER_BYTES + pairs.length * PAIR_BYTES;
  const table = Buffer.alloc(KERN_HEADER_BYTES + length);
  const power = Math.floor(Math.log2(pairs.length));
  const searchRange = 2 ** power * PAIR_BYTES;
  [
    0,
    1,
    0,
    length,
    1,
    pairs.length,
    searchRange,
    power,
    pairs.length * PAIR_BYTES - searchRange,
  ].forEach((value, index) => table.writeUInt16BE(value, index * 2));
  pairs.forEach(({ left, right, value }, index) => {
    const at = KERN_HEADER_BYTES + SUBTABLE_HEADER_BYTES + index * PAIR_BYTES;
    table.writeUInt16BE(left, at);
    table.writeUInt16BE(right, at + 2);
    table.writeInt16BE(value, at + 4);
  });
  return table;
}

const pad = data => Buffer.concat([data, Buffer.alloc((4 - (data.length % 4)) % 4)]);

function checksum(data) {
  const padded = pad(data);
  let sum = 0;
  for (let at = 0; at < padded.length; at += 4) sum = (sum + padded.readUInt32BE(at)) >>> 0;
  return sum;
}

// sfnt(TTF)의 테이블 하나를 더하거나 바꿔 파일을 다시 조립한다
export function setTable(ttf, tag, data) {
  const tables = Array.from({ length: ttf.readUInt16BE(4) }, (_, index) => {
    const record = 12 + index * 16;
    const offset = ttf.readUInt32BE(record + 8);
    return {
      tag: ttf.toString("latin1", record, record + 4),
      data: Buffer.from(ttf.subarray(offset, offset + ttf.readUInt32BE(record + 12))),
    };
  }).filter(table => table.tag !== tag);
  tables.push({ tag, data });
  tables.sort((a, b) => (a.tag < b.tag ? -1 : 1));

  const header = Buffer.alloc(12 + tables.length * 16);
  const power = Math.floor(Math.log2(tables.length));
  header.writeUInt32BE(ttf.readUInt32BE(0), 0);
  header.writeUInt16BE(tables.length, 4);
  header.writeUInt16BE(2 ** power * 16, 6);
  header.writeUInt16BE(power, 8);
  header.writeUInt16BE(tables.length * 16 - 2 ** power * 16, 10);

  let offset = header.length;
  let headOffset = 0;
  tables.forEach((table, index) => {
    const record = 12 + index * 16;
    if (table.tag === "head") {
      table.data.writeUInt32BE(0, 8);
      headOffset = offset;
    }
    header.write(table.tag, record, "latin1");
    header.writeUInt32BE(checksum(table.data), record + 4);
    header.writeUInt32BE(offset, record + 8);
    header.writeUInt32BE(table.data.length, record + 12);
    offset += pad(table.data).length;
  });

  const font = Buffer.concat([header, ...tables.map(table => pad(table.data))]);
  font.writeUInt32BE((CHECKSUM_MAGIC - checksum(font)) >>> 0, headOffset + 8);
  return font;
}

/** ttf에 원본의 kern 쌍을 넣는다. 남은 쌍이 없으면 그대로 돌려준다 */
export function restoreKern(source, ttf) {
  const pairs = remapKernPairs(source, fontkit.create(ttf));
  return pairs.length ? setTable(ttf, "kern", buildKernTable(pairs)) : ttf;
}
