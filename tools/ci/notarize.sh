#!/bin/bash
set -euo pipefail
umask 077
work=$(mktemp -d)
keychain="$work/signing.keychain-db"
cleanup() {
  if [[ -f "$keychain" ]]; then security delete-keychain "$keychain"; fi
  rm -rf "$work"
}
trap cleanup EXIT
out=$PWD/out
version=$(node -p 'require("./package.json").version')
cd "$work"
app="Goose Overlay.app"
tar xzf "$out/Goose.app.tar.gz" "$app"
plist="$app/Contents/Info.plist"
[[ $(plutil -extract CFBundleIdentifier raw "$plist") == com.hsi.goose ]]
[[ $(plutil -extract CFBundleShortVersionString raw "$plist") == "$version" ]]
[[ $(plutil -extract CFBundleExecutable raw "$plist") == tauri-app ]]
archs=$(lipo -archs "$app/Contents/MacOS/tauri-app")
[[ "$archs" == "x86_64 arm64" || "$archs" == "arm64 x86_64" ]]
codesign --verify --deep --strict "$app"

# Use an isolated keychain on the disposable Actions runner.
if [[ ${GITHUB_ACTIONS:-} == true ]]; then
  password=$(openssl rand -hex 32)
  security create-keychain -p "$password" "$keychain"
  security set-keychain-settings -lut 7200 "$keychain"
  security unlock-keychain -p "$password" "$keychain"
  printf %s "$CERTIFICATE" | base64 -D > identity.p12
  security import identity.p12 -P "$CERTIFICATE_PASSWORD" -T /usr/bin/codesign -k "$keychain"
  rm identity.p12
  security list-keychains -d user -s "$keychain"
  security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$password" "$keychain" >/dev/null
  printf %s "$APPLE_NOTARY_PRIVATE_KEY" > notary.p8
  unset CERTIFICATE CERTIFICATE_PASSWORD APPLE_NOTARY_PRIVATE_KEY
  auth=(--key "$work/notary.p8" --key-id "$APPLE_NOTARY_KEY_ID" --issuer "$APPLE_NOTARY_ISSUER_ID")
else
  auth=(--keychain-profile "${GOOSE_NOTARY_PROFILE:?}")
fi
identity=$(security find-identity -v -p codesigning | awk '/Developer ID Application: .*\(D925G8G7CS\)/ {print $2}')
[[ "$identity" =~ ^[A-F0-9]{40}$ ]]
codesign --force --timestamp --options runtime --sign "$identity" "$app"
codesign --verify --deep --strict "$app"

# Apple issues tickets for the disk image and the application inside it.
mkdir volume
ditto "$app" "volume/$app"
ln -s /Applications volume/Applications
dmg="$out/Goose-universal.dmg"
hdiutil create -ov -format UDZO -fs HFS+ -volname "Goose Overlay" -srcfolder volume "$dmg"
codesign --timestamp --sign "$identity" "$dmg"
xcrun notarytool submit "$dmg" "${auth[@]}" --wait --timeout 45m --output-format json > result.json
jq '{id,status,message}' result.json
jq -e '.status == "Accepted"' result.json >/dev/null
for target in "$dmg" "$app"; do
  xcrun stapler staple "$target"
  xcrun stapler validate "$target"
  codesign --verify --strict "$target"
done
spctl --assess --type open --context context:primary-signature -vv "$dmg"
ditto -c -k --sequesterRsrc --keepParent "$app" "$out/Goose-$version.zip"
ditto -x -k "$out/Goose-$version.zip" extracted
xcrun stapler validate "extracted/$app"
spctl --assess --type execute -vv "extracted/$app"
COPYFILE_DISABLE=1 tar -czf "$out/Goose.app.tar.gz" "$app"
mkdir updater
tar xzf "$out/Goose.app.tar.gz" -C updater
codesign --verify --strict --deep "updater/$app"
spctl --assess --type execute -vv "updater/$app"
