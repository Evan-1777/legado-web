import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { addLocalBook } from '@/api/client';
import { GlassModal } from '@/components/ui/GlassModal';
import { toast } from '@/components/ui/Toast';
import { useBookshelfStore } from '@/stores/bookshelfStore';
import { useConnectionStore } from '@/stores/connectionStore';

export interface UploadBookModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ACCEPTED_EXT = '.txt,.epub,.umd,.cbz,.pdf';
const ACCEPTED_SET = new Set(ACCEPTED_EXT.split(','));

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadBookModal({ open, onOpenChange }: UploadBookModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const getActiveEndpoint = useConnectionStore((s) => s.getActiveEndpoint);
  const refreshBookshelf = useBookshelfStore((s) => s.refresh);

  const handleClose = (next: boolean) => {
    if (uploading) return;
    if (!next) {
      setSelectedFile(null);
      setError(null);
      setProgress(0);
    }
    onOpenChange(next);
  };

  const acceptFile = (file: File | undefined | null) => {
    if (!file) return;
    const ext = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`;
    if (!ACCEPTED_SET.has(ext)) {
      setError('不支持的文件格式，请选择 TXT、EPUB、UMD、CBZ 或 PDF');
      setSelectedFile(null);
      setProgress(0);
      return;
    }
    setSelectedFile(file);
    setError(null);
    setProgress(0);
  };

  const handleSubmit = async () => {
    if (!selectedFile || uploading) return;
    setUploading(true);
    setError(null);
    setProgress(0);
    try {
      await addLocalBook(getActiveEndpoint(), selectedFile, (pct) =>
        setProgress(pct)
      );
      toast.success(`已上传「${selectedFile.name}」`);
      setSelectedFile(null);
      setProgress(0);
      onOpenChange(false);
      void refreshBookshelf();
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setUploading(false);
    }
  };

  return (
    <GlassModal
      open={open}
      onOpenChange={handleClose}
      title="上传本地书籍"
      size="compact"
    >
      <div className="upload-panel">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            acceptFile(e.dataTransfer.files?.[0]);
          }}
          className={['upload-dropzone', dragging ? 'is-dragging' : ''].join(' ')}
        >
          <span className="upload-dropzone-icon">
            <Upload size={22} />
          </span>
          {selectedFile ? (
            <span className="max-w-full">
              <span className="block truncate text-[14px] font-semibold text-[var(--ui-text-primary)]">
                {selectedFile.name}
              </span>
              <span className="mt-0.5 block text-[12px] tabular-nums text-[var(--ui-text-secondary)]">
                {formatBytes(selectedFile.size)}
              </span>
            </span>
          ) : (
            <span className="block">
              <span className="block text-[14px] font-medium text-[var(--ui-text-primary)]">
                选择或拖放书籍文件
              </span>
              <span className="mt-1 block text-[12px] text-[var(--ui-text-muted)]">
                TXT · EPUB · UMD · CBZ · PDF
              </span>
            </span>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXT}
          className="hidden"
          onChange={(e) => {
            acceptFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {uploading && (
          <div className="upload-progress">
            <div className="flex justify-between text-[12px] tabular-nums text-[var(--ui-text-secondary)]">
              <span>上传中</span>
              <span>{progress}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="上传进度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="library-progress-track"
            >
              <div style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="settings-alert settings-alert--error">
            {error}
          </div>
        )}

        <div className="confirm-actions">
          <button
            type="button"
            disabled={uploading}
            onClick={() => handleClose(false)}
            className="ui-button ui-button--secondary"
          >
            取消
          </button>
          <button
            type="button"
            disabled={!selectedFile || uploading}
            onClick={() => void handleSubmit()}
            className="ui-button ui-button--primary"
          >
            {uploading ? '上传中…' : error ? '重试' : '上传'}
          </button>
        </div>
      </div>
    </GlassModal>
  );
}
