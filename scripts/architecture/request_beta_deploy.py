#!/usr/bin/env python3
"""Use an optional preconfigured *beta-specific* Render hook from Actions
Secrets. Never accepts a chat API key, logs a hook URL, edits service settings,
creates infrastructure, clears the cache or reports deployment as verified.
"""
import os
import re
import sys
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from urllib.request import Request, urlopen

BRANCH = 'arena/073fce74-ayrovi-beta1'


def validated_hook_url(hook, commit):
    if not re.fullmatch(r'[a-fA-F0-9]{40}', commit):
        raise ValueError('EXACT_COMMIT_REQUIRED')
    url = urlsplit(hook)
    if (url.scheme != 'https' or url.netloc != 'api.render.com' or url.fragment
            or not re.fullmatch(r'/deploy/srv-[a-zA-Z0-9]+', url.path)):
        raise ValueError('BETA_RENDER_HOOK_REQUIRED')
    pairs = parse_qsl(url.query, keep_blank_values=True)
    keys = [v for k, v in pairs if k == 'key']
    if len(keys) != 1 or not keys[0] or any(k not in ('key', 'ref') for k, _ in pairs):
        raise ValueError('BETA_RENDER_HOOK_KEY_REQUIRED')
    pairs = [(k, v) for k, v in pairs if k != 'ref'] + [('ref', commit)]
    return urlunsplit((url.scheme, url.netloc, url.path, urlencode(pairs), ''))


def main():
    if os.environ.get('GITHUB_REF_NAME') != BRANCH:
        print('::error::Beta deployment request is restricted to the current owner-authorized branch.')
        return 1
    hook = os.environ.get('BETA1_RENDER_DEPLOY_HOOK', '').strip()
    if not hook:
        print('::notice::No beta-specific deploy hook configured. This push can only use the existing Render Git auto-deploy connection; live verification will determine whether it actually deployed.')
        return 0
    try:
        url = validated_hook_url(hook, os.environ.get('GITHUB_SHA', ''))
        with urlopen(Request(url, data=b'', method='POST'), timeout=25) as response:
            ok = 200 <= response.status < 300
        if not ok:
            raise ValueError('HOOK_REQUEST_REJECTED')
        print('::notice::A deployment was requested through the securely preconfigured beta hook with the exact commit ref. This is not deployment verification.')
        return 0
    except Exception:
        # Exceptions can contain the signed URL. Never print them or response bodies.
        print('::error::Beta deploy hook request failed or its configuration was invalid; no hook URL or credential was logged. Check the beta-specific hook in GitHub Secrets.')
        return 1


if __name__ == '__main__':
    sys.exit(main())
