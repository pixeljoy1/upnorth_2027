#!/usr/bin/env bash
# Sends dist/ to the hosting. Used by .github/workflows/publish.yml; needs lftp.
# HOST_SERVER    server name, such as md-in-45.webhostbox.net (add sftp:// in front if the hosting offers only SFTP)
# HOST_USER, HOST_PASSWORD    an FTP account made for this job
# HOST_FOLDER    the website's folder as that account sees it, often just /
# Nothing outside _astro/ is ever deleted: another website may share the folder.
set -euo pipefail
: "${HOST_SERVER:?}" "${HOST_USER:?}" "${HOST_PASSWORD:?}" "${HOST_FOLDER:?}"
test -f dist/.htaccess || { echo 'dist/ is not a launch build. Run npm run build:live first.'; exit 1; }
[[ $HOST_SERVER == *://* ]] || HOST_SERVER="ftp://$HOST_SERVER"
export LFTP_PASSWORD="$HOST_PASSWORD"
folder="${HOST_FOLDER%/}"
common='set cmd:fail-exit yes; set ftp:ssl-force yes; set ftp:ssl-protect-data yes; set net:max-retries 4; set net:timeout 30; set sftp:auto-confirm yes'
# New styles and pictures go first, then the pages that use them, then the ones no page uses any more.
lftp --env-password -u "$HOST_USER" "$HOST_SERVER" -e "$common
mirror -R --ignore-time --parallel=4 dist/_astro '$folder/_astro'
mirror -R --transfer-all --parallel=4 --exclude ^_astro/ dist/ '$folder/'
mirror -R --ignore-time --delete dist/_astro '$folder/_astro'
bye"
echo 'Uploaded.'
