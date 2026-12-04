'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/lib/toast';
import { FileSpreadsheet, AlertTriangle, CheckCircle, Eye, Upload, Loader2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ImportResults {
  success: boolean;
  imported: number;
  skipped: number;
  errors: Array<{
    row: number;
    message: string;
    field?: string;
    data?: unknown;
  }>;
  summary: {
    totalRows: number;
    successfulImports: number;
    duplicates: number;
    validationErrors: number;
  };
}

interface ImportPreviewProps {
  fileName: string;
  fileData: string;
  onPreviewComplete: (preview: PreviewData) => void;
  onImportComplete: (results: ImportResults) => void;
}

interface PreviewData {
  summary?: {
    totalRows?: number;
    duplicates?: number;
  };
  errors?: Array<{
    row: number;
    message: string;
    field?: string;
  }>;
  preview?: Array<{
    itemNumber: number;
    name: string;
    season: string;
    color?: string;
    brand?: string;
    location?: string;
  }>;
}

export function ImportPreview({
  fileName,
  fileData,
  onPreviewComplete,
  onImportComplete,
}: ImportPreviewProps) {
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);

  // Confirm import using fetch API
  const confirmImport = useCallback(async () => {
    setIsImporting(true);
    try {
      const response = await fetch('/api/import/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, fileData, confirmed: true }),
      });

      if (!response.ok) {
        throw new Error('Import failed');
      }

      const payload = await response.json();
      toast.success(
        'Import completed',
        `Successfully imported ${payload.data.result.imported} quilts`
      );
      onImportComplete(payload.data.result as ImportResults);
    } catch (err) {
      toast.error('Import failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsImporting(false);
    }
  }, [fileName, fileData, onImportComplete]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPreview() {
      try {
        const response = await fetch('/api/import/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName, fileData }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Preview failed');
        }

        const payload = await response.json();
        if (!controller.signal.aborted) {
          setPreview(payload.data.preview);
          onPreviewComplete(payload.data.preview);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          toast.error('Preview failed', err instanceof Error ? err.message : 'Unknown error');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadPreview();
    return () => controller.abort();
  }, [fileName, fileData, onPreviewComplete]);

  const handleConfirmImport = () => {
    confirmImport();
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" aria-hidden="true" />
            <p className="text-lg font-medium">Analyzing Excel file...</p>
            <p className="text-sm text-muted-foreground">
              Please wait while we process your file and generate a preview
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!preview) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center space-y-4">
            <AlertTriangle className="h-8 w-8 mx-auto text-destructive" aria-hidden="true" />
            <p className="text-lg font-medium">Failed to preview file</p>
            <p className="text-sm text-muted-foreground">
              There was an error processing your Excel file. Please check the file format and try
              again.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* File Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileSpreadsheet className="mr-2 h-5 w-5" />
            Import Preview
          </CardTitle>
          <CardDescription>Review the data that will be imported from {fileName}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {preview.summary?.totalRows || 0}
              </p>
              <p className="text-sm text-muted-foreground">Total Rows</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {(preview.summary?.totalRows || 0) - (preview.errors?.length || 0)}
              </p>
              <p className="text-sm text-muted-foreground">Valid Rows</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-destructive">{preview.errors?.length || 0}</p>
              <p className="text-sm text-muted-foreground">Errors</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {preview.summary?.duplicates || 0}
              </p>
              <p className="text-sm text-muted-foreground">Duplicates</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Errors */}
      {preview.errors && preview.errors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-destructive">
              <AlertTriangle className="mr-2 h-5 w-5" />
              Import Errors ({preview.errors.length})
            </CardTitle>
            <CardDescription>
              The following rows have errors and will be skipped during import
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {preview.errors.slice(0, 10).map(errorItem => (
                <div
                  key={`preview-error-${errorItem.row}-${errorItem.field ?? 'general'}`}
                  className="flex items-start space-x-3 p-3 bg-red-50 dark:bg-red-950/40 rounded-lg"
                >
                  <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-red-800 dark:text-red-200">
                      Row {errorItem.row}: {errorItem.message}
                    </p>
                    {errorItem.field && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                        Field: {errorItem.field}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {preview.errors.length > 10 && (
                <p className="text-sm text-muted-foreground text-center">
                  ... and {preview.errors.length - 10} more errors
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Preview Data */}
      {preview.preview && preview.preview.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Eye className="mr-2 h-5 w-5" />
              Data Preview
            </CardTitle>
            <CardDescription>
              First few rows that will be imported (showing up to 5 rows)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item #</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Season</TableHead>
                    <TableHead>Color</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.preview.slice(0, 5).map(row => (
                    <TableRow key={`preview-row-${row.itemNumber}-${row.name}`}>
                      <TableCell>{row.itemNumber}</TableCell>
                      <TableCell>{row.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{row.season}</Badge>
                      </TableCell>
                      <TableCell>{row.color || '-'}</TableCell>
                      <TableCell>{row.brand || '-'}</TableCell>
                      <TableCell>{row.location || '-'}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">Ready to Import</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CheckCircle className="mr-2 h-5 w-5" />
            Confirm Import
          </CardTitle>
          <CardDescription>
            {preview.errors && preview.errors.length > 0
              ? `${(preview.summary?.totalRows || 0) - preview.errors.length} valid rows will be imported. ${preview.errors.length} rows with errors will be skipped.`
              : `All ${preview.summary?.totalRows || 0} rows are ready to be imported.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-4">
            <Button
              onClick={handleConfirmImport}
              disabled={
                isImporting ||
                (preview.summary?.totalRows || 0) - (preview.errors?.length || 0) === 0
              }
              className="flex-1"
            >
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Confirm Import
                </>
              )}
            </Button>

            <Button variant="outline" onClick={() => window.location.reload()}>
              Cancel
            </Button>
          </div>

          {preview.errors && preview.errors.length > 0 && (
            <div className="mt-4 p-3 bg-amber-50 rounded-lg">
              <p className="text-sm text-amber-800">
                <AlertTriangle className="inline h-4 w-4 mr-1" />
                Some rows contain errors and will be skipped. You can fix these issues in your Excel
                file and import again later.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
