import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crown, Check } from "lucide-react";

interface PremiumUpsellProps {
  onUpgradeClick: () => void;
}

export function PremiumUpsell({ onUpgradeClick }: PremiumUpsellProps) {
  const [saleTime, setSaleTime] = useState(47 * 3600 + 23 * 60 + 16); // 47:23:16

  useEffect(() => {
    const interval = setInterval(() => {
      setSaleTime(prev => {
        if (prev <= 0) {
          return 72 * 3600; // Reset to 72 hours
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const features = [
    "Custom email addresses",
    "24-72 hour email duration",
    "Up to 5 active emails",
    "Email organization",
    "No ads"
  ];

  return (
    <Card className="bg-gradient-to-br from-purple-500 to-purple-700 text-white shadow-lg">
      <CardContent className="p-6">
        <div className="text-center mb-4">
          <Crown className="h-8 w-8 mx-auto mb-2" />
          <h3 className="text-xl font-bold">Upgrade to Premium</h3>
        </div>
        
        <ul className="space-y-2 mb-6 text-sm">
          {features.map((feature, index) => (
            <li key={index} className="flex items-center">
              <Check className="h-4 w-4 mr-2" />
              {feature}
            </li>
          ))}
        </ul>
        
        {/* Pricing with Sale Timer */}
        <div className="bg-white/20 rounded-lg p-4 mb-4">
          <div className="text-center">
            <div className="text-sm opacity-90">Limited Time Offer!</div>
            <div className="text-2xl font-bold">$7/year</div>
            <div className="text-sm opacity-75 line-through">$10/year</div>
            <div className="text-xs mt-1">
              Sale ends in: <span className="font-bold" data-testid="sale-timer">{formatTime(saleTime)}</span>
            </div>
          </div>
        </div>
        
        <Button 
          onClick={onUpgradeClick}
          className="w-full bg-white text-purple-600 hover:bg-gray-50"
          data-testid="button-get-premium"
        >
          Get Premium Now
        </Button>
      </CardContent>
    </Card>
  );
}
