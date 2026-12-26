function photoZip(files) {
  const encoder = new TextEncoder();
  const table = Uint32Array.from({ length: 256 }, (_, v) => {
    for (let i = 0; i < 8; i++) v = (v >>> 1) ^ (v & 1 ? 0xedb88320 : 0);
    return v;
  });
  function crc(data) {
    let value = -1;
    for (const byte of data) value = (value >>> 8) ^ table[(value ^ byte) & 255];
    return (value ^ -1) >>> 0;
  }
  const body = [],
    central = [];
  let offset = 0,
    dirSize = 0;
  const d = new Date();
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  for (const [filename, bytes] of files) {
    const name = encoder.encode(filename);
    const sum = crc(bytes);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x800, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, sum, true);
    local.setUint32(18, bytes.length, true);
    local.setUint32(22, bytes.length, true);
    local.setUint16(26, name.length, true);
    body.push(local, name, bytes);
    const record = new DataView(new ArrayBuffer(46));
    record.setUint32(0, 0x02014b50, true);
    record.setUint16(4, 20, true);
    new Uint8Array(record.buffer, 6, 26).set(new Uint8Array(local.buffer, 4));
    record.setUint32(42, offset, true);
    central.push(record, name);
    dirSize += 46 + name.length;
    offset += 30 + name.length + bytes.length;
  }
  if (files.length > 65535 || offset + dirSize > 0xffffffff)
    throw Error("Please export fewer photos at once.");
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...body, ...central, end], { type: "application/zip" });
}
