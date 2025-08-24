// Enhanced Email Inbox Component with Advanced Notifications
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { RefreshCw, Mail, Clock, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface EmailInboxProps {
  tempEmail: any;
  emails: any[];
  onRefresh: () => void;
}

export function EmailInbox({ tempEmail, emails, onRefresh }: EmailInboxProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Enhanced mark as read mutation with better feedback
  const markAsReadMutation = useMutation({
    mutationFn: async (emailId: string) => {
      const response = await apiRequest("PATCH", `/api/emails/${emailId}/read`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/emails', tempEmail.id] });
      toast({
        title: "📖 Email Marked as Read",
        description: "Email status updated",
        duration: 2000,
      });
    }
  });

  const handleEmailClick = (email: any) => {
    if (!email.isRead) {
      markAsReadMutation.mutate(email.id);
    }
  };

  return (
    <Card className="shadow-lg">
      <CardContent className="p-6">
        {/* Enhanced Header with Real-time Status */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center">
              <Mail className="h-5 w-5 mr-2 text-blue-600 dark:text-blue-400" />
              Inbox
            </h3>
            <Badge variant={emails.length > 0 ? "default" : "secondary"} className="px-2 py-1">
              {emails.length} {emails.length === 1 ? 'Email' : 'Emails'}
            </Badge>
            <Badge variant="outline" className="text-xs">
              <Clock className="h-3 w-3 mr-1" />
              Auto-refresh: 15s
            </Badge>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500 dark:text-gray-400 mr-2 font-mono">
              {tempEmail.email}
            </span>
            <Button 
              onClick={onRefresh} 
              size="sm" 
              variant="outline"
              data-testid="button-refresh-inbox"
              className="hover:bg-blue-50 dark:hover:bg-blue-900/20"
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        </div>

        {emails.length > 0 ? (
          <div className="space-y-2">
            {emails.map((email) => (
              <div
                key={email.id}
                onClick={() => handleEmailClick(email)}
                className={`p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors duration-200 ${
                  !email.isRead ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                }`}
                data-testid={`email-item-${email.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      {!email.isRead && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full" data-testid="unread-indicator"></div>
                      )}
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {email.subject}
                      </p>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDistanceToNow(new Date(email.receivedAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      from: {email.fromAddress}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate mt-1">
                      {email.content.substring(0, 100)}...
                    </p>
                  </div>
                  <div className="ml-4">
                    {!email.isRead && (
                      <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                        New
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12" data-testid="empty-inbox">
            <Mail className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No emails yet</h3>
            <p className="text-gray-500 dark:text-gray-400">
              Emails sent to your temporary address will appear here
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
