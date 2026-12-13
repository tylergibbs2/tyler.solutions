var BOX_HORIZONTAL_CHAR = "—";
var BOX_VERTICAL_CHAR = "|";
var BOX_CORNER_CHAR = "+"
var isTyping = false;
var isFirstLoad = true;
var konamiCodePosition = 0;


var seenIndices = [];
let subtitles = [
    "Software Engineer",
    "Pioneer of writing subtitles",
    "Creator of Coyote/Mouse Simulation",
    "Ex-user of jQuery",
    "<i>is feeling great!</i>",
    "Backend Engineer",
    "Frontend Engineer",
    "Definitely doesn't make floating-point errors",
    "Pythonista",
    "React > Angular",
    "undefined",
    "Stardew Valley modder",
    "Simple is better!",
    "Fintech Enthusiast",
    "The only winning move is not to play",
    "Would you like to play a game?",
    "Can you make a ticket for that?",
    "https://xkcd.com/353",
    "The great thing about standards is that there's so many to choose from",
    "Hacker",
    "Robin Hood of the Laundromat",
    "Bugs are merely a form of artistic expression",
    "Everything is configurable, just modify the source",
    "Try Pydantic!",
    "Red pill or blue pill?",
    "Hello, Friend",
    "Are you a one or a zero?",
    "Good news, everyone!",
    "Shut up and take my money!",
    "Not hot dog",
    "The bear is sticky with honey",
    "AI-driven",
    "VS Code is my preferred editor",
    "https://xkcd.com/1425",
    "If I'm not back in five minutes, just wait longer",
    "'tis but a scratch!",
    "It's just a flesh wound",
    "I'll be back",
    "May the force be with you",
    "Try uv!",
    "Type hints or bust!",
    "FastAPI enthusiast",
    "uv > pip",
    "Bug hunter extraordinaire",
    "One day I'll start a blog... maybe"
];

const konamiCode = [
    'ArrowUp', 'ArrowUp',
    'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight',
    'ArrowLeft', 'ArrowRight',
    'KeyB', 'KeyA'
  ];


function updateCursorPosition() {
    const last = document.querySelector('#last');
    if (!last)
        return;
    
    const descriptionContainer = document.querySelector('#description-container');
    const lastRect = last.getBoundingClientRect();
    const containerRect = descriptionContainer.getBoundingClientRect();

    const cursor = document.querySelector('#cursor');
    cursor.style.left = `${lastRect.left - containerRect.left}px`;
    cursor.style.top = `${lastRect.top - containerRect.top}px`;
}


function typeEffect(element, text, callback, includeSpan = false) {
    let visibleCharIndex = 0;
    element.innerHTML = '';

    // Helper function to count visible characters (excluding HTML tags)
    function countVisibleChars(str) {
        return str.replace(/<[^>]*>/g, '').length;
    }

    // Helper function to get text up to a certain number of visible characters
    function getTextUpToVisibleChars(text, targetVisibleChars) {
        let visibleCount = 0;
        let result = '';
        let inTag = false;
        
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            
            if (char === '<') {
                inTag = true;
            }
            
            if (!inTag) {
                visibleCount++;
                if (visibleCount > targetVisibleChars) {
                    break;
                }
            }
            
            result += char;
            
            if (char === '>') {
                inTag = false;
            }
        }
        
        return result;
    }

    function type() {
        const totalVisibleChars = countVisibleChars(text);
        
        if (visibleCharIndex < totalVisibleChars) {
            visibleCharIndex++;
            let currentText = getTextUpToVisibleChars(text, visibleCharIndex);
            let newText = includeSpan ? currentText.slice(0, -1) + `<span id="last">${currentText.slice(-1)}</span>` : currentText;
            element.innerHTML = newText;
            drawMainContentBorder();
            updateCursorPosition();
            setTimeout(type, Math.floor(Math.random() * 40) + 25);
        } else {
            if (text.length > 0) {
                let fullTextWithSpan;
                if (includeSpan) {
                    // Find the last visible character for the span
                    const visibleChars = text.replace(/<[^>]*>/g, '');
                    const lastVisibleChar = visibleChars.slice(-1);
                    const lastVisibleCharIndex = text.lastIndexOf(lastVisibleChar);
                    fullTextWithSpan = text.slice(0, lastVisibleCharIndex) + `<span id="last">${lastVisibleChar}</span>` + text.slice(lastVisibleCharIndex + 1);
                } else {
                    fullTextWithSpan = text;
                }
                
                if (fullTextWithSpan.startsWith("https://")) {
                    element.innerHTML = `<a href=${text} target="_blank">${fullTextWithSpan}</a>`;
                } else {
                    element.innerHTML = fullTextWithSpan;
                }
            } else {
                element.innerHTML = '';
            }

            if (callback) {
                callback();
            }
        }
    }

    type();
}


function randomizeSubtitle() {
    let subtitle = document.getElementById("description");
    if (!subtitle || isTyping)
        return;

    // if (!subtitles || subtitles.length === 0) {
    //     subtitle.innerHTML = "...";
    //     return;
    // }

    if (seenIndices.length === subtitles.length)
        seenIndices.length = 0;

    let randomIdx;
    if (isFirstLoad) {
        randomIdx = 0;
        isFirstLoad = false;
    } else {
        randomIdx = Math.floor(Math.random() * subtitles.length);
    }

    while (seenIndices.includes(randomIdx))
        randomIdx = Math.floor(Math.random() * subtitles.length);
    seenIndices.push(randomIdx);

    const newSubtitle = subtitles[randomIdx];
    isTyping = true;
    typeEffect(subtitle, newSubtitle, () => isTyping = false, true);
}

function getCharacterDimensions(char) {
    const span = document.createElement('span');
    span.className = 'char-measure';
    span.textContent = char;
    document.body.appendChild(span);

    const width = span.offsetWidth;
    const height = span.offsetHeight;

    document.body.removeChild(span);

    return { width, height };
}

function drawAsciiBox(width, height) {
    let topCharCount = Math.round(width / getCharacterDimensions(BOX_HORIZONTAL_CHAR).width);
    let sideCharCount = Math.round(height / getCharacterDimensions(BOX_VERTICAL_CHAR).height) - 2;

    const topBottomBorder = `${BOX_CORNER_CHAR}${BOX_HORIZONTAL_CHAR.repeat(topCharCount)}${BOX_CORNER_CHAR}\n`;
    let middleRows = '';
    for (let i = 0; i < sideCharCount; i++) {
        middleRows += `${BOX_VERTICAL_CHAR}${' '.repeat(topCharCount)}${BOX_VERTICAL_CHAR}\n`;
    }

    return topBottomBorder + middleRows + topBottomBorder;
}

function drawMainContentBorder() {
    const mainDiv = document.getElementById('main');
    const asciiBox = document.getElementById('ascii-box');
    const backContainer = document.getElementById('back-container');
    const mainDivRect = mainDiv.getBoundingClientRect();

    if (backContainer && backContainer.offsetHeight > 0) {
        asciiBox.style.top = '2em';
    } else {
        asciiBox.style.top = '0';
    }

    asciiBox.textContent = drawAsciiBox(mainDivRect.width, mainDivRect.height);
}


function onKonamiCodeDetected() {
    let box = document.querySelector("#ascii-box");
    box.classList.add("rainbow");
  }


window.addEventListener('resize', () => {
    drawMainContentBorder();
    updateCursorPosition();
});

window.addEventListener('scroll', () => {
    updateCursorPosition();
})

window.addEventListener('load', () => {
    drawMainContentBorder();
    // Also adjust positioning after a short delay to ensure all elements are rendered
    setTimeout(() => {
        drawMainContentBorder();
    }, 100);
});


document.addEventListener('keydown', function(event) {
    const key = event.code;

    if (key === konamiCode[konamiCodePosition]) {
      konamiCodePosition++;

      if (konamiCodePosition === konamiCode.length) {
        onKonamiCodeDetected();
        konamiCodePosition = 0; // Reset the position for another detection
      }
    } else {
      konamiCodePosition = 0; // Reset if the sequence is broken
    }
});

async function fetchCtaTapData() {
    try {
        let resp = await fetch("/cta-rail-taps.json");
        const ctaData = await resp.json();
        displayCtaTap(ctaData);
    } catch (error) {
        console.error("Failed to fetch CTA tap data:", error);
        const ctaDisplay = document.getElementById('cta-tap-display');
        if (ctaDisplay) {
            ctaDisplay.innerHTML = '<span style="color: #9c9c9c;">No recent CTA data available</span>';
        }
    }
}

function displayCtaTap(ctaData) {
    const ctaDisplay = document.getElementById('cta-tap-display');
    if (!ctaDisplay || !ctaData.rail_taps || ctaData.rail_taps.length === 0) {
        return;
    }

    const mostRecentTap = ctaData.rail_taps[0]; // First entry is most recent
    const tapDate = new Date(mostRecentTap.date);
    
    const formattedDate = tapDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
    });

    const displayText = `<span class="clickable-tap" onclick="toggleTapHistory()">Last 'L' tap:</span> <span class="line-name">${mostRecentTap.line}</span> Line at <span class="station-name">${mostRecentTap.station}</span> (${formattedDate})`;
    
    typeEffect(ctaDisplay, displayText, null, false);
    
    // Store the tap data globally for the dropdown
    window.ctaTapData = ctaData.rail_taps;
}

function toggleTapHistory() {
    const ctaDisplay = document.getElementById('cta-tap-display');
    const existingDropdown = document.getElementById('tap-history-dropdown');
    
    if (existingDropdown) {
        // Remove existing dropdown
        existingDropdown.remove();
        drawMainContentBorder();
        return;
    }
    
    // Create dropdown
    const dropdown = document.createElement('div');
    dropdown.id = 'tap-history-dropdown';
    dropdown.style.cssText = `
        margin-top: 10px;
        padding: 10px;
        border: 1px solid #666;
        background: #1a1a1a;
        font-family: monospace;
        font-size: 0.9em;
        max-height: 200px;
        overflow-y: auto;
    `;
    
    // Get up to 5 recent taps (excluding the first one which is already shown)
    const recentTaps = window.ctaTapData.slice(1, 6);
    
    if (recentTaps.length === 0) {
        dropdown.innerHTML = '<span style="color: #666;">No additional recent taps</span>';
    } else {
        const tapList = recentTaps.map((tap, index) => {
            const tapDate = new Date(tap.date);
            const formattedDate = tapDate.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                timeZoneName: 'short'
            });
            
            return `<div style="margin-bottom: 5px;">
                <span class="line-name">${tap.line}</span> Line at <span class="station-name">${tap.station}</span> (${formattedDate})
            </div>`;
        }).join('');
        
        dropdown.innerHTML = tapList;
    }
    
    ctaDisplay.appendChild(dropdown);
    // redraw the border
    drawMainContentBorder();
}