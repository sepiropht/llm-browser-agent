#!/bin/bash
# The Brave container binds Chrome DevTools Protocol (CDP) to 127.0.0.1:9222
# *inside* the container by design — that port isn't reachable from outside
# without help. This proxies it to 0.0.0.0:9223, which docker-compose then
# maps back to the host. That's the wire an external agent talks over.
if ! command -v socat &>/dev/null; then
  apt-get update -qq && apt-get install -y -qq socat >/dev/null 2>&1
  echo "[custom-init] socat installed"
else
  echo "[custom-init] socat already present"
fi

(
  while ! ss -tln | grep -q ':9222 '; do sleep 1; done
  echo "[custom-init] Brave CDP detected, starting socat proxy 0.0.0.0:9223 -> 127.0.0.1:9222"
  exec socat TCP-LISTEN:9223,fork,reuseaddr,bind=0.0.0.0 TCP:127.0.0.1:9222
) &
