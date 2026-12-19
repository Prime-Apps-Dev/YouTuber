import React from 'react';
import { GrabberPackage, DownloadCategory } from '../../types/grabber';
import { DownloadTask } from '../../types/download';
import { CrawlQueueItem } from '../../store/useGrabberStore';
import { GrabberTableRow } from './GrabberTableRow';
import { GrabberCrawlRow } from './GrabberCrawlRow';

interface GrabberTableViewProps {
  packages: GrabberPackage[];
  crawlQueue: CrawlQueueItem[];
  expandedPackageIds: Set<string>;
  isPreviouslyDownloaded?: (pkgId: string, url: string) => boolean;
  onToggleExpand: (packageId: string) => void;
  onToggleCategory: (packageId: string, category: DownloadCategory) => void;
  onSetVideoFormat: (packageId: string, formatId: string) => void;
  onSetAudioFormat: (packageId: string, formatId: string) => void;
  onToggleSubtitleLang: (packageId: string, langCode: string) => void;
  onSetTimeRange?: (packageId: string, range?: { start?: string; end?: string }) => void;
  onSelectAll: (packageId: string, select: boolean) => void;
  onRemove: (packageId: string) => void;
  onReparse: (packageId: string) => void;
  onRetryCrawl: (id: string) => void;
  onRemoveCrawl: (id: string) => void;
  onSendToDownloader: (tasks: DownloadTask[], consumedCategories: DownloadCategory[]) => void;
}

export const GrabberTableView: React.FC<GrabberTableViewProps> = ({
  packages,
  crawlQueue,
  expandedPackageIds,
  isPreviouslyDownloaded,
  onToggleExpand,
  onToggleCategory,
  onSetVideoFormat,
  onSetAudioFormat,
  onToggleSubtitleLang,
  onSetTimeRange,
  onSelectAll,
  onRemove,
  onReparse,
  onRetryCrawl,
  onRemoveCrawl,
  onSendToDownloader,
}) => {
  return (
    <div className="flex flex-col gap-2.5">
      {crawlQueue.map((item) => (
        <GrabberCrawlRow
          key={item.id}
          item={item}
          mode="table"
          onRetry={onRetryCrawl}
          onRemove={onRemoveCrawl}
        />
      ))}

      {packages.map((pkg) => (
        <GrabberTableRow
          key={pkg.id}
          pkg={pkg}
          isExpanded={expandedPackageIds.has(pkg.id)}
          wasPreviouslyDownloaded={isPreviouslyDownloaded ? isPreviouslyDownloaded(pkg.id, pkg.url) : false}
          onToggleExpand={() => onToggleExpand(pkg.id)}
          onToggleCategory={(cat) => onToggleCategory(pkg.id, cat)}
          onSetVideoFormat={(fId) => onSetVideoFormat(pkg.id, fId)}
          onSetAudioFormat={(fId) => onSetAudioFormat(pkg.id, fId)}
          onToggleSubtitleLang={(code) => onToggleSubtitleLang(pkg.id, code)}
          onSetTimeRange={onSetTimeRange ? (range) => onSetTimeRange(pkg.id, range) : undefined}
          onSelectAll={(sel) => onSelectAll(pkg.id, sel)}
          onRemove={() => onRemove(pkg.id)}
          onReparse={() => onReparse(pkg.id)}
          onSendToDownloader={onSendToDownloader}
        />
      ))}
    </div>
  );
};
