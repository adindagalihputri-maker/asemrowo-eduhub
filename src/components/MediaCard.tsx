import { useState } from 'react';
import { BookOpen, ExternalLink } from 'lucide-react';
import { formatClassLabel } from '../constants/sdmi.ts';
import type { MediaRecord } from '../types/eduhub.ts';

interface MediaCardProps {
  media: MediaRecord;
  showStatus?: boolean;
  onSelect: (media: MediaRecord) => void;
}

const STATUS_LABELS: Record<MediaRecord['status'], { label: string; tone: string }> = {
  approved: { label: 'Terverifikasi', tone: 'text-emerald-700' },
  pending: { label: 'Menunggu Verifikasi', tone: 'text-amber-700' },
  rejected: { label: 'Perlu Revisi', tone: 'text-rose-700' },
};

export function MediaCard({ media, showStatus = false, onSelect }: MediaCardProps) {
  const [imgError, setImgError] = useState(false);
  const statusInfo = STATUS_LABELS[media.status];
  const classSummary = media.classes.map(formatClassLabel).join(', ');
  const phaseSummary = media.phases.join(', ');

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-colors hover:border-slate-300">
      <button
        type="button"
        onClick={() => onSelect(media)}
        className="text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
      >
        <div className="aspect-[4/3] w-full bg-slate-100 border-b border-slate-200 overflow-hidden relative">
          {media.thumbnailUrl && !imgError ? (
            <img
              src={media.thumbnailUrl}
              alt={media.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 flex flex-col items-center justify-center p-6 text-center">
              <BookOpen className="w-8 h-8 text-blue-700 mb-2" strokeWidth={1.75} />
              <p className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[200px]">
                {media.mediaCategory}
              </p>
            </div>
          )}
        </div>

        <div className="p-5 flex-1 flex flex-col">
          <div className="text-xs text-slate-500 mb-2 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="font-medium text-slate-700">{media.mediaCategory}</span>
            <span aria-hidden="true">·</span>
            <span>{media.subjectName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{media.creationYear}</span>
          </div>

          <h3 className="font-display text-base font-semibold text-slate-900 leading-snug mb-2 group-hover:text-blue-700 transition-colors line-clamp-2">
            {media.title}
          </h3>

          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2 mb-4 flex-1">
            {media.description}
          </p>

          <div className="pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-500">
            <p className="text-slate-700 font-medium truncate">
              {classSummary} · {phaseSummary}
            </p>
            <p className="truncate">
              {media.creatorName} · {media.schoolName} ({media.schoolType})
            </p>
            {showStatus && (
              <p className={`font-semibold pt-1 ${statusInfo.tone}`}>
                Status: {statusInfo.label}
              </p>
            )}
          </div>
        </div>
      </button>

      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelect(media)}
          className="text-xs font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
        >
          Lihat Detail
        </button>
        <a
          href={media.mediaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
        >
          <span>Buka Media</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </article>
  );
}
