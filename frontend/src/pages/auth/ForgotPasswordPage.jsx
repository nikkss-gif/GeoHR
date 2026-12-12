import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Reset workspace password</h2>
          <p className="text-sm text-muted-foreground">
            Enter your work email to check recovery options for your GeoHR account.
          </p>
        </div>

        {submitted ? (
          <Card className="p-5 space-y-4 border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Recovery guidance for {email}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Self-service SMTP email resets are not enabled in this local/workspace environment. Please contact your HR Administrator (<span className="font-medium text-foreground">info@geoplanetsolution.com</span>) to issue a temporary password, or sign in and change your password from <span className="font-medium text-foreground">My Profile</span>.
                </p>
              </div>
            </div>
            <Button asChild className="w-full" size="sm">
              <Link to="/login">Return to Sign In</Link>
            </Button>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email">Work Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="name@geoplanetsolution.com"
                  className="pl-9 h-10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            <Button type="submit" className="w-full h-10">
              Continue
            </Button>
            <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-blue-600" />
              <span>
                Signed-in users can update their password anytime via Profile &rarr; Change Password.
              </span>
            </div>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
