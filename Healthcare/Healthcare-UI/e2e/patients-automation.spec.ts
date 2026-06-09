import { test, expect } from '@playwright/test';

test.describe('Patient Dashboard UI Automation Flow', () => {
  const mockUserId = '11111111-2222-3333-4444-555555555555';
  
  test.beforeEach(async ({ page }) => {
    // Intercept and mock API requests to isolate the UI tests
    
    // Auth endpoints
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          token: 'mock-jwt-token',
          refreshToken: 'mock-refresh-token',
          requiresMfa: false,
          user: {
            id: mockUserId,
            email: 'patient@example.com',
            firstName: 'Jane',
            lastName: 'Doe',
            userType: 'Patient'
          }
        }),
      });
    });

    // Patient profile endpoints
    await page.route(`**/api/patients/patients/${mockUserId}`, async (route, request) => {
      if (request.method() === 'POST' || request.method() === 'PUT') {
        const body = request.postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(body),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: mockUserId,
            firstName: 'Jane',
            lastName: 'Doe',
            email: 'patient@example.com',
            phone: '555-0199',
            dateOfBirth: '1990-05-15',
            gender: 'Female',
            address: '123 Main St, Seattle, WA',
            medicalHistorySummary: 'Asthma, Penicillin Allergy'
          }),
        });
      }
    });

    // Specialties endpoint
    await page.route('**/api/patients/specialties', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'spec-1', name: 'Cardiology', description: 'Heart and vascular' }
        ]),
      });
    });

    // Doctors endpoint
    await page.route('**/api/patients/doctors*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'doc-1',
            firstName: 'Alice',
            lastName: 'Smith',
            email: 'alice@healthcare.com',
            phone: '555-0101',
            specialtyId: 'spec-1',
            licenseNumber: 'LIC123',
            biography: 'Cardiology specialist',
            consultationFee: 150,
            availabilityJson: '[]'
          }
        ]),
      });
    });

    // Appointments endpoint
    await page.route('**/api/appointments/patient/*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    // Billing endpoint
    await page.route('**/api/billing*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    // Prescriptions endpoint
    await page.route('**/api/prescriptions*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    // Reports endpoint
    await page.route('**/api/reports*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    // Claims endpoint
    await page.route('**/api/claims*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    // Notifications endpoint
    await page.route('**/api/notifications*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });
  });

  test('should successfully login and interact with the patient dashboard', async ({ page }) => {
    // 1. Navigate to the login page
    await page.goto('/login');
    await expect(page).toHaveTitle(/HealthcarePortal/i);

    // 2. Fill login details
    // We target input fields by placeholder or name
    const emailInput = page.locator('hl-input[label="Email Address"] input, input[type="email"]');
    const passwordInput = page.locator('hl-input[label="Password"] input, input[type="password"]');
    const submitBtn = page.locator('hl-button[type="submit"] button, button[type="submit"]');

    await emailInput.fill('patient@example.com');
    await passwordInput.fill('password123');

    // 3. Click Submit
    await Promise.all([
      page.waitForURL('**/patient'),
      submitBtn.click(),
    ]);

    // 4. Verify we are on the patient dashboard
    await expect(page).toHaveURL(/\/patient/);
    await expect(page.locator('.logo span')).toContainText('Healthcare Patient Portal');
    await expect(page.locator('.user-info span:has-text("Hello,")')).toContainText('Hello, Jane Doe');

    // 5. Verify the patient profile shows the mocked details
    await expect(page.locator('text=123 Main St, Seattle, WA')).toBeVisible();
    await expect(page.locator('text=Asthma, Penicillin Allergy')).toBeVisible();

    // 6. Update patient profile and verify changes
    const phoneInput = page.locator('hl-input[label="Phone Number"] input');
    const addressInput = page.locator('hl-input[label="Address"] input');
    const saveBtn = page.locator('hl-button[type="submit"] button:has-text("Save Changes")');

    await phoneInput.clear();
    await phoneInput.fill('555-0222');
    await addressInput.clear();
    await addressInput.fill('456 Oak Rd, Seattle, WA');

    // Submit profile update
    await saveBtn.click();

    // Verify updated values are loaded
    await expect(phoneInput).toHaveValue('555-0222');
    await expect(addressInput).toHaveValue('456 Oak Rd, Seattle, WA');
  });
});
