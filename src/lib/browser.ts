import { exec } from "node:child_process";
import { env } from "@/env";
import { chromium } from "playwright";

const commands = {
  kill: {
    windows: "taskkill /IM chrome.exe /F /T",
    macos: "killall 'Google Chrome'",
  },
  start: {
    windows: `start chrome --remote-debugging-port=${env.CHROME_DEBUG_PORT} --user-data-dir="${env.CHROME_PROFILE}"`,
    macos: `open -na "Google Chrome" --args --remote-debugging-port=${env.CHROME_DEBUG_PORT} --user-data-dir="${env.CHROME_PROFILE}"`,
  },
};

let platform: "windows" | "macos";

switch (process.platform) {
  case "win32":
    platform = "windows";
    break;
  case "darwin":
    platform = "macos";
    break;
  default:
    throw new Error("Unsupported platform");
}

export default async function connectBrowser() {
  let browser = await connectChromium().catch(() => null);

  if (!browser) await restartBrowser();
  browser = await connectChromium();

  const context = browser.contexts()[0];

  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  const page = await context.newPage();
  await page.setViewportSize({ width: 1440, height: 750 });

  const closePage = page.close.bind(page);

  page.close = async () => {
    await closePage();
    await browser.close();
  };

  return { page, context, browser };
}

export async function restartBrowser() {
  await new Promise((resolve) =>
    exec(
      commands.kill[platform],
      {
        windowsHide: true,
      },
      (_, stdout) => resolve(stdout),
    ),
  );
  await new Promise((resolve) => setTimeout(resolve, 5 * 1000));
  exec(commands.start[platform], {
    windowsHide: true,
  });

  let browser = await connectChromium().catch(() => null);

  while (!browser) {
    console.log("Waiting for Chrome to start...");
    await new Promise((resolve) => setTimeout(resolve, 1000));
    browser = await connectChromium().catch(() => null);
  }

  await browser.close();
}

async function connectChromium() {
  return chromium.connectOverCDP(`http://127.0.0.1:${env.CHROME_DEBUG_PORT}`);
}
