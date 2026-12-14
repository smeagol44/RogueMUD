import {
  ArrowUpRight,
  Eye,
  PanelTopOpen,
  Music,
  Volume2,
  VolumeX,
  Settings,
  BookOpen,
  BookOpenText,
  ScrollText,
  Backpack,
  Heart,
  Flame,
  Sparkles,
  MapPin,
  Hourglass,
  HelpCircle,
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  SquareDashedMousePointer,
  Expand,
  X,
  Swords,
  Hand,
  Footprints,
  MousePointer2,
  Diamond,
  Maximize2,
  ScanEye,
  RefreshCw,
  Download,
  Upload,
  Shield,
  Play,
  Plus,
  Trash2,
  TriangleAlert,
  NotebookPen,
  Check,
  Mouse,
  Castle,
  Focus,
  Compass,
  Keyboard,
  Info,
  SunMoon,
  Feather,
  Hexagon,
  Orbit,
  Target,
  Clock3,
  History,
  Wind,
  ZoomIn,
  ZoomOut,
  Move,
  ChevronUp,
  ChevronLeft,
  ArrowDownToLine,
  BookMarked,
} from 'lucide'
import { icon } from '../phaser/art.ts'
import type { Form } from '../../../../packages/core/src/model.ts'
const icons = {
  ArrowUpRight,
  Eye,
  PanelTopOpen,
  Music,
  Volume2,
  VolumeX,
  Settings,
  BookOpen,
  BookOpenText,
  ScrollText,
  Backpack,
  Heart,
  Flame,
  Sparkles,
  MapPin,
  Hourglass,
  HelpCircle,
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  SquareDashedMousePointer,
  Expand,
  X,
  Swords,
  Hand,
  Footprints,
  MousePointer2,
  Diamond,
  Maximize2,
  ScanEye,
  RefreshCw,
  Download,
  Upload,
  Shield,
  Play,
  Plus,
  Trash2,
  TriangleAlert,
  NotebookPen,
  Check,
  Mouse,
  Castle,
  Focus,
  Compass,
  Keyboard,
  Info,
  SunMoon,
  Feather,
  Hexagon,
  Orbit,
  Target,
  Clock3,
  History,
  Wind,
  ZoomIn,
  ZoomOut,
  Move,
  ChevronUp,
  ChevronLeft,
  ArrowDownToLine,
  BookMarked,
}
export type SymbolName = keyof typeof icons
export function svg(name: SymbolName) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
    icons[name][2]!.map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([key, value]) => key + '="' + value + '"')
          .join(' ') +
        '/>',
    ).join('') +
    '</svg>'
  )
}
export const el = (id: string) => document.getElementById(id)!
export const html = (id: string, content: string) => {
  el(id).innerHTML = content
}
export const on = (id: string, fn: () => void) => {
  el(id).onclick = fn
}
export const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const btn = (id: string, label: string, sym?: SymbolName, cls = '', title = '') =>
  '<button id="' +
  id +
  '" class="' +
  cls +
  '" title="' +
  esc(title) +
  '" aria-label="' +
  esc(title || label.replace(/<.*?>/g, '')) +
  '">' +
  (sym ? svg(sym) : '') +
  label +
  '</button>'
export const key = (s: string) => '<kbd>' + s + '</kbd>'
export const modal = el('modal') as HTMLDialogElement
export function open(title: string, contents: string, cls = '') {
  modal.className = cls
  html('heading', title)
  html('body', contents)
  if (!modal.open) modal.showModal()
  el('body').scrollTop = 0
}
export function close() {
  modal.close()
}
let timeout = 0
export function toast(s: string) {
  el('toast').textContent = s
  el('toast').classList.add('show')
  clearTimeout(timeout)
  timeout = window.setTimeout(() => el('toast').classList.remove('show'), 2700)
}
const imgs = new Map<Form, string>()
export function pic(f: Form) {
  if (!imgs.has(f)) imgs.set(f, icon(f))
  return '<img alt="" src="' + imgs.get(f) + '">'
}
on('close', close)
html('close', svg('X'))
modal.addEventListener('click', (e) => {
  if (
    e.target === modal &&
    (e.offsetX < 0 || e.offsetY < 0 || e.offsetX > modal.clientWidth || e.offsetY > modal.clientHeight)
  )
    close()
})
