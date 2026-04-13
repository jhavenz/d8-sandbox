import { Outlet } from 'react-router';

export function RootLayout() {
  return (
    <div className="min-h-screen bg-d8-bg bg-noise text-d8-text font-sans">
      <Outlet />
    </div>
  );
}
