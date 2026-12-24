import { uid, clone, num, walk, isName, slug } from './util.js';
import { FONTS } from './fonts.js';
import { PATTERNS } from './art.js';
/*
 * Every element is { id, t: type, p: content, l: look, m: phone changes to the look, a: motion, x: advanced, s: style id, c: columns }.
 * A field is { k, label, t: control, d: default, ... }. The editor builds its forms from these lists and css.js reads the same defaults.
 *   auto: 'type' | 'space'  the value shrinks by itself on phones unless m has its own value
 *   when: (values) => bool  the field only shows when it matters
 */
const F = (k, label, t, d, o = {}) => ({ k, label, t, d, ...o });
const H = (label) => ({ head: label });
const N = (k, label, d, min, max, step, o = {}) => F(k, label, 'num', d, { min, max, step, ...o });
const ALIGN = [['', 'Page'], ['left', 'Left'], ['center', 'Center'], ['right', 'Right']];
const type = (d = {}, p = '', title = 'Type') => [H(title),
  F(p + 'font', 'Font', 'font', d.font || ''), N(p + 'size', 'Size', d.size ?? 1, 0.4, 16, 0.05, { unit: 'rem', auto: 'type' }),
  N(p + 'wt', 'Weight', d.wt ?? 400, 100, 900, 50), N(p + 'lh', 'Line height', d.lh ?? 1.6, 0.7, 3, 0.05), N(p + 'ls', 'Letter spacing', d.ls ?? 0, -0.12, 0.6, 0.005, { unit: 'em' }),
  F(p + 'tt', 'Case', 'seg', d.tt || '', { opts: [['', 'As typed'], ['uppercase', 'CAPS'], ['lowercase', 'lower']] }), F(p + 'col', 'Color', 'color', d.col || '@1')];
const space = (d = {}) => [H('Position'),
  F('al', 'Align', 'seg', '', { opts: ALIGN }), N('w', 'Width', d.w ?? 100, 5, 100, 1, { unit: '%', auto: d.auto || 'wide' }), N('maxw', 'Widest', d.maxw ?? 0, 0, 120, 1, { unit: 'rem', zero: 'No limit' }),
  N('mt', 'Space above', null, -12, 20, 0.25, { unit: 'rem', auto: 'space', nil: 'Page spacing' }), N('mb', 'Space below', 0, -12, 20, 0.25, { unit: 'rem', auto: 'space' }),
  N('rot', 'Tilt', 0, -45, 45, 0.5, { unit: '°' }), N('op', 'Opacity', 100, 0, 100, 1, { unit: '%' })];
export const SHADOWS = [['', 'None'], ['soft', 'Soft'], ['lift', 'Lifted'], ['hard', 'Hard edge'], ['glow', 'Glow']];
const edge = (d = {}) => [
  N('bw', 'Border', d.bw ?? 0, 0, 24, 1, { unit: 'px' }), F('bs', 'Border style', 'sel', 'solid', { opts: [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted'], ['double', 'Double']], when: (v) => v.bw > 0 }), F('bc', 'Border color', 'color', d.bc || '@1', { when: (v) => v.bw > 0 }),
  N('br', 'Corners', d.br ?? 0, 0, 10, 0.125, { unit: 'rem' }), F('sh', 'Shadow', 'sel', d.sh || '', { opts: SHADOWS }), F('shc', 'Shadow color', 'color', d.shc || '@1/30', { when: (v) => !!v.sh })];
const box = (d = {}, title = 'Box') => [H(title), F('bg', 'Fill', 'color', d.bg || '', { clear: true }),
  N('pv', 'Padding, top and bottom', d.pv ?? 0, 0, 16, 0.125, { unit: 'rem', auto: 'space' }), N('ph', 'Padding, sides', d.ph ?? 0, 0, 16, 0.125, { unit: 'rem', auto: 'space' }), ...edge(d)];
const RATIO = [['', 'Original'], ['1/1', 'Square'], ['4/5', '4:5'], ['3/4', '3:4'], ['2/3', '2:3'], ['4/3', '4:3'], ['3/2', '3:2'], ['16/9', '16:9'], ['21/9', '21:9'], ['9/16', '9:16']];
const FILTER = [['', 'None'], ['gray', 'Black and white'], ['sepia', 'Sepia'], ['punch', 'High contrast'], ['fade', 'Faded'], ['blur', 'Blurred'], ['invert', 'Inverted']];
const FOCUS = [['center', 'Center'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']];
const HOVER = [['', 'None'], ['zoom', 'Zoom in'], ['color', 'Color from gray'], ['dim', 'Dim'], ['lift', 'Lift'], ['tilt', 'Tilt']];
export const paint = (d = {}, o = {}) => [
  F('kind', 'Type', 'sel', d.kind || 'color', { opts: [...(o.none ? [['none', 'None']] : []), ['color', 'Color'], ['gradient', 'Gradient'], ['image', 'Image'], ...(o.full ? [['slides', 'Slideshow'], ['video', 'Video']] : [])] }),
  F('c1', 'Color', 'color', d.c1 || '@2', { when: (v) => v.kind !== 'none' }), F('c2', 'Second color', 'color', d.c2 || '@3', { when: (v) => v.kind === 'gradient' }), F('c3', 'Third color', 'color', d.c3 || '', { clear: true, when: (v) => v.kind === 'gradient' }),
  F('shape', 'Shape', 'seg', 'linear', { opts: [['linear', 'Straight'], ['radial', 'Round'], ['conic', 'Sweep']], when: (v) => v.kind === 'gradient' }), N('ang', 'Angle', d.ang ?? 160, 0, 360, 5, { unit: '°', when: (v) => v.kind === 'gradient' && v.shape !== 'radial' }),
  ...(o.full ? [F('move', 'Slowly moving', 'bool', false, { when: (v) => v.kind === 'gradient' })] : []),
  F('img', 'Image', 'image', '', { when: (v) => v.kind === 'image' }),
  ...(o.full ? [F('imgs', 'Images', 'images', [], { when: (v) => v.kind === 'slides' }), N('every', 'Change every', 6, 2, 60, 1, { unit: 's', when: (v) => v.kind === 'slides' }), F('vid', 'Video file', 'video', '', { when: (v) => v.kind === 'video' }), F('poster', 'Still image', 'image', '', { when: (v) => v.kind === 'video' })] : []),
  F('fit', 'Size', 'seg', 'cover', { opts: [['cover', 'Fill'], ['contain', 'Fit'], ['tile', 'Tile']], when: (v) => v.kind === 'image' }), F('foc', 'Focus', 'sel', 'center', { opts: FOCUS, when: (v) => ['image', 'slides', 'video'].includes(v.kind) }),
  F('ov', 'Color over image', 'color', '', { clear: true, when: (v) => ['image', 'slides', 'video'].includes(v.kind) }),
  ...(o.full ? [N('blur', 'Blur', 0, 0, 40, 1, { unit: 'px', when: (v) => ['image', 'slides', 'video'].includes(v.kind) })] : []),
  F('pat', 'Pattern', 'sel', '', { opts: [['', 'None'], ...Object.keys(PATTERNS).map((k) => [k, k[0].toUpperCase() + k.slice(1)])], when: (v) => v.kind !== 'none' }), F('patc', 'Pattern color', 'color', '@1/12', { when: (v) => !!v.pat }), N('pats', 'Pattern size', 1, 0.3, 6, 0.1, { unit: '×', when: (v) => !!v.pat }),
];
const LAYOUT = F('dir', 'Layout', 'seg', 'row', { opts: [['row', 'Row'], ['col', 'Stack']] });
const GAP = (d) => N('gap', 'Gap', d, 0, 8, 0.125, { unit: 'rem', auto: 'space' });
const btnLook = (d = {}, pre = 'b') => [H('Button'), F(pre + 'bg', 'Fill', 'color', d.bg ?? '@1', { clear: true }), F(pre + 'bg2', 'Blend to', 'color', '', { clear: true }), F(pre + 'fg', 'Text', 'color', d.fg || '@2'), N(pre + 'bw', 'Border', d.bw ?? 0, 0, 12, 1, { unit: 'px' }), F(pre + 'bc', 'Border color', 'color', '@1', { when: (v) => v[pre + 'bw'] > 0 }),
  N(pre + 'br', 'Corners', d.br ?? 0.25, 0, 4, 0.125, { unit: 'rem' }), N(pre + 'pv', 'Height', d.pv ?? 0.9, 0.1, 4, 0.05, { unit: 'rem' }), N(pre + 'ph', 'Side padding', d.ph ?? 1.75, 0.2, 8, 0.125, { unit: 'rem' }),
  F(pre + 'sh', 'Shadow', 'sel', '', { opts: SHADOWS }), F(pre + 'shc', 'Shadow color', 'color', '@1/30', { when: (v) => !!v[pre + 'sh'] }), F(pre + 'hov', 'On hover', 'sel', 'fade', { opts: [['', 'Nothing'], ['fade', 'Soften'], ['swap', 'Swap colors'], ['lift', 'Lift'], ['press', 'Press in'], ['grow', 'Grow'], ['sweep', 'Sweep']] })];
const URL = F('url', 'Link', 'link', '');
const item = (label, fields, one) => F('items', label, 'items', [], { fields, one });
const COND = (k, ...v) => ({ when: (p) => v.includes(p[k]) });

export const TYPES = {
  text: { name: 'Text', icon: 'text', about: 'Headings, paragraphs and quotes',
    p: [F('text', 'Text', 'md', 'Write something worth reading.'), F('tag', 'Kind of text', 'sel', 'p', { opts: [['p', 'Paragraph'], ['h1', 'Heading 1'], ['h2', 'Heading 2'], ['h3', 'Heading 3'], ['h4', 'Heading 4'], ['blockquote', 'Quote'], ['pre', 'Preformatted']], help: 'Search engines and screen readers use this. It does not change the look.' })],
    l: [...type({ size: 1.125 }), F('grad', 'Blend to', 'color', '', { clear: true }), N('ga', 'Blend angle', 90, 0, 360, 5, { unit: '°', when: (v) => !!v.grad }), F('ts', 'Text shadow', 'sel', '', { opts: [['', 'None'], ['soft', 'Soft'], ['hard', 'Hard edge'], ['glow', 'Glow']] }), F('tsc', 'Shadow color', 'color', '@3', { when: (v) => !!v.ts }), N('out', 'Outline', 0, 0, 8, 0.5, { unit: 'px' }), F('lc', 'Link color', 'color', '@3'), F('hl', 'Highlight color', 'color', '@4'), N('cols', 'Text columns', 1, 1, 4, 1), N('pg', 'Between paragraphs', 1, 0, 4, 0.1, { unit: 'em' }), ...space(), ...box()] },
  image: { name: 'Image', icon: 'image', about: 'A picture, with an optional link',
    p: [F('src', 'Image', 'image', ''), F('alt', 'Description', 'text', '', { help: 'Read aloud by screen readers. Say what the picture shows.' }), F('cap', 'Caption', 'text', ''), URL, F('box', 'Open larger when clicked', 'bool', false, { when: (p) => !p.url })],
    l: [H('Picture'), F('ratio', 'Shape', 'sel', '', { opts: RATIO }), F('fit', 'Size', 'seg', 'cover', { opts: [['cover', 'Fill'], ['contain', 'Fit']], when: (v) => !!v.ratio }), F('foc', 'Focus', 'sel', 'center', { opts: FOCUS, when: (v) => !!v.ratio }), F('mask', 'Mask', 'sel', '', { opts: [['', 'None'], ['circle', 'Circle'], ['arch', 'Arch'], ['slant', 'Slant'], ['hex', 'Hexagon'], ['blob', 'Blob'], ['ticket', 'Notched']] }), F('filter', 'Filter', 'sel', '', { opts: FILTER }), F('tint', 'Color over image', 'color', '', { clear: true }), F('hov', 'On hover', 'sel', '', { opts: HOVER }), ...edge(), ...space({ auto: 'pic' }), ...type({ size: 0.875 }, 'c', 'Caption')] },
  buttons: { name: 'Buttons', icon: 'button', about: 'One button or a whole set',
    p: [item('Buttons', [F('label', 'Label', 'text', 'Button'), URL, F('icon', 'Icon', 'icon', ''), F('side', 'Icon side', 'seg', 'l', { opts: [['l', 'Left'], ['r', 'Right']], when: (v) => !!v.icon }), F('sub', 'Second line', 'text', ''), F('alt', 'Quiet version', 'bool', false)], 'button')],
    l: [H('Layout'), { ...LAYOUT }, GAP(0.75), F('fill', 'Full width', 'bool', false), ...btnLook(), ...type({ size: 1, wt: 600, lh: 1.25 }).filter((f) => f.k !== 'col'), ...space()] },
  links: { name: 'Links', icon: 'link', about: 'A menu or a row of text links',
    p: [item('Links', [F('label', 'Label', 'text', 'Link'), URL], 'link')],
    l: [H('Layout'), { ...LAYOUT }, GAP(1.75), F('sep', 'Between links', 'sel', '', { opts: [['', 'Nothing'], ['/', 'Slash'], ['·', 'Dot'], ['|', 'Bar'], ['—', 'Dash']] }), F('und', 'Underline', 'sel', 'hover', { opts: [['', 'Never'], ['hover', 'Draws in on hover'], ['always', 'Always']] }), F('hc', 'Hover color', 'color', '@3'), ...type({ size: 1, wt: 500, lh: 1.4 }), ...space()] },
  icons: { name: 'Icons', icon: 'star', about: 'Social profiles and symbols',
    p: [item('Icons', [F('icon', 'Icon', 'icon', 'instagram'), F('label', 'Name', 'text', '', { help: 'Read aloud by screen readers.' }), URL, F('custom', 'Your own icon', 'image', '')], 'icon')],
    l: [H('Icons'), { ...LAYOUT }, GAP(0.75), N('size', 'Size', 1.25, 0.5, 8, 0.05, { unit: 'rem' }), F('col', 'Color', 'color', '@1'), F('brand', 'Use brand colors', 'bool', false), F('names', 'Show names', 'bool', false), F('shape', 'Behind each icon', 'sel', '', { opts: [['', 'Nothing'], ['circle', 'Circle'], ['round', 'Rounded square'], ['square', 'Square']] }), F('bg', 'Fill', 'color', '@1/10', { clear: true, when: (v) => !!v.shape }), N('pad', 'Room around icon', 0.8, 0, 4, 0.05, { unit: 'rem', when: (v) => !!v.shape }), N('bw', 'Border', 0, 0, 10, 1, { unit: 'px', when: (v) => !!v.shape }), F('bc', 'Border color', 'color', '@1', { when: (v) => !!v.shape && v.bw > 0 }), F('hc', 'Hover color', 'color', '@3'), F('hov', 'On hover', 'sel', 'lift', { opts: [['', 'Nothing'], ['lift', 'Lift'], ['spin', 'Turn'], ['grow', 'Grow']] }), ...space()] },
  list: { name: 'List', icon: 'list', about: 'Bullets, numbers or icons',
    p: [F('text', 'Items, one per line', 'md', 'First thing\nSecond thing\nThird thing', { rows: 7 }), F('kind', 'Markers', 'sel', 'disc', { opts: [['disc', 'Bullets'], ['num', 'Numbers'], ['dash', 'Dashes'], ['icon', 'Icon'], ['none', 'None']] }), F('icon', 'Icon', 'icon', 'check', COND('kind', 'icon'))],
    l: [H('Items'), GAP(0.5), F('mc', 'Marker color', 'color', '@3'), N('rule', 'Line between', 0, 0, 10, 1, { unit: 'px' }), F('rc', 'Line color', 'color', '@1/20', { when: (v) => v.rule > 0 }), N('cols', 'Columns', 1, 1, 4, 1), ...type({ size: 1.0625 }), ...space(), ...box()] },
  table: { name: 'Table', icon: 'table', about: 'Prices, hours and schedules',
    p: [F('text', 'Rows', 'md', 'Item | Price\nCoffee | $4\nPastry | $5', { rows: 9, help: 'One row per line. Put | between cells.' }), F('head', 'First row is a heading', 'bool', true), F('foot', 'Last row is a total', 'bool', false), F('last', 'Line up last column right', 'bool', true)],
    l: [H('Table'), F('hb', 'Heading fill', 'color', '', { clear: true }), F('hc', 'Heading text', 'color', '@1'), N('rule', 'Row line', 1, 0, 10, 1, { unit: 'px' }), F('rc', 'Line color', 'color', '@1/20'), F('zeb', 'Every other row', 'color', '', { clear: true }), N('cv', 'Cell height', 0.75, 0, 4, 0.05, { unit: 'rem' }), N('ch', 'Cell sides', 0.75, 0, 4, 0.05, { unit: 'rem' }), ...type({ size: 1, lh: 1.4 }), ...space(), ...box()] },
  divider: { name: 'Divider', icon: 'minus', about: 'A line, a flourish or blank space',
    p: [F('kind', 'Style', 'sel', 'solid', { opts: [['solid', 'Line'], ['dashed', 'Dashes'], ['dotted', 'Dots'], ['double', 'Double line'], ['wave', 'Wave'], ['zigzag', 'Zigzag'], ['stars', 'Three stars'], ['space', 'Blank space']] })],
    l: [H('Divider'), F('col', 'Color', 'color', '@1'), N('th', 'Thickness', 2, 1, 40, 1, { unit: 'px' }), N('ht', 'Height', 1, 0, 40, 0.25, { unit: 'rem', auto: 'space' }), ...space()] },
  container: { name: 'Container', icon: 'columns', about: 'Columns, bands and cards',
    p: [F('cols', 'Columns', 'cols', [50, 50]), F('label', 'Name', 'text', '', { help: 'Only you see this.' }), F('url', 'Make the whole box a link', 'link', '')],
    l: [H('Layout'), F('reach', 'Width', 'seg', '', { opts: [['', 'Text'], ['page', 'Page edge'], ['screen', 'Screen edge']] }), F('free', 'Let the contents fill it too', 'bool', false, { when: (v) => !!v.reach }), N('gap', 'Between columns', 2.5, 0, 16, 0.25, { unit: 'rem', auto: 'space' }), N('vg', 'Between items', null, 0, 12, 0.25, { unit: 'rem', auto: 'space', nil: 'Page spacing' }), F('va', 'Line up', 'sel', 'center', { opts: [['start', 'Tops'], ['center', 'Middles'], ['end', 'Bottoms'], ['stretch', 'Same height']] }), N('mh', 'Shortest', 0, 0, 100, 1, { unit: '% of screen' }), F('stick', 'Stay at top while scrolling', 'bool', false), F('stack', 'Stack columns', 'seg', 'auto', { opts: [['auto', 'On phones'], ['yes', 'Always'], ['no', 'Never']] }), F('rev', 'Reverse the order', 'bool', false), N('rule', 'Line between columns', 0, 0, 10, 1, { unit: 'px' }), F('rc', 'Line color', 'color', '@1/20', { when: (v) => v.rule > 0 }),
      H('Background'), ...paint({ kind: 'none' }, { none: true }), F('glass', 'Frosted glass', 'bool', false), H('Box'), ...box().slice(2), H('Columns'), F('kb', 'Column fill', 'color', '', { clear: true }), N('kp', 'Column padding', 0, 0, 8, 0.25, { unit: 'rem', auto: 'space' }), N('kw', 'Column border', 0, 0, 12, 1, { unit: 'px' }), F('kc', 'Column border color', 'color', '@1', { when: (v) => v.kw > 0 }), N('kr', 'Column corners', 0, 0, 6, 0.125, { unit: 'rem' }), ...space()] },
  gallery: { name: 'Gallery', icon: 'grid', about: 'A set of pictures',
    p: [item('Pictures', [F('src', 'Image', 'image', ''), F('alt', 'Description', 'text', ''), F('cap', 'Caption', 'text', ''), URL], 'picture'), F('box', 'Open larger when clicked', 'bool', true)],
    l: [H('Gallery'), F('kind', 'Layout', 'sel', 'grid', { opts: [['grid', 'Even grid'], ['masonry', 'Masonry'], ['rows', 'Matched rows'], ['strip', 'Sideways strip'], ['feature', 'First one large']] }), N('cols', 'Columns', 3, 1, 8, 1, { auto: 'cols', when: (v) => !['rows', 'strip'].includes(v.kind) }), N('rh', 'Row height', 16, 4, 48, 0.5, { unit: 'rem', auto: 'space', when: (v) => ['rows', 'strip'].includes(v.kind) }), GAP(0.75), F('ratio', 'Shape', 'sel', '1/1', { opts: RATIO, when: (v) => ['grid', 'feature'].includes(v.kind) }), F('caps', 'Captions', 'sel', 'hover', { opts: [['', 'Hidden'], ['below', 'Below'], ['hover', 'On hover'], ['over', 'Always on top']] }), F('filter', 'Filter', 'sel', '', { opts: FILTER }), F('hov', 'On hover', 'sel', 'zoom', { opts: HOVER }), ...edge(), ...type({ size: 0.875 }, 'c', 'Captions'), ...space()] },
  slideshow: { name: 'Slideshow', icon: 'slides', about: 'Pictures one at a time',
    p: [item('Slides', [F('src', 'Image', 'image', ''), F('alt', 'Description', 'text', ''), F('cap', 'Caption', 'text', ''), URL], 'slide'), F('auto', 'Play by itself', 'bool', true), N('every', 'Change every', 5, 1, 60, 0.5, { unit: 's', when: (p) => p.auto }), F('fx', 'Change with', 'sel', 'fade', { opts: [['fade', 'Fade'], ['slide', 'Slide'], ['zoom', 'Zoom']] }), F('arrows', 'Arrows', 'bool', true), F('dots', 'Dots', 'bool', true)],
    l: [H('Slideshow'), F('ratio', 'Shape', 'sel', '16/9', { opts: RATIO.slice(1) }), F('fit', 'Size', 'seg', 'cover', { opts: [['cover', 'Fill'], ['contain', 'Fit']] }), F('bg', 'Behind pictures', 'color', '', { clear: true }), F('nav', 'Arrows and dots', 'color', '#ffffff'), F('filter', 'Filter', 'sel', '', { opts: FILTER }), ...edge(), ...type({ size: 0.875 }, 'c', 'Captions'), ...space()] },
  video: { name: 'Video', icon: 'play', about: 'Upload one, or use YouTube or Vimeo',
    p: [F('kind', 'Source', 'seg', 'link', { opts: [['link', 'Link'], ['file', 'File']] }), F('url', 'YouTube or Vimeo link', 'text', '', COND('kind', 'link')), F('file', 'Video file', 'video', '', COND('kind', 'file')), F('poster', 'Still image', 'image', '', COND('kind', 'file')), F('title', 'Title', 'text', '', { help: 'Read aloud by screen readers.' }), F('ctl', 'Show controls', 'bool', true, COND('kind', 'file')), F('auto', 'Play by itself, muted', 'bool', false), F('loop', 'Repeat', 'bool', false)],
    l: [H('Video'), F('ratio', 'Shape', 'sel', '16/9', { opts: RATIO.slice(1) }), F('fit', 'Size', 'seg', 'cover', { opts: [['cover', 'Fill'], ['contain', 'Fit']] }), ...edge(), ...space()] },
  audio: { name: 'Audio', icon: 'music', about: 'A track with its own player',
    p: [F('file', 'Audio file', 'audio', ''), F('url', 'Or a web address', 'text', '', { when: (p) => !p.file, help: 'A direct link to an MP3, M4A or OGG file.' }), F('title', 'Title', 'text', 'Track title'), F('by', 'Artist', 'text', ''), F('cover', 'Cover', 'image', ''), F('loop', 'Repeat', 'bool', false), F('dl', 'Offer download', 'bool', false)],
    l: [H('Player'), F('bb', 'Play button', 'color', '@1'), F('bi', 'Play symbol', 'color', '@2'), F('bar', 'Progress', 'color', '@3'), F('trk', 'Track', 'color', '@1/20'), ...type({ size: 1, wt: 600, lh: 1.3 }), ...space(), ...box({ bg: '@1/6', pv: 0.75, ph: 0.75, br: 0.5 })] },
  timer: { name: 'Timer', icon: 'clock', about: 'Count down to a date, or up from one',
    p: [F('mode', 'Counts', 'sel', 'down', { opts: [['down', 'Down to a date'], ['up', 'Up from a date'], ['each', 'Down, starting at each visit']] }), F('date', 'Date and time', 'datetime', '', { when: (p) => p.mode !== 'each', help: 'In the time zone set under Site settings.' }), N('mins', 'Minutes', 30, 1, 99999, 1, COND('mode', 'each')), F('units', 'Show', 'sel', 'dhms', { opts: [['dhms', 'Days to seconds'], ['dhm', 'Days to minutes'], ['dh', 'Days and hours'], ['d', 'Days'], ['hms', 'Hours to seconds'], ['ms', 'Minutes and seconds']] }), F('names', 'Names', 'text', 'Days, Hours, Minutes, Seconds'), F('done', 'When it ends', 'sel', 'zero', { opts: [['zero', 'Stay at zero'], ['text', 'Show a message'], ['hide', 'Disappear'], ['link', 'Go to a link']], when: (p) => p.mode !== 'up' }), F('msg', 'Message', 'text', 'It is time.', { when: (p) => p.mode !== 'up' && p.done === 'text' }), F('url', 'Link', 'link', '', { when: (p) => p.mode !== 'up' && p.done === 'link' })],
    l: [H('Boxes'), GAP(1), F('bb', 'Box fill', 'color', '', { clear: true }), N('bpad', 'Box padding', 0, 0, 5, 0.125, { unit: 'rem' }), N('bw', 'Box border', 0, 0, 12, 1, { unit: 'px' }), F('bc', 'Border color', 'color', '@1', { when: (v) => v.bw > 0 }), N('br', 'Box corners', 0, 0, 5, 0.125, { unit: 'rem' }), ...type({ size: 3.5, wt: 700, lh: 1 }, '', 'Numbers'), ...type({ size: 0.8, wt: 500, lh: 1.4 }, 'c', 'Names'), ...space()] },
  form: { name: 'Form', icon: 'form', about: 'Contact, signup, RSVP or payment',
    p: [F('kind', 'Kind', 'sel', 'contact', { opts: [['contact', 'Contact'], ['signup', 'Newsletter signup'], ['custom', 'Custom'], ['pay', 'Payment']] }),
      F('to', 'Send with', 'sel', 'mail', { opts: [['mail', 'Visitor\'s email app'], ['web3', 'Web3Forms'], ['spree', 'Formspree'], ['mailchimp', 'Mailchimp'], ['kit', 'Kit'], ['buttondown', 'Buttondown'], ['url', 'Any web address'], ['js', 'JavaScript']] }),
      F('mail', 'Your email address', 'text', '', { ...COND('to', 'mail'), help: 'Visible in the page. Opens a filled-in message that the visitor sends.' }), F('key', 'Access key', 'text', '', { ...COND('to', 'web3'), help: 'From web3forms.com. It is meant to be public.' }), F('fid', 'Form ID', 'text', '', { ...COND('to', 'spree', 'kit'), help: 'The code at the end of your form\'s address.' }), F('buser', 'Buttondown username', 'text', '', COND('to', 'buttondown')),
      F('act', 'Address', 'text', '', { ...COND('to', 'url', 'mailchimp'), help: 'Must start with https://. For Mailchimp, paste the form action from its embed code.' }), F('fmt', 'Format', 'seg', 'json', { opts: [['json', 'JSON'], ['form', 'Form data'], ['get', 'GET']], ...COND('to', 'url') }), F('js', 'Code', 'code', '', { ...COND('to', 'js'), help: 'Gets data and form. Return a promise, and throw to report a failure.' }),
      F('pay', 'Payment link', 'text', '', { ...COND('kind', 'pay'), help: 'A Stripe Payment Link. Opens after the form is sent, with the email filled in.' }),
      F('items', 'Fields', 'items', [], { one: 'field', fields: [F('label', 'Label', 'text', 'Field'), F('key', 'ID', 'text', '', { help: 'Used by variables and in what gets sent.' }), F('type', 'Type', 'sel', 'text', { opts: [['text', 'Short text'], ['email', 'Email'], ['tel', 'Phone'], ['url', 'Web address'], ['number', 'Number'], ['area', 'Long text'], ['select', 'Dropdown'], ['radio', 'Choose one'], ['checks', 'Choose several'], ['check', 'Checkbox'], ['date', 'Date'], ['time', 'Time'], ['range', 'Slider'], ['color', 'Color'], ['file', 'File'], ['hidden', 'Hidden']] }), F('ph', 'Placeholder or value', 'text', '', { when: (v) => !['radio', 'checks', 'check', 'file', 'color'].includes(v.type) }), F('opts', 'Options, one per line', 'area', '', { when: (v) => ['select', 'radio', 'checks'].includes(v.type) }), F('range', 'Smallest, largest, step', 'text', '', { when: (v) => ['number', 'range'].includes(v.type) }), F('req', 'Required', 'bool', false, { when: (v) => v.type !== 'hidden' }), F('half', 'Half width', 'bool', false, { when: (v) => v.type !== 'hidden' })] }),
      F('btn', 'Button', 'text', 'Send'), F('done', 'After sending', 'sel', 'text', { opts: [['text', 'Show a message'], ['link', 'Go to a link or section']], when: (p) => p.kind !== 'pay' }), F('msg', 'Message', 'md', 'Thank you. Your message is on its way.', { when: (p) => p.kind !== 'pay' && p.done === 'text', rows: 2 }), F('url', 'Link', 'link', '', { when: (p) => p.kind !== 'pay' && p.done === 'link' }), F('err', 'If it fails', 'text', 'That did not send. Please try again.'), F('exp', 'Share answers as variables', 'bool', false, { help: 'Lets the page show {{form.name}} after sending.' })],
    l: [H('Fields'), GAP(1), F('labels', 'Labels', 'seg', 'above', { opts: [['above', 'Above'], ['in', 'Inside'], ['hide', 'Hidden']] }), F('look', 'Field style', 'sel', 'box', { opts: [['box', 'Box'], ['line', 'Underline'], ['fill', 'Filled']] }), F('ib', 'Field fill', 'color', '', { clear: true }), F('ic', 'Field text', 'color', '@1'), F('il', 'Field line', 'color', '@1/40'), N('iw', 'Line thickness', 1, 0, 8, 1, { unit: 'px' }), N('ir', 'Field corners', 0.25, 0, 3, 0.125, { unit: 'rem' }), F('ia', 'Active field', 'color', '@3'), ...btnLook(), F('bfill', 'Full-width button', 'bool', false), F('inl', 'Button beside the field', 'bool', false), ...type({ size: 1, lh: 1.4 }), ...space(), ...box()] },
  embed: { name: 'Embed', icon: 'code', about: 'Your own code or another page',
    p: [F('kind', 'Embed', 'seg', 'code', { opts: [['code', 'Code'], ['url', 'Web page']] }), F('code', 'HTML, CSS or JavaScript', 'code', '', COND('kind', 'code')), F('where', 'Put it', 'sel', 'here', { opts: [['here', 'Here'], ['head', 'In the page head'], ['end', 'At the end of the page']], ...COND('kind', 'code') }), F('url', 'Address', 'text', '', COND('kind', 'url')), F('title', 'Title', 'text', '', { help: 'Read aloud by screen readers.' }), N('ht', 'Height', 24, 2, 100, 0.5, { unit: 'rem', ...COND('kind', 'url') })],
    l: [H('Frame'), ...edge(), ...space()] },
  widget: { name: 'Widget', icon: 'plug', about: 'Stripe, PayPal, Spotify and more',
    p: [F('kind', 'Service', 'sel', 'stripe', { opts: [['stripe', 'Stripe buy button'], ['paypal', 'PayPal payment link'], ['gumroad', 'Gumroad product'], ['typeform', 'Typeform'], ['calendly', 'Calendly'], ['spotify', 'Spotify'], ['soundcloud', 'SoundCloud'], ['bandcamp', 'Bandcamp'], ['map', 'Map'], ['fb', 'Facebook like button']] }), F('id', 'ID or link', 'text', '', { help: 'Paste the link or ID that the service gives you.' }), F('key', 'Publishable key', 'text', '', { ...COND('kind', 'stripe'), help: 'Starts with pk_. Never paste a secret key.' }), F('label', 'Button label', 'text', 'Buy now', COND('kind', 'gumroad', 'paypal')), N('ht', 'Height', 24, 4, 60, 0.5, { unit: 'rem', ...COND('kind', 'typeform', 'calendly', 'spotify', 'soundcloud', 'bandcamp', 'map') })],
    l: [...btnLook().map((f) => (f.head ? H('Button (PayPal, Gumroad)') : f)), ...type({ size: 1, wt: 600, lh: 1.25 }).filter((f) => f.k !== 'col'), ...space()] },
  control: { name: 'Marker', icon: 'flag', about: 'Sections, scroll points, header, footer',
    p: [F('kind', 'Marks', 'sel', 'section', { opts: [['section', 'Start of a section'], ['scroll', 'Scroll point'], ['header', 'End of the header'], ['footer', 'Start of the footer']] }), F('name', 'Name', 'name', 'about', { ...COND('kind', 'section', 'scroll'), help: 'Link to it with # and the name.' }), F('title', 'Browser tab title', 'text', '', COND('kind', 'section')), F('nohead', 'Hide the header here', 'bool', false, COND('kind', 'section')), F('nofoot', 'Hide the footer here', 'bool', false, COND('kind', 'section'))], l: [] },
};
export const EFFECTS = [['', 'None'], ['fade', 'Fade'], ['up', 'Rise'], ['down', 'Drop'], ['left', 'From the right'], ['right', 'From the left'], ['in', 'Zoom in'], ['out', 'Zoom out'], ['pop', 'Pop'], ['blur', 'Focus'], ['flip', 'Flip'], ['tilt', 'Swing'], ['wipe', 'Wipe'], ['curtain', 'Curtain']];
export const MOTION = [F('fx', 'Effect', 'sel', '', { opts: EFFECTS }), F('on', 'Plays', 'seg', 'view', { opts: [['load', 'On load'], ['view', 'When scrolled to']], when: (v) => !!v.fx }), N('dur', 'Takes', 0.8, 0.1, 5, 0.05, { unit: 's', when: (v) => !!v.fx }), N('del', 'Waits', 0, 0, 10, 0.05, { unit: 's', when: (v) => !!v.fx }), N('amt', 'Strength', 5, 1, 10, 1, { when: (v) => !!v.fx }), F('stag', 'One item at a time', 'bool', false, { when: (v) => !!v.fx }), F('again', 'Play every time it appears', 'bool', false, { when: (v) => !!v.fx && v.on === 'view' })];
const EVENTS = { buttons: ['click'], links: ['click'], icons: ['click'], image: ['click'], gallery: ['click'], control: ['open', 'close'], form: ['submit', 'success', 'failure'] };
const EVN = { click: 'On click', open: 'On open', close: 'On close', submit: 'On submit', success: 'On success', failure: 'On failure' };
export const advanced = (t) => [F('show', 'Show on', 'seg', '', { opts: [['', 'Everything'], ['desk', 'Computers'], ['phone', 'Phones']] }), F('id', 'Fixed ID', 'text', ''), F('cls', 'Classes', 'text', ''), F('attrs', 'Attributes, one per line', 'area', '', { help: 'name=value' }), F('css', 'Custom CSS', 'code', '', { help: 'Use & for this element, or just write properties.' }), ...(EVENTS[t] || []).map((e) => F(e, EVN[e], 'code', '', { help: 'JavaScript. The browser event is called event.' }))];
export const PAGE = {
  l: [H('Place on screen'), F('x', 'Across', 'seg', 'center', { opts: [['left', 'Left'], ['center', 'Center'], ['right', 'Right']] }), F('y', 'Down', 'seg', 'center', { opts: [['start', 'Top'], ['center', 'Middle'], ['end', 'Bottom']] }), N('w', 'Width', 48, 16, 120, 1, { unit: 'rem' }), F('wide', 'Full width', 'bool', false), F('tall', 'At least as tall as the screen', 'bool', false), N('mg', 'Space outside', 0, 0, 12, 0.25, { unit: 'rem', auto: 'space' }), N('pv', 'Padding, top and bottom', 4, 0, 24, 0.25, { unit: 'rem', auto: 'space' }), N('ph', 'Padding, sides', 3, 0, 24, 0.25, { unit: 'rem', auto: 'space' }), N('gap', 'Space between items', 1.75, 0, 12, 0.25, { unit: 'rem', auto: 'space' }), F('al', 'Line up items', 'seg', 'center', { opts: ALIGN.slice(1) }), F('cv', 'Items sit', 'seg', 'center', { opts: [['start', 'Top'], ['center', 'Middle'], ['end', 'Bottom']], when: (v) => v.tall }), H('Box'), F('bg', 'Fill', 'color', '', { clear: true }), F('glass', 'Frosted glass', 'bool', false), ...edge(), H('Base text'), F('font', 'Font', 'font', 'Instrument Sans'), N('base', 'Base size', 16, 11, 24, 0.5, { unit: 'px' })],
  a: [F('fx', 'When the page loads', 'sel', '', { opts: EFFECTS }), N('dur', 'Takes', 0.8, 0.1, 5, 0.05, { unit: 's' }), N('del', 'Waits', 0, 0, 5, 0.05, { unit: 's' }), N('amt', 'Strength', 5, 1, 10, 1), F('sec', 'When the section changes', 'sel', 'fade', { opts: EFFECTS }), N('sdur', 'Takes', 0.35, 0.1, 2, 0.05, { unit: 's' })],
  p: [F('flow', 'Sections', 'seg', 'swap', { opts: [['swap', 'One at a time'], ['stack', 'All on one page']], help: 'One at a time makes a single file feel like several pages.' }), F('sticky', 'Header stays at the top', 'bool', false), F('hb', 'Header fill', 'color', '', { clear: true, when: (v) => v.sticky }), F('smooth', 'Smooth scrolling', 'bool', true), F('bar', 'Reading progress bar', 'bool', false), F('css', 'Custom CSS', 'code', '')],
};
export const BACKDROP = paint({ kind: 'color', c1: '@2' }, { full: true });
export const FIELDS = (t) => TYPES[t];
export const defaults = (fields) => Object.fromEntries(fields.filter((f) => f.k).map((f) => [f.k, clone(f.d)]));
const DEF = {}; for (const [t, d] of Object.entries(TYPES)) DEF[t] = { p: defaults(d.p), l: defaults(d.l), a: defaults(MOTION) };
export const PAGE_DEF = { l: defaults(PAGE.l), a: defaults(PAGE.a), p: defaults(PAGE.p) };
export const BACK_DEF = defaults(BACKDROP);
export const look = (site, el) => ({ ...DEF[el.t].l, ...(el.s && site.styles[el.s]?.t === el.t ? site.styles[el.s].l : el.l) });
export const phone = (site, el) => (el.s && site.styles[el.s]?.t === el.t ? site.styles[el.s].m : el.m) || {};
export const content = (el) => ({ ...DEF[el.t].p, ...el.p });
export const motion = (el) => ({ ...DEF[el.t].a, ...el.a });
export const itemDefaults = (t) => defaults(TYPES[t].p.find((f) => f.k === 'items').fields);
const STARTERS = {
  buttons: { items: [{ label: 'Get started', url: '#' }] }, links: { items: [{ label: 'Work', url: '#work' }, { label: 'About', url: '#about' }, { label: 'Contact', url: '#contact' }] },
  icons: { items: [{ icon: 'instagram', label: 'Instagram', url: 'https://instagram.com' }, { icon: 'youtube', label: 'YouTube', url: 'https://youtube.com' }, { icon: 'mail', label: 'Email', url: 'mailto:you@example.com' }] },
  form: { items: [{ label: 'Name', key: 'name', type: 'text', req: true, half: true }, { label: 'Email', key: 'email', type: 'email', req: true, half: true }, { label: 'Message', key: 'message', type: 'area', req: true }] },
  image: { src: 'art:dunes:one:1200x800:f2d6b3,c8553d,7a2e2e,f6f1e7', alt: '' },
  gallery: { items: ['dunes', 'rings', 'blocks', 'orbs', 'petals', 'stage'].map((k, i) => ({ src: `art:${k}:g${i}:900x900:f1e9da,2f4b7c,d9542b,f2b134`, alt: '', cap: '' })) },
  slideshow: { items: ['stage', 'dunes', 'blocks'].map((k, i) => ({ src: `art:${k}:s${i}:1600x900:141b2d,2f4b7c,d9542b,f2b134`, alt: '', cap: '' })) },
};
export const FORM_KINDS = { contact: STARTERS.form.items, signup: [{ label: 'Email', key: 'email', type: 'email', req: true }], custom: STARTERS.form.items, pay: [{ label: 'Name', key: 'name', type: 'text', req: true, half: true }, { label: 'Email', key: 'email', type: 'email', req: true, half: true }] };
export function make(t, p = {}, l = {}, extra = {}) {
  const el = { id: uid(), t, p: { ...clone(STARTERS[t] || {}), ...clone(p) }, l: clone(l), m: {}, a: {}, x: {}, ...clone(extra) };
  if (t === 'container') { el.p.cols = el.p.cols || [50, 50]; el.c = extra.c || el.p.cols.map(() => []); }
  return el;
}
export const reId = (el) => { const e = clone(el); walk([e], (x) => { x.id = uid(); if (x.x?.id) delete x.x.id; }); return e; };
export const PALETTE = ['#15171c', '#ffffff', '#2b3bff', '#ffd84a', '#e9ebf0', '#8b91a0'];
export const blank = (name = 'Untitled') => ({ v: 1, id: uid(), name, made: Date.now(), edited: Date.now(), rev: 0, folder: '', archived: false, colors: [...PALETTE], back: {}, page: { l: {}, m: {}, a: {}, p: {} }, els: [], styles: {}, fonts: [],
  set: { title: name, desc: '', lang: 'en', tz: 'UTC', icon: '', share: '', url: '', noindex: false, head: '', end: '', stats: [], pass: '', passhint: '', redirects: [], files: [], credit: false }, pub: { repo: '', domain: '', at: 0, url: '', sha: '' } });

/** Checks a field value against its description. Anything of the wrong shape goes back to the default. */
function clean(f, v) {
  if (v === undefined) return undefined;
  switch (f.t) {
    case 'num': return v === null && f.d === null ? null : (typeof v === 'number' && Number.isFinite(v) ? Math.min(f.max, Math.max(f.min, v)) : undefined);
    case 'bool': return !!v;
    case 'sel': case 'seg': return f.opts.some((o) => o[0] === v) ? v : undefined;
    case 'color': return typeof v === 'string' && /^(|#[0-9a-f]{3,8}|@[1-6](\/\d{1,3})?)$/i.test(v) ? v : undefined;
    case 'cols': return Array.isArray(v) && v.length ? v.slice(0, 8).map((n) => num(n, 50, 5, 100)) : undefined;
    case 'images': return Array.isArray(v) ? v.filter((s) => typeof s === 'string').slice(0, 50) : undefined;
    case 'items': return Array.isArray(v) ? v.slice(0, 300).filter((o) => o && typeof o === 'object').map((o) => pick(f.fields, o)) : undefined;
    default: return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined;
  }
}
export function pick(fields, o) { const r = {}; if (o && typeof o === 'object') for (const f of fields) if (f.k && Object.hasOwn(o, f.k)) { const v = clean(f, o[f.k]); if (v !== undefined) r[f.k] = v; } return r; }
const str = (v, d = '', max = 2e5) => (typeof v === 'string' ? v.slice(0, max) : d);
const okId = (v) => typeof v === 'string' && /^[a-z][a-z0-9]{2,20}$/i.test(v);
/** Rebuilds a site from untrusted JSON (an opened zip, another person's repository, an older version). Throws if it is not a site at all. */
export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.els)) throw new Error('This file is not a Broadside site.');
  if (raw.v > 1) throw new Error('This site was made with a newer version of Broadside.');
  const s = blank(str(raw.name, 'Untitled', 200) || 'Untitled'); const seen = new Set();
  if (okId(raw.id)) s.id = raw.id;
  for (const k of ['made', 'edited', 'rev']) if (Number.isFinite(raw[k])) s[k] = raw[k];
  s.folder = str(raw.folder, '', 80); s.archived = !!raw.archived;
  if (Array.isArray(raw.colors)) s.colors = s.colors.map((c, i) => (/^#[0-9a-f]{6}$/i.test(raw.colors[i] || '') ? raw.colors[i] : c));
  s.back = pick(BACKDROP, raw.back);
  for (const [k, f] of [['l', PAGE.l], ['m', PAGE.l], ['a', PAGE.a], ['p', PAGE.p]]) s.page[k] = pick(f, raw.page?.[k]);
  for (const [id, st] of Object.entries(raw.styles && typeof raw.styles === 'object' ? raw.styles : {})) if (okId(id) && Object.hasOwn(TYPES, st?.t)) s.styles[id] = { t: st.t, name: str(st.name, 'Style', 80), l: pick(TYPES[st.t].l, st.l), m: pick(TYPES[st.t].l, st.m) };
  s.fonts = (Array.isArray(raw.fonts) ? raw.fonts : []).filter((f) => f && /^[\w .-]{1,60}$/.test(f.name || '') && /^asset:[\w.-]+$/.test(f.src || '') && !FONTS.some((x) => x.name === f.name)).map((f) => ({ name: f.name, src: f.src }));
  const el = (o, depth) => {
    if (!o || typeof o !== 'object' || !Object.hasOwn(TYPES, o.t) || depth > 6) return null;
    const T = TYPES[o.t]; let id = okId(o.id) ? o.id : uid(); while (seen.has(id)) id = uid(); seen.add(id);
    const e = { id, t: o.t, p: pick(T.p, o.p), l: pick(T.l, o.l), m: pick(T.l, o.m), a: pick(MOTION, o.a), x: pick(advanced(o.t), o.x) };
    if (o.s && Object.hasOwn(s.styles, o.s) && s.styles[o.s].t === o.t) e.s = o.s;
    if (o.t === 'control') { if (e.p.name !== undefined && !isName(e.p.name)) e.p.name = slug(e.p.name) || 'section'; if (depth && e.p.kind !== 'scroll') return null; }
    if (o.t === 'container') { e.p.cols = e.p.cols || [50, 50]; e.c = e.p.cols.map((_, i) => (Array.isArray(o.c?.[i]) ? o.c[i] : []).map((x) => el(x, depth + 1)).filter(Boolean)); }
    return e;
  };
  s.els = raw.els.map((o) => el(o, 0)).filter(Boolean);
  const r = raw.set && typeof raw.set === 'object' ? raw.set : {};
  for (const k of Object.keys(s.set)) if (typeof s.set[k] === 'string') s.set[k] = str(r[k], s.set[k]); else if (typeof s.set[k] === 'boolean') s.set[k] = !!r[k];
  s.set.stats = (Array.isArray(r.stats) ? r.stats : []).filter((x) => x && typeof x === 'object').map((x) => ({ kind: str(x.kind, '', 30), id: str(x.id, '', 200), host: str(x.host, '', 200) }));
  s.set.redirects = (Array.isArray(r.redirects) ? r.redirects : []).filter((x) => x && typeof x === 'object').map((x) => ({ from: str(x.from, '', 300), to: str(x.to, '', 2000) }));
  s.set.files = (Array.isArray(r.files) ? r.files : []).filter((x) => x && typeof x === 'object').map((x) => ({ name: str(x.name, '', 200), ...(typeof x.text === 'string' ? { text: x.text } : { src: str(x.src, '', 100) }) }));
  if (raw.pub && typeof raw.pub === 'object') s.pub = { repo: str(raw.pub.repo, '', 200), domain: str(raw.pub.domain, '', 253), url: str(raw.pub.url, '', 500), sha: str(raw.pub.sha, '', 64), at: Number.isFinite(raw.pub.at) ? raw.pub.at : 0 };
  return s;
}
/** Every asset: reference used anywhere in the site. */
export const assetsOf = (site) => new Set(JSON.stringify(site).match(/asset:[\w.-]+/g) || []);
