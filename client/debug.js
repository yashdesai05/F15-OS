import puppeteer from 'puppeteer';

(async () => {
  try {
    const browser = await puppeteer.launch({ 
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER PAGE ERROR:', err.message));
    
    await page.goto('http://localhost:5173', { waitUntil: 'load', timeout: 5000 }).catch(e => console.log('Goto error:', e.message));
    
    // Inject state to open FileExplorer and VSCode
    await page.evaluate(() => {
        const state = JSON.parse(localStorage.getItem('ag-os-windows-v2') || '{}');
        state.state = {
            windows: [
                { id: 'explorer', title: 'File Explorer', appId: 'explorer', minimized: false, maximized: false, size: { width: 800, height: 600 }, position: { x: 50, y: 50 }, zIndex: 10 },
                { id: 'vscode', title: 'VS Code', appId: 'vscode', minimized: false, maximized: false, size: { width: 800, height: 600 }, position: { x: 60, y: 60 }, zIndex: 11 }
            ],
            activeWindowId: 'vscode'
        };
        localStorage.setItem('ag-os-windows-v2', JSON.stringify(state));
    });
    
    // Reload to apply
    await page.reload({ waitUntil: 'load' });
    
    await new Promise(r => setTimeout(r, 2000));
    
    const rootHTML = await page.evaluate(() => document.getElementById('root')?.innerHTML || '');
    console.log('BROWSER Root Length after window open:', rootHTML.length);
    if (rootHTML.length < 100) {
        console.log('It is empty. Root element content:', rootHTML);
    }
    
    await browser.close();
  } catch (err) {
    console.error('PUPPETEER ERROR:', err);
  }
})();
