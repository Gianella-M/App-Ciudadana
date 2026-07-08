import React from 'react';
import { Home } from '../pages/Home';

/**
 * Always shows the Home page.
 * Authentication status is handled by the Home component itself.
 */
export const HomeRedirect: React.FC = () => {
  return <Home />;
};
