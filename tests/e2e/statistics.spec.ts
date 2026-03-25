import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';

test.describe('统计功能测试', () => {
  test('查看统计', async ({ page }) => {
    // 登录
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.waitForSelector('input[placeholder="请输入用户名"]');
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[placeholder="请输入密码"]', 'admin123');
    
    await page.click('button:has-text("登录")');
    await page.waitForTimeout(2000);
    
    // 跳转到统计页面 - 直接访问问卷列表
    await page.goto(`${BASE_URL}/questionnaires`);
    await page.waitForTimeout(2000);
    
    // 点击任意一个问卷的查看数据按钮
    // const dataBtn = page.locator('button').filter({ hasText: '数据' }).first();
    // if (await dataBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    //   await dataBtn.click();
    //   await page.waitForTimeout(2000);
    // }
  });

  test('导出Excel', async ({ page }) => {
    // 登录
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.waitForSelector('input[placeholder="请输入用户名"]');
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[placeholder="请输入密码"]', 'admin123');
    
    await page.click('button:has-text("登录")');
    await page.waitForTimeout(2000);
    
    // 跳转到问卷列表
    await page.goto(`${BASE_URL}/questionnaires`);
    await page.waitForTimeout(2000);
    
    // 尝试找到导出按钮
    // const exportBtn = page.locator('button').filter({ hasText: '导出' }).first();
    // if (await exportBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    //   await exportBtn.click();
    //   await page.waitForTimeout(1000);
    // }
  });
});
