'use client';

import { useState } from 'react';

interface FileItem {
  url: string;
  type: string;
  name: string;
  size?: string;
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'html': return '📄';
      case 'css': return '🎨';
      case 'js': return '⚡';
      case 'image': return '🖼️';
      case 'font': return '🔤';
      case 'video': return '🎬';
      case 'audio': return '🎵';
      default: return '📁';
    }
  };

  const getFileTypeColor = (type: string) => {
    switch (type) {
      case 'html': return 'bg-orange-500/20 text-orange-400';
      case 'css': return 'bg-blue-500/20 text-blue-400';
      case 'js': return 'bg-yellow-500/20 text-yellow-400';
      case 'image': return 'bg-green-500/20 text-green-400';
      case 'font': return 'bg-purple-500/20 text-purple-400';
      case 'video': return 'bg-red-500/20 text-red-400';
      case 'audio': return 'bg-pink-500/20 text-pink-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  const handleScan = async () => {
    if (!url.trim()) {
      setError('Please enter a valid URL');
      return;
    }

    // Auto-prepend https:// if missing
    let scanUrl = url.trim();
    if (!scanUrl.startsWith('http://') && !scanUrl.startsWith('https://')) {
      scanUrl = 'https://' + scanUrl;
      setUrl(scanUrl);
    }

    setLoading(true);
    setError('');
    setFiles([]);

    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: scanUrl }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to scan website');
      }

      setFiles(data.files || []);
    } catch (err: any) {
      setError(err.message || 'Failed to scan website');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (file: FileItem) => {
    setDownloading(file.url);
    try {
      const response = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: file.url, filename: file.name }),
      });

      if (!response.ok) throw new Error('Download failed');

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      setError('Failed to download file');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadAll = async () => {
    setDownloading('all');
    try {
      const response = await fetch('/api/download-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files, baseUrl: url }),
      });

      if (!response.ok) throw new Error('Download failed');

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = 'website-files.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      setError('Failed to download files');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0a0f] py-12 px-4">
      {/* Background gradient */}
      <div className="fixed inset-0 bg-gradient-to-b from-indigo-500/10 via-transparent to-purple-500/5 pointer-events-none" />

      {/* Hero Section */}
      <div className="relative max-w-4xl mx-auto text-center mb-10">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-6 text-sm text-slate-400">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          Ready to download
        </div>

        <h1 className="text-5xl md:text-6xl font-bold mb-4">
          <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">Website</span>
          <br />
          <span className="text-white">Downloader</span>
        </h1>

        <p className="text-lg text-slate-400 mb-8 max-w-xl mx-auto">
          Paste any website URL and instantly download all its files - HTML, CSS, JavaScript, images, and more.
        </p>
      </div>

      {/* Input Section */}
      <div className="relative max-w-3xl mx-auto mb-10">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScan()}
                placeholder="https://example.com"
                className="w-full h-14 px-5 bg-black/30 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
              {url && (
                <button
                  onClick={() => setUrl('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                >
                  ✕
                </button>
              )}
            </div>

            <button
              onClick={handleScan}
              disabled={loading}
              className="h-14 px-8 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-semibold rounded-xl flex items-center justify-center gap-3 hover:opacity-90 hover:shadow-lg hover:shadow-indigo-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Scanning...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Scan Files
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center gap-3">
              <span>⚠️</span>
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {loading && (
        <div className="max-w-3xl mx-auto mb-8">
          <div className="h-1 rounded-full bg-white/5 overflow-hidden">
            <div className="h-full w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 animate-pulse"></div>
          </div>
        </div>
      )}

      {/* Results Section */}
      {files.length > 0 && (
        <div className="relative max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-2xl font-bold text-white">
              Found <span className="bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">{files.length}</span> files
            </h2>

            <button
              onClick={handleDownloadAll}
              disabled={downloading === 'all'}
              className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold rounded-xl flex items-center gap-2 hover:opacity-90 transition-all disabled:opacity-50"
            >
              {downloading === 'all' ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Zipping...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download All (.zip)
                </>
              )}
            </button>
          </div>

          {/* File Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {['html', 'css', 'js', 'image'].map((type) => {
              const count = files.filter(f => f.type === type).length;
              return (
                <div key={type} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                  <div className="text-3xl mb-2">{getFileIcon(type)}</div>
                  <div className="text-2xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">{count}</div>
                  <div className="text-sm text-slate-500 uppercase">{type === 'js' ? 'JavaScript' : type}</div>
                </div>
              );
            })}
          </div>

          {/* File List */}
          <div className="space-y-3">
            {files.map((file, index) => (
              <div
                key={index}
                className="bg-[#1a1a25] border border-white/10 rounded-xl p-4 flex items-center gap-4 hover:border-indigo-500/50 transition-all"
              >
                <div className="text-2xl">{getFileIcon(file.type)}</div>

                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white truncate">{file.name}</div>
                  <div className="text-sm text-slate-500 truncate">{file.url}</div>
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getFileTypeColor(file.type)}`}>
                  {file.type.toUpperCase()}
                </span>

                <button
                  onClick={() => handleDownload(file)}
                  disabled={downloading === file.url}
                  className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30 transition-all"
                >
                  {downloading === file.url ? (
                    <div className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin"></div>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && files.length === 0 && !error && (
        <div className="max-w-md mx-auto text-center py-12">
          <div className="text-6xl mb-6">🌐</div>
          <h3 className="text-xl font-semibold text-white mb-2">No files scanned yet</h3>
          <p className="text-slate-400">
            Enter a website URL above to discover and download all its files
          </p>
        </div>
      )}

      {/* Footer */}
      <footer className="max-w-4xl mx-auto mt-16 text-center text-slate-500 text-sm">
        <p>Built with ❤️ for quick website file downloads</p>
      </footer>
    </main>
  );
}
