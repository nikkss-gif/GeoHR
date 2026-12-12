import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Plus,
  Users,
  MapPin,
  UserPlus,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { orgApi, departmentApi } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
} from '@/components/ui/select';

const STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFERED', 'HIRED', 'REJECTED'];

const STAGE_STYLE = {
  APPLIED: 'bg-slate-100 text-slate-700',
  SCREENING: 'bg-sky-50 text-sky-700',
  INTERVIEW: 'bg-amber-50 text-amber-700',
  OFFERED: 'bg-emerald-50 text-emerald-700',
  HIRED: 'bg-[#EBF5F0] text-[#0C7C49]',
  REJECTED: 'bg-rose-50 text-rose-700',
};

export default function RecruitmentPage() {
  const { company } = useCompany();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [candModalOpen, setCandModalOpen] = useState(false);
  const [activeJob, setActiveJob] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [jobForm, setJobForm] = useState({
    title: '',
    designation: '',
    departmentId: 'NONE',
    location: 'Jaipur / Hybrid (India)',
    openingsCount: 1,
    description: '',
  });

  const [candForm, setCandForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    stage: 'APPLIED',
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobsRes, deptRes, desigRes] = await Promise.all([
        orgApi.listJobs(),
        departmentApi.list(),
        orgApi.listDesignations(),
      ]);
      setJobs(jobsRes.data || []);
      setDepartments(deptRes.data || []);
      setDesignations(desigRes.data || []);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to load recruitment data',
        description: err.response?.data?.message || 'Could not fetch job openings.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [company?.id]);

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!jobForm.title.trim() || !jobForm.designation.trim()) {
      toast({ variant: 'destructive', title: 'Job title and designation are required' });
      return;
    }
    setSubmitting(true);
    try {
      await orgApi.createJob({
        title: jobForm.title.trim(),
        designation: jobForm.designation.trim(),
        departmentId: jobForm.departmentId === 'NONE' ? null : jobForm.departmentId,
        location: jobForm.location.trim(),
        openingsCount: Number(jobForm.openingsCount || 1),
        description: jobForm.description.trim() || null,
      });
      toast({ title: 'Job opening published', description: `${jobForm.title} is now open.` });
      setJobModalOpen(false);
      setJobForm({
        title: '',
        designation: '',
        departmentId: 'NONE',
        location: 'Jaipur / Hybrid (India)',
        openingsCount: 1,
        description: '',
      });
      loadData();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to create job',
        description: err.response?.data?.message || 'Could not publish job opening.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault();
    if (!activeJob || !candForm.fullName.trim() || !candForm.email.trim()) {
      toast({ variant: 'destructive', title: 'Candidate name and email are required' });
      return;
    }
    setSubmitting(true);
    try {
      await orgApi.addCandidate(activeJob.id, candForm);
      toast({
        title: 'Candidate added',
        description: `${candForm.fullName} added to ${activeJob.title}.`,
      });
      setCandModalOpen(false);
      setCandForm({ fullName: '', email: '', phone: '', stage: 'APPLIED', notes: '' });
      loadData();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to add candidate',
        description: err.response?.data?.message || 'Could not add candidate.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStageChange = async (candidateId, stage) => {
    try {
      await orgApi.updateCandidate(candidateId, { stage });
      toast({ title: 'Stage updated', description: `Candidate moved to ${stage}.` });
      loadData();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: err.response?.data?.message || 'Could not update candidate stage.',
      });
    }
  };

  const toggleJobStatus = async (job) => {
    const nextStatus = job.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    try {
      await orgApi.updateJob(job.id, { status: nextStatus });
      toast({ title: 'Job status updated', description: `${job.title} marked as ${nextStatus}.` });
      loadData();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: err.response?.data?.message || 'Could not update job status.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruitment & Hiring"
        description={`Open positions, applicant pipeline, and hiring stages for ${
          company?.name || 'Active Company'
        }.`}
        badge={`${jobs.length} Openings`}
        actions={
          <Button onClick={() => setJobModalOpen(true)} className="rounded-full">
            <Plus className="mr-1.5 h-4 w-4" />
            Post Job Opening
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-48 rounded-[24px]" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job openings yet"
          description="Post a job opening to start tracking candidates and interview stages."
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-[24px] border border-border/80 bg-card p-6 shadow-card space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-semibold text-foreground">{job.title}</h3>
                    <Badge
                      variant="outline"
                      className={`rounded-full text-[11px] font-semibold ${
                        job.status === 'OPEN'
                          ? 'bg-[#EBF5F0] text-[#0C7C49] border-[#CBE4D6]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {job.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="font-medium text-[#0C7C49]">{job.designation}</span>
                    {job.department && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />
                        {job.department.name}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {job.openingsCount} opening(s) · {job.candidates?.length || 0} candidate(s)
                    </span>
                  </div>
                  {job.description && (
                    <p className="text-xs text-muted-foreground pt-1">{job.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleJobStatus(job)}
                    className="rounded-full text-xs"
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    {job.status === 'OPEN' ? 'Close Role' : 'Reopen Role'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setActiveJob(job);
                      setCandModalOpen(true);
                    }}
                    className="rounded-full text-xs"
                  >
                    <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                    Add Candidate
                  </Button>
                </div>
              </div>

              {/* Candidate Pipeline List */}
              {job.candidates && job.candidates.length > 0 ? (
                <div className="overflow-x-auto rounded-2xl border border-border/60">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Candidate</th>
                        <th className="px-4 py-2.5 font-semibold">Contact</th>
                        <th className="px-4 py-2.5 font-semibold">Stage</th>
                        <th className="px-4 py-2.5 font-semibold">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {job.candidates.map((cand) => (
                        <tr key={cand.id} className="hover:bg-muted/20">
                          <td className="px-4 py-3 font-medium text-foreground">{cand.fullName}</td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {cand.email}
                            {cand.phone ? ` · ${cand.phone}` : ''}
                          </td>
                          <td className="px-4 py-3">
                            <Select
                              value={cand.stage}
                              onChange={(e) => handleStageChange(cand.id, e.target.value)}
                              className={`h-7 w-36 text-[11px] font-semibold border-0 ${
                                STAGE_STYLE[cand.stage] || ''
                              }`}
                            >
                              {STAGES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </Select>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {cand.notes || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  No applicants recorded yet for this opening.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Job Dialog */}
      <Dialog open={jobModalOpen} onOpenChange={setJobModalOpen}>
        <DialogContent className="rounded-[24px] max-w-lg">
          <DialogHeader>
            <DialogTitle>Post Job Opening</DialogTitle>
            <DialogDescription>
              Create a new requisition for {company?.name || 'the active company'}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateJob} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Job Title *</label>
              <Input
                value={jobForm.title}
                onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                placeholder="e.g., Senior GIS Developer"
                className="rounded-full"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Designation *</label>
                <Select
                  value={jobForm.designation}
                  onChange={(e) => setJobForm({ ...jobForm, designation: e.target.value })}
                >
                  <option value="">Select designation</option>
                  {designations.map((d) => (
                    <option key={d.id} value={d.title}>
                      {d.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Department</label>
                <Select
                  value={jobForm.departmentId}
                  onChange={(e) => setJobForm({ ...jobForm, departmentId: e.target.value })}
                >
                  <option value="NONE">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Location</label>
                <Input
                  value={jobForm.location}
                  onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Openings</label>
                <Input
                  type="number"
                  min={1}
                  value={jobForm.openingsCount}
                  onChange={(e) => setJobForm({ ...jobForm, openingsCount: e.target.value })}
                  className="rounded-full"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Role Summary</label>
              <Input
                value={jobForm.description}
                onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                placeholder="Key responsibilities and required skills"
                className="rounded-2xl"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setJobModalOpen(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="rounded-full">
                {submitting ? 'Publishing...' : 'Publish Job'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Candidate Dialog */}
      <Dialog open={candModalOpen} onOpenChange={setCandModalOpen}>
        <DialogContent className="rounded-[24px] max-w-md">
          <DialogHeader>
            <DialogTitle>Add Candidate</DialogTitle>
            <DialogDescription>
              Add an applicant to {activeJob?.title}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCandidate} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Full Name *</label>
              <Input
                value={candForm.fullName}
                onChange={(e) => setCandForm({ ...candForm, fullName: e.target.value })}
                placeholder="Candidate full name"
                className="rounded-full"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Email *</label>
                <Input
                  type="email"
                  value={candForm.email}
                  onChange={(e) => setCandForm({ ...candForm, email: e.target.value })}
                  placeholder="candidate@example.com"
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Phone</label>
                <Input
                  value={candForm.phone}
                  onChange={(e) => setCandForm({ ...candForm, phone: e.target.value })}
                  placeholder="+91 ..."
                  className="rounded-full"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Initial Stage</label>
              <Select
                value={candForm.stage}
                onChange={(e) => setCandForm({ ...candForm, stage: e.target.value })}
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Notes</label>
              <Input
                value={candForm.notes}
                onChange={(e) => setCandForm({ ...candForm, notes: e.target.value })}
                placeholder="Interview feedback or portfolio link"
                className="rounded-2xl"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCandModalOpen(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="rounded-full">
                {submitting ? 'Adding...' : 'Add Candidate'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
