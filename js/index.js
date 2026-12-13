window.addEventListener('load', () => {
    let desc = document.getElementById("description");
    if (desc && !desc.classList.contains("no-refresh")) {
        desc.onclick = randomizeSubtitle;
    }
    randomizeSubtitle();
    
    fetchCtaTapData().catch(error => {
        console.error("Error loading transit data:", error);
    });
});

document.addEventListener('keydown', function(event) {
    const key = event.code;

    if (key === 'Enter') {
        randomizeSubtitle();
        return;
    }
});
