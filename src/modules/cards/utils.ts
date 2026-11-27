/**
 * Card Utility Functions
 *
 * Shared helpers for formatting and display across card components.
 * Eliminates duplicate utility functions in CardCard, CardListView, CardDetail.
 */

// ========== Currency Formatting ==========

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// ========== Display Name Helpers ==========

export function getSportDisplayName(sport: string | null | undefined): string {
  if (!sport) return '-';
  const sportMap: Record<string, string> = {
    BASKETBALL: '篮球',
    SOCCER: '足球',
    OTHER: '其他',
  };
  return sportMap[sport] || sport;
}

export function getStatusDisplayName(status: string | null | undefined): string {
  if (!status) return '-';
  const statusMap: Record<string, string> = {
    COLLECTION: '收藏中',
    FOR_SALE: '待售',
    SOLD: '已售出',
    GRADING: '评级中',
    DISPLAY: '展示中',
  };
  return statusMap[status] || status;
}

export function getGradingCompanyDisplayName(company: string | null | undefined): string {
  if (!company || company === 'UNGRADED') return '未评级';
  return company;
}

// ========== Badge Color Helpers ==========

export function getSportBadgeColor(sport: string | null | undefined): string {
  if (!sport) return 'bg-muted text-muted-foreground border-border';
  const colorMap: Record<string, string> = {
    BASKETBALL:
      'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/60',
    SOCCER:
      'bg-green-100 text-green-800 border-green-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    OTHER: 'bg-muted text-muted-foreground border-border',
  };
  return colorMap[sport] || 'bg-muted text-muted-foreground border-border';
}

export function getStatusBadgeColor(status: string | null | undefined): string {
  if (!status) return 'bg-muted text-muted-foreground';
  const colorMap: Record<string, string> = {
    COLLECTION: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    FOR_SALE: 'bg-yellow-100 text-yellow-800 dark:bg-amber-950/60 dark:text-amber-300',
    SOLD: 'bg-green-100 text-green-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    GRADING: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
    DISPLAY: 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300',
  };
  return colorMap[status] || 'bg-muted text-muted-foreground';
}

export function getGradeBadgeColor(grade: number | null | undefined): string {
  if (!grade) return 'bg-muted text-muted-foreground';
  if (grade >= 9.5)
    return 'bg-green-100 text-green-800 dark:bg-emerald-950/60 dark:text-emerald-300';
  if (grade >= 9) return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300';
  if (grade >= 8) return 'bg-yellow-100 text-yellow-800 dark:bg-amber-950/60 dark:text-amber-300';
  return 'bg-muted text-muted-foreground';
}

// ========== Date Formatting ==========

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('zh-CN');
}

export function formatDateForInput(date: Date | string | null | undefined): string | undefined {
  if (!date) return undefined;
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().split('T')[0];
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('zh-CN');
}

// ========== ROI Calculation ==========

export function calculateROI(
  purchasePrice: number | null | undefined,
  currentValue: number | null | undefined
): string {
  if (!purchasePrice || !currentValue || purchasePrice === 0) return '-';
  const roi = ((currentValue - purchasePrice) / purchasePrice) * 100;
  const sign = roi >= 0 ? '+' : '';
  return `${sign}${roi.toFixed(2)}%`;
}

export function calculateROIValue(
  purchasePrice: number | null | undefined,
  currentValue: number | null | undefined
): number | null {
  if (!purchasePrice || !currentValue || purchasePrice === 0) return null;
  return ((currentValue - purchasePrice) / purchasePrice) * 100;
}

// ========== Grade Formatting ==========

export function formatGrade(
  gradingCompany: string | null | undefined,
  grade: number | null | undefined
): string {
  if (!gradingCompany || gradingCompany === 'UNGRADED') return '未评级';
  if (!grade) return gradingCompany;
  return `${gradingCompany} ${grade}`;
}

// ========== Image Parsing ==========

/**
 * Parse attachmentImages field which might be array, JSON string, or single URL
 */
export function parseBackImage(attachments: unknown): string | null {
  if (!attachments) return null;

  // Already an array
  if (Array.isArray(attachments) && attachments.length > 0) {
    return typeof attachments[0] === 'string' ? attachments[0] : null;
  }

  // String that might be JSON
  if (typeof attachments === 'string') {
    try {
      const parsed = JSON.parse(attachments);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return typeof parsed[0] === 'string' ? parsed[0] : null;
      }
    } catch {
      // Raw URL string
      if (attachments.startsWith('data:') || attachments.startsWith('http')) {
        return attachments;
      }
    }
  }

  return null;
}
