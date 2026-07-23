import { NetworkClient } from '../network/request.js';
import { CipherInterpreter } from '../cipher/interpreter.js';

export class YouTubeExtractor {
  constructor() {
    this.network = new NetworkClient();
    this.cipher = new CipherInterpreter();
  }

  canHandle(url) {
    return /(?:youtube\.com|youtu\.be)/.test(url);
  }

  async extract(url) {
    const videoId = this.getVideoId(url);
    if (!videoId) throw new Error('URL YouTube tidak valid.');

    const pageUrl = `https://www.youtube.com/watch?v=${videoId}&hl=en`;
    const res = await this.network.request(pageUrl);
    const html = await res.text();

    const playerResponse = this.extractJsonObject(html, 'ytInitialPlayerResponse');
    if (!playerResponse) throw new Error('Gagal mengekstrak ytInitialPlayerResponse.');

    const details = playerResponse.videoDetails || {};
    const streamingData = playerResponse.streamingData || {};

    let formats = [
      ...(streamingData.formats || []),
      ...(streamingData.adaptiveFormats || [])
    ];

    // Mendapatkan URL Player JS jika decipher diperlukan
    const playerMatch = html.match(/"PLAYER_JS_URL":"(.*?base\.js)"/);
    const playerUrl = playerMatch ? `https://www.youtube.com${playerMatch[1]}` : null;

    if (playerUrl && formats.some(f => f.signatureCipher)) {
      const decipher = await this.cipher.getDecipherFunction(playerUrl);
      formats = formats.map(f => {
        if (f.signatureCipher) {
          const params = new URLSearchParams(f.signatureCipher);
          const rawUrl = params.get('url');
          const s = params.get('s');
          const sp = params.get('sp') || 'sig';

          if (rawUrl && s) {
            f.url = `${rawUrl}&${sp}=${encodeURIComponent(decipher(s))}`;
          }
        }
        return f;
      });
    }

    return {
      id: details.videoId,
      title: details.title,
      uploader: details.author,
      duration: parseInt(details.lengthSeconds || 0, 10),
      description: details.shortDescription,
      viewCount: parseInt(details.viewCount || 0, 10),
      thumbnail: details.thumbnail?.thumbnails?.at(-1)?.url,
      uploadDate: details.publishDate,
      isLive: !!details.isLive,
      formats: formats.map(f => ({
        url: f.url,
        mimeType: f.mimeType,
        quality: f.qualityLabel || f.quality,
        bitrate: f.bitrate,
        width: f.width,
        height: f.height,
        hasVideo: !!f.width,
        hasAudio: !!f.audioQuality || !!f.audioBitrate,
        contentLength: parseInt(f.contentLength || 0, 10)
      }))
    };
  }

  async search(query, limit = 10) {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    const res = await this.network.request(searchUrl);
    const html = await res.text();

    const initialData = this.extractJsonObject(html, 'ytInitialData');
    const items = initialData?.contents?.twoColumnSearchResultsRenderer?.primaryContents
      ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];

    const results = [];
    for (const item of items) {
      if (results.length >= limit) break;
      const video = item.videoRenderer;
      if (!video) continue;

      results.push({
        id: video.videoId,
        title: video.title?.runs?.[0]?.text,
        url: `https://www.youtube.com/watch?v=${video.videoId}`,
        thumbnail: video.thumbnail?.thumbnails?.at(-1)?.url,
        uploader: video.ownerText?.runs?.[0]?.text,
        duration: video.lengthText?.simpleText || 'N/A'
      });
    }

    return results;
  }

  extractJsonObject(html, varName) {
    const marker = `var ${varName} = `;
    const startIndex = html.indexOf(marker);
    if (startIndex === -1) return null;

    let jsonStart = startIndex + marker.length;
    let openBrackets = 0;
    let jsonEnd = -1;

    for (let i = jsonStart; i < html.length; i++) {
      if (html[i] === '{') openBrackets++;
      else if (html[i] === '}') {
        openBrackets--;
        if (openBrackets === 0) {
          jsonEnd = i + 1;
          break;
        }
      }
    }

    if (jsonEnd !== -1) {
      try {
        return JSON.parse(html.substring(jsonStart, jsonEnd));
      } catch {
        return null;
      }
    }
    return null;
  }

  getVideoId(url) {
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?#]{11})/);
    return match ? match[1] : null;
  }
}
