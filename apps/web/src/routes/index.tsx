import { createFileRoute } from '@tanstack/react-router';
import { dashboardBeforeLoad, DashboardScreen } from '@proginone/web-kit/screens/dashboard';

export const Route = createFileRoute('/')({
  beforeLoad: dashboardBeforeLoad,
  component: DashboardScreen,
});
