#!/usr/bin/env bash
# Sends dist/ to the hosting. Used by .github/workflows/publish.yml; needs lftp.
# HOST_SERVER    server name, such as md-in-45.webhostbox.net (add sftp:// in front if the hosting offers only SFTP)
# HOST_USER, HOST_PASSWORD    an FTP account made for this job
# HOST_FOLDER    the website's folder as that account sees it, often just /
# It stops if the folder still holds a WordPress site, so the old website can never be overwritten by accident.
# Nothing outside _astro/ is ever deleted: another website may share the folder.
set -euo pipefail
: "${HOST_SERVER:?}" "${HOST_USER:?}" "${HOST_PASSWORD:?}" "${HOST_FOLDER:?}"
test -f dist/.htaccess || { echo 'dist/ is not a launch build. Run npm run build:live first.'; exit 1; }
[[ $HOST_SERVER == *://* ]] || HOST_SERVER="ftp://$HOST_SERVER"
export LFTP_PASSWORD="$HOST_PASSWORD"
folder="${HOST_FOLDER%/}"
common='set cmd:fail-exit yes; set ftp:ssl-force yes; set ftp:ssl-protect-data yes; set net:max-retries 10; set net:reconnect-interval-base 5; set net:timeout 30; set sftp:auto-confirm yes'
there=$(lftp --env-password -u "$HOST_USER" "$HOST_SERVER" -e "$common
cls -1 '$folder/'
bye")
if grep -qE '(^|/)wp-(login\.php|config\.php|includes|admin)' <<< "$there"; then
  echo 'Stopped, nothing was changed: this folder holds the old WordPress site. HOST_FOLDER or the FTP account points to the wrong place, or the old site has not been moved out yet (docs/09-launch.md).'; exit 1
fi
# New styles and pictures go first, then the pages that use them, then the ones no page uses any more.
# Hosting servers drop a file now and then, so a failed round is tried again before giving up.
for round in 1 2 3 4; do
  if lftp --env-password -u "$HOST_USER" "$HOST_SERVER" -e "$common
mirror -R --ignore-time --parallel=3 dist/_astro '$folder/_astro'
mirror -R --transfer-all --parallel=3 --exclude ^_astro/ dist/ '$folder/'
mirror -R --ignore-time --delete dist/_astro '$folder/_astro'
bye"; then echo 'Uploaded.'; exit 0; fi
  echo "Round $round did not finish."; sleep 5
done
echo 'The upload did not finish. The site may hold a mix of old and new pages: run it again.'; exit 1
