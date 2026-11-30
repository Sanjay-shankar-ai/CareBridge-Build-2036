import React from 'react';
import { Composition } from 'remotion';
import CareBridgeFilm from './CareBridgeFilm';
import CareBridgeUploadedRedub, { REDUB_FPS, REDUB_TOTAL_FRAMES } from './CareBridgeUploadedRedub';
import mediaManifest from './data/mediaManifest.json';

const calculateFilmMetadata = async ({ props }) => {
  const manifest = props.manifest || mediaManifest;
  return {
    fps: manifest.fps || 60,
    durationInFrames: manifest.totalFrames || 10500,
    props: {
      ...props,
      manifest,
    },
  };
};

export function RemotionRoot() {
  return (
    <>
      {/* Full HD 1920x1080 @ 60fps Studio Launch Film (H.264 CRF 14, AAC 320k) */}
      <Composition
        id="CareBridgeLaunch"
        component={CareBridgeFilm}
        durationInFrames={mediaManifest.totalFrames || 10500}
        fps={mediaManifest.fps || 60}
        width={1920}
        height={1080}
        defaultProps={{ manifest: mediaManifest }}
        calculateMetadata={calculateFilmMetadata}
      />

      {/* Native 4K UHD 3840x2160 @ 60fps Master */}
      <Composition
        id="CareBridgeLaunch4K"
        component={CareBridgeFilm}
        durationInFrames={mediaManifest.totalFrames || 10500}
        fps={mediaManifest.fps || 60}
        width={3840}
        height={2160}
        defaultProps={{ manifest: mediaManifest }}
        calculateMetadata={calculateFilmMetadata}
      />

      {/* User's Uploaded V1 Video Visuals + New Dignified ElevenLabs Voiceover + "Your own language." Fix */}
      <Composition
        id="CareBridgeUploadedRedub"
        component={CareBridgeUploadedRedub}
        durationInFrames={REDUB_TOTAL_FRAMES}
        fps={REDUB_FPS}
        width={1920}
        height={1080}
        defaultProps={{ manifest: mediaManifest }}
      />
    </>
  );
}
