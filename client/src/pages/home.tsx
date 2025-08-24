import { useState, useEffect } from "react";
import { Header } from "@/components/header";
import { EmailGenerator } from "@/components/email-generator";
import { EmailInbox } from "@/components/email-inbox";
import { PremiumUpsell } from "@/components/premium-upsell";
import { StatsCard } from "@/components/stats-card";
import { PremiumModal } from "@/components/modals/premium-modal";
import { AdModal } from "@/components/modals/ad-modal";
import { RestoreSessionModal } from "@/components/modals/restore-session-modal";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";

export default function Home() {
  const { user } = useAuth();
  const [currentTempEmail, setCurrentTempEmail] = useState<any>(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [showAdModal, setShowAdModal] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);

  // Get active temp emails
  const { data: activeEmails, refetch: refetchActiveEmails } = useQuery({
    queryKey: ['/api/temp-emails/active'],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Get emails for current temp email
  const { data: emails, refetch: refetchEmails } = useQuery({
    queryKey: ['/api/emails', currentTempEmail?.id],
    enabled: !!currentTempEmail?.id,
    refetchInterval: 15000, // Refetch every 15 seconds
  });

  useEffect(() => {
    if (activeEmails && Array.isArray(activeEmails) && activeEmails.length > 0) {
      setCurrentTempEmail(activeEmails[0]);
    }
  }, [activeEmails]);

  // Check for session restoration on mount
  useEffect(() => {
    const hasSession = localStorage.getItem('temp-email-session');
    if (hasSession && Math.random() > 0.7) { // 30% chance to show restore modal
      setShowRestoreModal(true);
    }
  }, []);

  const handleEmailGenerated = (newEmail: any) => {
    setCurrentTempEmail(newEmail);
    refetchActiveEmails();
    localStorage.setItem('temp-email-session', JSON.stringify(newEmail));
  };

  const handleEmailExtended = () => {
    refetchActiveEmails();
  };

  const handleRestoreSession = () => {
    const sessionData = localStorage.getItem('temp-email-session');
    if (sessionData) {
      const parsedData = JSON.parse(sessionData);
      setCurrentTempEmail(parsedData);
    }
    setShowRestoreModal(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <Header onUpgradeClick={() => setShowPremiumModal(true)} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Get Temporary Email Address Instantly
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Protect your privacy with disposable email addresses. No registration required for basic use.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Email Generator Section */}
          <div className="lg:col-span-2">
            <EmailGenerator 
              currentTempEmail={currentTempEmail}
              onEmailGenerated={handleEmailGenerated}
              onEmailExtended={handleEmailExtended}
              onWatchAd={() => setShowAdModal(true)}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {!user?.isPremium && (
              <PremiumUpsell onUpgradeClick={() => setShowPremiumModal(true)} />
            )}
            <StatsCard />
          </div>
        </div>

        {/* Email Inbox */}
        {currentTempEmail && (
          <div className="mt-8">
            <EmailInbox 
              tempEmail={currentTempEmail}
              emails={Array.isArray(emails) ? emails : []}
              onRefresh={refetchEmails}
            />
          </div>
        )}
      </main>

      {/* Modals */}
      <PremiumModal 
        isOpen={showPremiumModal} 
        onClose={() => setShowPremiumModal(false)} 
      />
      
      <AdModal 
        isOpen={showAdModal} 
        onClose={() => setShowAdModal(false)}
        tempEmailId={currentTempEmail?.id}
        onAdWatched={handleEmailExtended}
      />
      
      <RestoreSessionModal
        isOpen={showRestoreModal}
        onClose={() => setShowRestoreModal(false)}
        onRestore={handleRestoreSession}
      />
    </div>
  );
}
