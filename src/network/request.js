import { setTimeout } from 'node:timers/promises';

/**
 * Modul Jaringan menggunakan native fetch (undici) di Node 20+.
 * Mendukung retries, exponential backoff, dan pembatasan timeout.
 */
export class NetworkClient {
  constructor(options = {}) {
    this.defaultHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
      ...options.headers
    };
  }

  async request(url, options = {}) {
    const { 
      retries = 3, 
      backoff = 1000, 
      method = 'GET', 
      headers = {},
      signal 
    } = options;

    let lastError;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetch(url, {
          method,
          headers: { ...this.defaultHeaders, ...headers },
          signal,
          keepalive: true
        });

        if (!response.ok && response.status !== 206) {
          throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        return response;
      } catch (err) {
        lastError = err;
        if (err.name === 'AbortError') throw err; // Jangan retry jika dibatalkan user
        
        if (attempt < retries) {
          const delay = backoff * Math.pow(2, attempt); // Exponential backoff
          await setTimeout(delay);
        }
      }
    }
    
    throw lastError;
  }
}
