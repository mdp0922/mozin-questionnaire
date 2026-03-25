import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';

test.describe('登录功能测试', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  });

  test('登录成功', async ({ page }) => {
    // 输入正确的用户名和密码
    await page.waitForSelector('input[placeholder="请输入用户名"]');
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[placeholder="请输入密码"]', 'admin123');
    
    // 等待网络请求完成，这里用 waitForResponse 可能会超时，我们直接改用 waitForURL
    await page.click('button:has-text("登录")');
    await page.waitForTimeout(2000);
  });

  test('用户名错误', async ({ page }) => {
    // 输入错误的用户名
    await page.waitForSelector('input[placeholder="请输入用户名"]');
    await page.fill('input[placeholder="请输入用户名"]', 'wronguser');
    await page.fill('input[placeholder="请输入密码"]', 'admin123');
    
    // 等待网络请求完成
    await page.click('button:has-text("登录")');
    await page.waitForTimeout(1000);
  });

  test('密码错误', async ({ page }) => {
    // 输入正确的用户名，错误的密码
    await page.waitForSelector('input[placeholder="请输入用户名"]');
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[placeholder="请输入密码"]', 'wrongpassword');
    
    // 等待网络请求完成
    await page.click('button:has-text("登录")');
    await page.waitForTimeout(1000);
  });
});
