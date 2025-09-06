import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Campus } from '@/lib/types';
import { useSession } from '@/hooks/useSession';
import { ConfessionAPI } from '@/lib/api';
import { CheckCircle, AlertCircle, School, Mail } from 'lucide-react';
import { useEffect } from 'react';

interface CampusVerificationProps {
  onVerified?: () => void;
  className?: string;
}

export function CampusVerification({ onVerified, className }: CampusVerificationProps) {
  const { session, verifyCampus } = useSession();
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [email, setEmail] = useState('');
  const [selectedCampusId, setSelectedCampusId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationMethod, setVerificationMethod] = useState<'email' | 'manual'>('email');

  useEffect(() => {
    loadCampuses();
  }, []);

  const loadCampuses = async () => {
    try {
      const campusData = await ConfessionAPI.getCampuses();
      setCampuses(campusData);
    } catch (error) {
      console.error('Failed to load campuses:', error);
    }
  };

  const handleEmailVerification = async () => {
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    if (!email.includes('@') || !email.includes('.edu')) {
      setError('Please enter a valid .edu email address');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await verifyCampus(email);
      
      if (result.success) {
        onVerified?.();
      } else {
        setError('Email domain not recognized. Please try manual campus selection or contact support.');
        setVerificationMethod('manual');
      }
    } catch (error) {
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualVerification = async () => {
    if (!selectedCampusId) {
      setError('Please select your campus');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const campus = campuses.find(c => c.id === selectedCampusId);
      if (campus) {
        // For manual verification, we'll simulate verification
        // In a real app, this might require additional steps
        const result = await verifyCampus(`student@${campus.domain}`);
        
        if (result.success) {
          onVerified?.();
        } else {
          setError('Verification failed. Please try again.');
        }
      }
    } catch (error) {
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (session?.isVerified) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <div>
              <p className="font-medium text-green-700 dark:text-green-400">
                Campus Verified
              </p>
              <p className="text-sm text-muted-foreground">
                {session.campusName}
              </p>
            </div>
            <Badge variant="secondary" className="ml-auto">
              <School className="h-3 w-3 mr-1" />
              Verified
            </Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <School className="h-5 w-5" />
          Campus Verification
        </CardTitle>
        <CardDescription>
          Verify your campus affiliation to access your university's confession feed
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Verification method selector */}
        <div className="flex gap-2">
          <Button
            variant={verificationMethod === 'email' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setVerificationMethod('email')}
            className="flex-1"
          >
            <Mail className="h-4 w-4 mr-2" />
            Email Verification
          </Button>
          <Button
            variant={verificationMethod === 'manual' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setVerificationMethod('manual')}
            className="flex-1"
          >
            <School className="h-4 w-4 mr-2" />
            Manual Selection
          </Button>
        </div>

        {verificationMethod === 'email' ? (
          <div className="space-y-3">
            <div>
              <Label htmlFor="email">University Email (.edu)</Label>
              <Input
                id="email"
                type="email"
                placeholder="your.name@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
            <Button 
              onClick={handleEmailVerification} 
              disabled={loading || !email.trim()}
              className="w-full"
            >
              {loading ? 'Verifying...' : 'Verify Email'}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label htmlFor="campus">Select Your Campus</Label>
              <Select value={selectedCampusId} onValueChange={setSelectedCampusId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose your university..." />
                </SelectTrigger>
                <SelectContent>
                  {campuses.map((campus) => (
                    <SelectItem key={campus.id} value={campus.id}>
                      {campus.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button 
              onClick={handleManualVerification} 
              disabled={loading || !selectedCampusId}
              className="w-full"
            >
              {loading ? 'Verifying...' : 'Verify Campus'}
            </Button>
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="text-xs text-muted-foreground space-y-1">
          <p>• Your privacy is protected - we only verify your campus affiliation</p>
          <p>• No personal information is stored or tracked</p>
          <p>• Verification is required to access campus-specific content</p>
        </div>
      </CardContent>
    </Card>
  );
}