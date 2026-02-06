import React, { useState, useEffect } from 'react';
import { checkApiHealth } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, CheckCircle, XCircle } from 'lucide-react';

interface ApiHealthCheckProps {
  showDetails?: boolean;
  className?: string;
}

export function ApiHealthCheck({ showDetails = false, className = '' }: ApiHealthCheckProps) {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const performHealthCheck = async () => {
    setIsChecking(true);
    try {
      const healthy = await checkApiHealth();
      setIsHealthy(healthy);
      setLastChecked(new Date());
    } catch (error) {
      console.error('Health check failed:', error);
      setIsHealthy(false);
      setLastChecked(new Date());
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    performHealthCheck();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(performHealthCheck, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = () => {
    if (isHealthy === null) return 'secondary';
    return isHealthy ? 'default' : 'destructive';
  };

  const getStatusText = () => {
    if (isHealthy === null) return 'Checking...';
    return isHealthy ? 'API Connected' : 'API Disconnected';
  };

  const getStatusIcon = () => {
    if (isChecking) return <RefreshCw className="h-3 w-3 animate-spin" />;
    if (isHealthy === null) return <RefreshCw className="h-3 w-3" />;
    return isHealthy ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />;
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Badge variant={getStatusColor()} className="flex items-center gap-1">
        {getStatusIcon()}
        {getStatusText()}
      </Badge>
      
      {showDetails && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={performHealthCheck}
            disabled={isChecking}
            className="h-6 px-2"
          >
            <RefreshCw className={`h-3 w-3 ${isChecking ? 'animate-spin' : ''}`} />
          </Button>
          
          {lastChecked && (
            <span className="text-xs text-muted-foreground">
              Last checked: {lastChecked.toLocaleTimeString()}
            </span>
          )}
        </>
      )}
    </div>
  );
}