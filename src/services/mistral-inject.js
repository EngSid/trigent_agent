let conversationPairs = [];  
function fetchInputOutputPairs() {
    const containers = document.getElementsByClassName('flex min-w-0 flex-1 flex-col gap-2 pb-6 sm:pb-0');

    for (let i = 0; i < containers.length; i += 2) {
        const inputContainer = containers[i];
        const outputContainer = containers[i + 1];

        const inputElements = inputContainer?.querySelectorAll('p');
        const outputElements = outputContainer?.querySelectorAll('p');

        if (inputElements.length > 0 && outputElements.length > 0) {
            const question = Array.from(inputElements).map(p => p.textContent.trim()).join(' ');
            const answer = Array.from(outputElements).map(p => p.textContent.trim()).join(' ');

            const alreadyExists = conversationPairs.some(pair => pair.question === question && pair.answer === answer);

            if (!alreadyExists) {
                conversationPairs.push({ question, answer });
                console.log("New conversation added:", { question, answer });
            }
        }
    }
}
const observer = new MutationObserver(() => {
    fetchInputOutputPairs();
});
const targetNode = document.body; // You can be more specific with the target node
const config = { childList: true, subtree: true };
observer.observe(targetNode, config);
fetchInputOutputPairs();