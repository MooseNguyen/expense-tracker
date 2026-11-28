import { expect, test } from "@playwright/test";

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("redirects protected pages to the login screen", async ({ page }) => {
    await page.goto("/transactions");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("button", { name: "Tiếp tục với Google" })).toBeVisible();
  });
});

test.describe("signed in", () => {
  test("shows empty states for a new user", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Chưa có khoản chi nào trong tháng")).toBeVisible();
    await expect(page.getByText("Chưa đặt ngân sách")).toBeVisible();
  });

  test("adds, edits and deletes an expense", async ({ page }) => {
    await page.goto("/transactions");
    await expect(page.getByText("Chưa có giao dịch trong tháng này")).toBeVisible();

    // Add
    await page.getByRole("button", { name: "Thêm giao dịch" }).click();
    const sheet = page.getByRole("dialog", { name: "Thêm giao dịch" });
    await sheet.getByLabel("Số tiền").fill("45000");
    await expect(sheet.getByLabel("Số tiền")).toHaveValue("45.000");
    await sheet.getByText("Ăn uống", { exact: true }).click();
    await sheet.getByLabel("Ghi chú").fill("Bún chả");
    await sheet.getByRole("button", { name: "Thêm giao dịch" }).click();

    await expect(page.getByText("Đã thêm giao dịch.")).toBeVisible();
    const row = page.getByRole("button", { name: /Ăn uống.*Bún chả/ });
    await expect(row).toContainText("45.000");

    // Edit
    await row.click();
    const editSheet = page.getByRole("dialog", { name: "Sửa giao dịch" });
    await editSheet.getByLabel("Số tiền").fill("50000");
    await editSheet.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Đã cập nhật giao dịch.")).toBeVisible();
    await expect(page.getByRole("button", { name: /Ăn uống.*Bún chả/ })).toContainText(
      "50.000",
    );

    // Delete (with confirmation)
    await page.getByRole("button", { name: /Ăn uống.*Bún chả/ }).click();
    await page.getByRole("button", { name: "Xoá giao dịch" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Xoá" }).click();
    await expect(page.getByText("Đã xoá giao dịch.")).toBeVisible();
    await expect(page.getByText("Chưa có giao dịch trong tháng này")).toBeVisible();
  });

  test("keeps typed values and shows an inline error for an invalid amount", async ({
    page,
  }) => {
    await page.goto("/transactions");
    await page.getByRole("button", { name: "Thêm giao dịch" }).click();
    const sheet = page.getByRole("dialog", { name: "Thêm giao dịch" });
    await sheet.getByLabel("Ghi chú").fill("Không có số tiền");
    await sheet.getByRole("button", { name: "Thêm giao dịch" }).click();

    await expect(sheet.getByText("Số tiền không hợp lệ.")).toBeVisible();
    await expect(sheet.getByLabel("Ghi chú")).toHaveValue("Không có số tiền");
  });

  test("warns when spending reaches the budget", async ({ page }) => {
    await page.goto("/budgets");
    await page.getByLabel("Ngân sách tháng cho Đi lại").fill("100000");
    await page
      .getByRole("listitem")
      .filter({ has: page.getByLabel("Ngân sách tháng cho Đi lại") })
      .getByRole("button", { name: "Lưu" })
      .click();
    await expect(page.getByText("Đã lưu ngân sách.")).toBeVisible();

    await page.goto("/");
    await page.getByRole("button", { name: "Thêm giao dịch" }).click();
    const sheet = page.getByRole("dialog", { name: "Thêm giao dịch" });
    await sheet.getByLabel("Số tiền").fill("90000");
    await sheet.getByText("Đi lại", { exact: true }).click();
    await sheet.getByRole("button", { name: "Thêm giao dịch" }).click();
    await expect(page.getByText("Đã thêm giao dịch.")).toBeVisible();

    const progress = page.getByRole("progressbar", { name: "Ngân sách Đi lại" });
    await expect(progress).toHaveAttribute("aria-valuetext", /Đã dùng 90%/);
  });
});
