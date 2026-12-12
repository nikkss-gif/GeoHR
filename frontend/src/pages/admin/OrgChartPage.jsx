import React, { useEffect, useState } from 'react';
import {
  Network,
  Building2,
  ShieldCheck,
  Clock,
  Users,
  Sparkles,
  CheckCircle2,
  Award,
} from 'lucide-react';
import { orgApi } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getInitials, resolveAssetUrl } from '@/utils/formatters';

function VerificationPill({ status }) {
  if (status === 'VERIFIED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0C7C49]">
        <CheckCircle2 className="h-3 w-3" />
        Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200/80">
      <Clock className="h-3 w-3" />
      Pending HR Verification
    </span>
  );
}

export default function OrgChartPage() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    company: null,
    leadership: [],
    departments: [],
    advisors: [],
  });

  const loadOrgChart = async () => {
    setLoading(true);
    try {
      const res = await orgApi.getOrgChart();
      setData(res.data || { company: null, leadership: [], departments: [], advisors: [] });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to load organization chart',
        description: err.response?.data?.message || 'Could not fetch hierarchy.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrgChart();
  }, [company?.id]);

  const handleVerifyAdvisor = async (advisor) => {
    const nextStatus =
      advisor.verificationStatus === 'VERIFIED' ? 'PENDING_HR_VERIFICATION' : 'VERIFIED';
    try {
      await orgApi.verifyAdvisor(advisor.id, nextStatus);
      toast({
        title: 'Advisor status updated',
        description: `${advisor.firstName} ${advisor.lastName} marked as ${
          nextStatus === 'VERIFIED' ? 'Verified' : 'Pending HR Verification'
        }.`,
      });
      loadOrgChart();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: err.response?.data?.message || 'Could not update advisor status.',
      });
    }
  };

  const activeCompany = data.company || company;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Chart"
        description={`Leadership hierarchy, department structure, and advisory board for ${
          activeCompany?.name || 'Active Company'
        }.`}
        badge={activeCompany?.code}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-44 rounded-[24px]" />
          ))}
        </div>
      ) : (
        <>
          {/* Company Banner */}
          {activeCompany && (
            <div className="rounded-[24px] border border-border/80 bg-card p-6 shadow-card">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#EBF5F0] text-[#0C7C49]">
                      <Building2 className="h-4 w-4" />
                    </span>
                    <h2 className="text-lg font-semibold text-foreground">{activeCompany.name}</h2>
                    {activeCompany.website && (
                      <a
                        href={activeCompany.website}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground hover:text-[#0C7C49] hover:border-[#0C7C49]/40 transition-colors"
                      >
                        {activeCompany.website.replace(/^https?:\/\//, '')}
                      </a>
                    )}
                  </div>
                  {activeCompany.overview && (
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {activeCompany.overview}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="rounded-2xl bg-[#EBF5F0] px-4 py-2.5 text-center">
                    <p className="text-[11px] font-medium text-[#0C7C49]">Departments</p>
                    <p className="text-lg font-bold text-[#0C7C49]">{data.departments.length}</p>
                  </div>
                  <div className="rounded-2xl bg-muted/60 px-4 py-2.5 text-center">
                    <p className="text-[11px] font-medium text-muted-foreground">Advisors</p>
                    <p className="text-lg font-bold text-foreground">{data.advisors.length}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Executive Leadership Tier */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#0C7C49]" />
              <h3 className="text-base font-semibold text-foreground">Executive Leadership</h3>
            </div>
            {data.leadership.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
                No executive leadership records confirmed for {activeCompany?.name || 'this company'} yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.leadership.map((leader) => (
                  <div
                    key={leader.id}
                    className="rounded-[24px] border border-[#CBE4D6] bg-gradient-to-br from-[#0C7C49] to-[#085E37] p-5 text-white shadow-card"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-12 w-12 border-2 border-white/30">
                          <AvatarImage src={resolveAssetUrl(leader.avatarUrl)} />
                          <AvatarFallback className="bg-white/20 text-white font-semibold">
                            {getInitials(leader.firstName, leader.lastName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold text-base">
                            {leader.firstName} {leader.lastName}
                          </p>
                          <p className="text-xs text-white/80">{leader.designation}</p>
                        </div>
                      </div>
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium">
                        {leader.employeeCode}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Department Hierarchy */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-[#0C7C49]" />
              <h3 className="text-base font-semibold text-foreground">
                Departments & Team Structure
              </h3>
            </div>
            {data.departments.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No departments configured"
                description="Create departments to organize your teams and reporting hierarchy."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {data.departments.map((dept) => (
                  <div
                    key={dept.id}
                    className="flex flex-col rounded-[24px] border border-border/80 bg-card p-5 shadow-card transition-all hover:border-[#0C7C49]/35"
                  >
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-border/60">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-foreground">{dept.name}</h4>
                          {dept.isProposed && (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                              Proposed / Configurable
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {dept.code} · {dept.employees?.length || 0} members
                        </p>
                      </div>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#EBF5F0] text-[#0C7C49] shrink-0">
                        <Users className="h-4 w-4" />
                      </span>
                    </div>

                    {dept.head && (
                      <div className="mt-3 flex items-center gap-2.5 rounded-2xl bg-[#EBF5F0]/70 p-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={resolveAssetUrl(dept.head.avatarUrl)} />
                          <AvatarFallback className="bg-[#0C7C49] text-white text-xs">
                            {getInitials(dept.head.firstName, dept.head.lastName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {dept.head.firstName} {dept.head.lastName}
                          </p>
                          <p className="text-[11px] text-[#0C7C49] font-medium truncate">
                            Head · {dept.head.designation}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="mt-3 space-y-2 flex-1">
                      {dept.employees && dept.employees.length > 0 ? (
                        dept.employees.map((emp) => (
                          <div
                            key={emp.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-border/50 bg-background/60 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-foreground truncate">
                                {emp.firstName} {emp.lastName}
                              </p>
                              <p className="text-[11px] text-muted-foreground truncate">
                                {emp.designation}
                              </p>
                            </div>
                            <VerificationPill status={emp.verificationStatus} />
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-muted-foreground italic py-2">
                          No assigned employees yet. Positions open for configuration.
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Advisory Board (Strictly Separate from Regular Employees) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#0C7C49]" />
                <h3 className="text-base font-semibold text-foreground">
                  Advisory Board (Non-Employee Governance)
                </h3>
              </div>
              <Badge variant="outline" className="rounded-full text-xs">
                Separate from Attendance, Leave & Payroll
              </Badge>
            </div>

            {data.advisors.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
                No advisory board members recorded for {activeCompany?.name || 'this company'}.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {data.advisors.map((adv) => (
                  <div
                    key={adv.id}
                    className="rounded-[24px] border border-border/80 bg-card p-5 shadow-card flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-[#EBF5F0] text-[#0C7C49] font-semibold">
                            {getInitials(adv.firstName, adv.lastName)}
                          </AvatarFallback>
                        </Avatar>
                        <VerificationPill status={adv.verificationStatus} />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">
                          {adv.firstName} {adv.lastName}
                        </p>
                        <p className="text-xs text-[#0C7C49] font-medium">{adv.title}</p>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          {adv.category} · Non-payroll advisor
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleVerifyAdvisor(adv)}
                      className="w-full rounded-full text-xs"
                    >
                      <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                      {adv.verificationStatus === 'VERIFIED'
                        ? 'Mark Pending'
                        : 'Verify Advisory Record'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
