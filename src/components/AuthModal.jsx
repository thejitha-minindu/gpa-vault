import { AlertCircle, Loader2, Lock } from 'lucide-react';
import VaultLogo from './VaultLogo';
import { Button } from './ui/button';
import { Separator } from './ui/separator';
import { Alert, AlertDescription } from './ui/alert';

export default function AuthModal({ onGoogleLogin, onContinueAsGuest, isGoogleLoading, error, theme }) {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-background px-5 py-8">
      <div className="mx-auto w-full max-w-5xl">
        <VaultLogo size={26} theme={theme} />
      </div>

      <div className="mx-auto w-full max-w-[380px] py-12">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Sign in to GPA Vault
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Track weighted semesters, calculate target CGPA, and sync your academic record across devices.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-6 space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button
            type="button"
            size="lg"
            onClick={onGoogleLogin}
            disabled={isGoogleLoading}
            className="w-full"
          >
            {isGoogleLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Connecting to Google…
              </>
            ) : (
              <>
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.93 2.29-1.98 3v2.49h3.2c1.87-1.72 2.95-4.26 2.95-7.28 0-.4-.04-.8-.1-1.19z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 21c2.68 0 4.92-.89 6.56-2.41l-3.2-2.49c-.89.6-2.02.95-3.36.95-2.58 0-4.77-1.74-5.55-4.08H3.31v2.56C4.95 18.78 8.3 21 12.17 21z"
                  />
                  <path
                    fill="currentColor"
                    d="M6.62 12.97a5.76 5.76 0 0 1 0-3.68V6.73H3.31a9.84 9.84 0 0 0 0 8.8l3.31-2.56z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 5.21c1.46 0 2.76.5 3.79 1.49l2.84-2.84C17.08 2.26 14.84 1.26 12.17 1.26 8.3 1.26 4.95 3.48 3.31 6.73l3.31 2.56c.78-2.34 2.97-4.08 5.55-4.08z"
                  />
                </svg>
                Continue with Google
              </>
            )}
          </Button>

          {onContinueAsGuest && (
            <>
              <div className="relative flex items-center py-1">
                <Separator className="flex-1" />
                <span className="px-3 text-[11px] text-muted-foreground">or</span>
                <Separator className="flex-1" />
              </div>

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onContinueAsGuest}
                className="w-full"
              >
                Continue without account
              </Button>
            </>
          )}
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="h-3 w-3" />
          <span>Local guest data can be merged into Google sync anytime.</span>
        </p>
      </div>

      <div className="mx-auto w-full max-w-5xl text-xs text-muted-foreground">
        GPA Vault · Private Academic Ledger
      </div>
    </div>
  );
}
