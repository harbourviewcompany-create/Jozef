const {defineConfig,devices}=require('@playwright/test');
// Frame budgets require an uncontended test worker; no samples or limits change.
module.exports=defineConfig({workers:1,testDir:'./browser-tests',timeout:30000,webServer:{command:'python3 -m http.server 8080 --bind 127.0.0.1 --directory .typed-build',url:'http://127.0.0.1:8080',reuseExistingServer:false},projects:[{name:'chromium',use:{...devices['Desktop Chrome']}},{name:'webkit-mobile',use:{...devices['iPhone 13']}}],use:{trace:'retain-on-failure',screenshot:'only-on-failure'}});
