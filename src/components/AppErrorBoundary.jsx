import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import VaultLogo from './VaultLogo';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';

export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="dark min-h-screen grid place-items-center bg-background text-foreground p-5">
        <Card className="w-full max-w-md border-border/80 shadow-2xl">
          <CardHeader className="space-y-4">
            <VaultLogo
              size={36}
              theme={{ isDark: true, accent: '#e8b84b', text: '#e8e0d0', sub: '#8896b0' }}
            />
            <div className="space-y-1.5">
              <CardTitle className="text-base font-semibold">GPA Vault could not load</CardTitle>
              <CardDescription>
                Refresh the page. If the issue persists, reset cached browser data and sign in again.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              type="button"
              className="w-full"
              onClick={() => {
                Object.keys(localStorage)
                  .filter(key => key.startsWith('gpa-vault'))
                  .forEach(key => localStorage.removeItem(key));
                window.location.reload();
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Clear saved data and reload
            </Button>

            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="font-mono text-xs whitespace-pre-wrap break-words">
                {this.state.error.message}
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }
}
