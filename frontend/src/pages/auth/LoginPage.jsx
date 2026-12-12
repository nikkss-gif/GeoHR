import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';

const REMEMBER_KEY = 'velocehr_remembered_email';

export function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const savedEmail = localStorage.getItem(REMEMBER_KEY) || '';
  const [email, setEmail] = useState(savedEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(savedEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your work email and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_KEY, trimmedEmail);
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }
      const loggedInUser = await login(trimmedEmail, password);
      toast({
        title: `Welcome back, ${loggedInUser.employee?.firstName || 'User'}`,
        description: `Signed in to ${loggedInUser.role === 'ADMIN' ? 'HR Admin Console' : 'Employee Portal'}.`,
        variant: 'success',
      });
      navigate(loggedInUser.role === 'ADMIN' ? '/admin/dashboard' : '/portal/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    setError('');
    if (role === 'ADMIN') {
      setEmail('admin@velocehr.com');
      setPassword('Admin@123');
    } else {
      setEmail('employee@velocehr.com');
      setPassword('Employee@123');
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 mb-1">
          <img
            src="/geoplanet-logo.png"
            alt="GeoPlanet Solution Logo"
            className="h-10 w-10 rounded-full object-contain bg-white p-0.5 border border-border/70 shadow-subtle"
          />
          <div>
            <span className="text-base font-semibold tracking-tight text-foreground block leading-tight">GeoHR</span>
            <span className="text-[11px] text-muted-foreground">GeoPlanet Solution Pvt. Ltd.</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Welcome Back, <span className="font-normal text-muted-foreground">Sign in</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Access your HR operations console or employee self-service portal.
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">
              Work Email <span className="text-rose-500">*</span>
            </Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="name@geoplanetsolution.com"
                className="pl-9 h-10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">
                Password <span className="text-rose-500">*</span>
              </Label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#0C7C49] hover:text-[#0A683D] dark:text-emerald-400"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                className="pl-9 pr-9 h-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-2.5 top-2.5 rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-input accent-[#0C7C49]"
            />
            Remember my work email on this device
          </label>

          <Button type="submit" className="w-full h-10" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              <>
                Sign in
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <Card className="p-4 bg-muted/40 space-y-2.5 border-dashed">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Quick Demo Access
            </p>
            <span className="text-[10px] text-muted-foreground">Click to autofill</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="justify-start text-xs h-auto py-2 px-3 bg-card"
              onClick={() => fillDemo('ADMIN')}
            >
              <div className="text-left min-w-0">
                <p className="font-semibold text-foreground">HR / Admin</p>
                <p className="text-[11px] text-muted-foreground truncate">admin@velocehr.com</p>
              </div>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="justify-start text-xs h-auto py-2 px-3 bg-card"
              onClick={() => fillDemo('EMPLOYEE')}
            >
              <div className="text-left min-w-0">
                <p className="font-semibold text-foreground">Employee</p>
                <p className="text-[11px] text-muted-foreground truncate">employee@velocehr.com</p>
              </div>
            </Button>
          </div>
        </Card>
      </div>
    </AuthLayout>
  );
}
