async function extractUpworkJobData() {
    // --- 1. Helper Utilities ---
    const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const cleanText = (text) => text ? text.trim().replace(/\s+/g, ' ') : '';
    const scrollIntoView = (element) => {
        if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    // --- 2. Define Output Object ---
    const jobData = {
        jobTitle: '',
        jobDescription: '',
        // "Feedback received by client" (Freelancer -> Client)
        feedbackReceivedFromFreelancers: []
    };

    try {
        console.log("🚀 Starting extraction...");

        // --- A. Extract Basic Info ---
        const titleElement = document.querySelector('h4.d-flex.align-items-center span.flex-1');
        jobData.jobTitle = cleanText(titleElement?.textContent);

        const descriptionElement = document.querySelector('[data-test="Description"] p.text-body-sm');
        jobData.jobDescription = cleanText(descriptionElement?.textContent);


        // --- B. Handle Pagination (Load all feedback rows) ---
        console.log("🔄 Loading feedback history (Pagination)...");
        const maxClicks = 40;
        let clickCount = 0;

        while (clickCount < maxClicks) {
            const viewMoreButton = Array.from(document.querySelectorAll('a.up-n-link'))
                .find(link => link.textContent.trim() === 'View more');

            if (!viewMoreButton) break;

            scrollIntoView(viewMoreButton);
            await wait(300);
            viewMoreButton.click();
            
            // Wait for load and scroll slightly
            await wait(700); 
            window.scrollBy({ top: 100, behavior: 'smooth' });
            
            clickCount++;
        }
        await wait(500); // Stabilization wait


        // --- C. Expand All Truncated Comments (Your Function Integrated Here) ---
        console.log("🔍 Expanding truncated comments...");
        
        // Select buttons that are collapsed
        const moreButtons = Array.from(document.querySelectorAll('button.air3-truncation-btn[aria-expanded="false"]'));

        if (moreButtons.length > 0) {
            console.log(`Found ${moreButtons.length} comments to expand.`);
            
            for (let i = 0; i < moreButtons.length; i++) {
                const btn = moreButtons[i];
                // Safety check: ensure it's a "more" button
                if (btn.innerText.trim().toLowerCase().includes('more')) {
                    btn.click();
                    // Small delay between clicks to prevent browser stutter
                    await wait(50); 
                }
            }
            // Important: Wait for the DOM to update after clicking all buttons
            await wait(1000);
        } else {
            console.log("No comments needed expansion.");
        }


        // --- D. Extract Feedback Data ---
        console.log("📝 Extracting final text data...");
        const jobItems = document.querySelectorAll('.item[data-cy="job"]');

        for (const item of jobItems) {
            const textBodyDivs = item.querySelectorAll('.text-body-sm');

            // The first text-body-sm is usually the feedback the client RECEIVED
            if (textBodyDivs.length >= 1) {
                const feedbackFromSection = textBodyDivs[0];
                const hasRating = feedbackFromSection.querySelector('.air3-rating');
                const isToFreelancer = feedbackFromSection.textContent.includes('To freelancer:');

                if (hasRating && !isToFreelancer) {
                    
                    // Logic to grab text:
                    // Even after expanding, the text is usually inside a span with id starting with "air3-truncation-"
                    const truncationSpan = feedbackFromSection.querySelector('span[id^="air3-truncation-"]');
                    let rawText = '';

                    if (truncationSpan) {
                        // If span exists (common case), grab that text
                        rawText = truncationSpan.textContent;
                    } else {
                        // Fallback: grab the whole container text
                        rawText = feedbackFromSection.textContent;
                    }

                    const feedbackText = cleanText(rawText);

                    // Filter out empty or default system messages
                    if (feedbackText && 
                        feedbackText !== 'No feedback given' && 
                        !feedbackText.includes('Private feedback')) {
                        
                        jobData.feedbackReceivedFromFreelancers.push(feedbackText);
                    }
                }
            }
        }

    } catch (error) {
        console.error(`❌ Error extracting job data: ${error.message}`);
    }

    return jobData;
}

// --- EXECUTE IMMEDIATELY ---
extractUpworkJobData().then(data => {
    console.log("✅ EXTRACTION COMPLETE");
    console.log(data);

    const jsonString = JSON.stringify(data, null, 2);

    try {
        // Method 1: Chrome Console native
        copy(jsonString);
        console.log("📋 JSON copied to clipboard!");
    } catch (e) {
        // Method 2: Fallback
        const textarea = document.createElement("textarea");
        textarea.value = jsonString;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        console.log("📋 JSON copied to clipboard (Fallback method)!");
    }
});
