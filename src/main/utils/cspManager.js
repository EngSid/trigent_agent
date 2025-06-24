const serviceConfig = require('../../config/serviceConfig.json');

/**
 * Retrieves the service details, including URL and CSP directives.
 * @param {string} service - The name of the service.
 * @returns {object} - An object containing the service URL and CSP directives.
 */
function getServiceDetails(service) {
  const serviceDetails = serviceConfig[service];
  if (serviceDetails) {
    return { url: serviceDetails.url, csp: serviceDetails.csp || {} };
  } else {
    console.error(`Service ${service} not found in configuration.`);
    return { url: '', csp: {} };
  }
}

module.exports = { getServiceDetails };
