# In the headset

The PC renders the room, and [Virtual Desktop](https://www.vrdesktop.net/) streams it to the headset. This is the only setup that has been used with a real headset (Quest 3).

## With Virtual Desktop
You need:

- a Windows 10 or 11 PC with a VR-capable graphics card (mine is an RTX 2070 Super) and Chrome
- the PC connected by cable to a 5 GHz router, and the headset on the same network
- the Virtual Desktop app from the store of your headset. It is a paid app by another developer, US$24.99 for Quest in December 2026. "Virtual Desktop Classic" on Steam is a different product for older headsets
- the free Streamer app from [vrdesktop.net](https://www.vrdesktop.net/) on the PC

Steps:

1. Start Virtual Desktop in the headset and connect to your PC.
2. Double-click `Start VibeWorldVR.cmd` on the PC. It connects Chrome to Virtual Desktop directly, without SteamVR.
3. Press "Enter VR".

I have not tried Meta Quest Link, Steam Link or SteamVR. They may work, since the room uses standard WebXR. If you test one, please [let me know](../CONTRIBUTING.md). This project is not affiliated with Virtual Desktop.

If the button "Enter VR" stays grey, Chrome does not see a headset yet: check that Virtual Desktop is connected, then reload the page. If the headset stays black, the room lets go by itself after ten seconds and writes the reason into `leistung.log`.

## Without a PC

The `public` folder also runs from any web host with https, for example GitHub Pages (a workflow is included and has to be started by hand). You open the page in the headset's browser and do not need Virtual Desktop. So far this has only run in the emulator. Mind map, questions, portals and project landmarks need the server, so they are missing there.
