import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import { dashboardApi } from '@/api/services';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTableToolbar } from '@/components/shared/DataTableToolbar';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime } from '@/utils/formatters';

const ENTITY_TYPES = ['AUTH', 'EMPLOYEE', 'DEPARTMENT', 'ATTENDANCE', 'LEAVE', 'PAYROLL', 'DOCUMENT', 'HOLIDAY', 'SETTINGS'];

export function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState({ search: '', entityType: '', page: 1, limit: 25 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.getActivities(filters);
      setLogs(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  const activeChips = useMemo(() => {
    if (!filters.entityType) return [];
    return [
      {
        key: 'entity',
        label: 'Module',
        value: filters.entityType,
        onRemove: () => setFilters((f) => ({ ...f, entityType: '', page: 1 })),
      },
    ];
  }, [filters.entityType]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit & Compliance"
        title="Activity Logs"
        description="Chronological audit trail of logins, employee updates, leave reviews, payroll runs, and settings changes."
      />

      <Card>
        <DataTableToolbar
          search={filters.search}
          onSearchChange={(val) => setFilters((f) => ({ ...f, search: val, page: 1 }))}
          searchPlaceholder="Search actor, action, or details..."
          activeChips={activeChips}
          onClearAll={() => setFilters((f) => ({ ...f, search: '', entityType: '', page: 1 }))}
          filters={
            <Select
              value={filters.entityType}
              onChange={(e) => setFilters((f) => ({ ...f, entityType: e.target.value, page: 1 }))}
              className="w-full sm:w-44"
              aria-label="Filter by module"
            >
              <option value="">All Modules</option>
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          }
        />

        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : error ? (
            <div className="p-4"><ErrorState message={error} onRetry={load} /></div>
          ) : logs.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={Activity} title="No activity logs found" description="Try clearing your filters." />
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Module</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs tabular-nums text-muted-foreground whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-foreground">{log.actorName}</TableCell>
                      <TableCell><Badge variant="secondary">{log.entityType}</Badge></TableCell>
                      <TableCell className="font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                        {log.action}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{log.details}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PaginationBar
                pagination={pagination}
                pageSize={filters.limit}
                onPageSizeChange={(limit) => setFilters((f) => ({ ...f, limit, page: 1 }))}
                onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
