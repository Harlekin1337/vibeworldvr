# Speaking and listening

**Talking to the agent.** Lift your left wrist, look at the watch and speak. Lower the arm and the sentence is done. It stands in front of you for two seconds; the flat right hand (or B) takes it back, otherwise it goes to the agent of the room. The spark "Talk" on the watch does the same. The ear opens only while you look at the watch, once each time you lift the arm, and the words are recognised on your computer.

**A real conversation.** Claude Code has voice calls of its own (beta, desktop app, button "Talk to Claude"). Open a session in the folder of this project and call: [in a voice call](voice-call.md) tells the agent how to find out which room you are in and to show things there. While the call runs the room neither listens nor reads aloud, so nothing is heard twice (Windows).

**Hearing the answers.** The room can read them aloud (panel, Shape, "Reads aloud"). The sound comes from where the being is. Lifting the wrist, the pause and leaving the room silence it.

Without further steps a voice of your browser speaks, if there is one on your computer. A better voice lies in the folder `stimme/` and is not part of this repository:

1. `npm install --prefix stimme sherpa-onnx-node@2.0.4` (Apache-2.0)
2. Unpack [sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2) (129 MB) into `stimme/modell`, so that `stimme/modell/tts.json` exists. The model Supertonic 3 by Supertone Inc. is under the OpenRAIL-M licence, which lists uses that are not allowed. Read it before you hand the voice on.
3. Start the room again.

It needs no graphics card and sends nothing over the net. The model knows 31 languages, the room uses it in German and English.

**What was checked:** the steps and the sound file, by automatic tests ([voice.yml](../.github/workflows/voice.yml)). Not checked: a real microphone in a headset, and how the voice sounds there.
