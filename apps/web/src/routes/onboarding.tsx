import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { OnboardingScreen, validateOnboardingSearch } from '@proginone/web-kit/screens/onboarding';

export const Route = createFileRoute('/onboarding')({
  validateSearch: validateOnboardingSearch,
  component: function OnboardingPage() {
    const navigate = useNavigate();
    return (
      <OnboardingScreen
        step={Route.useSearch().step}
        onStepChange={(step) => {
          void navigate({ to: '/onboarding', search: { step } });
        }}
      />
    );
  },
});
