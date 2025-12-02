import { existsSync, mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import _ from "lodash";
import TurndownService from "turndown";
import connectBrowser from "./lib/browser";
import ask from "./lib/openai";
import { testPhrases } from "./testPhrases";

const turndownService = new TurndownService();

function semiRadomTime(base: number) {
  return base + Math.floor(Math.random() * base);
}

export default async function getExamples() {
  const { page } = await connectBrowser();

  for (const { phrases } of testPhrases) {
    for (const phrase of phrases) {
      console.log(`Generating examples for phrase: ${phrase}`);

      ChatGPT: {
        await page.goto("https://chatgpt.com/");

        await page.waitForTimeout(semiRadomTime(3000));

        await page.fill(
          'div[contenteditable="true"][data-virtualkeyboard="true"]',
          phrase,
        );

        await page.waitForTimeout(semiRadomTime(5000));

        await page.click("button#composer-submit-button");

        await page.waitForTimeout(semiRadomTime(10 * 1000));

        await page
          .locator('button[data-testid="copy-turn-action-button"]')
          .filter({ visible: true })
          .nth(1)
          .click();

        await page.waitForTimeout(semiRadomTime(5000));

        const handle = await page.evaluateHandle(() =>
          navigator.clipboard.readText(),
        );
        const clipboardContent = await handle.jsonValue();

        if (!existsSync(`examples/${phrase}`)) {
          mkdirSync(`examples/${phrase}`);
        }

        await writeFile(`examples/${phrase}/chat_gpt.md`, clipboardContent);
      }

      Copilot: {
        await page.goto("https://copilot.microsoft.com/");

        await page.waitForTimeout(semiRadomTime(3000));

        await page.fill("textarea#userInput", phrase);

        await page.waitForTimeout(semiRadomTime(5000));

        await page.click('button[aria-label="Submit message"]');

        await page.waitForTimeout(semiRadomTime(10 * 1000));

        await page
          .locator('button[aria-label="Copy message"]')
          .filter({ visible: true })
          .first()
          .click();

        await page.waitForTimeout(semiRadomTime(5000));

        const handle = await page.evaluateHandle(() =>
          navigator.clipboard.readText(),
        );
        const clipboardContent = await handle.jsonValue();

        if (!existsSync(`examples/${phrase}`)) {
          mkdirSync(`examples/${phrase}`);
        }

        await writeFile(`examples/${phrase}/bing_copilot.md`, clipboardContent);
      }

      Bing: {
        const bingSearchUrl = new URL("https://www.bing.com/search");
        bingSearchUrl.searchParams.set("q", phrase);
        await page.goto(bingSearchUrl.toString());

        await page.waitForTimeout(semiRadomTime(5000));

        const r = await page.evaluate(() => {
          return Array.from(
            document.querySelectorAll<HTMLAnchorElement>("#b_results a"),
          )
            .map((a) => a.href.trim())
            .filter(Boolean);
        });

        const results = r
          .filter((href) => !/^https?:\/\/([a-z]*\.)?bing\./.exec(href))
          .filter(Boolean)
          .filter((u) => u.startsWith("http"));

        if (!existsSync(`examples/${phrase}`)) {
          mkdirSync(`examples/${phrase}`);
        }

        console.log(results);
        await writeFile(
          `examples/${phrase}/bing.json`,
          JSON.stringify(_.uniq(results), null, 2),
        );
      }

      Google: {
        const googleSearchUrl = new URL(
          "https://www.google.co.uk/search?gl=gb&hl=en&gws_rd=cr&pws=0&sei=-dDnaMD2FZyFxc8P2d-T8Qw",
        );
        googleSearchUrl.searchParams.set("q", phrase);
        await page.goto(googleSearchUrl.toString());

        await page.waitForTimeout(semiRadomTime(5000));

        const results = await page.evaluate(() => {
          return Array.from(
            document.querySelectorAll<HTMLAnchorElement>("#search a"),
          )
            .filter((a) => !/^https?:\/\/([a-z]*\.)?google\./.exec(a.href))
            .map((a) => a.href.trim())
            .filter(Boolean);
        });

        const aioHTML = await page.evaluate(
          () => document.querySelector("#m-x-content")?.innerHTML,
        );

        if (!existsSync(`examples/${phrase}`)) {
          mkdirSync(`examples/${phrase}`);
        }

        await writeFile(
          `examples/${phrase}/google.json`,
          JSON.stringify(_.uniq(results), null, 2),
        );

        if (aioHTML) {
          const aioMd = turndownService.turndown(aioHTML);

          await writeFile(`examples/${phrase}/ai_overview.md`, aioMd);
        }

        await page.waitForTimeout(semiRadomTime(15000));
      }

      OpenAiApi: {
        const { text } = await ask(phrase);

        if (!existsSync(`examples/${phrase}`)) {
          mkdirSync(`examples/${phrase}`);
        }

        await writeFile(`examples/${phrase}/openai_api.md`, text);
      }
    }
  }
}

getExamples().catch(console.error);
