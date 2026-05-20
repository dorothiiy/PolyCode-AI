/**
 * Prompt2Code - Frontend Controller
 * Implements: Theme toggling, Monaco Editor integration, auto-resizing inputs,
 * language grids, custom tab switching, API fetch state machines, word-by-word 
 * typing animations, and clipboard/download toolbar utilities.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();

    // DOM Selectors
    const questionInput = document.getElementById('question-input');
    const charCount = document.getElementById('char-count');
    const generateBtn = document.getElementById('generate-btn');
    const clearBtn = document.getElementById('clear-btn');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const toggleMoreLangs = document.getElementById('toggle-more-langs');
    const moreLangsGrid = document.getElementById('more-langs-grid');
    const toastContainer = document.getElementById('toast-container');

    // Status Cards & Headers
    const statusCard = document.getElementById('status-card');
    const statusText = document.getElementById('status-text');
    const statusActions = statusCard.querySelector('.status-actions');
    const headerCopyBtn = document.getElementById('header-copy-btn');
    const headerDownloadBtn = document.getElementById('header-download-btn');
    const headerShareBtn = document.getElementById('header-share-btn');

    // Tabs Control
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    // Section Elements
    const explanationOutput = document.getElementById('explanation-output');
    const explanationSkeleton = document.getElementById('explanation-text-placeholder');
    const timeBadge = document.getElementById('time-badge');
    const timeDescription = document.getElementById('time-description');
    const timeSkeleton = document.getElementById('time-skeleton');
    const spaceBadge = document.getElementById('space-badge');
    const spaceDescription = document.getElementById('space-description');
    const spaceSkeleton = document.getElementById('space-skeleton');

    // Monaco Toolbar Elements
    const editorLangIndicator = document.getElementById('editor-lang-indicator');
    const editorCopyBtn = document.getElementById('editor-copy-btn');
    const editorFullscreenBtn = document.getElementById('editor-fullscreen-btn');
    const editorDownloadBtn = document.getElementById('editor-download-btn');
    const monacoLoadingPlaceholder = document.getElementById('monaco-loading-placeholder');
    const monacoPaneWrapper = document.querySelector('.monaco-pane-wrapper');

    // State Variables
    let selectedLanguage = 'python'; // default
    let editorInstance = null; // Monaco instance
    let monacoLoaded = false;
    let isGenerating = false;
    let currentCodeOutput = ''; // Cache generated code
    let currentExplanationOutput = ''; // Cache explanation
    let currentComplexityOutput = ''; // Cache complexity

    const API_URL = 'http://localhost:8000/generate';
    const CHARACTER_LIMIT = 5000;

    // Language config details (extensions and monaco language identifiers)
    const languageConfig = {
        python: { ext: 'py', monaco: 'python', label: 'solution.py' },
        javascript: { ext: 'js', monaco: 'javascript', label: 'solution.js' },
        java: { ext: 'java', monaco: 'java', label: 'Solution.java' },
        cpp: { ext: 'cpp', monaco: 'cpp', label: 'solution.cpp' },
        typescript: { ext: 'ts', monaco: 'typescript', label: 'solution.ts' },
        go: { ext: 'go', monaco: 'go', label: 'main.go' },
        rust: { ext: 'rs', monaco: 'rust', label: 'main.rs' },
        flutter: { ext: 'dart', monaco: 'dart', label: 'main.dart' },
        dart: { ext: 'dart', monaco: 'dart', label: 'main.dart' },
        html: { ext: 'html', monaco: 'html', label: 'index.html' },
        css: { ext: 'css', monaco: 'css', label: 'style.css' },
        tailwind: { ext: 'css', monaco: 'css', label: 'tailwind.css' },
        kotlin: { ext: 'kt', monaco: 'kotlin', label: 'Solution.kt' },
        swift: { ext: 'swift', monaco: 'swift', label: 'Solution.swift' },
        php: { ext: 'php', monaco: 'php', label: 'index.php' },
        csharp: { ext: 'cs', monaco: 'csharp', label: 'Solution.cs' },
        ruby: { ext: 'rb', monaco: 'ruby', label: 'solution.rb' },
        sql: { ext: 'sql', monaco: 'sql', label: 'query.sql' }
    };

    /* ==========================================================================
       Monaco Editor Setup
       ========================================================================== */
    function initMonacoEditor() {
        require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' } });
        require(['vs/editor/editor.main'], () => {
            monacoLoaded = true;
            monacoLoadingPlaceholder.classList.add('hidden');

            const currentTheme = document.body.classList.contains('theme-light') ? 'vs' : 'vs-dark';

            editorInstance = monaco.editor.create(document.getElementById('monaco-code-container'), {
                value: `# Select a language on the left and enter your problem.
# Your generated solution code will load here.`,
                language: 'python',
                theme: currentTheme,
                readOnly: true,
                automaticLayout: true,
                lineNumbers: 'on',
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: 'Fira Code, monospace',
                scrollBeyondLastLine: false,
                roundedSelection: true,
                padding: { top: 12, bottom: 12 }
            });

            // Adjust editor size when tabs are switched
            window.addEventListener('resize', () => {
                if (editorInstance) editorInstance.layout();
            });
        });
    }

    // Delay Monaco initialization slightly to load UI instantly
    setTimeout(initMonacoEditor, 100);

    /* ==========================================================================
       Theme Configuration (Light/Dark Mode Toggle)
       ========================================================================== */
    function loadSavedTheme() {
        const savedTheme = localStorage.getItem('theme');
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        if (savedTheme === 'light') {
            setTheme('light');
        } else if (savedTheme === 'dark') {
            setTheme('dark');
        } else {
            // Default to system preference or dark
            setTheme(systemPrefersDark ? 'dark' : 'dark');
        }
    }

    function setTheme(theme) {
        if (theme === 'light') {
            document.body.classList.remove('theme-dark');
            document.body.classList.add('theme-light');
            if (editorInstance && monacoLoaded) {
                monaco.editor.setTheme('vs');
            }
            localStorage.setItem('theme', 'light');
        } else {
            document.body.classList.remove('theme-light');
            document.body.classList.add('theme-dark');
            if (editorInstance && monacoLoaded) {
                monaco.editor.setTheme('vs-dark');
            }
            localStorage.setItem('theme', 'dark');
        }
    }

    themeToggleBtn.addEventListener('click', () => {
        const isDark = document.body.classList.contains('theme-dark');
        setTheme(isDark ? 'light' : 'dark');
        showToast(`Switched to ${isDark ? 'Light' : 'Dark'} mode`, 'info');
    });

    loadSavedTheme();

    /* ==========================================================================
       Textarea Auto-Resize & Character Counter
       ========================================================================== */
    function resizeTextarea() {
        questionInput.style.height = 'auto';
        questionInput.style.height = (questionInput.scrollHeight) + 'px';
    }

    function updateCharacterCount() {
        const length = questionInput.value.length;
        charCount.textContent = `${length} / ${CHARACTER_LIMIT}`;

        charCount.classList.remove('near-limit', 'at-limit');
        if (length >= CHARACTER_LIMIT) {
            charCount.classList.add('at-limit');
        } else if (length >= CHARACTER_LIMIT - 500) {
            charCount.classList.add('near-limit');
        }
    }

    questionInput.addEventListener('input', () => {
        resizeTextarea();
        updateCharacterCount();
    });

    // Ctrl + Enter shortcut
    questionInput.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            triggerGeneration();
        }
    });

    /* ==========================================================================
       Language Selection Handling
       ========================================================================== */
    const langButtons = document.querySelectorAll('.lang-btn');

    langButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all language buttons
            langButtons.forEach(b => b.classList.remove('active'));
            
            // Set active class on clicked button
            btn.classList.add('active');
            
            // Set selected language state
            selectedLanguage = btn.dataset.lang;

            // Update filename bar in Monaco panel
            const conf = languageConfig[selectedLanguage] || { label: `solution.${selectedLanguage}`, monaco: 'plaintext' };
            editorLangIndicator.textContent = conf.label;

            // Update Monaco Editor language syntax parser if loaded
            if (editorInstance && monacoLoaded) {
                const model = editorInstance.getModel();
                monaco.editor.setModelLanguage(model, conf.monaco);
            }

            showToast(`Target language: ${btn.querySelector('span').textContent}`, 'info');
        });
    });

    // Expandable Advanced languages Grid Toggle
    toggleMoreLangs.addEventListener('click', () => {
        const isOpen = moreLangsGrid.classList.contains('open');
        
        if (isOpen) {
            moreLangsGrid.classList.remove('open');
            toggleMoreLangs.classList.remove('open');
        } else {
            moreLangsGrid.classList.add('open');
            toggleMoreLangs.classList.add('open');
            // Scroll sidebar down to make sure languages are visible
            setTimeout(() => {
                moreLangsGrid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 100);
        }
    });

    /* ==========================================================================
       Tabs Navigation Controller
       ========================================================================== */
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;

            // Toggle active classes on tab buttons
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Toggle active classes on content panes
            tabPanes.forEach(pane => {
                if (pane.id === `tab-${targetTab}`) {
                    pane.classList.add('active');
                } else {
                    pane.classList.remove('active');
                }
            });

            // Adjust layout for Monaco Editor when switched to Code tab
            if (targetTab === 'code' && editorInstance && monacoLoaded) {
                setTimeout(() => editorInstance.layout(), 50);
            }
        });
    });

    /* ==========================================================================
       Toast Notifications Popup System
       ========================================================================== */
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconName = 'check-circle';
        if (type === 'error') iconName = 'alert-octagon';
        if (type === 'info') iconName = 'info';

        toast.innerHTML = `
            <i data-lucide="${iconName}"></i>
            <span>${message}</span>
        `;

        toastContainer.appendChild(toast);
        lucide.createIcons(); // render icon

        // Remove animation after timeout
        setTimeout(() => {
            toast.classList.add('fade-out');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 3000);
    }

    /* ==========================================================================
       Text Markdown Formatting & Typewriter Animations
       ========================================================================== */
    function parseSimpleMarkdown(text) {
        if (!text) return '';
        
        // Escape HTML
        let html = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        // Code styling backticks: `code`
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

        // Parse lists and paragraphs
        const lines = html.split('\n');
        let resultHtml = '';
        let inList = false;

        lines.forEach(line => {
            const trimmed = line.trim();
            if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                if (!inList) {
                    resultHtml += '<ul>';
                    inList = true;
                }
                resultHtml += `<li>${trimmed.substring(2)}</li>`;
            } else {
                if (inList) {
                    resultHtml += '</ul>';
                    inList = false;
                }
                if (trimmed.length > 0) {
                    resultHtml += `<p>${trimmed}</p>`;
                }
            }
        });

        if (inList) resultHtml += '</ul>';
        return resultHtml;
    }

    /**
     * Typing effect animation revealing content word-by-word.
     */
    function animateTextTyping(targetElement, htmlContent, onComplete) {
        targetElement.innerHTML = '';
        const tempContainer = document.createElement('div');
        tempContainer.innerHTML = htmlContent;

        // Collect all top-level child elements (paragraphs, lists, etc.)
        const elements = Array.from(tempContainer.childNodes);
        let elementIndex = 0;

        function renderNextElement() {
            if (elementIndex < elements.length) {
                const node = elements[elementIndex].cloneNode(true);
                targetElement.appendChild(node);
                elementIndex++;
                
                // Add smooth fade-in reveal class to each element block
                node.classList.add('fade-in');
                
                // Quick delay between paragraphs
                setTimeout(renderNextElement, 150);
            } else if (onComplete) {
                onComplete();
            }
        }

        renderNextElement();
    }

    /**
     * Parses time/space complexities and justifications.
     */
    function parseComplexityBlock(complexityText) {
        let time = 'O(N)';
        let space = 'O(1)';
        let timeReason = 'Reasoning process is ongoing...';
        let spaceReason = 'Reasoning process is ongoing...';

        if (!complexityText) return { time, space, timeReason, spaceReason };

        // Attempt matches for: "Time Complexity: O(...) - Reason..." or "Time: O(...), Space: O(...)"
        const lines = complexityText.split('\n');
        lines.forEach(line => {
            const t = line.trim();
            if (t.toLowerCase().includes('time')) {
                const match = t.match(/(?:time complexity|time):\s*([^\s,;-]+(?:\([^\)]+\))?)/i);
                if (match) time = match[1];
                
                const reasonMatch = t.match(/(?:time complexity|time):\s*.*?[-:,\s]+(.*)/i);
                if (reasonMatch && reasonMatch[1].trim().length > 10) timeReason = reasonMatch[1].trim();
            }
            if (t.toLowerCase().includes('space')) {
                const match = t.match(/(?:space complexity|space):\s*([^\s,;-]+(?:\([^\)]+\))?)/i);
                if (match) space = match[1];

                const reasonMatch = t.match(/(?:space complexity|space):\s*.*?[-:,\s]+(.*)/i);
                if (reasonMatch && reasonMatch[1].trim().length > 10) spaceReason = reasonMatch[1].trim();
            }
        });

        // Simple fallback
        if (timeReason.includes('ongoing') && complexityText.length > 20) {
            timeReason = complexityText;
            spaceReason = 'Refer to the complexity breakdown details.';
        }

        return { time, space, timeReason, spaceReason };
    }

    /* ==========================================================================
       API Integration Generation Flow
       ========================================================================== */
    async function triggerGeneration() {
        const question = questionInput.value.trim();
        if (!question) {
            showToast('Please specify a problem description.', 'error');
            return;
        }

        if (isGenerating) return;
        isGenerating = true;

        // Set UI to loading state
        setLoadingState(true);

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    question: question,
                    language: selectedLanguage
                })
            });

            const data = await response.json();

            if (!response.ok) {
                const errMsg = data.detail || 'Failed to generate solution from AI.';
                throw new Error(`${errMsg} (${data.error_code || 'API_ERR'})`);
            }

            // Cache data responses
            currentCodeOutput = data.code;
            currentExplanationOutput = data.explanation;
            currentComplexityOutput = data.complexity;

            // Success rendering
            renderSuccessOutputs(data);
            showToast('Solution generated successfully!', 'success');

        } catch (error) {
            console.error('Request generation error:', error);
            renderFailureOutputs(error.message);
            showToast('Generation failed. Check logs.', 'error');
        } finally {
            isGenerating = false;
            setLoadingState(false);
        }
    }

    function setLoadingState(loading) {
        generateBtn.disabled = loading;
        clearBtn.disabled = loading;
        questionInput.disabled = loading;
        langButtons.forEach(btn => btn.disabled = loading);

        if (loading) {
            // Update Generate Button details
            generateBtn.querySelector('span').textContent = 'Generating...';
            generateBtn.classList.add('loading-state');
            
            // Set status bar to loading
            statusCard.className = 'status-card loading';
            statusText.textContent = 'Formulating high-quality coding solution...';
            statusActions.classList.add('hidden');

            // Show Skeleton placeholders
            explanationOutput.innerHTML = '';
            explanationSkeleton.classList.remove('hidden');
            
            timeBadge.className = 'complexity-badge default';
            timeBadge.textContent = 'O(...)';
            timeDescription.classList.add('hidden');
            timeSkeleton.classList.remove('hidden');

            spaceBadge.className = 'complexity-badge default';
            spaceBadge.textContent = 'O(...)';
            spaceDescription.classList.add('hidden');
            spaceSkeleton.classList.remove('hidden');

            if (editorInstance && monacoLoaded) {
                editorInstance.setValue('');
                monacoLoadingPlaceholder.classList.remove('hidden');
            }
        } else {
            generateBtn.querySelector('span').textContent = 'Generate Solution';
            generateBtn.classList.remove('loading-state');
            
            explanationSkeleton.classList.add('hidden');
            timeSkeleton.classList.add('hidden');
            spaceSkeleton.classList.add('hidden');
            monacoLoadingPlaceholder.classList.add('hidden');
        }
    }

    function renderSuccessOutputs(data) {
        // Status Card success view
        statusCard.className = 'status-card success';
        statusText.textContent = 'Solution generated successfully!';
        statusActions.classList.remove('hidden');

        // 1. Explanation typing animation
        const parsedMarkdownHtml = parseSimpleMarkdown(data.explanation);
        animateTextTyping(explanationOutput, parsedMarkdownHtml);

        // 2. Complexity cards populate
        const complexity = parseComplexityBlock(data.complexity);
        
        timeBadge.textContent = complexity.time;
        timeBadge.className = 'complexity-badge active-complexity';
        timeDescription.textContent = complexity.timeReason;
        timeDescription.classList.remove('hidden');

        spaceBadge.textContent = complexity.space;
        spaceBadge.className = 'complexity-badge active-complexity';
        spaceDescription.textContent = complexity.spaceReason;
        spaceDescription.classList.remove('hidden');

        // 3. Monaco Editor fill code
        if (editorInstance && monacoLoaded) {
            editorInstance.setValue(data.code);
            editorInstance.layout();
        }
        
        // Auto-switch to Code tab for visual focus
        // Trigger click event on Code tab button
        const codeTabBtn = document.querySelector('.tab-btn[data-tab="code"]');
        if (codeTabBtn) codeTabBtn.click();
    }

    function renderFailureOutputs(errorMessageText) {
        // Status Card failure view
        statusCard.className = 'status-card error';
        statusText.textContent = 'Generation failed. Please try again.';
        statusActions.classList.add('hidden');

        explanationOutput.innerHTML = `
            <div class="empty-placeholder-view">
                <i data-lucide="alert-triangle" class="placeholder-icon" style="color: var(--color-error)"></i>
                <h3>API Request Failed</h3>
                <p>${errorMessageText}</p>
            </div>
        `;

        timeBadge.textContent = 'Error';
        timeBadge.className = 'complexity-badge default';
        timeDescription.textContent = 'Failed to analyze time complexity bounds.';
        timeDescription.classList.remove('hidden');

        spaceBadge.textContent = 'Error';
        spaceBadge.className = 'complexity-badge default';
        spaceDescription.textContent = 'Failed to analyze auxiliary memory bounds.';
        spaceDescription.classList.remove('hidden');

        if (editorInstance && monacoLoaded) {
            editorInstance.setValue(`# An error occurred while generating code:\n# ${errorMessageText}`);
        }

        // Switch to Explanation tab to show details
        const explanationTabBtn = document.querySelector('.tab-btn[data-tab="explanation"]');
        if (explanationTabBtn) explanationTabBtn.click();
    }

    /* ==========================================================================
       Buttons & Actions (Generate, Clear, Clipboard, Fullscreen, Download)
       ========================================================================== */
    generateBtn.addEventListener('click', triggerGeneration);

    clearBtn.addEventListener('click', () => {
        questionInput.value = '';
        updateCharacterCount();
        resizeTextarea();
        
        // Reset status card
        statusCard.className = 'status-card empty-state';
        statusText.textContent = 'Ready to generate solution...';
        statusActions.classList.add('hidden');

        // Clear explanation
        explanationOutput.innerHTML = `
            <div class="empty-placeholder-view">
                <i data-lucide="inbox" class="placeholder-icon"></i>
                <p>No explanation generated yet. Describe a coding problem and generate a solution to view details here.</p>
            </div>
        `;

        // Clear complexity
        timeBadge.textContent = 'O(...)';
        timeBadge.className = 'complexity-badge default';
        timeDescription.textContent = 'Run an analysis to determine the asymptotic time complexity.';
        
        spaceBadge.textContent = 'O(...)';
        spaceBadge.className = 'complexity-badge default';
        spaceDescription.textContent = 'Run an analysis to determine the auxiliary space complexity.';

        // Clear Monaco Editor
        if (editorInstance && monacoLoaded) {
            editorInstance.setValue(`# Select a language on the left and enter your problem.
# Your generated solution code will load here.`);
        }

        currentCodeOutput = '';
        currentExplanationOutput = '';
        currentComplexityOutput = '';

        // Switch back to Explanation tab
        const explanationTabBtn = document.querySelector('.tab-btn[data-tab="explanation"]');
        if (explanationTabBtn) explanationTabBtn.click();

        showToast('Cleared inputs and outputs', 'info');
    });

    // Copy actions
    async function copyCurrentCode(btn) {
        let codeToCopy = '';
        if (editorInstance && monacoLoaded) {
            codeToCopy = editorInstance.getValue();
        } else {
            codeToCopy = currentCodeOutput;
        }

        if (!codeToCopy || codeToCopy.startsWith('# Select a language')) {
            showToast('No solution code to copy!', 'error');
            return;
        }

        try {
            await navigator.clipboard.writeText(codeToCopy);
            showToast('Code copied to clipboard!', 'success');

            // Visual button updates
            btn.classList.add('copied');
            const originalHTML = btn.innerHTML;
            
            if (btn.id === 'editor-copy-btn') {
                btn.innerHTML = `<i data-lucide="check" class="btn-icon"></i><span>Copied!</span>`;
            } else {
                btn.innerHTML = `<i data-lucide="check" class="btn-icon"></i><span>Copied!</span>`;
            }
            lucide.createIcons();

            setTimeout(() => {
                btn.classList.remove('copied');
                btn.innerHTML = originalHTML;
                lucide.createIcons();
            }, 2000);

        } catch (err) {
            console.error('Clipboard copy failed:', err);
            showToast('Failed to copy to clipboard.', 'error');
        }
    }

    editorCopyBtn.addEventListener('click', () => copyCurrentCode(editorCopyBtn));
    headerCopyBtn.addEventListener('click', () => copyCurrentCode(headerCopyBtn));

    // Fullscreen Monaco Toggle
    editorFullscreenBtn.addEventListener('click', () => {
        const isFullscreen = monacoPaneWrapper.classList.contains('fullscreen-mode');
        
        if (isFullscreen) {
            monacoPaneWrapper.classList.remove('fullscreen-mode');
            editorFullscreenBtn.innerHTML = `<i data-lucide="maximize-2" class="btn-icon"></i>`;
            document.body.style.overflow = 'auto';
        } else {
            monacoPaneWrapper.classList.add('fullscreen-mode');
            editorFullscreenBtn.innerHTML = `<i data-lucide="minimize-2" class="btn-icon"></i>`;
            document.body.style.overflow = 'hidden'; // lock scrolling
            showToast('Press Esc or click button to exit Fullscreen', 'info');
        }
        lucide.createIcons();
        if (editorInstance && monacoLoaded) {
            setTimeout(() => editorInstance.layout(), 100);
        }
    });

    // Esc key exits fullscreen
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && monacoPaneWrapper.classList.contains('fullscreen-mode')) {
            monacoPaneWrapper.classList.remove('fullscreen-mode');
            editorFullscreenBtn.innerHTML = `<i data-lucide="maximize-2" class="btn-icon"></i>`;
            document.body.style.overflow = 'auto';
            lucide.createIcons();
            if (editorInstance && monacoLoaded) {
                setTimeout(() => editorInstance.layout(), 100);
            }
        }
    });

    // Download action
    function triggerDownloadSource() {
        let code = '';
        if (editorInstance && monacoLoaded) {
            code = editorInstance.getValue();
        } else {
            code = currentCodeOutput;
        }

        if (!code || code.startsWith('# Select a language')) {
            showToast('No solution code to download!', 'error');
            return;
        }

        const conf = languageConfig[selectedLanguage] || { label: 'solution.txt', ext: 'txt' };
        const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = conf.label;
        document.body.appendChild(a);
        a.click();
        
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast(`Downloaded ${conf.label}`, 'success');
    }

    editorDownloadBtn.addEventListener('click', triggerDownloadSource);
    headerDownloadBtn.addEventListener('click', triggerDownloadSource);

    // Share action (copies shareable summary info)
    headerShareBtn.addEventListener('click', () => {
        if (!currentCodeOutput) {
            showToast('Generate a solution first to share!', 'error');
            return;
        }

        const shareText = `Check out this solution generated by Prompt2Code for ${selectedLanguage.toUpperCase()}!
        
Time Complexity: ${timeBadge.textContent}
Space Complexity: ${spaceBadge.textContent}

Generated code:
${currentCodeOutput.substring(0, 150)}...`;

        navigator.clipboard.writeText(shareText)
            .then(() => {
                showToast('Share details copied to clipboard!', 'success');
            })
            .catch(() => {
                showToast('Failed to copy share details.', 'error');
            });
    });

    // Initialize character counter
    updateCharacterCount();
});
