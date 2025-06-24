const fs = require("fs-extra");
const path = require("path");
const os = require('os');

const srcConfig = path.join(__dirname, "../src/config");
const destConfig = path.join(__dirname, "../out/config");

const srcServices = path.join(__dirname, "../src/services");
const destServices = path.join(__dirname, "../out/services");

async function copyFiles() {
  try {
    console.log("Copying config files...");
    await fs.copy(srcConfig, destConfig);
    
    console.log("Copying service files...");
    await fs.copy(srcServices, destServices);

    console.log("Copy completed successfully!");
  } catch (err) {
    console.error("Error copying files:", err);
  }
}

// copyFiles();

if(os.platform() === 'win32') {
  console.log(`should copy files`);
  copyFiles();
} else {
  console.log(`building on ${os.platform()}`);
}