import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Play } from "lucide-react";

interface AdModalProps {
  isOpen: boolean;
  onClose: () => void;
  tempEmailId?: string;
  onAdWatched: () => void;
}

export function AdModal({ isOpen, onClose, tempEmailId, onAdWatched }: AdModalProps) {
  const { toast } = useToast();
  const [adTime, setAdTime] = useState(15);
  const [isAdCompleted, setIsAdCompleted] = useState(false);

  const extendEmailMutation = useMutation({
    mutationFn: async () => {
      if (!tempEmailId) return;
      const response = await apiRequest("POST", `/api/temp-emails/${tempEmailId}/extend`);
      return response.json();
    },
    onSuccess: () => {
      onAdWatched();
      onClose();
      toast({
        title: "Success",
        description: "Email extended by 10 minutes!",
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

  useEffect(() => {
    if (isOpen) {
      setAdTime(15);
      setIsAdCompleted(false);
      
      const interval = setInterval(() => {
        setAdTime(prev => {
          if (prev <= 1) {
            setIsAdCompleted(true);
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const handleClaimReward = () => {
    extendEmailMutation.mutate();
  };

  const adProgress = ((15 - adTime) / 15) * 100;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <div className="text-center mb-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Watch Ad to Extend Time
          </h3>
          <p className="text-gray-600 dark:text-gray-300">
            Watch this 15-second ad to get +10 minutes for your email
          </p>
        </div>

        {/* Mock Ad Content */}
        <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-8 text-center mb-6">
          <Play className="h-16 w-16 text-primary-500 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300 mb-4">Advertisement will play here</p>
          <div className="space-y-2">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Time remaining: <span className="font-semibold" data-testid="ad-timer">{adTime}</span>s
            </div>
            <Progress value={adProgress} className="h-2" />
          </div>
        </div>

        <div className="flex space-x-4">
          <Button 
            onClick={onClose}
            variant="outline" 
            className="flex-1"
            data-testid="button-skip-ad"
          >
            Skip Ad
          </Button>
          <Button 
            onClick={handleClaimReward}
            className="flex-1" 
            disabled={!isAdCompleted || extendEmailMutation.isPending}
            data-testid="button-claim-reward"
          >
            {extendEmailMutation.isPending ? "Claiming..." : "Claim Reward"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
