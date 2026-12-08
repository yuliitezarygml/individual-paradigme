// ===== ООП: упаковщик ZIP (файл .xlsx — это ZIP-архив с XML внутри) =====
// Инкапсуляция: внутренний список файлов и CRC-таблица скрыты (#private).

export class ZipWriter {
  static #crcTable = ZipWriter.#makeCrcTable();
  #files = [];
  #encoder = new TextEncoder();

  static #makeCrcTable() {
    return Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      return c >>> 0;
    });
  }

  static #crc32(bytes) {
    let crc = 0xffffffff;
    for (const b of bytes) crc = ZipWriter.#crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  add(path, content) {
    const data = typeof content === 'string' ? this.#encoder.encode(content) : content;
    this.#files.push({ name: this.#encoder.encode(path), data, crc: ZipWriter.#crc32(data) });
    return this; // цепочка вызовов: zip.add(...).add(...)
  }

  toBytes() {
    const chunks = [], central = [];
    let offset = 0;
    for (const f of this.#files) {
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);   // сигнатура
      local.setUint16(4, 20, true);           // версия
      local.setUint16(6, 0x0800, true);       // имена в UTF-8
      local.setUint16(8, 0, true);            // без сжатия
      local.setUint16(12, 0x21, true);        // дата 1980-01-01
      local.setUint32(14, f.crc, true);
      local.setUint32(18, f.data.length, true);
      local.setUint32(22, f.data.length, true);
      local.setUint16(26, f.name.length, true);
      chunks.push(new Uint8Array(local.buffer), f.name, f.data);

      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);
      cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true);
      cd.setUint16(14, 0x21, true);
      cd.setUint32(16, f.crc, true);
      cd.setUint32(20, f.data.length, true);
      cd.setUint32(24, f.data.length, true);
      cd.setUint16(28, f.name.length, true);
      cd.setUint32(42, offset, true);
      central.push(new Uint8Array(cd.buffer), f.name);

      offset += 30 + f.name.length + f.data.length;
    }
    const cdSize = central.reduce((s, c) => s + c.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, this.#files.length, true);
    end.setUint16(10, this.#files.length, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, offset, true);

    const all = [...chunks, ...central, new Uint8Array(end.buffer)];
    const out = new Uint8Array(all.reduce((s, c) => s + c.length, 0));
    all.reduce((pos, c) => (out.set(c, pos), pos + c.length), 0);
    return out;
  }

  toBlob(type = 'application/zip') { return new Blob([this.toBytes()], { type }); }
}
