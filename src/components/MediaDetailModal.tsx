import { ExternalLink, X } from 'lucide-react';
import { formatClassLabel } from '../constants/sdmi.ts';
import type { MediaRecord } from '../types/eduhub.ts';

interface MediaDetailModalProps {
  media: MediaRecord | null;
  onClose: () => void;
}

const STATUS_TEXT: Record<MediaRecord['status'], string> = {
  approved: 'Terverifikasi Admin',
  pending: 'Menunggu Verifikasi Admin',
  rejected: 'Perlu Revisi',
};

export function MediaDetailModal({ media, onClose }: MediaDetailModalProps) {
  if (!media) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-detail-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 bg-white">
          <div className="text-xs text-slate-500 truncate">
            {media.mediaCategory} · {media.subjectName} · {media.creationYear}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-slate-200 inline-flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
            aria-label="Tutup detail media"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <h2
              id="media-detail-title"
              className="font-display text-2xl font-bold text-slate-900 leading-snug mb-3"
            >
              {media.title}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {media.description}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-sm">
            <div>
              <dt className="text-xs text-slate-500 mb-0.5">Pembuat</dt>
              <dd className="font-medium text-slate-900">{media.creatorName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 mb-0.5">Sekolah Asal</dt>
              <dd className="font-medium text-slate-900">
                {media.schoolName} ({media.schoolType})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 mb-0.5">Kelas Sasaran</dt>
              <dd className="font-medium text-slate-900">
                {media.classes.map(formatClassLabel).join(', ')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 mb-0.5">Fase Kurikulum</dt>
              <dd className="font-medium text-slate-900">{media.phases.join(', ')}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 mb-0.5">Mata Pelajaran</dt>
              <dd className="font-medium text-slate-900">{media.subjectName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 mb-0.5">Tahun Pembuatan & Status</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {media.creationYear} · {STATUS_TEXT[media.status]}
              </dd>
            </div>
          </dl>

          {media.verificationNote && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm">
              <p className="text-xs font-semibold text-slate-500 mb-1">
                Catatan Verifikasi Admin
              </p>
              <p className="text-slate-700">{media.verificationNote}</p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Tutup
            </button>
            <a
              href={media.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              <span>Buka Media Pembelajaran</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
