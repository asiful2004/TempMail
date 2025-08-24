import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PremiumModal({ isOpen, onClose }: PremiumModalProps) {
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "yearly">("yearly");

  const createPaymentMutation = useMutation({
    mutationFn: async () => {
      const amount = selectedPlan === "yearly" ? 7 : 1;
      const response = await apiRequest("POST", "/api/payments/create", {
        planType: selectedPlan,
        amount
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Redirecting to payment",
        description: data.message,
      });
      // In a real implementation, you would redirect to the payment URL
      console.log("Payment URL:", data.paymentUrl);
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Payment Error",
        description: error.message || "Failed to initiate payment",
        variant: "destructive",
      });
    }
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Choose Your Plan</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mb-6">
          {/* Monthly Plan */}
          <Card 
            className={`cursor-pointer transition-colors ${
              selectedPlan === "monthly" ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : ""
            }`}
            onClick={() => setSelectedPlan("monthly")}
            data-testid="plan-monthly"
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">Monthly</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Billed monthly</p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-gray-900 dark:text-white">$1</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">per month</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Yearly Plan with Discount */}
          <Card 
            className={`cursor-pointer transition-colors relative ${
              selectedPlan === "yearly" ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20" : ""
            }`}
            onClick={() => setSelectedPlan("yearly")}
            data-testid="plan-yearly"
          >
            <div className="absolute -top-2 left-4">
              <Badge className="bg-purple-500 text-white">
                30% OFF
              </Badge>
            </div>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">Yearly</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Best value</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500 dark:text-gray-400 line-through">$10</span>
                    <span className="text-lg font-bold text-purple-600">$7</span>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">per year</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payment Button */}
        <Button 
          onClick={() => createPaymentMutation.mutate()}
          className="w-full mb-4" 
          disabled={createPaymentMutation.isPending}
          data-testid="button-continue-payment"
        >
          {createPaymentMutation.isPending ? "Processing..." : "Continue with UddoktaPay"}
        </Button>

        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          Secure payment powered by UddoktaPay. Cancel anytime.
        </p>
      </DialogContent>
    </Dialog>
  );
}
