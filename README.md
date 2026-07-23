# LiteDLP

> High-performance, modular media extractor and downloader framework for Node.js.

LiteDLP adalah library Node.js yang berfokus pada proses **extract**, **search**, dan **download** media dengan arsitektur modular. Setiap platform dipisahkan ke dalam extractor sehingga mudah dikembangkan tanpa mengubah core library.

Saat ini LiteDLP berfokus pada YouTube dan dirancang agar platform lain dapat ditambahkan melalui sistem plugin/extractor.

---

## Features

- Modular extractor architecture
- Fast metadata extraction
- Built-in media downloader
- Search support
- Automatic quality selection
- ES Module support
- Node.js 20+

---

## Installation

```bash
npm install litedlp
```

atau

```bash
pnpm add litedlp
```

atau

```bash
yarn add litedlp
```

---

## Requirements

- Node.js >= 20
- Internet connection

---

## Quick Start

```js
import LiteDLP from "litedlp";

const dlp = new LiteDLP();

const info = await dlp.extract(
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
);

console.log(info.title);
```

---

# Extract Metadata

Mengambil informasi video tanpa mengunduh.

```js
import LiteDLP from "litedlp";

const dlp = new LiteDLP();

const info = await dlp.extract(url);

console.log(info);
```

Contoh hasil:

```js
{
    id: "...",
    title: "...",
    duration: 215,
    uploader: "...",
    thumbnail: "...",
    formats: [...]
}
```

---

# Search

```js
const results = await dlp.search("Alan Walker", {
    limit: 5
});

console.log(results);
```

---

# Download

Download otomatis memilih kualitas terbaik jika kualitas yang diminta tidak tersedia.

```js
await dlp.download(url);
```

Menentukan kualitas:

```js
await dlp.download(url, {
    quality: "720p"
});
```

Menentukan nama file:

```js
await dlp.download(url, {
    output: "./video.mp4"
});
```

---

# Register Custom Extractor

LiteDLP mendukung extractor tambahan.

```js
import LiteDLP from "litedlp";

const dlp = new LiteDLP();

class ExampleExtractor {
    canHandle(url) {
        return url.includes("example.com");
    }

    async extract(url) {
        return {};
    }
}

dlp.registerExtractor(new ExampleExtractor());
```

---

# Project Structure

```
src/
│
├── downloader/
│   └── download.js
│
├── extractors/
│   └── youtube.js
│
├── network/
│   └── request.js
│
├── chiper/
│   └── interpreter.js
│
└── index.js
```

---

# API

## new LiteDLP()

Membuat instance LiteDLP.

---

## extract(url)

Mengambil metadata media.

Returns:

```ts
Promise<MediaInfo>
```

---

## search(query, options)

Mencari media.

Returns:

```ts
Promise<SearchResult[]>
```

---

## download(url, options)

Mengunduh media.

Returns:

```ts
Promise<void>
```

---

## registerExtractor(extractor)

Menambahkan extractor baru ke dalam registry.

---

# Error Handling

```js
try {
    await dlp.download(url);
} catch (err) {
    console.error(err.message);
}
```

---

# Contributing

Kontribusi selalu diterima.

1. Fork repository.
2. Buat branch baru.
3. Commit perubahan.
4. Push branch.
5. Buat Pull Request.

Pastikan kode tetap mengikuti struktur proyek dan tidak merusak API yang sudah ada.

---

# Roadmap

- [x] YouTube extractor
- [x] Downloader
- [x] Search
- [ ] Playlist support
- [ ] Audio-only download
- [ ] Parallel downloads
- [ ] Vimeo extractor
- [ ] TikTok extractor
- [ ] Facebook extractor
- [ ] Instagram extractor
- [ ] SoundCloud extractor
- [ ] CLI
- [ ] TypeScript declarations

---

# License

MIT License

Copyright (c) 2026 0xmilo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.

---

## Author

**0xmilo**

High-performance Node.js libraries and developer tools.

If LiteDLP helps your project, consider giving the repository a ⭐.
