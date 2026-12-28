import assert from 'node:assert';
import fs from 'node:fs';

console.log('--- Running TDD Gate: Home Navigation & CDSS Placement ---');

// Read source files
const appTsx = fs.readFileSync('./src/App.tsx', 'utf8');
const navDrawerTsx = fs.readFileSync('./src/components/layout/NavigationDrawer.tsx', 'utf8');
const detailViewTsx = fs.readFileSync('./src/components/detail/ExerciseDetailView.tsx', 'utf8');
const bedsideBannerTsx = fs.readFileSync('./src/components/detail/BedsideTriageBanner.tsx', 'utf8');

// Test 1: App.tsx must have an ErrorBoundary protecting the view tree
assert.ok(
  appTsx.includes('ErrorBoundary'),
  'FAIL: App.tsx must wrap content with an ErrorBoundary to prevent black screen crashes'
);
console.log('✓ 1. App.tsx includes ErrorBoundary');

// Test 2: App.tsx 404 return link must use hash #/ or Link href="/"
assert.ok(
  !appTsx.includes('href="/"'),
  'FAIL: App.tsx must not have bare href="/" link which breaks on file:// and static hosts; use href="#/" or Link'
);
console.log('✓ 2. App.tsx 404 link uses safe hash navigation');

// Test 3: NavigationDrawer nav-home link must prevent default or cleanly navigate
const navHomeMatch = navDrawerTsx.match(/data-testid="nav-home"[\s\S]*?onClick=\{([\s\S]*?)\}/);
assert.ok(navHomeMatch, 'FAIL: NavigationDrawer must have data-testid="nav-home"');
assert.ok(
  navDrawerTsx.includes('e.preventDefault()') || navDrawerTsx.includes('preventDefault'),
  'FAIL: NavigationDrawer handleNavClick must prevent default browser link jumps to avoid race conditions'
);
console.log('✓ 3. NavigationDrawer nav-home prevents default jump race condition');

// Test 4: BedsideTriageBanner in ExerciseDetailView must NOT be placed before the main grid
const gridIndex = detailViewTsx.indexOf('grid grid-cols-1 lg:grid-cols-12');
const bannerIndex = detailViewTsx.indexOf('<BedsideTriageBanner');
assert.ok(gridIndex !== -1, 'FAIL: ExerciseDetailView must contain main grid');
assert.ok(bannerIndex !== -1, 'FAIL: ExerciseDetailView must contain BedsideTriageBanner');
assert.ok(
  bannerIndex > gridIndex,
  'FAIL: BedsideTriageBanner must be positioned lower down inside the main content sections, NOT above the main grid'
);
console.log('✓ 4. BedsideTriageBanner is positioned lower down after the main grid header');

// Test 5: BedsideTriageBanner title wrapper must have min-w-0 flex-1 to prevent squished character wrapping
assert.ok(
  bedsideBannerTsx.includes('min-w-0') && bedsideBannerTsx.includes('flex-1'),
  'FAIL: BedsideTriageBanner title container must have min-w-0 and flex-1 to prevent vertical text squishing'
);
console.log('✓ 5. BedsideTriageBanner title container has min-w-0 and flex-1');

console.log('--- ALL TDD ASSERTIONS PASSED ---');
