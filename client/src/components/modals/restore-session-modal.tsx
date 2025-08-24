import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { History } from "lucide-react";

interface RestoreSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestore: () => void;
}

export function RestoreSessionModal({ isOpen, onClose, onRestore }: RestoreSessionModalProps) {
  const sessionData = JSON.parse(localStorage.getItem('temp-email-session') || '{}');

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <div className="text-center mb-6">
          <History className="h-12 w-12 text-blue-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Restore Previous Session
          </h3>
          <p className="text-gray-600 dark:text-gray-300">
            We found a previous inbox session. Would you like to restore your email data?
          </p>
        </div>

        {sessionData.email && (
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
            <div className="text-sm text-gray-600 dark:text-gray-300">
              Previous email: <span className="font-mono text-gray-900 dark:text-white">{sessionData.email}</span>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">
              Last active: <span>Recently</span>
            </div>
          </div>
        )}

        <div className="flex space-x-4">
          <Button 
            onClick={onClose}
            variant="outline" 
            className="flex-1"
            data-testid="button-start-fresh"
          >
            Start Fresh
          </Button>
          <Button 
            onClick={onRestore}
            className="flex-1"
            data-testid="button-restore-session"
          >
            Restore Session
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
