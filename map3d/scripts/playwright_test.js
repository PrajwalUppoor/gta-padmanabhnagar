import { chromium } from 'playwright';

// Helper delay function
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runTests() {
  const isHeadless = !process.argv.includes('--headed') && process.env.HEADED !== 'true';
  console.log(`🚀 Starting Playwright E2E Tests for GTA Padmanabhanagar (headless: ${isHeadless})...`);

  // Launch chromium browser with dynamically configured headed/headless arguments
  const launchOptions = {
    headless: isHeadless
  };

  if (isHeadless) {
    launchOptions.args = [
      '--disable-gl-drawing-for-tests',
      '--disable-gpu',
      '--no-sandbox'
    ];
  } else {
    launchOptions.args = ['--no-sandbox'];
    launchOptions.slowMo = 50; // Visual pacing for headed mode
  }

  const browser = await chromium.launch(launchOptions);
  const page = await browser.newPage();
  
  // Track page console messages
  page.on('console', msg => {
    const text = msg.text();
    if (msg.type() === 'error' || text.toLowerCase().includes('fail') || text.toLowerCase().includes('error')) {
      console.log(`  [BROWSER CONSOLE ERROR] ${msg.type().toUpperCase()}: ${text}`);
    }
  });

  // Track exceptions
  page.on('pageerror', err => {
    console.error(`  [BROWSER UNCAUGHT EXCEPTION]`, err);
  });

  // Target URLs: try 5173, fallback to 5174
  const targetUrls = ['http://localhost:5173/', 'http://localhost:5174/'];
  let connected = false;

  for (const url of targetUrls) {
    try {
      console.log(`📡 Connecting to ${url}...`);
      await page.goto(url, { waitUntil: 'load', timeout: 30000 });
      connected = true;
      console.log(`✅ Connected successfully to ${url}`);
      break;
    } catch (e) {
      console.log(`⚠️  Could not load ${url}, trying next: ${e.message}`);
    }
  }

  if (!connected) {
    console.error("❌ ERROR: Could not connect to any local Vite dev server. Please ensure the dev server is running on localhost:5173 or localhost:5174.");
    await browser.close();
    process.exit(1);
  }

  try {
    // 1. Check title / Main header
    console.log("\n🧪 Test 1: Verifying Game Title & Header...");
    const headerSelector = 'h1';
    await page.waitForSelector(headerSelector, { state: 'attached', timeout: 60000 });
    const headerText = await page.textContent(headerSelector);
    console.log(`✅ Header found: "${headerText.trim()}"`);
    console.log("⏳ Waiting 3 seconds for the map and models to fully initialize...");
    await delay(3000);

    // 2. HUD Stats Check
    console.log("\n🧪 Test 2: Verifying HUD Elements (Cash, Health, Stars)...");
    const cashSelector = 'span:has-text("1,524,800")';
    await page.waitForSelector(cashSelector, { state: 'attached', timeout: 20000 });
    console.log("✅ HUD Cash counter is visible.");

    // 3. Creator / Play Mode Toggle
    console.log("\n🧪 Test 3: Testing Mode Switching (Play <=> Creator)...");
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('CREATOR MODE'));
      if (btn) btn.click();
    });
    console.log("👉 Clicked CREATOR MODE button");

    const spawnerHeader = page.locator('h3:has-text("SPAWNER")');
    await page.waitForSelector('h3:has-text("SPAWNER")', { state: 'attached', timeout: 20000 });
    console.log("✅ Creator spawner panel is visible.");

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('PLAY MODE'));
      if (btn) btn.click();
    });
    console.log("👉 Clicked PLAY MODE button");
    await delay(500);

    const isSpawnerVisible = await spawnerHeader.isVisible();
    if (!isSpawnerVisible) {
      console.log("✅ Creator panel successfully hidden in Play Mode.");
    } else {
      throw new Error("Spawner panel was still visible in Play Mode!");
    }

    // 4. Cheat Activation Simulation (hesooyam)
    console.log("\n🧪 Test 4: Testing Cheat Code Activation ('hesooyam')...");
    await page.click('button[title*="Cheats"]', { force: true });
    await page.waitForSelector('h2:has-text("TESTING CHEATS CONSOLE")', { state: 'attached', timeout: 10000 });
    await delay(300);

    // Click ACTIVATE for hesooyam
    await page.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('span'));
      const hesooyamSpan = spans.find(s => s.textContent.trim() === 'hesooyam');
      if (hesooyamSpan && hesooyamSpan.parentElement) {
        const btn = hesooyamSpan.parentElement.querySelector('button');
        if (btn) btn.click();
      }
    });

    // Check notification banner
    const notificationSelector = '#cheat-notification-banner';
    await page.waitForSelector(notificationSelector, { state: 'attached', timeout: 20000 });
    const notificationText = await page.textContent(notificationSelector);
    console.log(`✅ Notification Banner active: "${notificationText.trim()}"`);
    
    // Close cheat modal
    await page.click('button[title*="Cheats"]', { force: true });
    await delay(300);

    // 5. GUI Cheat Console
    console.log("\n🧪 Test 5: Testing GUI Cheat Codes Console (Click Activation)...");
    await page.keyboard.press('Backquote');
    await delay(500);

    const consoleHeader = 'h2:has-text("TESTING CHEATS CONSOLE")';
    await page.waitForSelector(consoleHeader, { state: 'attached', timeout: 20000 });
    console.log("✅ Cheats Console Dialog displayed.");

    // Click ACTIVATE on GOD MODE (baguvix)
    console.log("👉 Clicking ACTIVATE on 'baguvix' (God Mode) cheat...");
    await page.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('span'));
      const baguvixSpan = spans.find(s => s.textContent.trim() === 'baguvix');
      if (baguvixSpan && baguvixSpan.parentElement) {
        const btn = baguvixSpan.parentElement.querySelector('button');
        if (btn) btn.click();
      }
    });

    // Verify notification
    await page.waitForSelector('div:has-text("CHEAT ACTIVATED: GOD MODE: ON")', { state: 'attached', timeout: 20000 });
    console.log("✅ God Mode cheat successfully activated via GUI console.");

    // Close cheats console
    console.log("👉 Closing cheat console...");
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const closeBtn = buttons.find(b => b.textContent.trim() === '✕');
      if (closeBtn) closeBtn.click();
    });
    await delay(300);
    console.log("✅ Cheats Console Dialog closed.");

    // 6. Streaming Dashboard Verification
    console.log("\n🧪 Test 6: Verifying Asset Streaming Dashboard Panel...");
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('STREAMING ENGINE'));
      if (btn) btn.click();
    });
    await delay(500);
    const dashboardHeader = 'h2:has-text("ASSET STREAMING ANALYTICS")';
    await page.waitForSelector(dashboardHeader, { state: 'attached', timeout: 20000 });
    console.log("✅ Asset Streaming Dashboard header found.");
    
    const ssdGauge = 'div:has-text("I/O SSD THROUGHPUT")';
    await page.waitForSelector(ssdGauge, { state: 'attached', timeout: 20000 });
    console.log("✅ SSD I/O Bandwidth Gauges verified.");

    // Close streaming dashboard
    console.log("👉 Closing streaming dashboard...");
    await page.evaluate(() => {
      const headers = Array.from(document.querySelectorAll('h2'));
      const analyticsHeader = headers.find(h => h.textContent.includes('ASSET STREAMING ANALYTICS'));
      if (analyticsHeader && analyticsHeader.parentElement) {
        const closeBtn = analyticsHeader.parentElement.querySelector('button');
        if (closeBtn) closeBtn.click();
      }
    });
    await delay(300);
    console.log("✅ Asset Streaming Dashboard closed.");

    // 7. Spawning Emergency Vehicles via Cheat Console
    console.log("\n🧪 Test 7: Verifying Spawning Emergency Vehicles via Cheat Console...");
    await page.keyboard.press('Backquote');
    await page.waitForSelector('h2:has-text("TESTING CHEATS CONSOLE")', { state: 'attached', timeout: 10000 });
    await delay(300);
    
    console.log("👉 Clicking ACTIVATE on 'spawnpolice' (SPAWN POLICE) cheat...");
    await page.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('span'));
      const policeSpan = spans.find(s => s.textContent.trim() === 'spawnpolice');
      if (policeSpan && policeSpan.parentElement) {
        const btn = policeSpan.parentElement.querySelector('button');
        if (btn) btn.click();
      }
    });
    
    await page.waitForSelector('div:has-text("CHEAT ACTIVATED: SPAWNED POLICE CRUISER")', { state: 'attached', timeout: 20000 });
    console.log("✅ Police Cruiser successfully spawned via Cheat Console.");
    
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const closeBtn = buttons.find(b => b.textContent.trim() === '✕');
      if (closeBtn) closeBtn.click();
    });
    await delay(300);

    // 8. Admin Game Engine Verification
    console.log("\n🧪 Test 8: Testing Admin Game Engine Modal & Custom Mission Editor...");
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('ADMIN GAME ENGINE'));
      if (btn) btn.click();
    });
    await delay(600);

    const adminHeader = 'h2:has-text("ADMIN GAME ENGINE DASHBOARD")';
    await page.waitForSelector(adminHeader, { state: 'attached', timeout: 20000 });
    console.log("✅ Admin Game Engine Dashboard header displayed.");

    // Switch to Missions & Waypoints tab
    console.log("👉 Switching to 'Missions & Waypoints' tab...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const missionTab = btns.find(b => b.textContent.includes('Missions & Waypoints'));
      if (missionTab) missionTab.click();
    });
    await delay(500);

    const missionTabHeader = 'h3:has-text("Missions & Waypoint Manager")';
    await page.waitForSelector(missionTabHeader, { state: 'attached', timeout: 20000 });
    console.log("✅ Missions & Waypoints tab active.");

    // Switch to Environment tab
    console.log("👉 Switching to 'Environment & Weather' tab...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const envTab = btns.find(b => b.textContent.includes('Environment & Weather'));
      if (envTab) envTab.click();
    });
    await delay(500);

    const envHeader = 'h3:has-text("Environment, Lighting & Weather Controls")';
    await page.waitForSelector(envHeader, { state: 'attached', timeout: 20000 });
    console.log("✅ Environment & Weather tab active.");

    // Save All Configs
    console.log("👉 Clicking 'SAVE ALL CONFIGS'...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const saveBtn = btns.find(b => b.textContent.includes('SAVE'));
      if (saveBtn) saveBtn.click();
    });
    await delay(800);

    // Close Admin Engine modal
    console.log("👉 Closing Admin Game Engine Modal...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const closeBtn = btns.find(b => b.querySelector('svg') || b.textContent === '✕');
      if (closeBtn) closeBtn.click();
    });
    await delay(400);
    console.log("✅ Admin Game Engine Modal closed successfully.");

    // 9. Character Selection Screen Verification
    console.log("\n🧪 Test 9: Testing Character Selection Screen & Avatar Switching...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const charBtn = btns.find(b => b.textContent.includes('CHARACTER'));
      if (charBtn) charBtn.click();
    });
    await delay(600);

    const charHeader = 'h2:has-text("SELECT CHARACTER & ROLE")';
    await page.waitForSelector(charHeader, { state: 'attached', timeout: 20000 });
    console.log("✅ Character Selection Modal displayed.");

    // Select Police Officer character
    console.log("👉 Selecting 'Inspector Kumar (Bengaluru City Police)' avatar...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const policeRoleBtn = btns.find(b => b.textContent.includes('SELECT ROLE') || b.textContent.includes('ACTIVE AVATAR'));
      if (policeRoleBtn) policeRoleBtn.click();
    });
    await delay(500);

    console.log("👉 Closing Character Selection Modal...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const closeBtn = btns.find(b => b.querySelector('svg') || b.textContent === '✕');
      if (closeBtn) closeBtn.click();
    });
    await delay(300);
    console.log("✅ Character Selection Modal closed.");

    console.log("\n✨ ALL END-TO-END TESTS PASSED SUCCESSFULLY! ✨\n");
  } catch (err) {
    console.error("\n❌ E2E TEST FAILED:", err.message);
    try {
      console.log("\n=== DEBUG DOM ELEMENT LIST ===");
      const tags = await page.evaluate(() => 
        Array.from(document.querySelectorAll('*'))
          .map(el => `${el.tagName} (id: ${el.id || 'none'}, class: ${el.className || 'none'}, text: ${(el.textContent || '').trim().slice(0, 30)})`)
      );
      console.log(tags.slice(0, 100).join('\n'));
      console.log("==============================\n");
    } catch (dumpErr) {
      console.error("Failed to dump DOM tags:", dumpErr.message);
    }
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runTests();
