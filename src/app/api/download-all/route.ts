import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';

interface FileItem {
    url: string;
    type: string;
    name: string;
}

export async function POST(request: NextRequest) {
    try {
        const { files } = await request.json();

        if (!files || !Array.isArray(files) || files.length === 0) {
            return NextResponse.json({ error: 'Files array is required' }, { status: 400 });
        }

        const zip = new JSZip();
        const folders: Record<string, JSZip> = {
            html: zip.folder('html')!,
            css: zip.folder('css')!,
            js: zip.folder('js')!,
            image: zip.folder('images')!,
            font: zip.folder('fonts')!,
            video: zip.folder('videos')!,
            audio: zip.folder('audio')!,
            other: zip.folder('other')!,
            data: zip.folder('data')!,
        };

        // Fetch and add each file to the zip
        const fetchPromises = files.map(async (file: FileItem) => {
            try {
                const response = await fetch(file.url, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    },
                });

                if (!response.ok) {
                    console.warn(`Failed to fetch ${file.url}: ${response.status}`);
                    return;
                }

                const buffer = await response.arrayBuffer();
                const folder = folders[file.type] || folders.other;

                // Ensure unique filenames
                let filename = file.name || 'file';
                if (!filename.includes('.')) {
                    // Add extension based on type
                    const extensions: Record<string, string> = {
                        html: '.html',
                        css: '.css',
                        js: '.js',
                        image: '.png',
                        font: '.woff2',
                        video: '.mp4',
                        audio: '.mp3',
                    };
                    filename += extensions[file.type] || '';
                }

                folder.file(filename, buffer);
            } catch (error) {
                console.warn(`Error fetching ${file.url}:`, error);
            }
        });

        await Promise.all(fetchPromises);

        // Generate the zip file
        const zipBuffer = await zip.generateAsync({ type: 'arraybuffer' });

        return new NextResponse(zipBuffer, {
            headers: {
                'Content-Type': 'application/zip',
                'Content-Disposition': 'attachment; filename="website-files.zip"',
            },
        });
    } catch (error: any) {
        console.error('Download all error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to create zip file' },
            { status: 500 }
        );
    }
}
