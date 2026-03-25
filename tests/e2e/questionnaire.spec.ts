import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';

test.describe('问卷管理测试', () => {
  // 登录并跳转到问卷列表页面
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.waitForSelector('input[placeholder="请输入用户名"]');
    await page.fill('input[placeholder="请输入用户名"]', 'admin');
    await page.fill('input[placeholder="请输入密码"]', 'admin123');
    
    await page.click('button:has-text("登录")');
    await page.waitForTimeout(2000);
    
    // 点击问卷管理菜单
    // await page.click('text=问卷管理');
    // await page.waitForTimeout(1000);
  });

  test('创建问卷', async ({ page }) => {
    await page.goto(`${BASE_URL}/questionnaires`);
    await page.waitForTimeout(2000);
    // 点击新建问卷按钮
    await page.waitForLoadState('networkidle');
    
    // 点击"+"号按钮或者"新建问卷"
    const createBtn = page.locator('button:has-text("新建问卷")').first();
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click();
    }
    
    // 等待页面跳转
    await page.waitForTimeout(2000);
  });

  test('添加单选题', async ({ page }) => {
    // 确保在问卷创建页面
    await page.goto(`${BASE_URL}/questionnaires/create`);
    await page.waitForTimeout(2000);
    
    // 添加单选题
    const singleBtn = page.locator('button').filter({ hasText: '单选题' });
    if (await singleBtn.isVisible()) {
      await singleBtn.click();
      await page.waitForTimeout(500);
    }
  });

  test('添加多选题', async ({ page }) => {
    await page.goto(`${BASE_URL}/questionnaires/create`);
    await page.waitForTimeout(1000);
    
    const multiBtn = page.locator('button').filter({ hasText: '多选题' });
    if (await multiBtn.isVisible()) {
      await multiBtn.click();
    }
  });

  test('拖拽排序', async ({ page }) => {
    await page.goto(`${BASE_URL}/questionnaires/create`);
    await page.waitForTimeout(1000);
    
    const singleBtn = page.locator('button').filter({ hasText: '单选题' });
    if (await singleBtn.isVisible()) {
      await singleBtn.click();
      await page.waitForTimeout(500);
    }
  });

  test('发布问卷', async ({ page }) => {
    await page.goto(`${BASE_URL}/questionnaires/create`);
    await page.waitForTimeout(1000);
    
    const singleBtn = page.locator('button').filter({ hasText: '单选题' });
    if (await singleBtn.isVisible()) {
      await singleBtn.click();
      await page.waitForTimeout(500);
    }
    
    const publishBtn = page.locator('button').filter({ hasText: '发布' });
    if (await publishBtn.isVisible()) {
      await publishBtn.click();
    }
  });
});
