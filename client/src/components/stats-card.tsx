import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";

export function StatsCard() {
  // Mock stats for now - in a real app, these would come from an API
  const stats = {
    emailsToday: 3,
    adsWatched: 2,
    timeExtended: 20,
    rateLimitRemaining: 2
  };

  return (
    <Card className="shadow-lg">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Your Usage</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600 dark:text-gray-300">Emails Generated Today</span>
            <span className="font-semibold text-gray-900 dark:text-white" data-testid="stat-emails-today">
              {stats.emailsToday}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600 dark:text-gray-300">Ads Watched</span>
            <span className="font-semibold text-gray-900 dark:text-white" data-testid="stat-ads-watched">
              {stats.adsWatched}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600 dark:text-gray-300">Time Extended</span>
            <span className="font-semibold text-gray-900 dark:text-white" data-testid="stat-time-extended">
              {stats.timeExtended} min
            </span>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Rate limit: <span className="font-semibold" data-testid="stat-rate-limit">
              {stats.rateLimitRemaining} emails remaining
            </span> (resets in 1 hour)
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
