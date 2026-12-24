# FFmpeg distribution — Electron 45.7.0 Windows x64
This standalone game uses the unmodified dynamic FFmpeg library shipped by Electron (LGPL 2.1+). The precise binary SHA256 in RC9/RC10 is `4dd4b5d353bd7e9e52b3f8fb14e5e3b3bf3671f24b5f1481cd2c784e4dc300c9`. The Electron and Chromium notices are already in the Windows runtime.

Exact upstream source chain: Electron v45.7.0 → Chromium 156.0.8078.129 → Chromium FFmpeg fork `9db86ce5b5b454dfc96c435f9f0723012980c37f`, with the five ordered Electron patches. Official code: https://github.com/electron/electron/tree/v45.7.0 and https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/9db86ce5b5b454dfc96c435f9f0723012980c37f .

The separate verified `VOIDWARD-TD-FFmpeg-Source-v45.7.0.zip` source package includes the patched source, configuration, license and build supplement. Public Steam distribution must include this archive or make it available from the same download location at no charge, together with the third-party notice. Do not restrict compatible DLL replacement or reverse engineering to debug modifications. The full Windows candidate distributed privately for review includes these files; ordinary CI artifacts are development builds and do not independently constitute an approved commercial package. See https://ffmpeg.org/legal.html .

The stock Electron FFmpeg build includes codecs whose patent implications may be separate from LGPL. No Windows replacement/rebuild or legal/patent clearance is asserted. Do not declare complete license clearance before the remaining audit.
