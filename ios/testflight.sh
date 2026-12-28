#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(uname -s)" != Darwin ]]; then echo 'Xcode가 있는 Mac에서 실행하세요.' >&2; exit 1; fi
version=$(xcodebuild -version | awk '/^Xcode /{print int($2)}')
if [[ "$version" -lt 26 ]]; then echo 'Xcode 26 이상을 선택하세요.' >&2; exit 1; fi
args=(-project ios/Emberwood.xcodeproj -scheme Emberwood -configuration Release -destination 'generic/platform=iOS')
out=$(mktemp -d "${TMPDIR:-/tmp}/Emberwood.XXXXXXXX")
echo "빌드 폴더 $out"
case "${1:-check}" in
 check)
  xcodebuild "${args[@]}" -derivedDataPath "$out" CODE_SIGNING_ALLOWED=NO build
  app="$out/Build/Products/Release-iphoneos/Emberwood.app"
  for file in index.html device.js control.js title.webp glade.webp \
              lighting.js scenery.js shaders.js materials.js sky.js grove.js raster.js \
              vista0.webp vista1.webp vista3.webp; do
    test -s "$app/public/$file"
  done
  test -s "$app/Assets.car"
  test -s "$app/PrivacyInfo.xcprivacy"
  echo '서명 전 빌드와 게임 리소스 확인 완료'
  ;;
 upload)
  team="${2:-}"
  bundle="${3:-com.unplugd.emberwood}"
  number="${4:-1}"
  if ! [[ "$team" =~ ^[A-Z0-9]{10}$ && "$bundle" =~ ^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$ && "$number" =~ ^[1-9][0-9]*$ ]]; then
    echo 'bash ios/testflight.sh upload TEAM_ID BUNDLE_ID BUILD_NUMBER' >&2; exit 2
  fi
  xcodebuild "${args[@]}" -allowProvisioningUpdates DEVELOPMENT_TEAM="$team" PRODUCT_BUNDLE_IDENTIFIER="$bundle" CURRENT_PROJECT_VERSION="$number" -archivePath "$out/Game.xcarchive" archive
  cat >"$out/upload.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>upload</string>
<key>teamID</key><string>$team</string>
<key>signingStyle</key><string>automatic</string>
<key>manageAppVersionAndBuildNumber</key><false/>
<key>uploadSymbols</key><true/>
</dict></plist>
EOF
  xcodebuild -exportArchive -archivePath "$out/Game.xcarchive" -exportOptionsPlist "$out/upload.plist" -exportPath "$out/export" -allowProvisioningUpdates
  echo 'App Store Connect에서 빌드 처리 상태를 확인하세요.'
  ;;
 *) echo 'check 또는 upload를 지정하세요.' >&2; exit 2;;
esac
