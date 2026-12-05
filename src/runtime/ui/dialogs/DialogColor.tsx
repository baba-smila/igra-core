import { defineComponent, ref, watch } from 'vue';
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui';
import { hexToRgba, hslaToRgba, rgbaToHsla } from '../../../art/style/color/utils.js';
import './DialogColor.scss';

const isHex = (value: string) => /^#[\da-f]{6}$/i.test(value);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

function colorHex(value: string) {
  if (isHex(value)) return value;
  if (!CSS.supports('color', value)) return undefined;
  const context = document.createElement('canvas').getContext('2d');
  if (!context) throw new Error('Unable to initialize the color picker');
  context.fillStyle = value;
  const normalized = context.fillStyle;
  if (isHex(normalized)) return normalized;
  const rgb = /^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/i.exec(normalized);
  return rgb ? `#${rgb.slice(1, 4).map((part) => Number(part).toString(16).padStart(2, '0')).join('')}` : undefined;
}

function fromHex(value: string) {
  const { r, g, b } = hexToRgba(value);
  const [hue, saturation, lightness] = rgbaToHsla(r, g, b, 255);
  const l = lightness / 100;
  const s = saturation / 100;
  const brightness = l + s * Math.min(l, 1 - l);
  return { hue, saturation: brightness ? 2 * (1 - l / brightness) : 0, brightness };
}

function toHex(hue: number, saturation: number, brightness: number) {
  const lightness = brightness * (1 - saturation / 2);
  const hslSaturation = lightness === 0 || lightness === 1
    ? 0
    : (brightness - lightness) / Math.min(lightness, 1 - lightness);
  const rgb = hslaToRgba(hue, hslSaturation * 100, lightness * 100);
  return `#${[rgb.r, rgb.g, rgb.b].map((channel) =>
    Math.round(channel * 255).toString(16).padStart(2, '0')).join('')}`;
}

export const DialogColor = defineComponent(
  (props: { value: string; label: string; disabled: boolean; change: (value: string) => void }) => {
    const initial = fromHex(colorHex(props.value) ?? '#ffffff');
    const hue = ref(initial.hue);
    const saturation = ref(initial.saturation);
    const brightness = ref(initial.brightness);
    const open = ref(false);
    let emitted = '';
    watch(() => props.value, (value) => {
      if (value.toLowerCase() === emitted) return;
      const hex = colorHex(value);
      if (!hex) return;
      const next = fromHex(hex);
      hue.value = next.hue;
      saturation.value = next.saturation;
      brightness.value = next.brightness;
    });
    const update = () => {
      emitted = toHex(hue.value, saturation.value, brightness.value);
      props.change(emitted);
    };
    const point = (event: PointerEvent) => {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      saturation.value = clamp((event.clientX - rect.left) / rect.width);
      brightness.value = 1 - clamp((event.clientY - rect.top) / rect.height);
      update();
    };
    return () => (
      <div class="igra-color-control">
        <PopoverRoot open={open.value} {...{ 'onUpdate:open': (value: boolean) => { open.value = value; } }}>
          <PopoverTrigger asChild>
            <button type="button" class="igra-color-swatch" disabled={props.disabled}
              aria-label={`Choose ${props.label} color`}>
              <span style={{ background: CSS.supports('color', props.value) ? props.value : '#ffffff' }} />
            </button>
          </PopoverTrigger>
          <PopoverPortal>
            <PopoverContent class="igra-color-popover" side="bottom" align="end" sideOffset={8}
              onEscapeKeyDown={(event: KeyboardEvent) => {
                event.preventDefault();
                event.stopPropagation();
                open.value = false;
              }}>
              <div class="igra-color-header">
                <div>
                  <div class="igra-color-title">Color</div>
                  <div class="igra-color-subtitle">Choose a shade</div>
                </div>
                <span class="igra-color-value">{props.value || 'Custom'}</span>
              </div>
              <div class="igra-color-body">
              <div class="igra-color-plane" role="slider" tabindex="0"
                aria-label="Saturation and brightness" aria-valuemin={0} aria-valuemax={100}
                aria-valuenow={Math.round(saturation.value * 100)}
                aria-valuetext={`Saturation ${Math.round(saturation.value * 100)}%, brightness ${Math.round(brightness.value * 100)}%`}
                style={{ backgroundColor: `hsl(${hue.value} 100% 50%)` }}
                onPointerdown={(event: PointerEvent) => {
                  if (event.button !== 0) return;
                  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
                  point(event);
                }}
                onPointermove={(event: PointerEvent) => {
                  if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) point(event);
                }}
                onKeydown={(event: KeyboardEvent) => {
                  const step = event.shiftKey ? 0.1 : 0.01;
                  if (event.key === 'ArrowLeft') saturation.value = clamp(saturation.value - step);
                  else if (event.key === 'ArrowRight') saturation.value = clamp(saturation.value + step);
                  else if (event.key === 'ArrowUp') brightness.value = clamp(brightness.value + step);
                  else if (event.key === 'ArrowDown') brightness.value = clamp(brightness.value - step);
                  else return;
                  event.preventDefault();
                  update();
                }}>
                <span class="igra-color-plane-cursor" style={{ left: `${saturation.value * 100}%`, top: `${(1 - brightness.value) * 100}%` }} />
              </div>
              <div class="igra-color-hue-row">
                <span class="igra-color-preview" style={{ background: toHex(hue.value, saturation.value, brightness.value) }} />
                <div class="igra-color-hue-control">
                <span class="igra-color-hue-label">Hue</span>
                <SliderRoot class="igra-color-hue" min={0} max={360} step={1} modelValue={[hue.value]}
                  {...{ 'onUpdate:modelValue': (next: number[]) => { if (next.length) { hue.value = next[0]; update(); } } }}>
                  <SliderTrack class="igra-color-hue-track" />
                  <SliderThumb class="igra-color-hue-thumb" aria-label="Hue" />
                </SliderRoot>
                </div>
              </div>
              </div>
              <div class="igra-color-footer">Use arrow keys for precise adjustments</div>
            </PopoverContent>
          </PopoverPortal>
        </PopoverRoot>
        <input type="text" aria-label={props.label} disabled={props.disabled} value={props.value}
          onChange={(event) => props.change((event.target as HTMLInputElement).value)} />
      </div>
    );
  },
  { props: ['value', 'label', 'disabled', 'change'] },
);
