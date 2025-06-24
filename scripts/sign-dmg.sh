#!/bin/bash

set -e  # Exit on any error

# Configuration
CODESIGN_ID="Developer ID Application: Opnbook Inc. (P3CYFAK4MG)"
NOTARY_PROFILE="notary-profile"
DMG_DIR="release"
LOG_FILE="notarization.log"

echo "🚀 Starting signing and notarization process..." | tee "$LOG_FILE"

# Find all .dmg files in the release directory
find "$DMG_DIR" -name "*.dmg" -print0 | while IFS= read -r -d '' DMG; do
  echo "--------------------------------------" | tee -a "$LOG_FILE"
  echo "📦 Processing: $DMG" | tee -a "$LOG_FILE"

  # Signing the DMG
  echo "🔹 Signing $DMG..." | tee -a "$LOG_FILE"
  codesign --sign "$CODESIGN_ID" --timestamp --verbose=2 "$DMG" 2>&1 | tee -a "$LOG_FILE"
  echo "✅ Signing completed." | tee -a "$LOG_FILE"

  # Submit to Apple for notarization
  echo "🔹 Submitting $DMG for notarization..." | tee -a "$LOG_FILE"
  xcrun notarytool submit --keychain-profile "$NOTARY_PROFILE" --wait "$DMG" 2>&1 | tee -a "$LOG_FILE"
  echo "✅ Notarization completed." | tee -a "$LOG_FILE"

  # Staple the notarization ticket
  echo "🔹 Stapling notarization to $DMG..." | tee -a "$LOG_FILE"
  xcrun stapler staple "$DMG" 2>&1 | tee -a "$LOG_FILE"
  echo "✅ Stapling completed." | tee -a "$LOG_FILE"

  echo "🎉 Successfully signed, notarized, and stapled: $DMG" | tee -a "$LOG_FILE"
  echo "--------------------------------------" | tee -a "$LOG_FILE"
done

echo "✅ All .dmg files processed successfully!" | tee -a "$LOG_FILE"