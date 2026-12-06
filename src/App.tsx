import { AuthProvider } from './auth/AuthProvider';
import { AuthDialog } from './components/AuthDialog';
import { Header } from './components/Header';
import { ProductIntro } from './components/ProductIntro';
import { WorkflowVisualization } from './components/workflow/WorkflowVisualization';
import { ProcessedEmailsSection } from './components/emails/ProcessedEmailsSection';
import { GmailProvider } from './gmail/GmailProvider';
import { LanguageProvider } from './i18n/LanguageProvider';

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <GmailProvider>
        <div
          className="relative min-h-screen overflow-hidden"
          style={{ background: 'radial-gradient(1200px 640px at 50% 0%, #131C3A 0%, #07080A 62%)' }}
        >
          {/* Soft glow behind the hero (the grid pattern was removed). */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[60px] left-1/2 h-[320px] w-[900px] -translate-x-1/2 blur-[12px]"
            style={{ background: 'radial-gradient(closest-side, #4A5CE033, transparent)' }}
          />
          <div className="relative">
            <Header />
            <main>
              <ProductIntro />
              <WorkflowVisualization />
              <ProcessedEmailsSection />
            </main>
          </div>
        </div>
        </GmailProvider>
        <AuthDialog />
      </AuthProvider>
    </LanguageProvider>
  );
}
