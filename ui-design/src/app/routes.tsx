import { createBrowserRouter } from 'react-router';
import { RootLayout } from './components/RootLayout';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { DashboardPage } from './components/DashboardPage';
import { StartPage } from './components/StartPage';
import { DocsPage } from './components/DocsPage';
import { BrandingPage } from './components/BrandingPage';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, Component: LandingPage },
      { path: 'login', Component: LoginPage },
      { path: 'dashboard', Component: DashboardPage },
      { path: 'start', Component: StartPage },
      { path: 'docs', Component: DocsPage },
      { path: 'docs/:slug', Component: DocsPage },
      { path: 'branding', Component: BrandingPage },
    ],
  },
]);
