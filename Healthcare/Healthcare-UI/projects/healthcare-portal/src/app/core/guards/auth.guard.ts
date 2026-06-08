import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    const expectedRoles = route.data['roles'] as string[];
    if (expectedRoles && expectedRoles.length > 0) {
      const userRole = authService.userRole();
      if (!userRole || !expectedRoles.includes(userRole)) {
        router.navigate(['/']); // Redirect to home if unauthorized
        return false;
      }
    }
    return true;
  }

  // Redirect to login
  router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
  return false;
};
