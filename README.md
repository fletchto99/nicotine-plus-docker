# Nicotine-plus-docker

![Build Status](https://github.com/fletchto99/nicotine-plus-docker/actions/workflows/publish_release.yml/badge.svg)
![Docker Pulls](https://img.shields.io/docker/pulls/fletchto99/nicotine-plus-docker)

[Nicotine+](https://nicotine-plus.org/) is an open source graphical client for the Soulseek peer-to-peer network. As per their website, Nicotine+ aims to be a pleasant, Free and Open Source (FOSS) alternative to the official Soulseek client, providing additional functionality while keeping current with the Soulseek protocol.

## Supported Architectures

| Architecture | Available | Tag |
| :----: | :----: | ---- |
| x86-64 | ✅ | latest |
| arm64 | ✅ | latest |

## Application Setup

The application can be accessed at:

* `https://yourhost:6081/` (recommended)
* `http://localhost:6080/` (only works from the same machine)

> **⚠️ Breaking Change (Selkies migration):** The underlying [Selkies](https://github.com/selkies-project/selkies) web client now uses the WebCodecs API for video decoding, which requires a [Secure Context](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts). This means **plain HTTP access only works via `localhost`**. For remote access, you must use HTTPS on port `6081` or place the container behind a reverse proxy with HTTPS termination (e.g. [SWAG](https://github.com/linuxserver/docker-swag)). A self-signed certificate is automatically generated on first run.

### Upgrading to Selkies 2

Selkies is supplied by the LinuxServer `baseimage-selkies:debiantrixie` base
image, not installed separately. Rebuilding with `--pull` picks up Selkies 2
without changing the Debian release. After an updated Nicotine+ image is
published, pull it and recreate your container:

```bash
docker compose pull nicotine-plus
docker compose up -d nicotine-plus
```

Keep your existing `/config` and download mounts; the HTTP/HTTPS ports and
Nicotine+ settings are unchanged. Back up `/config` before upgrading.

If Nicotine+ was minimized, **recreate** the container with the updated image
as shown above. Restarting the old container does not pick up new defaults.
Selkies now keeps Nicotine+ maximized (`SELKIES_WM_MAXIMIZE=true|locked`) and
hides its window-manager title bar and buttons. To allow normal window sizing
and minimization, set `SELKIES_WM_MAXIMIZE=false`, `SELKIES_WM_DECORATIONS=true`
and `DISABLE_WINDOW_BUTTONS=false` in your container environment and recreate it.

If you customized Selkies in your Compose file:

* Remove `SELKIES_ENCODER` to use the new multi-codec defaults, or replace `x264enc` with `h264enc`. Remove striped encoder overrides; current Selkies releases no longer support them.
* Rename `SELKIES_H264_*` settings to `SELKIES_VIDEO_*` (for example, `SELKIES_VIDEO_CRF`).
* Remove `DISABLE_ZINK` and `MAX_RES`; they are no longer used.

WebSockets remain the default transport; WebRTC is optional and does not
require any port changes unless you explicitly enable it. See the centralized
[Selkies documentation](https://docs.linuxserver.io/selkies/) for current
configuration and migration details.

## Usage

Here are some example snippets to help you get started creating a container.

### docker-compose (recommended)

```yaml
---
services:
  nicotine-plus:
    image: ghcr.io/fletchto99/nicotine-plus-docker:latest
    container_name: nicotine-plus
    environment:
      - PUID=1000
      - PGID=1000
    volumes:
      - /path/to/data:/config
      - /path/to/downloads:/data/downloads
      - /path/to/incomplete:/data/incomplete_downloads
    ports:
      - 6080:6080
      - 6081:6081
      - 2234-2239:2234-2239
    shm_size: "1gb"
    restart: unless-stopped
```

### docker cli

```bash
docker run -d \
  --name=nicotine-plus \
  -e PUID=1000 \
  -e PGID=1000 \
  -p 6080:6080 \
  -p 6081:6081 \
  -p 2234-2239:2234-2239 \
  -v /path/to/data:/config \
  -v /path/to/downloads:/data/downloads \
  -v /path/to/incomplete:/data/incomplete_downloads \
  --shm-size="1gb" \
  --restart unless-stopped \
  ghcr.io/fletchto99/nicotine-plus-docker:latest
```

## Parameters

Container images are configured using parameters passed at runtime (such as those above). These parameters are separated by a colon and indicate `<external>:<internal>` respectively. For example, `-p 3001:3001` would expose port `3001` from inside the container to be accessible from the host's IP on port `3001` outside the container.

| Parameter | Function |
| :----: | --- |
| `-p 6080` | Nicotine+ desktop gui (HTTP, localhost only). |
| `-p 6081` | Nicotine+ desktop gui (HTTPS, recommended for remote access). |
| `-p 2234-2239` | Nicotine+ P2P ports. |
| `-e PUID=1000` | for UserID - see below for explanation. |
| `-e PGID=1000` | for GroupID - see below for explanation. |
| `-v /config` | Where Nicotine+ should store configuration and queue data. |
| `-v /data/downloads` | Where Nicotine+ should store complete downloads. |
| `-v /data/incomplete_downloads` | Where Nicotine+ should store data during the download process. |
| `--shm-size=1gb` | Recommended for stability. |

### Optional run configurations

| Variable | Description |
| :----: | --- |
| `--device /dev/dri:/dev/dri` | Mount an Intel/AMD render device for hardware acceleration. Detected automatically on x86-64; ARM64 requires opting in with `AUTO_GPU=true` or setting `DRI_NODE`. |

NVIDIA acceleration is also supported through the NVIDIA Container Toolkit.
Selkies 2 requires host driver 580+ and toolkit 1.20.1+, with
`/dev/nvidia-modeset` passed through. See the
[GPU guide](https://docs.linuxserver.io/selkies/user-guide/gpu/) for the full setup.

### Options in all Selkies-based GUI containers

This container is based on LinuxServer's [Docker Baseimage Selkies](https://github.com/linuxserver/docker-baseimage-selkies) which means there are additional environment variables and run configurations to enable or disable specific functionality.

#### Selkies defaults in this image

| Environment setting | Effect |
| --- | --- |
| `SELKIES_WM_MAXIMIZE=true\|locked` | Keeps Nicotine+ maximized and prevents minimization. |
| `SELKIES_WM_DECORATIONS=false` | Hides the window-manager title bar. |
| `DISABLE_WINDOW_BUTTONS=true` | Removes the window-manager buttons. |
| `SELKIES_UI_LAYOUT=edge,default` | Starts with a floating edge button; the layout toggle switches to the sidebar. |
| `SELKIES_FRAMERATE=30` | Starts the stream at 30 FPS. |
| `SELKIES_VIDEO_FULLCOLOR=true` | Uses 4:4:4 color when the encoder and browser support it. Set to `false` to reduce bandwidth. |
| `SELKIES_AUDIO_ON_START=false` | Starts with audio off; users can turn it on in the browser. |
| `SELKIES_ENABLE_BINARY_CLIPBOARD=false` | Disables binary clipboard sync but keeps text clipboard sync available. |
| `SELKIES_ENABLE_SHARING=false\|locked` | Disables session sharing. |
| `SELKIES_MICROPHONE_ENABLED=false\|locked` | Disables microphone forwarding. |

`|locked` means the browser cannot change the setting. To override an image
default, set the variable in the container environment and recreate the container.
See the [Selkies settings reference](https://docs.selkies.io/latest/settings/) for other options.

#### Optional environment variables

| Variable | Description |
| :----: | --- |
| `NICOTINE_CLI` | Additional CLI flags to pass to Nicotine+. |
| `CUSTOM_PORT` | Internal port the container listens on for HTTP if it needs to be swapped from the default `6080`. |
| `CUSTOM_HTTPS_PORT` | Internal port the container listens on for HTTPS if it needs to be swapped from the default `6081`. |
| `CUSTOM_USER` | HTTP Basic auth username, `abc` is default. |
| `PASSWORD` | HTTP Basic auth password, `abc` is default. If unset there will be no auth. |
| `SUBFOLDER` | Subfolder for the application if running a subfolder reverse proxy, need both slashes IE `/subfolder/`. |
| `TITLE` | The page title displayed on the web browser, default `Nicotine+`. |
| `LC_ALL` | Set the language for the container IE `fr_FR.UTF-8`. |

### Security Hardening

This container ships with sensible security defaults enabled:

| Variable | Default | Description |
| :----: | :----: | --- |
| `HARDEN_DESKTOP` | `true` | Disables sudo, terminal emulators, and `xdg-open`/`exo-open`. Also hides file transfer and app launcher UI in Selkies sidebar. |
| `HARDEN_OPENBOX` | `true` | Disables close button, right-click/middle-click menus, and escape keybinds. Automatically enables `RESTART_APP` so Nicotine+ restarts if closed. |
| `NO_WEBCAM` | `true` | Disables Selkies 2's virtual webcam and browser camera forwarding. |
| `NO_STEAM` | `true` | Removes the built-in Steam installer from this single-application image. |

Set the `HARDEN_*` variables or `NO_STEAM` to `false` to disable those
restrictions. `NO_WEBCAM` is presence-based: setting it to `false` does not
enable webcam forwarding.

#### Additional hardening options

| Variable | Description |
| :----: | --- |
| `SELKIES_MASTER_TOKEN` | Enables token-based authentication instead of basic auth. See [Selkies security docs](https://docs.linuxserver.io/selkies/user-guide/security/) for details. |
| `SELKIES_ENABLE_CLIPBOARD` | Set to `false` to disable clipboard sync between host and container. |

> **Note:** The built-in basic auth (`PASSWORD`) is a convenience feature, not a robust security mechanism. For internet-facing deployments, place the container behind a reverse proxy with proper authentication (e.g. [SWAG](https://github.com/linuxserver/docker-swag)).

## Environment variables from files (Docker secrets)

You can set any environment variable from a file by using a special prepend `FILE__`.

As an example:

```bash
-e FILE__PASSWORD=/run/secrets/mysecretpassword
```

Will set the environment variable `PASSWORD` based on the contents of the `/run/secrets/mysecretpassword` file.

## Umask for running applications

For all of our images we provide the ability to override the default umask settings for services started within the containers using the optional `-e UMASK=022` setting.
Keep in mind umask is not chmod it subtracts from permissions based on its value it does not add. Please read up [here](https://en.wikipedia.org/wiki/Umask) before asking for support.

## User / Group Identifiers

When using volumes (`-v` flags) permissions issues can arise between the host OS and the container, we avoid this issue by allowing you to specify the user `PUID` and group `PGID`.

Ensure any volume directories on the host are owned by the same user you specify and any permissions issues will vanish like magic.

In this instance `PUID=1000` and `PGID=1000`, to find yours use `id user` as below:

```bash
  $ id username
    uid=1000(dockeruser) gid=1000(dockergroup) groups=1000(dockergroup)
```

## Support Info

* Shell access whilst the container is running: `docker exec -it nicotine-plus /bin/bash`
* To monitor the logs of the container in realtime: `docker logs -f nicotine-plus`
* container version number
  * `docker inspect -f '{{ index .Config.Labels "build_version" }}' nicotine-plus`
* image version number
  * `docker inspect -f '{{ index .Config.Labels "build_version" }}' ghcr.io/fletchto99/nicotine-plus-docker:latest`

## Building locally

The build verifies the Nicotine+ release archive against its upstream SHA-256
checksum before extracting it.

If you want to make local modifications to these images for development purposes or just to customize the logic:

```bash
git clone https://github.com/fletchto99/nicotine-plus-docker.git
cd nicotine-plus-docker
docker build \
  --no-cache \
  --pull \
  --build-arg VERSION="$(cat .github/.current-release)" \
  --build-arg BUILD_DATE="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
  -t ghcr.io/fletchto99/nicotine-plus-docker:latest .
```

## CI and release publishing

Pull requests run build checks and workflow linting, plus browser smoke tests on
native AMD64 and ARM64 runners. Browser tests use Node.js 24.
Build checks pull the current base image, and smoke tests require Selkies 2.x
and incoming video on both HTTPS and localhost HTTP.

Publishing builds each architecture once on a native runner with a shared UTC
build timestamp and uploads the images to GHCR by digest. Both image digests
must pass the smoke tests before the release tags are updated in GHCR and
Docker Hub; the tested images are not rebuilt for publishing.

Scheduled weekly publishes bypass build caches and pull current base images to
refresh installed dependencies.

## Versions

* **09.12.26:** - Updated for Selkies 2 on Debian Trixie, with multi-codec migration guidance and streaming smoke checks. Disabled the new virtual webcam and Steam installer by default.
* **17.09.26:** - Migrated to Debian Trixie base (from Ubuntu Noble).
* **09.04.26:** - Migrated to Ubuntu Noble base (from Arch Linux). Nicotine+ installed from official PPA.
* **02.04.26:** - Migrated to baseimage-selkies (from baseimage-kasmvnc). Arch Linux base with Wayland support. **Breaking:** Remote HTTP access no longer works; use HTTPS (`:6081`) or a reverse proxy instead (see [Application Setup](#application-setup)).
* **19.07.23:** - Initial release.
