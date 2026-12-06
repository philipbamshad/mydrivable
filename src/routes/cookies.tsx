import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection, SupportLink, legalHead } from "@/components/marketing/LegalPage";
import { Button } from "@/components/ui/button";
import { openCookiePreferences } from "@/components/CookieConsent";

export const Route = createFileRoute("/cookies")({
  head: () =>
    legalHead("/cookies", "Cookie Policy · Drivable", "Which cookies and browser storage Drivable uses and how to control them."),
  component: CookiesPage,
});

function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy" updated="December 6, 2026">
      <LegalSection heading="Essential cookies">
        <p>
          These keep you signed in, remember your study progress and theme, and let our payment provider (Stripe) process
          checkout securely. First-party storage also remembers UTM campaign parameters from your landing page so we can attribute a later signup. Meta click identifiers are stored only with Marketing permission. The Service cannot work without essential storage, so it is always on.
        </p>
      </LegalSection>
      <LegalSection heading="Analytics cookies">
        <p>We do not currently use analytics cookies. If we add them, they will only run after you opt in.</p>
      </LegalSection>
      <LegalSection heading="Marketing cookies">
        <p>Only after you accept Marketing cookies, Meta Pixel loads and our server may send a matching Conversions API copy for advertising measurement. These report page visits, demo page views, account sign-ups and confirmed Pro Pass purchases; browser and server signup copies share one event ID so Meta counts them once. No emails, names, phone numbers, ages or other personal details are sent. Meta may use cookies such as _fbp and _fbc to measure advertising. Rejecting or withdrawing Marketing permission stops future browser and server events; your browser’s Global Privacy Control signal also blocks them. We do not enable automatic form-data collection.</p>
      </LegalSection>
      <LegalSection heading="Your choices">
        <p>You can change your choice at any time.</p>
        <Button variant="outline" onClick={openCookiePreferences}>Cookie preferences</Button>
      </LegalSection>
      <LegalSection heading="Contact">
        <p>Questions? Email <SupportLink />.</p>
      </LegalSection>
    </LegalPage>
  );
}
