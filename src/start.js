loadMySets();
restoreAppState();
renderMySets();
updateIgnoreButtons();
window.addEventListener('pagehide',persistAppState);
window.addEventListener('beforeunload',persistAppState);
