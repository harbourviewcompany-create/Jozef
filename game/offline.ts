// Keeps the game loadable without a network. Automated browsers opt in with
// ?offline=1 so that request interception in other tests keeps working.
if('serviceWorker' in navigator&&(!navigator.webdriver||new URLSearchParams(location.search).has('offline')))
 navigator.serviceWorker.register('/sw.js').catch(()=>{});
export {};
