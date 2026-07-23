import { LRUCache } from 'lru-cache';
import { NetworkClient } from '../network/request.js';

/**
 * Interpreter JavaScript terisolasi untuk mem-parsing dan mengeksekusi
 * fungsi decipher tanpa menggunakan eval() atau vm module.
 */
export class CipherInterpreter {
  constructor() {
    this.network = new NetworkClient();
    this.cache = new LRUCache({ max: 100, ttl: 1000 * 60 * 60 * 12 });
  }

  async getDecipherFunction(playerUrl) {
    if (this.cache.has(playerUrl)) {
      return this.cache.get(playerUrl);
    }

    const response = await this.network.request(playerUrl);
    const jsContent = await response.text();

    const decipherFn = this.extractDecipherLogic(jsContent);
    this.cache.set(playerUrl, decipherFn);
    return decipherFn;
  }

  extractDecipherLogic(jsContent) {
    // 1. Cari nama fungsi utama decipher
    const fnNameMatch = jsContent.match(/\b([a-zA-Z0-9$]+)\s*=\s*function\s*\(\s*a\s*\)\s*\{\s*a\s*=\s*a\.split\(\s*""\s*\)/);
    if (!fnNameMatch) throw new Error('Tidak dapat menemukan fungsi decipher utama.');
    const fnName = fnNameMatch[1];

    // 2. Cari body dari fungsi utama
    const fnBodyMatch = jsContent.match(new RegExp(`${fnName.replace('$', '\\$')}=function\\(a\\)\\{a=a\\.split\\(""\\);(.*?);return a\\.join\\(""\\)\\}`));
    if (!fnBodyMatch) throw new Error('Gagal mem-parsing body fungsi decipher.');

    const instructions = fnBodyMatch[1].split(';');
    const helperObjName = instructions[0].split('.')[0];

    // 3. Cari objek helper
    const helperMatch = jsContent.match(new RegExp(`var ${helperObjName.replace('$', '\\$')}=\\{([\\s\\S]*?)\\};`));
    if (!helperMatch) throw new Error('Gagal menemukan objek helper cipher.');

    const helperOps = this.parseHelperObject(helperMatch[1]);
    const operations = [];

    for (const inst of instructions) {
      const parts = inst.split(/[.(,)]/);
      if (parts[0] === helperObjName) {
        const method = parts[1];
        const arg = parseInt(parts[2], 10);
        const opType = helperOps[method];
        if (opType) {
          operations.push({ type: opType, arg });
        }
      }
    }

    return (signature) => {
      let tokens = signature.split('');
      for (const op of operations) {
        if (op.type === 'reverse') {
          tokens.reverse();
        } else if (op.type === 'splice') {
          tokens.splice(0, op.arg);
        } else if (op.type === 'swap') {
          const temp = tokens[0];
          tokens[0] = tokens[op.arg % tokens.length];
          tokens[op.arg % tokens.length] = temp;
        }
      }
      return tokens.join('');
    };
  }

  parseHelperObject(code) {
    const ops = {};
    const methodRegex = /([a-zA-Z0-9$]+):function\(a(?:,[a-zA-Z0-9$]+)?\)\{(.*?)\}/g;
    let match;

    while ((match = methodRegex.exec(code)) !== null) {
      const name = match[1];
      const body = match[2];

      if (body.includes('reverse')) {
        ops[name] = 'reverse';
      } else if (body.includes('splice')) {
        ops[name] = 'splice';
      } else {
        ops[name] = 'swap';
      }
    }

    return ops;
  }
}
