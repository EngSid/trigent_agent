const BASE_CSP = {
  'default-src': ["'self'"],
  'script-src': [
    "'self'",
    "'unsafe-inline'", // Allow inline scripts
    'https://*.clerk.dev',
    'https://*.clerk.services',
    'https://cdn.jsdelivr.net',
    'https://topical-lamprey-77.clerk.accounts.dev',
    'https://cdn.oaistatic.com', // Allow ChatGPT's CDN
    'https://chatgpt.com',        // Allow ChatGPT
    'https://claude.ai',          // Allow Claude
    'https://gemini.google.com',  // Allow Gemini
    'https://apis.google.com',    // Allow Google APIs
    'https://ssl.gstatic.com',    // Allow Google SSL
    'https://www.googletagmanager.com' // Allow Google Tag Manager
    // Add any additional script sources as needed
  ],
  'worker-src': ["'self'", 'blob:'],
  'connect-src': [
    "'self'",
    'https://*.clerk.dev',
    'https://*.clerk.services',
    'https://topical-lamprey-77.clerk.accounts.dev',
    'https://chatgpt.com',
    'https://claude.ai',
    'https://gemini.google.com',
    'https://apis.google.com'
    // Add any additional connect sources as needed
  ],
  'img-src': [
    "'self'",
    'data:',
    'https://*.clerk.dev',
    'https://*.clerk.services',
    'https://img.clerk.com',
    'https://assets.clerk.dev',
    'https://cdn.oaistatic.com', // Allow ChatGPT's CDN
    'https://chatgpt.com',
    'https://claude.ai',
    'https://gemini.google.com',
    'https://www.gstatic.com'
    // Add any additional image sources as needed
  ],
  'style-src': [
    "'self'",
    "'unsafe-inline'", // Allow inline styles
    'https://cdn.oaistatic.com', // Allow ChatGPT's CDN
    'https://chatgpt.com',
    'https://claude.ai',
    'https://gemini.google.com',
    'https://fonts.googleapis.com' // Allow Google Fonts if used
    // Add any additional style sources as needed
  ],
  'font-src': [
    "'self'",
    'https://fonts.gstatic.com',
    'https://cdn.oaistatic.com', // Allow ChatGPT's CDN
    'https://claude.ai',
    'https://gemini.google.com'
    // Add any additional font sources as needed
  ],
  'frame-src': [
    "'self'",
    'https://*.clerk.dev',
    'https://chatgpt.com',
    'https://claude.ai',
    'https://gemini.google.com'
    // Add any additional frame sources as needed
  ]
};

/**
 * Merge base CSP with additional directives.
 * @param {object} additionalCsp - Additional CSP directives to merge.
 * @returns {string} - Merged CSP string.
 */
function mergeCsp(additionalCsp = {}) {
  const mergedCsp = { ...BASE_CSP };

  for (const directive in additionalCsp) {
    if (mergedCsp[directive]) {
      // Merge and deduplicate sources
      mergedCsp[directive] = Array.from(
        new Set([...mergedCsp[directive], ...additionalCsp[directive]])
      );
    } else {
      // Add new directives
      mergedCsp[directive] = additionalCsp[directive];
    }
  }

  // Convert mergedCsp object to CSP string
  const cspString = Object.entries(mergedCsp)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ');

  return cspString;
}

module.exports = { mergeCsp, BASE_CSP };
