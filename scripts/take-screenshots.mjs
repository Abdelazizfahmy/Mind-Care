/**
 * Screenshot automation script for Mind Care documentation.
 * Logs in and captures all authenticated pages in dark mode.
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMG_DIR = path.resolve(__dirname, '..', 'docs', 'images');

const BASE_URL = 'http://localhost:3100';
const CREDENTIALS = {
  email: 'admin@codebyatta.com',
  password: 'ATTAatta.1',
};

// Pages to screenshot after login
const PAGES = [
  { path: '/', name: 'mindcare_homepage_auth', desc: 'Homepage (authenticated)' },
  { path: '/dashboard', name: 'mindcare_dashboard', desc: 'Dashboard' },
  { path: '/assessments', name: 'mindcare_assessments', desc: 'Assessments' },
  { path: '/journal', name: 'mindcare_journal', desc: 'Journal' },
  { path: '/goals', name: 'mindcare_goals', desc: 'Goals' },
  { path: '/tracking', name: 'mindcare_tracking', desc: 'Tracking' },
  { path: '/pharmacology', name: 'mindcare_pharmacology', desc: 'Pharmacology' },
  { path: '/profile', name: 'mindcare_profile', desc: 'Profile' },
  { path: '/admin', name: 'mindcare_admin', desc: 'Admin Panel' },
];

async function main() {
  console.log('🚀 Launching browser...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
  });
  const page = await context.newPage();

  // Step 1: Login
  console.log('🔑 Logging in...');
  await page.goto(`${BASE_URL}/auth/login`, { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(2000);

  // Fill email
  const emailInput = page.getByLabel(/email/i).first();
  if (await emailInput.isVisible()) {
    await emailInput.fill(CREDENTIALS.email);
  } else {
    // Try placeholder-based selector
    await page.locator('input[type="email"], input[name="email"], input[placeholder*="email" i]').first().fill(CREDENTIALS.email);
  }

  // Fill password
  const passwordInput = page.getByLabel(/password/i).first();
  if (await passwordInput.isVisible()) {
    await passwordInput.fill(CREDENTIALS.password);
  } else {
    await page.locator('input[type="password"], input[name="password"]').first().fill(CREDENTIALS.password);
  }

  // Click sign in
  const signInBtn = page.getByRole('button', { name: /sign in/i });
  if (await signInBtn.isVisible()) {
    await signInBtn.click();
  } else {
    await page.locator('button[type="submit"]').first().click();
  }

  // Wait for navigation after login
  await page.waitForTimeout(4000);
  console.log(`   ✅ Current URL after login: ${page.url()}`);

  // Take login success screenshot
  await page.screenshot({ path: path.join(IMG_DIR, 'mindcare_post_login.png'), fullPage: false });
  console.log(`   📸 Saved: mindcare_post_login.png`);

  // Step 2: Navigate to each page and take screenshot
  for (const pg of PAGES) {
    const url = `${BASE_URL}${pg.path}`;
    console.log(`\n📄 Navigating to ${pg.desc} (${url})...`);
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(2500);

      const currentUrl = page.url();
      console.log(`   Current URL: ${currentUrl}`);

      // Check if redirected to login (means page requires different auth or doesn't exist)
      if (currentUrl.includes('/auth/login')) {
        console.log(`   ⚠️ Redirected to login, skipping ${pg.desc}`);
        continue;
      }

      // Take viewport screenshot
      await page.screenshot({
        path: path.join(IMG_DIR, `${pg.name}.png`),
        fullPage: false,
      });
      console.log(`   📸 Saved: ${pg.name}.png`);

      // Also take full page screenshot for longer pages
      const bodyHeight = await page.evaluate(() => document.body.scrollHeight);
      if (bodyHeight > 1000) {
        await page.screenshot({
          path: path.join(IMG_DIR, `${pg.name}_full.png`),
          fullPage: true,
        });
        console.log(`   📸 Saved: ${pg.name}_full.png (full page)`);
      }
    } catch (err) {
      console.log(`   ❌ Error on ${pg.desc}: ${err.message}`);
    }
  }

  // Step 3: Open sidebar and screenshot
  console.log('\n📄 Taking sidebar screenshot...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(2000);
  try {
    const menuBtn = page.getByRole('button', { name: /menu/i }).first();
    if (await menuBtn.isVisible()) {
      await menuBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({
        path: path.join(IMG_DIR, 'mindcare_sidebar_auth.png'),
        fullPage: false,
      });
      console.log(`   📸 Saved: mindcare_sidebar_auth.png`);
    }
  } catch (err) {
    console.log(`   ⚠️ Could not capture sidebar: ${err.message}`);
  }

  await browser.close();
  console.log('\n✅ All screenshots complete!');

  // List all captured images
  const fs = await import('fs');
  const files = fs.readdirSync(IMG_DIR).filter(f => f.endsWith('.png'));
  console.log(`\n📁 Images in docs/images/ (${files.length} files):`);
  files.forEach(f => console.log(`   - ${f}`));
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
