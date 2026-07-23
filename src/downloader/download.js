import { EventEmitter } from 'node:events';
import { createWriteStream, existsSync, statSync, unlinkSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { NetworkClient } from '../network/request.js';

export class Downloader extends EventEmitter {
  constructor(options = {}) {
    super();
    this.network = new NetworkClient();
    this.concurrency = options.concurrency || 4;
    this.abortController = new AbortController();
  }

  async download(url, outputPath) {
    try {
      // Get file info using HEAD request
      const headRes = await this.network.request(url, { method: 'HEAD' });
      const totalBytes = parseInt(headRes.headers.get('content-length') || '0', 10);
      const acceptRanges = headRes.headers.get('accept-ranges') === 'bytes';

      let startByte = 0;
      if (existsSync(outputPath)) {
        const stats = statSync(outputPath);
        if (totalBytes > 0 && stats.size === totalBytes) {
          this.emit('done', { path: outputPath, skipped: true });
          return;
        }
        if (acceptRanges) {
          startByte = stats.size;
        }
      }

      const headers = startByte > 0 ? { 'Range': `bytes=${startByte}-` } : {};
      const res = await this.network.request(url, {
        headers,
        signal: this.abortController.signal
      });

      const writeStream = createWriteStream(outputPath, { flags: startByte > 0 ? 'a' : 'w' });
      const stream = Readable.fromWeb(res.body);

      let downloadedBytes = startByte;
      const startTime = Date.now();

      stream.on('data', (chunk) => {
        downloadedBytes += chunk.length;
        const elapsed = (Date.now() - startTime) / 1000;
        const speed = elapsed > 0 ? (downloadedBytes - startByte) / elapsed : 0;
        const remainingBytes = totalBytes - downloadedBytes;
        const eta = speed > 0 ? remainingBytes / speed : 0;

        this.emit('progress', {
          percent: totalBytes ? Number(((downloadedBytes / totalBytes) * 100).toFixed(2)) : 0,
          speed,
          eta,
          totalBytes,
          downloadedBytes,
          remainingBytes
        });
      });

      await pipeline(stream, writeStream);

      // Verification
      if (totalBytes > 0 && statSync(outputPath).size !== totalBytes) {
        throw new Error('Verifikasi ukuran file gagal setelah pengunduhan.');
      }

      this.emit('done', { path: outputPath, skipped: false });
    } catch (err) {
      if (err.name === 'AbortError') {
        this.emit('cancel', { message: 'Pengunduhan dibatalkan.' });
      } else {
        this.emit('error', err);
      }
    }
  }

  cancel() {
    this.abortController.abort();
  }
}
