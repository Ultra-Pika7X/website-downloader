import { NextRequest, NextResponse } from 'next/server';

interface FileItem {
    url: string;
    type: string;
    name: string;
}

function getFileType(url: string): string {
    const ext = url.split('?')[0].split('.').pop()?.toLowerCase() || '';

    if (['html', 'htm'].includes(ext)) return 'html';
    if (['css', 'scss', 'sass', 'less'].includes(ext)) return 'css';
    if (['js', 'jsx', 'ts', 'tsx', 'mjs'].includes(ext)) return 'js';
    if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp'].includes(ext)) return 'image';
    if (['woff', 'woff2', 'ttf', 'otf', 'eot'].includes(ext)) return 'font';
    if (['mp4', 'webm', 'avi', 'mov'].includes(ext)) return 'video';
    if (['mp3', 'wav', 'ogg', 'flac'].includes(ext)) return 'audio';
    if (['json', 'xml'].includes(ext)) return 'data';

    return 'other';
}

function getFileName(url: string): string {
    try {
        const urlObj = new URL(url);
        const pathname = urlObj.pathname;
        const filename = pathname.split('/').pop() || 'index.html';
        return filename || 'file';
    } catch {
        return 'file';
    }
}

function resolveUrl(base: string, relative: string): string {
    try {
        return new URL(relative, base).href;
    } catch {
        return relative;
    }
}

function extractUrls(html: string, baseUrl: string): FileItem[] {
    const files: FileItem[] = [];
    const seen = new Set<string>();

    // Add the main HTML page
    files.push({
        url: baseUrl,
        type: 'html',
        name: 'index.html'
    });
    seen.add(baseUrl);

    // Extract CSS links
    const cssRegex = /<link[^>]+href=["']([^"']+)["'][^>]*(?:rel=["']stylesheet["']|type=["']text\/css["'])|<link[^>]*(?:rel=["']stylesheet["']|type=["']text\/css["'])[^>]*href=["']([^"']+)["']/gi;
    let match;
    while ((match = cssRegex.exec(html)) !== null) {
        const url = resolveUrl(baseUrl, match[1] || match[2]);
        if (!seen.has(url)) {
            seen.add(url);
            files.push({ url, type: 'css', name: getFileName(url) });
        }
    }

    // Extract JavaScript
    const jsRegex = /<script[^>]+src=["']([^"']+)["']/gi;
    while ((match = jsRegex.exec(html)) !== null) {
        const url = resolveUrl(baseUrl, match[1]);
        if (!seen.has(url)) {
            seen.add(url);
            files.push({ url, type: 'js', name: getFileName(url) });
        }
    }

    // Extract images
    const imgRegex = /<img[^>]+src=["']([^"']+)["']/gi;
    while ((match = imgRegex.exec(html)) !== null) {
        const url = resolveUrl(baseUrl, match[1]);
        if (!seen.has(url) && !url.startsWith('data:')) {
            seen.add(url);
            files.push({ url, type: 'image', name: getFileName(url) });
        }
    }

    // Extract background images from inline styles
    const bgImgRegex = /url\(["']?([^"')]+)["']?\)/gi;
    while ((match = bgImgRegex.exec(html)) !== null) {
        const url = resolveUrl(baseUrl, match[1]);
        if (!seen.has(url) && !url.startsWith('data:')) {
            seen.add(url);
            const type = getFileType(url);
            files.push({ url, type, name: getFileName(url) });
        }
    }

    // Extract favicon
    const faviconRegex = /<link[^>]+rel=["'](?:icon|shortcut icon|apple-touch-icon)["'][^>]+href=["']([^"']+)["']/gi;
    while ((match = faviconRegex.exec(html)) !== null) {
        const url = resolveUrl(baseUrl, match[1]);
        if (!seen.has(url)) {
            seen.add(url);
            files.push({ url, type: 'image', name: getFileName(url) });
        }
    }

    // Extract fonts from @font-face in inline styles
    const fontRegex = /src:\s*url\(["']?([^"')]+\.(?:woff2?|ttf|otf|eot))["']?\)/gi;
    while ((match = fontRegex.exec(html)) !== null) {
        const url = resolveUrl(baseUrl, match[1]);
        if (!seen.has(url)) {
            seen.add(url);
            files.push({ url, type: 'font', name: getFileName(url) });
        }
    }

    // Extract video sources
    const videoRegex = /<(?:video|source)[^>]+src=["']([^"']+)["']/gi;
    while ((match = videoRegex.exec(html)) !== null) {
        const url = resolveUrl(baseUrl, match[1]);
        if (!seen.has(url)) {
            seen.add(url);
            files.push({ url, type: 'video', name: getFileName(url) });
        }
    }

    // Extract audio sources
    const audioRegex = /<(?:audio|source)[^>]+src=["']([^"']+)["']/gi;
    while ((match = audioRegex.exec(html)) !== null) {
        const url = resolveUrl(baseUrl, match[1]);
        if (!seen.has(url)) {
            seen.add(url);
            files.push({ url, type: 'audio', name: getFileName(url) });
        }
    }

    return files;
}

export async function POST(request: NextRequest) {
    try {
        const { url } = await request.json();

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        // Validate URL
        let validUrl: URL;
        try {
            validUrl = new URL(url);
            if (!['http:', 'https:'].includes(validUrl.protocol)) {
                throw new Error('Invalid protocol');
            }
        } catch {
            return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 });
        }

        // Fetch the webpage
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            },
        });

        if (!response.ok) {
            return NextResponse.json({ error: `Failed to fetch website: ${response.status}` }, { status: 400 });
        }

        const html = await response.text();
        const files = extractUrls(html, url);

        return NextResponse.json({ files, count: files.length });
    } catch (error: any) {
        console.error('Scan error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to scan website' },
            { status: 500 }
        );
    }
}
