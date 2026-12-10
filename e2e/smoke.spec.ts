import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 첫 수업 시작 안내가 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("바둑 첫걸음");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "바둑을 처음 배우시나요?"
  );
  await expect(page.getByRole("button", { name: "수업 시작하기" })).toBeVisible();
});
