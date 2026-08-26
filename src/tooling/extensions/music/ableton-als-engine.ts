/**
 * ❖ LUMI MUSIC — Ableton Live Set (.als) Generator Engine
 * Generates standards-compliant, gzipped XML Ableton Live Sets with track grouping,
 * color-coding, cue markers (Intro, Buildup 1, Drop 1, Breakdown, Buildup 2, Drop 2, Outro), and stem routing.
 */

import zlib from 'zlib';
import type { ArrangementMatrix, RootMusicalKey } from "./music-contracts.js";
import { STEM_DEFINITIONS } from "./musical-models.js";

export interface AbletonGeneratorOptions {
  projectName?: string;
  bpm?: number;
  key?: RootMusicalKey;
  arrangement?: ArrangementMatrix;
}

export class AbletonAlsEngine {
  readonly projectName: string;
  readonly bpm: number;
  readonly key: RootMusicalKey;
  readonly arrangement?: ArrangementMatrix;

  constructor(options: AbletonGeneratorOptions = {}) {
    this.projectName = options.projectName ?? 'LUMI_Festival_Harness';
    this.bpm = options.bpm ?? 145;
    this.key = options.key ?? 'F';
    this.arrangement = options.arrangement;
  }

  generateAlsBuffer(): Buffer {
    const xml = this.buildLiveSetXml();
    return zlib.gzipSync(Buffer.from(xml, 'utf-8'));
  }

  buildLiveSetXml(): string {
    const totalBeats = (this.arrangement?.totalBars ?? 88) * 4;
    const abletonColors = [13, 25, 42, 60, 50, 48, 22, 35, 68, 55, 12];

    let trackXmlList = '';
    let trackId = 1;

    STEM_DEFINITIONS.forEach((stem, index) => {
      const colorIndex = abletonColors[index % abletonColors.length];
      const stemFileName = `Stems/${stem.name}.wav`;

      trackXmlList += `
      <AudioTrack Id="${trackId}">
        <LomId Value="0" />
        <LomIdView Value="0" />
        <IsContentSelected Value="false" />
        <Name>
          <EffectiveName Value="${stem.name}" />
          <UserName Value="${stem.name}" />
          <Annotation Value="LUMI Touring Stem: ${stem.group} layer" />
          <MemorizedFirstClipName Value="${stem.name}" />
        </Name>
        <Color Value="${colorIndex}" />
        <TrackGroupId Value="-1" />
        <TrackViewSettings>
          <Height Value="120" />
          <IsExpanded Value="true" />
        </TrackViewSettings>
        <DeviceChain>
          <Mixer>
            <Volume>
              <Manual Value="${stem.defaultVol}" />
            </Volume>
            <Pan>
              <Manual Value="${stem.pan}" />
            </Pan>
            <Speaker>
              <Manual Value="true" />
            </Speaker>
            <SoloSink Value="false" />
          </Mixer>
          <MainSequencer>
            <Sample>
              <ArrangerAutomation>
                <Events>
                  <AudioClip Id="${100 + trackId}" Time="0">
                    <LomId Value="0" />
                    <LomIdView Value="0" />
                    <CurrentStart Value="0" />
                    <CurrentEnd Value="${totalBeats}" />
                    <Loop>
                      <LoopStart Value="0" />
                      <LoopEnd Value="${totalBeats}" />
                      <StartRelative Value="0" />
                      <LoopOn Value="false" />
                      <HiddenLoopStart Value="0" />
                      <HiddenLoopEnd Value="${totalBeats}" />
                    </Loop>
                    <Name Value="${stem.name}" />
                    <Color Value="${colorIndex}" />
                    <SampleRef>
                      <FileRef>
                        <RelativePathType Value="3" />
                        <RelativePath Value="${stemFileName}" />
                        <Path Value="${stemFileName}" />
                        <Type Value="1" />
                        <Data />
                      </FileRef>
                      <DefaultDuration Value="${totalBeats * 480}" />
                      <DefaultSampleRate Value="48000" />
                    </SampleRef>
                  </AudioClip>
                </Events>
              </ArrangerAutomation>
            </Sample>
          </MainSequencer>
        </DeviceChain>
      </AudioTrack>`;
      trackId++;
    });

    // Dynamic Locators for all sections
    let locatorListXml = '';
    let locatorId = 1;
    if (this.arrangement?.sections) {
      this.arrangement.sections.forEach(sec => {
        const timeBeat = (sec.startBar - 1) * 4;
        locatorListXml += `
        <Locator Id="${locatorId}">
          <Time Value="${timeBeat}" />
          <Name Value="${sec.name.replace(/&/g, '&amp;')}" />
          <Annotation Value="${sec.description.replace(/&/g, '&amp;')}" />
        </Locator>`;
        locatorId++;
      });
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<Ableton MajorVersion="5" MinorVersion="11.0_431" SchemaChangeCount="4" Creator="Ableton Live 11.3.10" Revision="a39527f66a6a">
  <LiveSet>
    <NextPointeeId Value="500" />
    <OverwriteProtectionNumber Value="2817" />
    <LomId Value="0" />
    <LomIdView Value="0" />
    <Tracks>
      ${trackXmlList}
    </Tracks>
    <MasterTrack Id="999">
      <LomId Value="0" />
      <LomIdView Value="0" />
      <Name>
        <EffectiveName Value="MASTER (EDC FESTIVAL RIG)" />
        <UserName Value="MASTER" />
        <Annotation Value="LUMI Touring Master Bus (-4.5 LUFS Target)" />
      </Name>
      <DeviceChain>
        <Mixer>
          <Volume>
            <Manual Value="1.0" />
          </Volume>
          <Pan>
            <Manual Value="0.0" />
          </Pan>
          <Speaker>
            <Manual Value="true" />
          </Speaker>
        </Mixer>
      </DeviceChain>
    </MasterTrack>
    <Tempo>
      <Manual Value="${this.bpm}" />
    </Tempo>
    <TimeSignature>
      <TimeSignatures>
        <RemoteableTimeSignature>
          <Numerator Value="4" />
          <Denominator Value="4" />
          <Time Value="0" />
        </RemoteableTimeSignature>
      </TimeSignatures>
    </TimeSignature>
    <Locators>
      ${locatorListXml}
    </Locators>
  </LiveSet>
</Ableton>`;
  }
}
