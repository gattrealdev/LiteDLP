import { YouTubeExtractor } from './extractors/youtube.js';
import { Downloader } from './downloader/download.js';
console.log('LiteDLP starting By 0xmilo')
class LiteDLP {
  constructor() {
    this.extractors = [
      new YouTubeExtractor()
    ];
  }

  registerExtractor(extractor) {
    this.extractors.unshift(extractor);
  }

  getExtractor(url) {
    const ext = this.extractors.find(e => e.canHandle(url));
    if (!ext) throw new Error('Tidak ada extractor yang mendukung URL ini.');
    return ext;
  }

  async extract(url) {
    const extractor = this.getExtractor(url);
    return await extractor.extract(url);
  }

  async search(query, options = {}) {
    const youtube = this.extractors.find(e => e instanceof YouTubeExtractor);
    return await youtube.search(query, options.limit || 10);
  }

  async download(url, options = {}) {
    const info = await this.extract(url);
    const targetQuality = options.quality || '720p';

    let chosenFormat = info.formats.find(f => f.quality === targetQuality && f.hasVideo);
    if (!chosenFormat) {
      chosenFormat = info.formats
        .filter(f => f.hasVideo)
        .sort((a, b) => (b.height || 0) - (a.height || 0))[0];
    }

    if (!chosenFormat || !chosenFormat.url) {
      throw new Error('Format video tidak ditemukan.');
    }

    const downloader = new Downloader(options);
    const outputPath = options.output || `${info.title.replace(/[/\\?%*:|"<>]/g, '_')}.mp4`;

    queueMicrotask(() => {
      downloader.download(chosenFormat.url, outputPath);
    });

    return downloader;
  }
}

export default new LiteDLP();
