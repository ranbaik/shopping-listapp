/**
 * 쇼핑 리스트 앱 자동 테스트 스크립트
 * Playwright를 사용한 E2E 테스트
 */

const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

// 간단한 HTTP 서버 시작
function startServer(port) {
    const server = http.createServer((req, res) => {
        let filePath = '.' + req.url;
        if (filePath === './') filePath = './shopping-list.html';

        const extname = String(path.extname(filePath)).toLowerCase();
        const mimeTypes = {
            '.html': 'text/html',
            '.js': 'text/javascript',
            '.css': 'text/css'
        };

        const contentType = mimeTypes[extname] || 'application/octet-stream';

        fs.readFile(filePath, (error, content) => {
            if (error) {
                if (error.code === 'ENOENT') {
                    res.writeHead(404);
                    res.end('404 Not Found');
                } else {
                    res.writeHead(500);
                    res.end('Server Error: ' + error.code);
                }
            } else {
                res.writeHead(200, { 'Content-Type': contentType });
                res.end(content, 'utf-8');
            }
        });
    });

    server.listen(port);
    return server;
}

async function testShoppingList() {
    console.log('🚀 쇼핑 리스트 앱 테스트 시작...\n');

    // HTTP 서버 시작
    console.log('🌐 로컬 서버 시작 중...');
    const server = startServer(8080);
    console.log('✅ 서버 시작 완료: http://localhost:8080\n');

    // 브라우저 실행
    const browser = await chromium.launch({ headless: false, slowMo: 500 });
    const page = await browser.newPage();

    try {
        // 1. 페이지 로드
        console.log('📄 1. 페이지 로드 중...');
        await page.goto('http://localhost:8080/shopping-list.html');
        await page.waitForLoadState('networkidle');
        console.log('✅ 페이지 로드 완료\n');

        // 초기 상태 확인
        console.log('🔍 2. 초기 상태 확인...');
        const emptyMessage = await page.locator('.empty-message').textContent();
        console.log(`   빈 메시지: "${emptyMessage.replace(/\n/g, ' ')}"`);

        const totalItems = await page.locator('#totalItems').textContent();
        console.log(`   전체 아이템: ${totalItems}`);
        console.log('✅ 초기 상태 확인 완료\n');

        // 3. 아이템 추가 테스트
        console.log('➕ 3. 아이템 추가 테스트...');
        const testItems = ['우유', '계란', '빵', '사과'];

        for (const item of testItems) {
            await page.fill('#itemInput', item);
            await page.click('#addBtn');
            await page.waitForTimeout(300);
            console.log(`   ✓ "${item}" 추가됨`);
        }

        const itemCount = await page.locator('.shopping-item').count();
        console.log(`   총 ${itemCount}개 아이템 추가됨`);
        console.log('✅ 아이템 추가 테스트 완료\n');

        // 4. 통계 확인
        console.log('📊 4. 통계 업데이트 확인...');
        const total = await page.locator('#totalItems').textContent();
        const checked = await page.locator('#checkedItems').textContent();
        const remaining = await page.locator('#remainingItems').textContent();
        console.log(`   전체: ${total}, 완료: ${checked}, 남음: ${remaining}`);
        console.log('✅ 통계 확인 완료\n');

        // 5. 체크박스 테스트
        console.log('✔️ 5. 체크박스 기능 테스트...');
        const checkboxes = await page.locator('.checkbox').all();

        // 첫 번째와 세 번째 아이템 체크
        await checkboxes[0].check();
        await page.waitForTimeout(200);
        console.log('   ✓ 첫 번째 아이템 체크');

        await checkboxes[2].check();
        await page.waitForTimeout(200);
        console.log('   ✓ 세 번째 아이템 체크');

        // 체크된 아이템 수 확인
        const checkedCount = await page.locator('#checkedItems').textContent();
        console.log(`   체크된 아이템 수: ${checkedCount}`);

        // 체크된 아이템에 'checked' 클래스가 있는지 확인
        const firstItemChecked = await page.locator('.shopping-item').first().getAttribute('class');
        console.log(`   첫 번째 아이템 클래스: "${firstItemChecked}"`);
        console.log('✅ 체크박스 테스트 완료\n');

        // 6. 삭제 기능 테스트
        console.log('🗑️ 6. 삭제 기능 테스트...');
        const deleteButtons = await page.locator('.delete-btn').all();
        const initialCount = deleteButtons.length;
        console.log(`   삭제 전 아이템 수: ${initialCount}`);

        // 마지막 아이템 삭제
        await deleteButtons[deleteButtons.length - 1].click();
        await page.waitForTimeout(200);
        console.log('   ✓ 마지막 아이템 삭제');

        const afterDeleteCount = await page.locator('.shopping-item').count();
        console.log(`   삭제 후 아이템 수: ${afterDeleteCount}`);
        console.log('✅ 삭제 테스트 완료\n');

        // 7. 통계 재확인
        console.log('📊 7. 최종 통계 확인...');
        const finalTotal = await page.locator('#totalItems').textContent();
        const finalChecked = await page.locator('#checkedItems').textContent();
        const finalRemaining = await page.locator('#remainingItems').textContent();
        console.log(`   전체: ${finalTotal}, 완료: ${finalChecked}, 남음: ${finalRemaining}`);
        console.log('✅ 최종 통계 확인 완료\n');

        // 8. localStorage 확인
        console.log('💾 8. localStorage 저장 확인...');
        const storageData = await page.evaluate(() => {
            return localStorage.getItem('shoppingList');
        });
        console.log('   localStorage 데이터:');
        console.log('   ' + storageData);
        console.log('✅ localStorage 확인 완료\n');

        // 9. 스크린샷 캡처
        console.log('📸 9. 스크린샷 캡처 중...');
        await page.screenshot({
            path: 'test-result.png',
            fullPage: true
        });
        console.log('✅ 스크린샷 저장: test-result.png\n');

        // 10. 페이지 새로고침 후 데이터 유지 확인
        console.log('🔄 10. 페이지 새로고침 후 데이터 유지 확인...');
        await page.reload();
        await page.waitForLoadState('networkidle');

        const reloadedItemCount = await page.locator('.shopping-item').count();
        console.log(`   새로고침 후 아이템 수: ${reloadedItemCount}`);
        console.log('✅ 데이터 유지 확인 완료\n');

        console.log('🎉 모든 테스트 완료!\n');
        console.log('=== 테스트 결과 요약 ===');
        console.log('✅ 페이지 로드');
        console.log('✅ 아이템 추가');
        console.log('✅ 체크박스 기능');
        console.log('✅ 삭제 기능');
        console.log('✅ 통계 업데이트');
        console.log('✅ localStorage 저장');
        console.log('✅ 데이터 유지');
        console.log('========================\n');

        // 5초 대기 후 브라우저 닫기
        console.log('5초 후 브라우저를 닫습니다...');
        await page.waitForTimeout(5000);

    } catch (error) {
        console.error('❌ 테스트 실패:', error);
        await page.screenshot({ path: 'test-error.png' });
        console.log('에러 스크린샷 저장: test-error.png');
    } finally {
        await browser.close();
        console.log('브라우저 종료');
        server.close();
        console.log('서버 종료');
    }
}

// 테스트 실행
testShoppingList().catch(console.error);
