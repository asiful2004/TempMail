import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTimer } from "@/hooks/use-timer";
import { useAuth } from "@/hooks/use-auth";
import { Copy, RefreshCw, Video, Plus } from "lucide-react";

interface EmailGeneratorProps {
  currentTempEmail: any;
  onEmailGenerated: (email: any) => void;
  onEmailExtended: () => void;
  onWatchAd: () => void;
}

export function EmailGenerator({ 
  currentTempEmail, 
  onEmailGenerated, 
  onEmailExtended, 
  onWatchAd 
}: EmailGeneratorProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [customName, setCustomName] = useState("");
  
  const timeRemaining = useTimer(currentTempEmail?.expiresAt);
  const totalDuration = user?.isPremium ? (24 * 60 * 60) : (30 * 60); // 24h or 30min in seconds
  const progressPercentage = currentTempEmail ? (timeRemaining / totalDuration) * 100 : 0;

  // Email generation mutation with enhanced notifications
  const generateEmailMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/temp-emails/generate");
      return response.json();
    },
    onSuccess: (data) => {
      onEmailGenerated(data);
      toast({
        title: "✅ Email Generated Successfully!",
        description: `New email: ${data.email} | Valid for ${user?.isPremium ? '24 hours' : '10 minutes'}`,
        duration: 5000,
      });
    },
    onError: (error: any) => {
      const isRateLimit = error.message?.includes('Rate limit');
      toast({
        title: isRateLimit ? "⏰ Rate Limit Reached" : "❌ Generation Failed",
        description: error.message || "Failed to generate email",
        variant: "destructive",
        duration: isRateLimit ? 8000 : 5000,
      });
    }
  });

  // Custom email creation mutation for premium users
  const generateCustomEmailMutation = useMutation({
    mutationFn: async (customName: string) => {
      const response = await apiRequest("POST", "/api/temp-emails/custom", { customName });
      return response.json();
    },
    onSuccess: (data) => {
      onEmailGenerated(data);
      setCustomName("");
      toast({
        title: "🎯 Custom Email Created!",
        description: `${data.email} is now active for 24 hours`,
        duration: 5000,
      });
    },
    onError: (error: any) => {
      const isNameTaken = error.message?.includes('already in use');
      const isLimitReached = error.message?.includes('Maximum active');
      toast({
        title: isNameTaken ? "📧 Email Name Taken" : isLimitReached ? "📊 Limit Reached" : "❌ Creation Failed",
        description: error.message || "Failed to create custom email",
        variant: "destructive",
        duration: 6000,
      });
    }
  });

  const extendEmailMutation = useMutation({
    mutationFn: async () => {
      if (!currentTempEmail) return;
      const response = await apiRequest("POST", `/api/temp-emails/${currentTempEmail.id}/extend`);
      return response.json();
    },
    onSuccess: () => {
      onEmailExtended();
      toast({
        title: "Success",
        description: "Email extended successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to extend email",
        variant: "destructive",
      });
    }
  });

  // Enhanced clipboard functionality with better feedback
  const copyToClipboard = async () => {
    if (currentTempEmail?.email) {
      try {
        await navigator.clipboard.writeText(currentTempEmail.email);
        toast({
          title: "📋 Copied to Clipboard!",
          description: `${currentTempEmail.email} is ready to use`,
          duration: 3000,
        });
      } catch (error) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = currentTempEmail.email;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        
        toast({
          title: "📋 Copied!",
          description: "Email copied using fallback method",
          duration: 3000,
        });
      }
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleWatchAd = () => {
    if (!currentTempEmail) return;
    if (currentTempEmail.extensionsUsed >= currentTempEmail.maxExtensions) {
      toast({
        title: "Maximum extensions reached",
        description: `You can only extend ${currentTempEmail.maxExtensions} times`,
        variant: "destructive",
      });
      return;
    }
    onWatchAd();
  };

  const canExtend = currentTempEmail && currentTempEmail.extensionsUsed < currentTempEmail.maxExtensions;

  return (
    <Card className="shadow-lg">
      <CardContent className="p-6">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
          Your Temporary Email
        </h3>
        
        {/* Current Email Display */}
        <div className="mb-6">
          <Label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Current Email Address
          </Label>
          <div className="flex items-center space-x-2">
            <div className="flex-1 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
              <span className="text-gray-900 dark:text-white font-mono" data-testid="text-current-email">
                {currentTempEmail?.email || "No email generated"}
              </span>
            </div>
            <Button 
              onClick={copyToClipboard} 
              size="sm" 
              variant="outline"
              disabled={!currentTempEmail}
              data-testid="button-copy-email"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button 
              onClick={() => generateEmailMutation.mutate()} 
              size="sm" 
              variant="outline"
              disabled={generateEmailMutation.isPending}
              data-testid="button-refresh-email"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Timer Section */}
        {currentTempEmail && (
          <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-amber-800 dark:text-amber-200">Time Remaining</h4>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400" data-testid="text-time-remaining">
                  {formatTime(timeRemaining)}
                </p>
              </div>
              {!user?.isPremium && (
                <div className="flex flex-col space-y-2">
                  <Button 
                    onClick={handleWatchAd}
                    size="sm"
                    disabled={!canExtend}
                    className="bg-amber-500 hover:bg-amber-600"
                    data-testid="button-watch-ad"
                  >
                    <Video className="h-4 w-4 mr-2" />
                    Watch Ad (+10min)
                  </Button>
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    {currentTempEmail.extensionsUsed}/{currentTempEmail.maxExtensions} used
                  </p>
                </div>
              )}
              {user?.isPremium && (
                <Button 
                  onClick={() => extendEmailMutation.mutate()}
                  size="sm"
                  disabled={!canExtend || extendEmailMutation.isPending}
                  className="bg-premium-500 hover:bg-premium-600"
                  data-testid="button-extend-premium"
                >
                  Extend (+12h)
                </Button>
              )}
            </div>
            <div className="mt-3">
              <Progress value={progressPercentage} className="h-2" />
            </div>
          </div>
        )}

        {/* Premium Custom Email */}
        {user?.isPremium && (
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">Create Custom Email</h4>
            <div className="flex space-x-2">
              <Input
                placeholder="custom-name"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="flex-1"
                data-testid="input-custom-email"
              />
              <span className="self-center text-sm text-gray-500">@aronode.com</span>
              <Button 
                onClick={() => generateCustomEmailMutation.mutate(customName)}
                disabled={!customName.trim() || generateCustomEmailMutation.isPending}
                data-testid="button-create-custom"
              >
                Create
              </Button>
            </div>
          </div>
        )}

        {/* Ad Extension Info for Free Users */}
        {!user?.isPremium && currentTempEmail && (
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">Extend Your Email Time</h4>
            <p className="text-sm text-blue-600 dark:text-blue-300 mb-3">
              Watch a short ad to extend your email by 10 minutes (up to 30 minutes total)
            </p>
            <div className="text-xs text-blue-600 dark:text-blue-300">
              Extensions used: <span className="font-semibold">{currentTempEmail.extensionsUsed}</span>/{currentTempEmail.maxExtensions}
            </div>
          </div>
        )}

        {/* Generate New Email Button with Enhanced Feedback */}
        <div className="space-y-3">
          <Button 
            onClick={() => generateEmailMutation.mutate()}
            className="w-full relative overflow-hidden" 
            disabled={generateEmailMutation.isPending}
            data-testid="button-generate-new"
          >
            {generateEmailMutation.isPending ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Generate New Email
              </>
            )}
          </Button>
          
          {/* Information Box */}
          <div className="text-xs bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-gray-600 dark:text-gray-400">
                  {user?.isPremium ? "Premium: Up to 5 active emails" : "Free: 1 active email (replaces current)"}
                </span>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Rate limit: {user?.isPremium ? "Unlimited" : "20 emails/hour"}
                </div>
              </div>
              <span className="text-xs bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded-full text-blue-800 dark:text-blue-200">
                @aronode.com
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
