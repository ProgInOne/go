import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { OnboardingScreen } from '@proginone/web-kit/screens/onboarding';
import { validateOnboardingSearch } from '@proginone/web-kit/screens/route-options';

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
