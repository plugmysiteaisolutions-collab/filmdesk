#!/usr/bin/env node
// Blueprint "print dive": your own clip, cut into 0.9 s beats that look like a photocopy, a negative and heat ink,
// ending on the opening frame so it loops. Needs ffmpeg.  node scripts/print-dive.mjs clip.mp4 out.mp4 [--hd]
import { execFileSync } from 'node:child_process';

const [input, output] = process.argv.slice(2);
if (!input || !output) { console.error('Use: node scripts/print-dive.mjs clip.mp4 out.mp4 [--hd]'); process.exit(1); }
const [w, h] = process.argv.includes('--hd') ? [1080, 1920] : [2160, 3840], BEAT = 0.9;
const length = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input]).toString());
if (!(length > BEAT)) { console.error('The clip must be longer than one second.'); process.exit(1); }

const paper = 'hue=s=0,eq=contrast=2.4:brightness=0.14,noise=alls=22:allf=t';
const heat = "hue=s=0,eq=contrast=1.5,format=rgb24,curves=r='0/0.08 0.4/0.6 1/1':g='0/0 0.5/0.22 1/0.86':b='0/0 0.7/0.05 1/0.32',noise=alls=14:allf=t";
const LOOKS = { paper, negative: `${paper},negate`, heat, echo: `${paper},negate,split[a][b];[b]crop=iw*0.72:ih:0:0,pad=iw/0.72:ih:iw-iw/0.72*0.72:0:black[c];[a][c]blend=all_mode=lighten` };
// The order of the reference: a held opening, a dark flash, figures on paper, then ink turning to heat.
const PLAN = ['paper', 'paper', 'paper', 'negative', 'paper', 'paper', 'paper', 'heat', 'echo', 'heat', 'paper', 'heat', 'heat', 'heat'];

const parts = PLAN.map((look, i) => {
  // The first three beats hold one moment and push in slowly; the rest walk through the clip.
  const at = i < 3 ? 0 : ((i - 2) / (PLAN.length - 2)) * (length - BEAT), zoom = i < 3 ? 1 + i * 0.05 : 1;
  return `[0:v]trim=start=${at.toFixed(3)}:duration=${BEAT},setpts=PTS-STARTPTS,fps=30,scale=${Math.round(w * zoom)}:${Math.round(h * zoom)}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,${LOOKS[look].replaceAll('[a]', `[a${i}]`).replaceAll('[b]', `[b${i}]`).replaceAll('[c]', `[c${i}]`)},format=yuv420p[v${i}]`;
});
const loop = `[0:v]trim=start=0:duration=0.4,setpts=PTS-STARTPTS,fps=30,scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,${paper},format=yuv420p[end]`;
const graph = [...parts, loop, `${PLAN.map((_, i) => `[v${i}]`).join('')}[end]concat=n=${PLAN.length + 1}:v=1:a=0[out]`].join(';');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-filter_complex', graph, '-map', '[out]', '-an', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output], { stdio: 'inherit' });
console.log(`Made ${output}: ${(PLAN.length * BEAT + 0.4).toFixed(1)} s, ${w}x${h}. Add your sound in any editor.`);
