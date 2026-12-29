import type { ContentNode, Fixture, Name, Props } from '../../../shared/fixture'

const kebab = (name: string) => name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
const classes = (...names: (string | undefined)[]) => names.filter(Boolean).join(' ')
const css = (style: Record<string, string>) => Object.entries(style).map(([name, value]) => `${kebab(name)}: ${value}`).join('; ')

function tag(name: string, attributes: Record<string, string | boolean | undefined>, content = '') {
  const written = Object.entries(attributes)
    .filter(([, value]) => value !== undefined && value !== false)
    .map(([name, value]) => ` ${name}="${value === true ? '' : value}"`)
  return `<${name}${written.join('')}>${name === 'input' ? '' : `${content}</${name}>`}`
}

/** What goes into the attributes of the element, and what only a property can take: functions, objects and numbers that are an id. */
export function optionsOf({ attributes: _, class: __, style, contentClass, contentStyle, overlayClass, overlayStyle, swipeBanner, text, appendTo, keepMounted, defaultOpen, closedby, ...options }: Props) {
  const attributes: Record<string, string | boolean> = {}
  const properties: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(options)) {
    if (typeof value === 'string')
      attributes[kebab(name)] = value
    else if (typeof value === 'boolean')
      attributes[value ? kebab(name) : `no-${kebab(name)}`] = true
    else
      properties[name] = value
  }
  return { options, attributes, properties }
}

/** The classes are those of the other packages, which the specs look for. */
export function rootAttributes(name: Name, { attributes, class: className, style }: Props): Record<string, string> {
  return { id: name, class: classes('vfm center', className), ...(style && { style: css(style) }), ...attributes }
}

function nodeHtml({ tag: name, text = '', children = [], focusOnMount, onClick, onKeydown, onMousedown, ...attributes }: ContentNode): string {
  const type = name === 'button' && !attributes.value ? 'button' : attributes.type
  return tag(name, { ...attributes, type, autofocus: focusOnMount }, text + children.map(nodeHtml).join(''))
}

/** What the page writes into `<final-modal>`: a box, and an overlay when the one of the package does not do. */
export function contentHtml(fixture: Fixture, name: Name): string {
  const { inside, dialogInside } = fixture.config
  const { contentClass, contentStyle, overlayClass, overlayStyle, overlayTransition, swipeBanner, text } = fixture.get().props[name]
  const overlay = overlayClass || overlayStyle || overlayTransition
  return (overlay ? tag('div', { 'slot': 'overlay', 'class': classes('vfm__overlay', overlayClass), 'style': overlayStyle && css(overlayStyle), 'aria-hidden': 'true' }) : '')
    + tag('div', { class: classes('vfm__content box', contentClass), style: contentStyle && css(contentStyle) }, [
      ...fixture.content(name, text).map(nodeHtml),
      name === 'a' && inside === 'b-in-a' ? modalHtml(fixture, 'b') : '',
      name === 'a' && dialogInside ? dialogHtml(fixture, 'd') : '',
      swipeBanner ? tag('div', { id: 'banner', slot: 'swipe-banner' }) : '',
    ].join(''))
}

function modalHtml(fixture: Fixture, name: Name): string {
  const { shows, props } = fixture.get()
  return tag('final-modal', { open: shows[name], ...optionsOf(props[name]).attributes, ...rootAttributes(name, props[name]) }, contentHtml(fixture, name))
}

function dialogHtml(fixture: Fixture, name: 'd' | 'e'): string {
  const { shows, props } = fixture.get()
  const { closedby, attributes } = props[name]
  const { inside, over } = fixture.config
  const content = [
    ...fixture.content(name).map(nodeHtml),
    name === 'd' && inside === 'e-in-d' ? dialogHtml(fixture, 'e') : '',
    over === name ? modalHtml(fixture, 'a') : '',
  ].join('')
  return tag('final-dialog', { open: shows[name], ...optionsOf(props[name]).attributes }, tag('dialog', { id: name, closedby, ...attributes }, content))
}

export function pageHtml(fixture: Fixture) {
  const { place, inside, dialogInside, over, hideable } = fixture.config
  const a = over ? '' : modalHtml(fixture, 'a')
  const b = inside === 'b-in-a' ? '' : modalHtml(fixture, 'b')
  const page = [
    place ? '' : a + b,
    modalHtml(fixture, 'c'),
    dialogInside ? '' : dialogHtml(fixture, 'd'),
    inside === 'e-in-d' ? '' : dialogHtml(fixture, 'e'),
    tag('dialog', { id: 'l' }, fixture.content('l').map(nodeHtml).join('')),
  ].join('')
  return `<main>
<button id="page-button" data-clicks="0">Page</button>
<input id="page-input">
<button id="open-a">Open a</button>
<button id="open-d">Open d</button>
<button id="open-h">Open h</button>
${['scroller', 'relative'].map(name => `<div id="${name}">${place === name ? a + b : ''}<div class="filler"></div></div>`).join('\n')}
${hideable ? `<div id="hideable">${page}</div>` : page}
<div class="tall"></div>
</main>`
}
