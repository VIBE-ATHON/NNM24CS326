import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Eye, EyeOff, Sparkles, Heart, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PlayfulLoginProps {
  onLogin?: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  onSignUp?: () => void;
  className?: string;
}

export function PlayfulLogin({ onLogin, onSignUp, className }: PlayfulLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields! 😊');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (onLogin) {
        const result = await onLogin(email, password);
        if (!result.success) {
          setError(result.error || 'Login failed! 😔');
        }
      } else {
        // Simulate login for demo
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log('Demo login:', { email, password });
      }
    } catch (error) {
      setError('Something went wrong! 🚨');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn(
      "min-h-screen relative overflow-hidden flex items-center justify-center p-4",
      className
    )}>
      {/* Animated Background Gradients */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-400 via-pink-500 to-red-500 animate-gradient-x"></div>
      <div className="absolute inset-0 bg-gradient-to-tr from-blue-400 via-purple-500 to-pink-500 opacity-70 animate-gradient-y"></div>
      <div className="absolute inset-0 bg-gradient-to-bl from-yellow-400 via-orange-500 to-red-500 opacity-50 animate-pulse"></div>

      {/* Floating Decorative Elements */}
      <div className="absolute top-10 left-10 text-6xl animate-bounce delay-100">🌟</div>
      <div className="absolute top-20 right-20 text-4xl animate-spin-slow">✨</div>
      <div className="absolute bottom-20 left-20 text-5xl animate-pulse delay-300">💫</div>
      <div className="absolute bottom-10 right-10 text-3xl animate-bounce delay-500">🎉</div>
      <div className="absolute top-1/2 left-5 text-4xl animate-float">🦄</div>
      <div className="absolute top-1/3 right-5 text-3xl animate-float delay-700">🌈</div>

      {/* Login Card */}
      <Card className="w-full max-w-md relative z-10 backdrop-blur-xl bg-white/20 dark:bg-black/20 border-white/30 shadow-2xl">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 flex items-center justify-center text-4xl animate-pulse">
            👋
          </div>
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Welcome Back!
          </CardTitle>
          <CardDescription className="text-white/80 dark:text-white/70 text-lg">
            Ready for another amazing day? 🚀
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Input */}
            <div className="relative group">
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-xl z-10">
                👤
              </div>
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:bg-white/20 focus:border-white/40 transition-all duration-300 group-hover:bg-white/15"
                disabled={isLoading}
              />
              <div className="absolute inset-0 rounded-md bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
            </div>

            {/* Password Input */}
            <div className="relative group">
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-xl z-10">
                🔒
              </div>
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-12 pr-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:bg-white/20 focus:border-white/40 transition-all duration-300 group-hover:bg-white/15"
                disabled={isLoading}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 text-white/70 hover:text-white hover:bg-white/10"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
              <div className="absolute inset-0 rounded-md bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
            </div>

            {/* Error Message */}
            {error && (
              <Alert className="bg-red-500/20 border-red-500/30 animate-shake">
                <AlertDescription className="text-white">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            {/* Login Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className={cn(
                "w-full h-12 text-lg font-semibold relative overflow-hidden",
                "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700",
                "transform transition-all duration-300 hover:scale-105 hover:shadow-2xl",
                "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none",
                isLoading && "animate-pulse"
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative flex items-center justify-center gap-2">
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    <span>Logging in...</span>
                    <div className="text-xl animate-bounce">🚀</div>
                  </>
                ) : (
                  <>
                    <span>Let's Go!</span>
                    <div className="text-xl animate-bounce delay-100">✨</div>
                  </>
                )}
              </div>
            </Button>
          </form>

          {/* Sign Up Link */}
          <div className="text-center">
            <p className="text-white/80 text-sm">
              New here? 
              <Button
                variant="link"
                className="text-white font-semibold hover:text-pink-200 transition-colors duration-300 p-1 ml-1"
                onClick={onSignUp}
              >
                Join the fun! 🎊
              </Button>
            </p>
          </div>

          {/* Fun Stats */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/20">
            <div className="text-center">
              <div className="text-2xl mb-1">😊</div>
              <div className="text-xs text-white/70">Happy Users</div>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-1">🔥</div>
              <div className="text-xs text-white/70">Hot Features</div>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-1">💝</div>
              <div className="text-xs text-white/70">Made with Love</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Floating Action Elements */}
      <div className="absolute top-1/4 left-1/4 animate-float delay-1000">
        <div className="w-3 h-3 bg-white/30 rounded-full"></div>
      </div>
      <div className="absolute top-3/4 right-1/4 animate-float delay-1500">
        <div className="w-2 h-2 bg-pink-300/40 rounded-full"></div>
      </div>
      <div className="absolute top-1/2 left-1/3 animate-float delay-2000">
        <div className="w-4 h-4 bg-purple-300/30 rounded-full"></div>
      </div>
    </div>
  );
}