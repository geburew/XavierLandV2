import type { ToolAdapter } from './_shared';
import { webToPromptAdapter } from './webToPrompt';
import { linkBypassAdapter } from './linkBypass';
import { websiteClonerAdapter } from './websiteCloner';
import { aiImageEditorAdapter } from './aiImageEditor';
import { facebookDownloaderAdapter } from './facebookDownloader';
import { aiUpscalerAdapter } from './aiUpscaler';
import { githubDownloaderAdapter } from './githubDownloader';
import { githubProfileAdapter } from './githubProfile';
import { instagramDownloaderAdapter } from './instagramDownloader';
import { mediafireDownloaderAdapter } from './mediafireDownloader';
import { reminiVideoHdAdapter } from './reminiVideoHd';
import { reminiPhotoEnhancerAdapter } from './reminiPhotoEnhancer';
import { backgroundRemoverAdapter } from './backgroundRemover';
import { aiImageDetectorAdapter } from './aiImageDetector';
import { spotifyDownloaderAdapter } from './spotifyDownloader';
import { mlbbLookupAdapter } from './mlbbLookup';
import { tiktokProfileAdapter } from './tiktokProfile';
import { tiktokDownloaderAdapter } from './tiktokDownloader';
import { tiktokStickerExtractorAdapter } from './tiktokStickerExtractor';
import { catboxUploaderAdapter } from './catboxUploader';
import { perchanceImageGeneratorAdapter } from './perchanceImageGenerator';
import { pollinationsImageGeneratorAdapter } from './pollinationsImageGenerator';
import { unblurImageAdapter } from './unblurImage';
import { winkAiEnhancerAdapter } from './winkAiEnhancer';
import { youtubeConverterAdapter } from './youtubeConverter';

export const ADAPTERS: Record<string, ToolAdapter> = {
  webToPrompt: webToPromptAdapter,
  linkBypass: linkBypassAdapter,
  websiteCloner: websiteClonerAdapter,
  aiImageEditor: aiImageEditorAdapter,
  facebookDownloader: facebookDownloaderAdapter,
  aiUpscaler: aiUpscalerAdapter,
  githubDownloader: githubDownloaderAdapter,
  githubProfile: githubProfileAdapter,
  instagramDownloader: instagramDownloaderAdapter,
  mediafireDownloader: mediafireDownloaderAdapter,
  reminiVideoHd: reminiVideoHdAdapter,
  reminiPhotoEnhancer: reminiPhotoEnhancerAdapter,
  backgroundRemover: backgroundRemoverAdapter,
  aiImageDetector: aiImageDetectorAdapter,
  spotifyDownloader: spotifyDownloaderAdapter,
  mlbbLookup: mlbbLookupAdapter,
  tiktokProfile: tiktokProfileAdapter,
  tiktokDownloader: tiktokDownloaderAdapter,
  tiktokStickerExtractor: tiktokStickerExtractorAdapter,
  catboxUploader: catboxUploaderAdapter,
  perchanceImageGenerator: perchanceImageGeneratorAdapter,
  pollinationsImageGenerator: pollinationsImageGeneratorAdapter,
  unblurImage: unblurImageAdapter,
  winkAiEnhancer: winkAiEnhancerAdapter,
  youtubeConverter: youtubeConverterAdapter,
};

export function getAdapter(key: string): ToolAdapter {
  const a = ADAPTERS[key];
  if (!a) throw new Error(`Unknown adapter key: ${key}`);
  return a;
}
