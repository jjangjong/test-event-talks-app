document.addEventListener('DOMContentLoaded', () => {
    const scheduleContainer = document.getElementById('schedule-container');
    const searchInput = document.getElementById('category-search');
    let allTalks = [];

    // Fetch talk data from the server
    fetch('/api/talks')
        .then(response => response.json())
        .then(data => {
            allTalks = data;
            renderSchedule(allTalks);
        })
        .catch(error => {
            console.error('Error fetching talks:', error);
            scheduleContainer.innerHTML = '<p>Error loading schedule. Please try again later.</p>';
        });

    // --- Time and Schedule Logic ---
    const formatTime = (date) => {
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    };

    const addMinutes = (date, minutes) => {
        return new Date(date.getTime() + minutes * 60000);
    };

    const renderSchedule = (talksToRender) => {
        scheduleContainer.innerHTML = ''; // Clear existing schedule
        const startTime = new Date();
        startTime.setHours(10, 0, 0, 0); // Event starts at 10:00 AM

        let currentTime = new Date(startTime);
        let talkIndex = 0;

        for (let i = 0; i < 6; i++) {
            const talk = allTalks.find(t => t.id === i + 1);
            if (!talk) continue;

            const isVisible = talksToRender.some(visibleTalk => visibleTalk.id === talk.id);

            // Add Lunch Break after the 3rd talk
            if (i === 3) {
                const lunchStartTime = new Date(currentTime);
                const lunchEndTime = addMinutes(lunchStartTime, 60);
                const lunchHtml = createBreakElement('Lunch Break', lunchStartTime, lunchEndTime);
                scheduleContainer.insertAdjacentHTML('beforeend', lunchHtml);
                currentTime = lunchEndTime; // Move time past lunch
            }

            const talkStartTime = new Date(currentTime);
            const talkEndTime = addMinutes(talkStartTime, talk.duration);

            const talkHtml = createTalkElement(talk, talkStartTime, talkEndTime, isVisible);
            scheduleContainer.insertAdjacentHTML('beforeend', talkHtml);

            currentTime = talkEndTime; // Move time to the end of the current talk

            // Add transition break if it's not the last talk
            if (i < 5) {
                 const breakStartTime = new Date(currentTime);
                 const breakEndTime = addMinutes(breakStartTime, 10);
                 // Don't add a break before lunch
                 if(i !== 2){
                    const breakHtml = createBreakElement('Transition', breakStartTime, breakEndTime);
                    scheduleContainer.insertAdjacentHTML('beforeend', breakHtml);
                 }
                 currentTime = breakEndTime;
            }
        }
    };

    // --- Element Creation ---
    const createTalkElement = (talk, startTime, endTime, isVisible) => {
        const categoriesHtml = talk.categories.map(cat => `<span class="category">${cat}</span>`).join('');
        return `
            <div class="schedule-item" data-talk-id="${talk.id}" style="${!isVisible ? 'display: none;' : ''}">
                <div class="time">${formatTime(startTime)} - ${formatTime(endTime)}</div>
                <h2>${talk.title}</h2>
                <div class="speakers">By: ${talk.speakers.join(', ')}</div>
                <div class="description">${talk.description}</div>
                <div class="categories">${categoriesHtml}</div>
            </div>
        `;
    };

    const createBreakElement = (title, startTime, endTime) => {
        return `
             <div class="schedule-item break">
                <div class="time">${formatTime(startTime)} - ${formatTime(endTime)}</div>
                <h2>${title}</h2>
            </div>
        `;
    };

    // --- Search/Filter Logic ---
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        
        const filteredTalks = allTalks.filter(talk => {
            return talk.categories.some(cat => cat.toLowerCase().includes(searchTerm));
        });

        const talkElements = document.querySelectorAll('.schedule-item[data-talk-id]');
        
        talkElements.forEach(el => {
            const talkId = parseInt(el.dataset.talkId, 10);
            if (filteredTalks.some(t => t.id === talkId)) {
                el.style.display = '';
            } else {
                el.style.display = 'none';
            }
        });

        // If search is cleared, show all
        if(searchTerm === ''){
             talkElements.forEach(el => {
                el.style.display = '';
            });
        }
    });
});
