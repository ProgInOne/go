import { createFileRoute } from '@tanstack/react-router';
import { DashboardScreen } from '@proginone/web-kit/screens/dashboard';
import { dashboardBeforeLoad } from '@proginone/web-kit/screens/route-options';

export const Route = createFileRoute('/')({
  beforeLoad: dashboardBeforeLoad,
  component: DashboardScreen,
});
